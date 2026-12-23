/**
 * The sphere in space, and its planning model: stereographic projection. A point of the sphere is a unit
 * vector; seen from the top of the sphere, it lands on the canvas where the line of sight meets the plane
 * through the middle, so the bottom of the sphere is the canvas's centre, the equator the unit circle, and
 * the top is at infinity. Circles of the sphere, its lines among them, are generalised circles of the
 * canvas (planes/substrate.ts), and angles are as on the sphere, so the planner works here as it is.
 */

import type { Point } from '../plane'
import type { Circline } from '../substrate'

export type V = [number, number, number]

export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = (a: V) => Math.hypot(a[0], a[1], a[2])
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const times = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k]
export const unit = (a: V): V => times(a, 1 / len(a))

/** The point of the sphere a point of the canvas shows. */
export function up([x, y]: Point): V {
  const s = x * x + y * y, n = 1 + s
  return [2 * x / n, 2 * y / n, (s - 1) / n]
}

/** Where a point of the sphere lands on the canvas (far off, for the top, which has no place there). */
export function down([x, y, z]: V): Point {
  const d = Math.max(1 - z, 1e-15)
  return [x / d, y / d]
}

/** The opposite point, on the canvas: −1/z̄. */
export const opposite = (p: Point): Point => down(times(up(p), -1))

/**
 * The canvas's unit disk, the sphere's lower half, seen from the sphere's middle on the plane it stands on:
 * lines are straight there, and the rim is at infinity. Opposite places show at one.
 */
export const flat = {
  to: ([x, y]: Point): Point => { const s = 1 - x * x - y * y; return [2 * x / s, 2 * y / s] },
  back: ([x, y]: Point): Point => { const s = 1 + Math.sqrt(1 + x * x + y * y); return [x / s, y / s] },
}

/** Two points that define no line: one point, or opposite. */
export const lineless = (a: V, b: V) => len(cross(a, b)) < 1e-9

/** The middle of some places: where the farthest of them is as near as can be, of `tries` places tried and what they lead to. */
export function middle(vs: readonly V[], tries = 400): V {
  let best: V = [0, 0, -1]
  if (!vs.length) return best
  const worst = (f: V) => Math.min(...vs.map(v => dot(f, v)))
  let least = worst(best)
  const consider = (f: V) => { const w = worst(f); if (w > least + 1e-12) { least = w; best = f } }
  const sum = vs.reduce(add)
  if (len(sum) > 1e-6) consider(unit(sum))
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < tries; i++) { const z = 1 - (2 * i + 1) / tries, r = Math.sqrt(1 - z * z); consider([r * Math.cos(golden * i), r * Math.sin(golden * i), z]) }
  // Then a little at a time towards whichever is farthest.
  for (let k = 1; k <= 60; k++) { const far = vs.reduce((m, v) => dot(best, v) < dot(best, m) ? v : m); consider(unit(add(best, times(far, 0.3 / k)))) }
  return best
}

/** The circle of the sphere where the plane n·x = h cuts it, on the canvas (n a unit vector). A line of the sphere has h = 0. */
export function section(n: V, h: number): Circline | null {
  if (!(Math.abs(h) < 1)) return null
  const k = n[2] - h
  // n·up(z) = h, with |z|² = s: (n₃ − h)s + 2n₁x + 2n₂y = n₃ + h. Through the top it is straight.
  if (Math.abs(k) < 1e-12) {
    const m2 = n[0] * n[0] + n[1] * n[1], t = (n[2] + h) / (2 * m2)
    return { kind: 'line', p: [n[0] * t, n[1] * t], d: [-n[1], n[0]] }
  }
  return { kind: 'circle', c: [-n[0] / k, -n[1] / k], r: Math.sqrt(1 - h * h) / Math.abs(k) }
}

/** The part of a circle of the sphere (`whole`, on the canvas) from p to q that passes through m. */
export function arcThrough(whole: Circline | null, p: V, m: V, q: V): Circline | null {
  if (!whole) return null
  const from = down(p)
  // A circle through the top is straight on the canvas: a ray from p towards m.
  if (whole.kind === 'line') { const to = down(m); return { kind: 'line', p: from, d: [to[0] - from[0], to[1] - from[1]], ray: true } }
  const at = (v: V) => { const [x, y] = down(v); return Math.atan2(y - whole.c[1], x - whole.c[0]) }
  const start = at(p), round = (v: V) => ((at(v) - start) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)
  const sweep = round(q)
  return { ...whole, arc: { from: start, sweep: round(m) <= sweep ? sweep : sweep - 2 * Math.PI } }
}
