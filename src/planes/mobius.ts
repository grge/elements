/**
 * Möbius maps of the canvas, z ↦ (αz + β)/(γz + δ) on points as complex numbers: the maps that keep
 * generalised circles generalised circles (substrate.ts). The motions of the disk are among them
 * (`toOrigin`, `rotation`), and so are the maps between models (the Cayley transform, phase 2.5).
 */

import type { Point } from './plane'
import { circumcircle, type Curve } from './substrate'

/** Complex arithmetic on points: [re, im]. */
export const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]]
export const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
export const mul = (a: Point, b: Point): Point => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
export const conj = (a: Point): Point => [a[0], -a[1]]
export const abs2 = (a: Point) => a[0] * a[0] + a[1] * a[1]
export const abs = (a: Point) => Math.hypot(a[0], a[1])
export function div(a: Point, b: Point): Point {
  const d = abs2(b)
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]
}

/** A Möbius map by its coefficients: z ↦ (αz + β)/(γz + δ). */
export interface Mobius { a: Point; b: Point; c: Point; d: Point }

export function apply(m: Mobius, z: Point): Point {
  return div(add(mul(m.a, z), m.b), add(mul(m.c, z), m.d))
}

export function compose(m: Mobius, n: Mobius): Mobius {
  // m ∘ n
  return {
    a: add(mul(m.a, n.a), mul(m.b, n.c)), b: add(mul(m.a, n.b), mul(m.b, n.d)),
    c: add(mul(m.c, n.a), mul(m.d, n.c)), d: add(mul(m.c, n.b), mul(m.d, n.d)),
  }
}

export function inverse(m: Mobius): Mobius {
  return { a: m.d, b: [-m.b[0], -m.b[1]], c: [-m.c[0], -m.c[1]], d: m.a }
}

export const identity: Mobius = { a: [1, 0], b: [0, 0], c: [0, 0], d: [1, 0] }

/** The motion of the unit disk taking p to the centre: z ↦ (z − p)/(1 − p̄z). */
export function toOrigin(p: Point): Mobius {
  return { a: [1, 0], b: [-p[0], -p[1]], c: [-p[0], p[1]], d: [1, 0] }
}

/**
 * The Cayley transform, taking the unit disk to a half-plane: z ↦ −i(1 + z)/(1 − z). The rim goes to
 * the real line, the disk to the half below it, which the canvas (its y running down the screen) shows
 * above the line, as the upper half-plane is drawn. The rim's point 1 goes to infinity.
 */
export const cayley: Mobius = { a: [0, -1], b: [0, -1], c: [-1, 0], d: [1, 0] }

/** The derivative of a Möbius map at z, as a complex number: (αδ − βγ)/(γz + δ)². It turns and scales directions there. */
export function derivative(m: Mobius, z: Point): Point {
  const den = add(mul(m.c, z), m.d)
  return div(sub(mul(m.a, m.d), mul(m.b, m.c)), mul(den, den))
}

/** The rotation about the centre by the angle t. */
export function rotation(t: number): Mobius {
  return { a: [Math.cos(t), Math.sin(t)], b: [0, 0], c: [0, 0], d: [1, 0] }
}

/**
 * The image of a whole line or circle under a Möbius map: through the images of three of its points,
 * none of them the point the map sends to infinity (the rim's point 1, under the Cayley transform).
 */
export function image(m: Mobius, curve: Curve): Curve | null {
  for (const turn of [0.5, 1.3, 2.1]) {
    const pts: Point[] = curve.kind === 'line'
      ? [-1, 0, 1].map(k => [curve.p[0] + (k + turn - 0.5) * curve.d[0], curve.p[1] + (k + turn - 0.5) * curve.d[1]] as Point)
      : [0, 2 * Math.PI / 3, 4 * Math.PI / 3].map(t => [curve.c[0] + curve.r * Math.cos(t + turn), curve.c[1] + curve.r * Math.sin(t + turn)] as Point)
    const [a, b, c] = pts.map(p => apply(m, p))
    if (![a, b, c].every(p => Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.hypot(p[0], p[1]) < 1e9)) continue
    const found = circumcircle(a, b, c)
    if (found) return { kind: 'circle', c: found.c, r: found.r }
    const d: Point = [b[0] - a[0], b[1] - a[1]]
    return abs2(d) < 1e-24 ? null : { kind: 'line', p: a, d }
  }
  return null
}

/** Is a map the identity? */
export const isIdentity = (m: Mobius) => m === identity || (m.b[0] === 0 && m.b[1] === 0 && m.c[0] === 0 && m.c[1] === 0 && m.a[0] === m.d[0] && m.a[1] === m.d[1] && m.a[1] === 0)
