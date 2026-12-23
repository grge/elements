/**
 * The hyperbolic plane's measures (planes/plane.ts, `Measures`), in the Poincaré disk: points inside
 * the unit circle, lines the diameters and the arcs of circles meeting the rim at right angles. Each
 * measure moves its figure by a motion of the disk (mobius.ts) so that a point of it is at the centre,
 * where lines through it are diameters and angles are as on the canvas (the disk is conformal).
 *
 * Lines here have no direction to compare from afar: there are no turns, no spreads, and `parallel`
 * means not meeting (figure/words.ts). Points on one circle are read as on one cycle, a circle of the
 * canvas: a circle of the plane, a horocycle or a curve at a fixed distance from a line, never a line
 * (`offCircle`, `cycle`). What the modules say of points on a circle is true of every cycle, and
 * Miquel's theorem only of cycles. Inversion in a cycle is no map of the plane, so there is no `invert`.
 */

import type { Measures, Point } from '../plane'
import { abs, abs2, apply, compose, inverse, rotation, toOrigin, type Mobius } from '../mobius'
import { circumcircle, intersect, type Circline } from '../substrate'
import { offCircle as canvasOffCircle } from '../euclidean/measure'

const atanh = Math.atanh

/** The motion taking a to the centre and b onto the positive real axis (a ≠ b). */
function frame(a: Point, b: Point): Mobius {
  const toA = toOrigin(a), b1 = apply(toA, b)
  return compose(rotation(-Math.atan2(b1[1], b1[0])), toA)
}

/** The distance from a to b: 2 atanh |(b − a)/(1 − āb)|. */
export function distance(a: Point, b: Point): number {
  return 2 * atanh(Math.min(1 - 1e-16, abs(apply(toOrigin(a), b))))
}

/** How far p is from the line through a and b, signed by its side (positive to the left of a→b). */
export function offLine(p: Point, a: Point, b: Point): number {
  if (abs2([a[0] - b[0], a[1] - b[1]]) < 1e-24) return NaN
  const q = apply(frame(a, b), p)
  // From a point x + iy to the real axis, the diameter: sinh d = 2y / (1 − |q|²).
  return Math.asinh(2 * q[1] / (1 - abs2(q)))
}

/** The foot on the real axis (a diameter) of the perpendicular from q: the circle through q orthogonal to the rim and the axis. */
function footOnAxis(q: Point): number {
  const [u, v] = q
  if (Math.abs(u) < 1e-15) return 0
  const c = (u * u + v * v + 1) / (2 * u)
  return c - Math.sign(c) * Math.sqrt(Math.max(0, c * c - 1))
}

/** Where the foot of p falls on a-b, as a share of a-b: 0 at a, 1 at b (signed hyperbolic distances). */
export function along(p: Point, a: Point, b: Point): number {
  const f = frame(a, b), q = apply(f, p), bb = apply(f, b)
  return (2 * atanh(footOnAxis(q))) / (2 * atanh(bb[0]))
}

/** The angle a-b-c at b, unsigned: with b at the centre, the angle between the diameters to a and c. */
export function angle(a: Point, b: Point, c: Point): number {
  const m = toOrigin(b), u = apply(m, a), v = apply(m, c)
  return Math.atan2(Math.abs(u[0] * v[1] - u[1] * v[0]), u[0] * v[0] + u[1] * v[1])
}

/** The signed area of triangle a-b-c: its defect, π less its angles, positive anticlockwise. */
export function area(a: Point, b: Point, c: Point): number {
  const orientation = Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
  if (orientation === 0) return 0
  return orientation * (Math.PI - angle(b, a, c) - angle(a, b, c) - angle(a, c, b))
}

/** The line through a and b, on the canvas: a diameter, or the circle through them meeting the rim at right angles. */
export function geodesic(a: Point, b: Point): Circline | null {
  if (abs2([a[0] - b[0], a[1] - b[1]]) < 1e-24) return null
  // The circle through a, b and a's inverse in the rim, a / |a|² (or b's, with a at the centre).
  const [p, q] = abs2(a) > abs2(b) ? [a, b] : [b, a]
  const cross = p[0] * q[1] - p[1] * q[0]
  if (Math.abs(cross) < 1e-12 * Math.max(abs(p), 1e-12) * Math.max(abs(q), 1e-12) || abs2(p) < 1e-24) {
    // On a diameter: a straight line through the centre.
    return { kind: 'line', p: [0, 0], d: abs2(p) > abs2(q) ? p : q }
  }
  const pStar: Point = [p[0] / abs2(p), p[1] / abs2(p)]
  // The centre: equidistant from p, q and p*.
  const [x1, y1] = p, [x2, y2] = q, [x3, y3] = pStar
  const d = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2))
  const s1 = x1 * x1 + y1 * y1, s2 = x2 * x2 + y2 * y2, s3 = x3 * x3 + y3 * y3
  const cx = (s1 * (y2 - y3) + s2 * (y3 - y1) + s3 * (y1 - y2)) / d
  const cy = (s1 * (x3 - x2) + s2 * (x1 - x3) + s3 * (x2 - x1)) / d
  return { kind: 'circle', c: [cx, cy], r: Math.hypot(cx - x1, cy - y1) }
}

/** Where lines a-b and c-d meet inside the disk: the point, 'same' when they are one line, or null. */
export function meet(a: Point, b: Point, c: Point, d: Point): Point | 'same' | null {
  // In a frame with a at the centre, a-b is the real axis, and c-d meets it where its geodesic does.
  const f = frame(a, b), back = inverse(f)
  const l = geodesic(apply(f, c), apply(f, d))
  if (!l) return null
  if (intersect({ kind: 'line', p: [0, 0], d: [1, 0] }, l) === 'same') return 'same'
  // Where they cross is found in Klein's disk, where both are straight. In this one, two lines that run
  // together at the rim touch there, and rounding would have them meet just inside it.
  const [p, q] = [c, d].map(z => projective(apply(f, z)))
  const t = (p[0] * q[1] - q[0] * p[1]) / (q[1] - p[1])
  if (!(1 - t * t > 1e-10)) return null
  return apply(back, [t / (1 + Math.sqrt(1 - t * t)), 0])
}

/** The Klein model's point for a point of the disk, homogeneous: there the plane's lines are straight. */
export function projective(p: Point): [number, number, number] {
  const s = 1 + abs2(p)
  return [2 * p[0] / s, 2 * p[1] / s, 1]
}

/** And back to the disk: none from outside Klein's. */
export function placed([x, y, z]: [number, number, number]): Point[] {
  const k = (x * x + y * y) / (z * z)
  if (!(k < 1)) return []
  const s = z * (1 + Math.sqrt(1 - k))
  return [[x / s, y / s]]
}

/** Are the different points among these all on one line of the plane? */
function onOneLine(ps: readonly Point[]): boolean {
  const d: Point[] = []
  for (const p of ps) if (!d.some(q => distance(p, q) < 1e-9)) d.push(p)
  return d.length < 3 || d.slice(2).every(p => Math.abs(offLine(p, d[0], d[1])) < 1e-9)
}

/**
 * The cycle through a, b and c, as the disk draws it, a circle of the canvas: a circle of the plane,
 * a horocycle, or a curve at a fixed distance from a line. Null when they are on one line of the plane,
 * or two are one point. The disk keeps angles, so cycles meet and touch at the angles they do here.
 */
export function cycle(a: Point, b: Point, c: Point): { c: Point; r: number } | null {
  if (distance(a, b) < 1e-9 || distance(b, c) < 1e-9 || distance(a, c) < 1e-9 || onOneLine([a, b, c])) return null
  return circumcircle(a, b, c)
}

/** How far points are from one cycle (not a line), on the canvas: as Euclid's offCircle, infinite on a line of the plane. */
export function offCircle(ps: readonly Point[]): number | null {
  const d: Point[] = []
  for (const p of ps) if (!d.some(q => distance(p, q) < 1e-12)) d.push(p)
  if (d.length < 3) return null
  if (onOneLine(d)) return Infinity
  return canvasOffCircle(d)
}

/** The ideal end of the ray from a through b: where its line meets the rim, beyond b. */
export function end(a: Point, b: Point): Point {
  const f = frame(a, b)
  return apply(inverse(f), [1, 0])
}

/**
 * The horocycle through p about an end x of the plane: a circle of the canvas touching the rim there, its
 * centre as far towards x as leaves p as near it as x is.
 */
export function horocycle(p: Point, x: Point): Extract<Circline, { kind: 'circle' }> {
  const k = (1 - abs2(p)) / (2 * (1 - p[0] * x[0] - p[1] * x[1]))
  return { kind: 'circle', c: [k * x[0], k * x[1]], r: 1 - k }
}

export const measures: Measures = { distance, length: distance, offLine, along, angle, area, meet, projective, placed, cycle, offCircle, end }
