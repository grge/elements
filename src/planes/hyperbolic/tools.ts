/**
 * The hyperbolic plane's ruler and compass in the Poincaré disk (planes/plane.ts, `Tools`). Each locus
 * is found where it is simplest, with the point it hangs on moved to the centre by a motion of the disk
 * (there its lines are diameters), and carried back by the inverse motion, which keeps generalised
 * circles generalised circles. The planner keeps them inside the rim (`Domain.rim`).
 *
 * The disk gives no parallel ruler (through a point there are many lines not meeting a line), no
 * Thales circle (the angle in a semicircle is less than right), and no area, ratio or turn
 * loci: those words have no meaning here, or no construction yet. It has two of its own: the ray to the end of
 * another, and the circle about that end. Its circle tools are every plane's
 * (circles.ts), for its circles are the canvas's.
 */

import { circlesOf } from '../circles'
import type { Locus, Point, Tools } from '../plane'
import type { Circline } from '../substrate'
import { abs, abs2, apply, compose, image, inverse, rotation, toOrigin, type Mobius } from '../mobius'
import { angle, distance, end, geodesic, horocycle } from './measure'

/** The motion taking a to the centre and b onto the positive real axis. */
function frame(a: Point, b: Point): Mobius {
  const toA = toOrigin(a), b1 = apply(toA, b)
  return compose(rotation(-Math.atan2(b1[1], b1[0])), toA)
}

/**
 * The half of a line from v, setting out towards w: a ray of a diameter, or an arc of a circle from v,
 * turning the way that reaches w first (the planner cuts it at the rim).
 */
function rayFrom(v: Point, w: Point): Circline | null {
  const full = geodesic(v, w)
  if (!full) return null
  if (full.kind === 'line') return { kind: 'line', p: v, d: [w[0] - v[0], w[1] - v[1]], ray: true }
  const at = (p: Point) => Math.atan2(p[1] - full.c[1], p[0] - full.c[0])
  const from = at(v)
  let toW = at(w) - from
  while (toW <= -Math.PI) toW += 2 * Math.PI
  while (toW > Math.PI) toW -= 2 * Math.PI
  return { ...full, arc: { from, sweep: Math.sign(toW) * (2 * Math.PI - 1e-9) } }
}

/** The line through v in the direction (at the centre, after moving v there) `dir`. */
function lineAt(v: Point, dir: Point): Circline | null {
  const back = inverse(toOrigin(v))
  return image(back, { kind: 'line', p: [0, 0], d: dir })
}

function curvesOf(locus: Locus, at: ReadonlyMap<string, Point>): Circline[] {
  const g = (q: string) => at.get(q)!
  const one = (c: Circline | null) => c ? [c] : []
  switch (locus.kind) {
    case 'line': return one(geodesic(g(locus.through[0]), g(locus.through[1])))
    case 'circle': {
      // About o, as far as the radius: at the centre a circle of the canvas of radius tanh(r/2).
      const o = g(locus.center), r = distance(g(locus.radius[0]), g(locus.radius[1]))
      if (!(r > 1e-12) || !Number.isFinite(r)) return []
      return one(image(inverse(toOrigin(o)), { kind: 'circle', c: [0, 0], r: Math.tanh(r / 2) }))
    }
    case 'bisector': {
      // With a at the centre and b on the real axis, the perpendicular to the axis at the midpoint.
      const [a, b] = locus.of.map(g)
      if (abs2([a[0] - b[0], a[1] - b[1]]) < 1e-24) return []
      const f = frame(a, b), beta = apply(f, b)[0]
      const m = Math.tanh(Math.atanh(beta) / 2)
      const c = (1 + m * m) / (2 * m)
      return one(image(inverse(f), { kind: 'circle', c: [c, 0], r: Math.sqrt(c * c - 1) }))
    }
    case 'perpendicular': {
      const v = g(locus.at), to = g(locus.to)
      if (abs2([v[0] - to[0], v[1] - to[1]]) < 1e-24) return []
      return one(image(inverse(frame(v, to)), { kind: 'line', p: [0, 0], d: [0, 1] }))
    }
    case 'drop': {
      // With the point at the centre, a line not through it is a circle orthogonal to the rim, and
      // the perpendicular to it from the centre is the diameter through that circle's centre.
      const v = g(locus.from), m = toOrigin(v)
      const full = geodesic(...locus.onto.map(q => apply(m, g(q))) as [Point, Point])
      if (!full) return []
      // A diameter passes through v itself: the perpendicular is the one at right angles to it.
      const dir: Point = full.kind === 'line' ? [-full.d[1], full.d[0]] : full.c
      return one(lineAt(v, dir))
    }
    case 'angle': {
      // The two rays from the vertex at the angle (or its supplement) either side of the ray to `from`.
      const v = g(locus.vertex), y = g(locus.from)
      const [a, b, c] = locus.angle.map(g)
      if (abs2([v[0] - y[0], v[1] - y[1]]) < 1e-24 || abs2([a[0] - b[0], a[1] - b[1]]) < 1e-24 || abs2([c[0] - b[0], c[1] - b[1]]) < 1e-24) return []
      const theta = locus.supplement ? Math.PI - angle(a, b, c) : angle(a, b, c)
      const f = frame(v, y), back = inverse(f)
      return [theta, -theta].flatMap(t => one(rayFrom(v, apply(back, [0.5 * Math.cos(t), 0.5 * Math.sin(t)]))))
    }
    case 'angle-bisector': {
      const v = g(locus.vertex), m = toOrigin(v)
      const [u, w] = locus.arms.map(q => apply(m, g(q)))
      if (abs(u) < 1e-12 || abs(w) < 1e-12) return []
      const [nu, nw] = [abs(u), abs(w)]
      let dir: Point = locus.outer ? [u[0] / nu - w[0] / nw, u[1] / nu - w[1] / nw] : [u[0] / nu + w[0] / nw, u[1] / nu + w[1] / nw]
      if (Math.hypot(...dir) < 1e-9) {
        if (locus.outer) return []
        dir = [-u[1], u[0]]
      }
      return one(lineAt(v, dir))
    }
    case 'limiting': {
      const v = g(locus.from), [a, b] = locus.like.map(g)
      if (!(distance(a, b) > 1e-12)) return []
      // With v at the centre, the diameter to the end.
      const m = toOrigin(v), x = apply(m, end(a, b)), s = locus.away ? -0.5 : 0.5
      return one(rayFrom(v, apply(inverse(m), [s * x[0], s * x[1]])))
    }
    case 'horocycle': {
      const [a, b] = locus.about.map(g)
      return distance(a, b) > 1e-12 ? [horocycle(g(locus.through), end(a, b))] : []
    }
    default: return circlesOf(locus, at) ?? []
  }
}

export const tools: Tools = { gives: new Set(['line', 'circle', 'bisector', 'perpendicular', 'drop', 'angle', 'angle-bisector', 'through', 'touching', 'across', 'limiting', 'horocycle']), curvesOf }
