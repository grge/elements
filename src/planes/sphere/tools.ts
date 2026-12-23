/**
 * The sphere's ruler and compass (planes/plane.ts, `Tools`): each locus a plane section found in space
 * and drawn on the canvas (space.ts). There is no parallel ruler, for lines always meet, and no Thales
 * circle: the angle in a half circle is more than right. There is one tool no other plane has, the line
 * a point is the pole of.
 */

import { circlesOf } from '../circles'
import type { Locus, Point, Tools } from '../plane'
import type { Circline } from '../substrate'
import { add, arcThrough, cross, len, lineless, section, sub, times, unit, up, type V } from './space'
import { angle, distance, planeThrough, towards } from './measure'

/** The line through a and b. */
export const line = (a: V, b: V): Circline | null => lineless(a, b) ? null : section(unit(cross(a, b)), 0)

/** The short way from a to b along their line. */
export const way = (a: V, b: V): Circline | null => lineless(a, b) ? null : arcThrough(line(a, b), a, unit(add(a, b)), b)

/** The half of a line from v that sets out in the direction u: as far as the opposite point. */
const half = (v: V, u: V): Circline | null => arcThrough(section(unit(cross(v, u)), 0), v, u, times(v, -1))

function curvesOf(locus: Locus, at: ReadonlyMap<string, Point>): Circline[] {
  const g = (q: string) => up(at.get(q)!)
  const one = (c: Circline | null) => c ? [c] : []
  switch (locus.kind) {
    case 'line': return one(line(g(locus.through[0]), g(locus.through[1])))
    case 'circle': {
      const r = distance(at.get(locus.radius[0])!, at.get(locus.radius[1])!)
      return r > 1e-12 && r < Math.PI - 1e-12 ? one(section(g(locus.center), Math.cos(r))) : []
    }
    case 'bisector': {
      const d = sub(g(locus.of[0]), g(locus.of[1]))
      return len(d) < 1e-12 ? [] : one(section(unit(d), 0))
    }
    case 'perpendicular': {
      const v = g(locus.at), to = g(locus.to)
      return lineless(v, to) ? [] : one(section(towards(v, to), 0))
    }
    case 'drop': {
      // Through the point and the line's poles: none in particular from a pole, where every line will do.
      const [a, b] = locus.onto.map(g)
      return lineless(a, b) ? [] : one(line(g(locus.from), unit(cross(a, b))))
    }
    case 'angle': {
      const v = g(locus.vertex), y = g(locus.from), arms = locus.angle.map(g)
      if (lineless(v, y) || lineless(arms[0], arms[1]) || lineless(arms[2], arms[1])) return []
      const [a, b, c] = locus.angle.map(q => at.get(q)!)
      const theta = locus.supplement ? Math.PI - angle(a, b, c) : angle(a, b, c)
      const u = towards(v, y), w = cross(v, u)
      return [theta, -theta].flatMap(t => one(half(v, add(times(u, Math.cos(t)), times(w, Math.sin(t))))))
    }
    case 'angle-bisector': {
      const v = g(locus.vertex), [p, q] = locus.arms.map(g)
      if (lineless(v, p) || lineless(v, q)) return []
      const x = towards(v, p), y = towards(v, q), d = locus.outer ? sub(x, y) : add(x, y)
      // Arms that run opposite ways, or together, are bisected by the perpendicular to them.
      return one(section(len(d) < 1e-9 ? x : unit(cross(v, d)), 0))
    }
    case 'through': {
      const plane = planeThrough(...locus.points.map(g) as [V, V, V])
      return plane ? one(section(...plane)) : []
    }
    case 'quarter': return one(section(g(locus.from), 0))
    default: return circlesOf(locus, at) ?? []
  }
}

/** b between a and c is on the short way from one to the other; a is beyond b from c, as far as c's opposite point. */
function part(a: Point | null, b: Point | null, c: Point | null): Circline | null {
  if (!b) return way(up(a!), up(c!))
  return way(up(b), times(up((a ?? c)!), -1))
}

export const tools: Tools = {
  gives: new Set(['line', 'circle', 'bisector', 'perpendicular', 'drop', 'angle', 'angle-bisector', 'through', 'quarter', 'touching', 'across']),
  curvesOf, part,
}

