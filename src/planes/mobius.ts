/**
 * Möbius maps of the canvas, z ↦ (αz + β)/(γz + δ) on points as complex numbers: the maps that keep
 * generalised circles generalised circles (substrate.ts). The motions of the disk are among them
 * (`toOrigin`, `rotation`), and so are the maps between models (the Cayley transform, phase 2.5).
 */

import type { Point } from './plane'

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

/** The rotation about the centre by the angle t. */
export function rotation(t: number): Mobius {
  return { a: [Math.cos(t), Math.sin(t)], b: [0, 0], c: [0, 0], d: [1, 0] }
}
