/**
 * The sphere's measures (planes/plane.ts, `Measures`), of radius one, taken in space (space.ts). Its
 * lines are its great circles. Two opposite points are different, but every line through one passes
 * through the other, so they define none: what is measured from a line through them, or an angle with an
 * arm from a point to its opposite, has no value (`offLine` is NaN; figure/words.ts asks `opposite`).
 *
 * Its circles are its plane sections, and its lines are circles too, those of a quarter turn's radius:
 * four points on a line are on a circle here. Inversion in a circle is a map of the whole sphere.
 */

import type { Measures, Point } from '../plane'
import { add, cross, dot, len, lineless, sub, times, unit, up, down, type V } from './space'
import { circumcircle } from '../substrate'

/** The length of the way from a to b, the short way: from none to a half turn. */
const arc = (a: V, b: V) => Math.atan2(len(cross(a, b)), dot(a, b))
export const distance = (a: Point, b: Point) => arc(up(a), up(b))
const opposite = (a: Point, b: Point) => arc(up(a), times(up(b), -1))
const quarter = (a: Point, b: Point) => Math.abs(Math.asin(Math.max(-1, Math.min(1, dot(up(a), up(b))))))

/** How far p is from the line through a and b, signed by its side; NaN when they define none. */
export function offLine(p: Point, a: Point, b: Point): number {
  const [u, v] = [up(a), up(b)]
  return lineless(u, v) ? NaN : Math.asin(Math.max(-1, Math.min(1, dot(unit(cross(u, v)), up(p)))))
}

/** Where the foot of p falls on the way round from a, as a share of a-b: 0 at a, 1 at b, and less than none on the far side of a. */
export function along(p: Point, a: Point, b: Point): number {
  const [u, v] = [up(a), up(b)], n = unit(cross(u, v)), w = cross(n, u), q = up(p)
  return Math.atan2(dot(q, w), dot(q, u)) / arc(u, v)
}

/** The direction at v towards a, along the line from v: a unit vector at right angles to v. */
export const towards = (v: V, a: V): V => unit(sub(a, times(v, dot(a, v))))

export function angle(a: Point, b: Point, c: Point): number {
  const v = up(b)
  return arc(towards(v, up(a)), towards(v, up(c)))
}

/** The signed area of a triangle: its excess, what its angles come to beyond a straight angle. */
export function area(a: Point, b: Point, c: Point): number {
  const [u, v, w] = [a, b, c].map(up)
  return 2 * Math.atan2(dot(u, cross(v, w)), 1 + dot(u, v) + dot(v, w) + dot(w, u))
}

/** Where lines a-b and c-d meet: one of the two points, opposite each other, they always meet in, or 'same'. */
function meet(a: Point, b: Point, c: Point, d: Point): Point | 'same' {
  const [p, q, r, s] = [a, b, c, d].map(up)
  if (lineless(p, q) || lineless(r, s)) return a
  const x = cross(unit(cross(p, q)), unit(cross(r, s)))
  if (len(x) < 1e-7) return 'same'
  const m = unit(x)
  return down(m[2] < 0 ? m : times(m, -1))
}

/** The plane through three points of the sphere: its unit normal and its distance from the middle. */
export function planeThrough(a: V, b: V, c: V): [V, number] | null {
  const n = cross(sub(b, a), sub(c, a))
  if (len(n) < 1e-12) return null
  const m = unit(n)
  return [m, dot(m, a)]
}

const distinct = (ps: readonly Point[]): V[] => {
  const out: V[] = []
  for (const p of ps.map(up)) if (!out.some(q => len(sub(p, q)) < 1e-12)) out.push(p)
  return out
}

/** How far points are from one circle of the sphere, a line counted as one: from the plane through three of them. */
function offCircle(ps: readonly Point[]): number | null {
  const d = distinct(ps)
  if (d.length < 3) return null
  const plane = planeThrough(d[0], d[1], d[2])
  return plane ? Math.max(...d.map(p => Math.abs(dot(plane[0], p) - plane[1]))) : null
}

/** The circle through a, b and c on the canvas, which keeps angles. */
const cycle = (a: Point, b: Point, c: Point) => distinct([a, b, c]).length < 3 ? null : circumcircle(a, b, c)

/** The inverse of p in the circle through a, b and c: where the line of space from p through the tip of the cone on that circle meets the sphere again. */
function invert(p: Point, a: Point, b: Point, c: Point): Point | null {
  if (distinct([a, b, c]).length < 3) return null
  const plane = planeThrough(up(a), up(b), up(c))
  if (!plane) return null
  const [n, h] = plane, q = up(p), k = 2 * (dot(n, q) - h) / (1 - h * h), t = 1 - k * h
  return down(unit(times(add(q, times(n, -k)), 1 / t)))
}

export const measures: Measures = {
  size: 1, distance, length: distance, opposite, quarter, offLine, along, angle, area, meet, offCircle, cycle, invert,
  // From the middle of the sphere, a line is a plane: opposite points are one direction there.
  projective: up,
  placed: v => { const p = unit(v); return [down(p), down(times(p, -1))] },
}
