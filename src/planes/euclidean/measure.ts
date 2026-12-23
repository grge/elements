/**
 * The Euclidean plane's measures (planes/plane.ts, `Measures`), as formulas on coordinates: distances,
 * lines, circles, angles, spreads, turns and areas. The word table (figure/words.ts) writes each word's
 * meaning over them; for example:
 *
 *   eq-angle a b c d e f       angle a-b-c (vertex b, unsigned, 0 to π) equals angle d-e-f
 *   eq-spread a b c d e f g h  the spread between lines a-b and c-d equals that between e-f and g-h
 *   supplementary a b c d e f           angles a-b-c and d-e-f together make a straight angle
 *   eq-area a b c d e f        triangle a-b-c has the area of triangle d-e-f (unsigned)
 *   eq-turn a b c d e f g h    the turn from line a-b to line c-d equals that from e-f to g-h
 *   concyclic a b c d             a, b, c and d lie on one circle
 *
 * The spread between two lines is Wildberger's: the squared cross product of their directions over
 * the product of their squared lengths, in effect sin² of the angle between them. It does not tell an
 * angle from its supplement, and needs no square root or trigonometry.
 */

import type { Measures, Point } from '../plane'
import { circumcircle } from '../substrate'
export type { Point }

export function angle(a: Point, b: Point, c: Point): number {
  const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]]
  return Math.atan2(Math.abs(u[0] * v[1] - u[1] * v[0]), u[0] * v[0] + u[1] * v[1])
}

export function spread(a: Point, b: Point, c: Point, d: Point): number {
  const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]]
  const cross = u[0] * v[1] - u[1] * v[0]
  const q = (u[0] * u[0] + u[1] * u[1]) * (v[0] * v[0] + v[1] * v[1])
  return q === 0 ? NaN : (cross * cross) / q
}

/**
 * The turn from line a-b to line c-d: how far a-b turns, anticlockwise (y up), to lie along c-d, in
 * [0, π). Lines, not rays: a half turn brings a line back to itself. NaN for a pair of equal points.
 */
export function turn(a: Point, b: Point, c: Point, d: Point): number {
  const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]]
  if (Math.hypot(u[0], u[1]) < 1e-12 || Math.hypot(v[0], v[1]) < 1e-12) return NaN
  const t = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])
  const m = ((t % Math.PI) + Math.PI) % Math.PI
  return m >= Math.PI - 1e-15 ? 0 : m
}

/** How far apart two turns are, round the half turn: 0 when equal. */
export function turnGap(s: number, t: number): number {
  const d = Math.abs(s - t) % Math.PI
  return Math.min(d, Math.PI - d)
}

/** The circle through three points: the substrate's (a generalised circle through three points). */
export { circumcircle }

/** The signed area of triangle a-b-c: positive when a, b, c turn anticlockwise (y up). */
export function area(a: Point, b: Point, c: Point): number {
  return ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2
}

const distance = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1])

/** How far p is from the line through a and b, signed by its side: positive to the left of a→b (y up). */
export function offLine(p: Point, a: Point, b: Point): number {
  return ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / distance(a, b)
}

/** Where the foot of p falls on a-b, as a share of a-b: 0 at a, 1 at b. */
export function along(p: Point, a: Point, b: Point): number {
  const ab = distance(a, b)
  return ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (ab * ab)
}

/**
 * How far points are from lying on one circle: the farthest one's distance from the circle through the
 * first three different points that make one. Null when there is nothing to measure (fewer than three
 * different points); infinite when the different points are all on one line (on no circle).
 */
export function offCircle(ps: readonly Point[]): number | null {
  const distinct: Point[] = []
  for (const p of ps) if (!distinct.some(q => distance(p, q) < 1e-12)) distinct.push(p)
  if (distinct.length < 3) return null
  for (let i = 0; i < distinct.length; i++) for (let j = i + 1; j < distinct.length; j++) for (let k = j + 1; k < distinct.length; k++) {
    const circle = circumcircle(distinct[i], distinct[j], distinct[k])
    if (!circle) continue
    return Math.max(0, ...distinct.map(p => Math.abs(distance(p, circle.c) - circle.r)))
  }
  return Infinity
}

/** The sine of the angle between lines a-b and c-d: 0 when they are parallel. */
export function crossing(a: Point, b: Point, c: Point, d: Point): number {
  const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - c[0], d[1] - c[1]]
  return Math.abs(u[0] * v[1] - u[1] * v[0]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]))
}

/** The plane's points as they are, homogeneous: its lines are lines. */
const projective = (p: Point): [number, number, number] => [p[0], p[1], 1]
/** And back: none where parallels meet. */
const placed = ([x, y, z]: [number, number, number]): Point[] => Math.abs(z) < 1e-9 * Math.hypot(x, y, z) ? [] : [[x / z, y / z]]

/** The circle through three points, null when they are on a line (or two are one). */
const cycle = (a: Point, b: Point, c: Point) => circumcircle(a, b, c)

/** The inverse of p in the circle through a, b and c: on the ray from its centre, at radius² over the distance. */
function invert(p: Point, a: Point, b: Point, c: Point): Point | null {
  const k = circumcircle(a, b, c)
  if (!k) return null
  const dx = p[0] - k.c[0], dy = p[1] - k.c[1], d2 = dx * dx + dy * dy
  if (d2 < 1e-24) return null
  return [k.c[0] + k.r * k.r * dx / d2, k.c[1] + k.r * k.r * dy / d2]
}

/** The Euclidean plane's measures. */
export const measures: Measures = { distance, length: distance, offLine, along, offCircle, angle, area, crossing, turn, turnGap, spread, projective, placed, cycle, invert }
