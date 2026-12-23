/**
 * The Euclidean plane's ruler and compass (planes/plane.ts, `Tools`): each locus the planner can ask
 * for, as curves of the substrate, given the points it depends on. The plane gives every kind but the
 * affine plane's own (`slid`, `halfway`), whose curves are here too, since it shares this picture.
 */

import { circlesOf } from '../circles'
import type { Locus, Point, Tools } from '../plane'
import type { Circline } from '../substrate'
import { angle as angleAt, area as areaOf, circumcircle, turn as turnOf } from './measure'

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** A locus as curves (two rays for an angle, one curve otherwise); empty if degenerate. */
function curvesOf(locus: Locus, at: ReadonlyMap<string, Point>): Circline[] {
  const g = (q: string) => at.get(q)!
  if (locus.kind === 'angle') {
    const v = g(locus.vertex), y = g(locus.from)
    const [a, b, c] = locus.angle.map(g)
    if (dist(v, y) < 1e-12 || dist(a, b) < 1e-12 || dist(c, b) < 1e-12) return []
    const theta = locus.supplement ? Math.PI - angleAt(a, b, c) : angleAt(a, b, c)
    const d = sub(y, v)
    const rot = (t: number): Point => [d[0] * Math.cos(t) - d[1] * Math.sin(t), d[0] * Math.sin(t) + d[1] * Math.cos(t)]
    return [{ kind: 'line', p: v, d: rot(theta), ray: true }, { kind: 'line', p: v, d: rot(-theta), ray: true }]
  }
  if (locus.kind === 'area') {
    const [u, v] = locus.base.map(g), [a, b, c] = locus.area.map(g)
    const d = sub(v, u), len = Math.hypot(...d)
    if (len < 1e-12) return []
    const h = 2 * Math.abs(areaOf(a, b, c)) / len
    const n: Point = [-d[1] / len * h, d[0] / len * h]
    return h === 0 ? [{ kind: 'line', p: u, d }]
      : [{ kind: 'line', p: [u[0] + n[0], u[1] + n[1]], d }, { kind: 'line', p: [u[0] - n[0], u[1] - n[1]], d }]
  }
  if (locus.kind === 'slid' || locus.kind === 'scaled') {
    const c = g(locus.from), [a, b] = locus.by.map(g)
    const [over, under] = locus.kind === 'scaled' ? locus.times.map(([x, y]) => dist(g(x), g(y))) : [1, 1]
    const d: Point = under < 1e-12 ? [0, 0] : [(b[0] - a[0]) * over / under, (b[1] - a[1]) * over / under]
    if (Math.hypot(...d) < 1e-12) return []
    const across: Point = [-d[1], d[0]]
    return [{ kind: 'line', p: [c[0] + d[0], c[1] + d[1]], d: across }, { kind: 'line', p: [c[0] - d[0], c[1] - d[1]], d: across }]
  }
  if (locus.kind === 'angle-bisector') {
    const v = g(locus.vertex), [a, b] = locus.arms.map(g)
    if (dist(a, v) < 1e-12 || dist(b, v) < 1e-12) return []
    const ua = sub(a, v), ub = sub(b, v)
    const na = Math.hypot(...ua), nb = Math.hypot(...ub)
    const u: Point = [ua[0] / na, ua[1] / na], w: Point = [ub[0] / nb, ub[1] / nb]
    let d: Point = locus.outer ? [u[0] - w[0], u[1] - w[1]] : [u[0] + w[0], u[1] + w[1]]
    if (Math.hypot(...d) < 1e-9) {
      if (locus.outer) return []        // the arms point the same way: no outer bisector
      d = [-u[1], u[0]]                 // a straight angle: the bisector is the perpendicular
    }
    return [{ kind: 'line', p: v, d }]
  }
  const c = curveOf(locus, at)
  return c ? [c] : []
}

function curveOf(locus: Locus, at: ReadonlyMap<string, Point>): Circline | null {
  const g = (q: string) => at.get(q)!
  switch (locus.kind) {
    case 'angle': case 'angle-bisector': case 'area': case 'slid': case 'scaled': return curvesOf(locus, at)[0] ?? null
    case 'line': {
      const [a, b] = locus.through.map(g)
      return dist(a, b) < 1e-12 ? null : { kind: 'line', p: a, d: sub(b, a) }
    }
    case 'parallel': {
      const [a, b] = locus.to.map(g)
      return dist(a, b) < 1e-12 ? null : { kind: 'line', p: g(locus.through), d: sub(b, a) }
    }
    // The same line in the picture; the affine plane asks only where it meets the line `of`.
    case 'bisector': case 'halfway': {
      const [a, b] = locus.of.map(g)
      if (dist(a, b) < 1e-12) return null
      const d = sub(b, a)
      return { kind: 'line', p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d: [-d[1], d[0]] }
    }
    case 'circle': {
      const r = dist(g(locus.radius[0]), g(locus.radius[1]))
      return r < 1e-12 ? null : { kind: 'circle', c: g(locus.center), r }
    }
    case 'thales': {
      const [a, b] = locus.ends.map(g)
      const r = dist(a, b) / 2
      return r < 1e-12 ? null : { kind: 'circle', c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r }
    }
    case 'perpendicular': {
      const v = g(locus.at), d = sub(g(locus.to), v)
      return Math.hypot(...d) < 1e-12 ? null : { kind: 'line', p: v, d: [-d[1], d[0]] }
    }
    case 'proportional': {
      const len = ([x, y]: [string, string]) => dist(g(x), g(y))
      const over = len(locus.over)
      if (over < 1e-12) return null
      const r = len(locus.times[0]) * len(locus.times[1]) / over
      return r < 1e-12 ? null : { kind: 'circle', c: g(locus.center), r }
    }
    case 'apollonius': {
      const len = ([x, y]: [string, string]) => dist(g(x), g(y))
      const [u, v] = [g(locus.from), g(locus.to)]
      const den = len(locus.ratio[1]), duv = dist(u, v)
      if (den < 1e-12 || duv < 1e-12) return null
      const k = len(locus.ratio[0]) / den
      if (Math.abs(k - 1) < 1e-9) { const d = sub(v, u); return { kind: 'line', p: [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], d: [-d[1], d[0]] } }
      // |pu| = k|pv|: centre (u - k²v)/(1 - k²), radius k|uv|/|1 - k²|.
      const k2 = k * k
      return { kind: 'circle', c: [(u[0] - k2 * v[0]) / (1 - k2), (u[1] - k2 * v[1]) / (1 - k2)], r: k * duv / Math.abs(1 - k2) }
    }
    case 'quadrance': {
      // Σ s·|x - t|² = K. With S = Σ s nonzero: S|x - c|² = K - Σ s|t|² + S|c|², c = Σ s·t / S.
      // With S zero: -2 x·w + Σ s|t|² = K, w = Σ s·t: a line perpendicular to w.
      const q = ([x, y]: [string, string]) => dist(g(x), g(y)) ** 2
      const K = locus.plus.reduce((a, seg) => a + q(seg), 0) - locus.minus.reduce((a, seg) => a + q(seg), 0)
      let S = 0, w: [number, number] = [0, 0], T = 0
      for (const { to, sign } of locus.terms) {
        const t = g(to)
        S += sign; w = [w[0] + sign * t[0], w[1] + sign * t[1]]; T += sign * (t[0] ** 2 + t[1] ** 2)
      }
      if (S !== 0) {
        const c: [number, number] = [w[0] / S, w[1] / S]
        const r2 = (K - T) / S + c[0] ** 2 + c[1] ** 2
        return r2 < 1e-12 ? null : { kind: 'circle', c, r: Math.sqrt(r2) }
      }
      const wn = Math.hypot(...w)
      if (wn < 1e-12) return null
      // x·w = (T - K) / 2: the point along w at that height, and the line across it.
      const h = (T - K) / 2 / (wn * wn)
      return { kind: 'line', p: [w[0] * h, w[1] * h], d: [-w[1], w[0]] }
    }
    case 'drop': return null   // no plane with a Thales circle needs it
    case 'through': {
      const [a, b, c] = locus.points.map(g)
      const found = circumcircle(a, b, c)
      return found ? { kind: 'circle', c: found.c, r: found.r } : null
    }
    case 'turned': {
      const [a, b] = locus.base.map(g), [e, f, h, k] = locus.turn.map(g)
      const t = turnOf(e, f, h, k), d = sub(b, a)
      if (Number.isNaN(t) || Math.hypot(...d) < 1e-12) return null
      const r = locus.sign * t
      return { kind: 'line', p: g(locus.through), d: [d[0] * Math.cos(r) - d[1] * Math.sin(r), d[0] * Math.sin(r) + d[1] * Math.cos(r)] }
    }
    case 'seen': {
      // The chord u-v seen at turn t: the centre is on its perpendicular bisector, at cot t times half
      // the chord from its midpoint, on the side that gives the turn (tried, not derived: one of two).
      const [u, v] = locus.ends.map(g), [e, f, h, k] = locus.turn.map(g)
      const t = turnOf(e, f, h, k), d = sub(v, u), L = Math.hypot(...d)
      if (Number.isNaN(t) || L < 1e-12) return null
      if (t < 1e-9 || Math.PI - t < 1e-9) return { kind: 'line', p: u, d }   // no turn: the chord's own line
      const mid: Point = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], n: Point = [-d[1] / L, d[0] / L]
      const off = (L / 2) / Math.tan(t)
      // The turn is the same from every point of the circle but the chord's ends: tried at the point
      // across the centre from the chord's midpoint.
      for (const sd of [1, -1]) {
        const c: Point = [mid[0] + sd * off * n[0], mid[1] + sd * off * n[1]]
        const r = dist(c, u), away = sub(c, mid), al = Math.hypot(...away)
        const far: Point = al > 1e-9 * r ? [c[0] + r * away[0] / al, c[1] + r * away[1] / al] : [c[0] + r * n[0], c[1] + r * n[1]]
        if (Math.abs(turnOf(far, u, far, v) - t) < 1e-6) return { kind: 'circle', c, r }
      }
      return null
    }
    // Its lines do not close up, and its rays have no ends; and what a cross-ratio gives is every plane's (conics.ts).
    case 'quarter': case 'limiting': case 'horocycle': case 'cross-ratio': case 'through-five': return null
    case 'touching': case 'across': return circlesOf(locus, at)?.[0] ?? null
  }
}

const KINDS: Locus['kind'][] = ['line', 'circle', 'bisector', 'angle', 'angle-bisector', 'parallel', 'area', 'thales',
  'perpendicular', 'through', 'proportional', 'apollonius', 'quadrance', 'turned', 'seen', 'touching', 'across']

export const tools: Tools = { gives: new Set(KINDS), curvesOf }
