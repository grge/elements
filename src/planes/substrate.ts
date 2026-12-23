/**
 * The substrate: the canvas's own geometry, under every plane (docs/map.md, *Klein's two families, and
 * the canvas*). Its curves are generalised circles: straight lines (and their halves, rays) and circles.
 * Every plane elements plans in has a model whose lines and circles are such curves, so the planner
 * works with these once, for all of them (and with one kind more, a conic, given by its places): where two meet, how far a point is from one, where a point
 * sits along one. The measures here are the canvas's, for drawing (how close two points look, how
 * nearly a figure is special); what a word means is measured by a plane (planes/plane.ts, `Measures`).
 *
 * Möbius maps between models are in mobius.ts.
 */

import type { Point } from './plane'

/**
 * A line, or with `ray` the half of it from p in the direction d; or a circle, or with `arc` the part
 * of it from the angle `from` turning by `sweep` (anticlockwise when positive).
 *
 * A point's place along a curve is a parameter: p + t·d on a line; on a whole circle its angle; on an
 * arc, how far round from its start, 0 to |sweep|.
 */
export type Circline =
  | { kind: 'line'; p: Point; d: Point; ray?: boolean }
  | { kind: 'circle'; c: Point; r: number; arc?: { from: number; sweep: number } }

/**
 * A closed curve of any shape (a conic, conics.ts): where it is at a parameter from 0 to 2π, which is no
 * number where it has left the canvas, and which side of it a point is on, by the sign.
 */
export interface Path { kind: 'path'; at(t: number): Point; side(p: Point): number }

/** What a locus is, or a figure draws. */
export type Curve = Circline | Path

const TAU = 2 * Math.PI
/** How far round an arc a direction from its centre lies, in the arc's own sense, 0 to 2π. */
function roundFrom(arc: { from: number; sweep: number }, theta: number): number {
  const t = arc.sweep >= 0 ? theta - arc.from : arc.from - theta
  return ((t % TAU) + TAU) % TAU
}

/**
 * A piece of a curve between two of its points: a plane's finite line (a straight segment in the
 * Euclidean plane, a circular arc in the disk). On a circle it runs anticlockwise from `from` to `to`
 * unless `clockwise`.
 */
export interface Arc { curve: Circline; from: Point; to: Point; clockwise?: boolean }

/** The direction an arc sets out in from its start: along a straight one, along the tangent of a circular one. */
export function startDirection(arc: Arc): Point {
  if (arc.curve.kind === 'line') return [arc.to[0] - arc.from[0], arc.to[1] - arc.from[1]]
  const { c } = arc.curve, r: Point = [arc.from[0] - c[0], arc.from[1] - c[1]]
  return arc.clockwise ? [r[1], -r[0]] : [-r[1], r[0]]
}

/** The place that stands for the point at infinity, where that is one (planes/plane.ts, `Domain.infinity`), and whether a place does. */
export const INFINITY: Point = [1e14, 0]
export const atInfinity = (p: Point): boolean => Math.abs(p[0]) > 1e6 || Math.abs(p[1]) > 1e6

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1]
const cross = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0]

/** How far apart two points are on the canvas. */
export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Where two curves meet: no point, one, two, or 'same' when they are one curve. */
export function intersect(u: Curve, v: Curve): Point[] | 'same' {
  if (u.kind === 'path') return along(u, v)
  if (v.kind === 'path') return along(v, u)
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

/** Which side of a curve a point is on, by the sign; 0 on it. */
function side(p: Point, curve: Curve): number {
  return curve.kind === 'path' ? curve.side(p) : curve.kind === 'line' ? cross(sub(p, curve.p), curve.d) / Math.hypot(...curve.d) : distance(p, curve.c) - curve.r
}

/** How many places along a path are tried for where it changes side, or is nearest a point. */
const TRIED = 120

/** Where a path crosses a curve: between two of its places on different sides of it, halved down to one. */
function along(path: Path, curve: Curve): Point[] {
  const out: Point[] = [], s = (t: number) => side(path.at(t), curve)
  // From a place no curve is likely to cross at, and back to the same one: a crossing there would be lost.
  const from = 0.0123, first = s(from)
  let t0 = from, s0 = first
  for (let i = 1; i <= TRIED; i++) {
    const t1 = from + TAU * i / TRIED, s1 = i < TRIED ? s(t1) : first
    if (s0 === 0 || s0 * s1 < 0) {
      let [lo, hi, below] = [t0, t1, s0]
      for (let k = 0; k < 52 && s0 !== 0; k++) { const mid = (lo + hi) / 2, m = s(mid); if (below * m > 0) { lo = mid; below = m } else hi = mid }
      const p = path.at(lo), q = path.at(s0 === 0 ? lo : hi)
      // Not where it leaves the canvas and comes in again on the other side.
      if (distance(p, q) < 1e-6 * Math.max(1, Math.hypot(...p))) out.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])
    }
    [t0, s0] = [t1, s1]
  }
  return out
}

/** The parameter of a path's place nearest a point. */
function nearest(path: Path, p: Point): number {
  const off = (t: number) => { const d = distance(path.at(t), p); return Number.isNaN(d) ? Infinity : d }
  let best = 0, least = Infinity
  for (let i = 0; i < TRIED; i++) { const t = TAU * i / TRIED, d = off(t); if (d < least) { least = d; best = t } }
  for (let step = TAU / TRIED; step > 1e-13; step /= 2) for (const t of [best - step, best + step]) { const d = off(t); if (d < least) { least = d; best = t } }
  return ((best % TAU) + TAU) % TAU
}

/** How far a point is from a curve (from a ray's start, behind it; from an arc's nearer end, beyond it). */
export function offCurve(p: Point, curve: Curve): number {
  if (curve.kind === 'path') return distance(p, curve.at(nearest(curve, p)))
  if (curve.kind === 'circle') {
    if (curve.arc && roundFrom(curve.arc, Math.atan2(p[1] - curve.c[1], p[0] - curve.c[0])) > Math.abs(curve.arc.sweep)) {
      return Math.min(distance(p, pointAt(curve, 0)), distance(p, pointAt(curve, Math.abs(curve.arc.sweep))))
    }
    return Math.abs(distance(p, curve.c) - curve.r)
  }
  if (curve.ray && dot(sub(p, curve.p), curve.d) < 0) return distance(p, curve.p)
  return Math.abs(cross(sub(p, curve.p), curve.d)) / Math.hypot(...curve.d)
}

/** Is c on the curve's half, if it is a ray, or on its arc, if it is an arc? (A point of the whole curve, by its direction.) */
export function onRay(c: Point, curve: Curve, tol: number): boolean {
  if (curve.kind === 'path') return true
  if (curve.kind === 'circle') {
    if (!curve.arc) return true
    const t = roundFrom(curve.arc, Math.atan2(c[1] - curve.c[1], c[0] - curve.c[0]))
    const slack = tol / Math.max(curve.r, 1e-12)
    return t <= Math.abs(curve.arc.sweep) + slack || t >= TAU - slack
  }
  return !curve.ray || dot(sub(c, curve.p), curve.d) >= -tol * Math.hypot(...curve.d)
}

/** The point at parameter t along a curve: p + t·d on a line, the angle t round a circle, t round from an arc's start. */
export function pointAt(curve: Curve, t: number): Point {
  if (curve.kind === 'path') return curve.at(t)
  if (curve.kind === 'line') return [curve.p[0] + t * curve.d[0], curve.p[1] + t * curve.d[1]]
  const theta = curve.arc ? curve.arc.from + Math.sign(curve.arc.sweep || 1) * t : t
  return [curve.c[0] + curve.r * Math.cos(theta), curve.c[1] + curve.r * Math.sin(theta)]
}

/** The parameter of a point's place along a curve (its foot, on a line): `pointAt`'s inverse. */
export function paramOf(curve: Curve, q: Point): number {
  if (curve.kind === 'path') return nearest(curve, q)
  if (curve.kind === 'line') return dot(sub(q, curve.p), curve.d) / dot(curve.d, curve.d)
  const theta = Math.atan2(q[1] - curve.c[1], q[0] - curve.c[0])
  return curve.arc ? roundFrom(curve.arc, theta) : theta
}

/**
 * A curve within a rim (a circle about the origin: the disk's), and the parameters it runs between
 * there: a line's chord, a circle's arc inside, a ray's or an arc's part from its start to where it
 * first leaves. A whole circle inside is itself, unbounded (`bounds` null); a curve outside, none. A path
 * says itself where it is not in the plane.
 */
export function clipToRim<C extends Curve>(curve: C, rim: number): { curve: C; bounds: [number, number] | null } | null {
  if (curve.kind === 'path') return { curve, bounds: null }
  const rimCircle: Curve = { kind: 'circle', c: [0, 0], r: rim }
  const inside = (p: Point) => Math.hypot(p[0], p[1]) < rim
  if (curve.kind === 'line') {
    const met = intersect(curve, rimCircle)
    if (met === 'same' || met.length < 2) return null
    let [lo, hi] = met.map(p => paramOf(curve, p)).sort((x, y) => x - y)
    if (curve.ray) { lo = Math.max(lo, 0); if (hi <= lo) return null }
    return { curve, bounds: [lo, hi] }
  }
  const whole: Curve = { kind: 'circle', c: curve.c, r: curve.r }
  const met = intersect(whole, rimCircle)
  if (met === 'same') return null
  if (met.length < 2 || distance(met[0], met[1]) < 1e-12) {
    // Wholly inside or wholly outside (or touching): one of its points says which.
    if (!inside(pointAt(whole, 0)) && !inside(pointAt(whole, Math.PI))) return null
    return { curve, bounds: curve.arc ? [0, Math.abs(curve.arc.sweep)] : null }
  }
  const [ta, tb] = met.map(p => Math.atan2(p[1] - curve.c[1], p[0] - curve.c[0]))
  if (!curve.arc) {
    // The part inside: from one crossing to the other, the way that passes inside.
    const sweep = ((tb - ta) % TAU + TAU) % TAU
    const arc = inside(pointAt(whole, ta + sweep / 2)) ? { from: ta, sweep } : { from: tb, sweep: TAU - sweep }
    return { curve: { ...curve, arc }, bounds: [0, arc.sweep] }
  }
  // An arc from a point inside: up to where it first crosses the rim.
  const exit = Math.min(...[ta, tb].map(t => roundFrom(curve.arc!, t)), Math.abs(curve.arc.sweep))
  return exit > 0 ? { curve, bounds: [0, exit] } : null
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

/** Is a point within a rim (a circle about the origin)? */
export const insideRim = (p: Point, rim: number) => Math.hypot(p[0], p[1]) < rim

/** A point outside a rim brought just within it, along its radius. */
export function pullInside(p: Point, rim: number, margin = 1e-3): Point {
  const k = (rim * (1 - margin)) / Math.hypot(p[0], p[1])
  return [p[0] * k, p[1] * k]
}
