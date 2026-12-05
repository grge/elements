/**
 * The hyperbolic plane's measures (planes/plane.ts, `Measures`), in the Poincaré disk: points inside
 * the unit circle, lines the diameters and the arcs of circles meeting the rim at right angles. Each
 * measure moves its figure by a motion of the disk (mobius.ts) so that a point of it is at the centre,
 * where lines through it are diameters and angles are as on the canvas (the disk is conformal).
 *
 * Lines here have no direction to compare from afar: there are no turns, no spreads, and `parallel`
 * means not meeting (figure/words.ts). No `offCircle` either: a circle of the canvas inside the disk
 * is a hyperbolic circle, but one through three points may leave the disk (a hypercycle), so cyclic
 * points wait for a word of their own.
 */

import type { Measures, Point } from '../plane'
import { abs, abs2, apply, compose, inverse, rotation, toOrigin, type Mobius } from '../mobius'
import { intersect, type Curve } from '../substrate'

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
export function geodesic(a: Point, b: Point): Curve | null {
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
  const found = intersect({ kind: 'line', p: [0, 0], d: [1, 0] }, l)
  if (found === 'same') return 'same'
  const inside = found.filter(z => abs2(z) < 1 - 1e-12)
  if (!inside.length) return null
  return apply(back, inside[0])
}

export const measures: Measures = { distance, offLine, along, angle, area, meet }
