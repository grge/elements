/**
 * The substrate: the canvas's own geometry, under every plane (docs/map.md, *Klein's two families, and
 * the canvas*). Its curves are generalised circles: straight lines (and their halves, rays) and circles.
 * Every plane elements plans in has a model whose lines and circles are such curves, so the planner
 * works with these once, for all of them: where two meet, how far a point is from one, where a point
 * sits along one. The measures here are the canvas's, for drawing (how close two points look, how
 * nearly a figure is special); what a word means is measured by a plane (planes/plane.ts, `Measures`).
 *
 * Möbius maps between models come with the second model (roadmap, phase 2).
 */

import type { Point } from './plane'

/** A line, or with `ray` the half of it from p in the direction d; or a circle. */
export type Curve = { kind: 'line'; p: Point; d: Point; ray?: boolean } | { kind: 'circle'; c: Point; r: number }

/**
 * A piece of a curve between two of its points: a plane's finite line (a straight segment in the
 * Euclidean plane, a circular arc in the disk). On a circle it runs anticlockwise from `from` to `to`
 * unless `clockwise`.
 */
export interface Arc { curve: Curve; from: Point; to: Point; clockwise?: boolean }

/** The direction an arc sets out in from its start: along a straight one, along the tangent of a circular one. */
export function startDirection(arc: Arc): Point {
  if (arc.curve.kind === 'line') return [arc.to[0] - arc.from[0], arc.to[1] - arc.from[1]]
  const { c } = arc.curve, r: Point = [arc.from[0] - c[0], arc.from[1] - c[1]]
  return arc.clockwise ? [r[1], -r[0]] : [-r[1], r[0]]
}

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1]
const cross = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0]

/** How far apart two points are on the canvas. */
export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Where two curves meet: no point, one, two, or 'same' when they are one curve. */
export function intersect(u: Curve, v: Curve): Point[] | 'same' {
  if (u.kind === 'circle' && v.kind === 'line') return intersect(v, u)
  if (u.kind === 'line' && v.kind === 'line') {
    const den = cross(u.d, v.d)
    if (Math.abs(den) < 1e-12 * Math.hypot(...u.d) * Math.hypot(...v.d)) {
      return Math.abs(cross(sub(v.p, u.p), u.d)) < 1e-9 * Math.hypot(...u.d) ? 'same' : []
    }
    const t = cross(sub(v.p, u.p), v.d) / den
    return [[u.p[0] + t * u.d[0], u.p[1] + t * u.d[1]]]
  }
  if (u.kind === 'line' && v.kind === 'circle') {
    const f = sub(u.p, v.c)
    const a = dot(u.d, u.d), b = 2 * dot(f, u.d), c = dot(f, f) - v.r * v.r
    const disc = b * b - 4 * a * c
    if (disc < -1e-12 * a * v.r * v.r) return []
    const s = Math.sqrt(Math.max(0, disc))
    return [(-b - s) / (2 * a), (-b + s) / (2 * a)].map(t => [u.p[0] + t * u.d[0], u.p[1] + t * u.d[1]] as Point)
  }
  const [c1, c2] = [u as Extract<Curve, { kind: 'circle' }>, v as Extract<Curve, { kind: 'circle' }>]
  const d = distance(c1.c, c2.c)
  if (d < 1e-12) return Math.abs(c1.r - c2.r) < 1e-12 ? 'same' : []
  if (d > c1.r + c2.r + 1e-12 || d < Math.abs(c1.r - c2.r) - 1e-12) return []
  const a = (c1.r * c1.r - c2.r * c2.r + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, c1.r * c1.r - a * a))
  const e = sub(c2.c, c1.c), m: Point = [c1.c[0] + a * e[0] / d, c1.c[1] + a * e[1] / d]
  return [[m[0] - h * e[1] / d, m[1] + h * e[0] / d], [m[0] + h * e[1] / d, m[1] - h * e[0] / d]]
}

/** How far a point is from a curve (from a ray's start, behind it). */
export function offCurve(p: Point, curve: Curve): number {
  if (curve.kind === 'circle') return Math.abs(distance(p, curve.c) - curve.r)
  if (curve.ray && dot(sub(p, curve.p), curve.d) < 0) return distance(p, curve.p)
  return Math.abs(cross(sub(p, curve.p), curve.d)) / Math.hypot(...curve.d)
}

/** Is c on the curve's half, if it is a ray? */
export function onRay(c: Point, curve: Curve, tol: number): boolean {
  return curve.kind !== 'line' || !curve.ray || dot(sub(c, curve.p), curve.d) >= -tol * Math.hypot(...curve.d)
}

/** The point at parameter t along a curve: p + t·d on a line, the angle t round a circle. */
export function pointAt(curve: Curve, t: number): Point {
  return curve.kind === 'line' ? [curve.p[0] + t * curve.d[0], curve.p[1] + t * curve.d[1]]
    : [curve.c[0] + curve.r * Math.cos(t), curve.c[1] + curve.r * Math.sin(t)]
}

/** The parameter of a point's place along a curve (its foot, on a line): `pointAt`'s inverse. */
export function paramOf(curve: Curve, q: Point): number {
  return curve.kind === 'line' ? dot(sub(q, curve.p), curve.d) / dot(curve.d, curve.d)
    : Math.atan2(q[1] - curve.c[1], q[0] - curve.c[0])
}

/** The circle through three points: its centre and radius; null if they are on one line (or two are one). */
export function circumcircle(a: Point, b: Point, c: Point): { c: Point; r: number } | null {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]))
  const scale = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - a[0], c[1] - a[1]), 1e-12)
  if (Math.abs(d) < 1e-9 * scale * scale) return null
  const sq = (p: Point) => p[0] * p[0] + p[1] * p[1]
  const ux = (sq(a) * (b[1] - c[1]) + sq(b) * (c[1] - a[1]) + sq(c) * (a[1] - b[1])) / d
  const uy = (sq(a) * (c[0] - b[0]) + sq(b) * (a[0] - c[0]) + sq(c) * (b[0] - a[0])) / d
  return { c: [ux, uy], r: Math.hypot(a[0] - ux, a[1] - uy) }
}

/** How far p is from the finite straight line a-b on the canvas. */
export function toSegment(p: Point, a: Point, b: Point): number {
  const ab = sub(b, a), L = dot(ab, ab)
  const t = L > 0 ? Math.max(0, Math.min(1, dot(sub(p, a), ab) / L)) : 0
  return distance(p, [a[0] + t * ab[0], a[1] + t * ab[1]])
}

/** How far p is from the straight line through a and b on the canvas (from a, if they are one point). */
export function toLine(p: Point, a: Point, b: Point): number {
  const L = distance(a, b)
  return L > 0 ? Math.abs(cross(sub(b, a), sub(p, a))) / L : distance(p, a)
}

/** The angle between the straight lines a-b and c-d on the canvas, 0 to π/2. */
export function angleBetween(a: Point, b: Point, c: Point, d: Point): number {
  const u = sub(b, a), v = sub(d, c)
  return Math.atan2(Math.abs(cross(u, v)), Math.abs(dot(u, v)))
}
