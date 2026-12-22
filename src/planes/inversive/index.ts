/**
 * The inversive plane (decision register, question 35): the canvas's own geometry. Its points are the
 * canvas's and one more, at infinity, and its lines are not lines: a straight one is a circle through that
 * point, like any other. What its maps keep, inversions among them, is which points are on a circle, which
 * circles touch, and the angles they cross at; no distance, so no centre, and no order.
 *
 * It is measured on the sphere the canvas unrolls from (planes/sphere), where infinity is the top and no
 * different from the rest. `distance` is that sphere's, only to tell points apart.
 */

import type { Domain, Measures, Pens, Plane, Point, Tools } from '../plane'
import { identity } from '../mobius'
import { INFINITY } from '../substrate'
import { circlesOf, through } from '../circles'
import { measures as ball, planeThrough } from '../sphere/measure'
import { cross, dot, unit, up } from '../sphere/space'
import { sphere } from '../sphere'

/** How two circles cross, as planes of space: their cosine from the planes, and the sine between their directions at a point of both. */
function crossed(k: readonly Point[], l: readonly Point[]): { cos: number; sin: number } | null {
  const [p, q] = [k, l].map(([a, b, c]) => planeThrough(up(a), up(b), up(c)))
  if (!p || !q) return null
  const [[n, h], [m, g]] = [p, q], at = up(k[0])
  return { cos: (dot(n, m) - h * g) / Math.sqrt((1 - h * h) * (1 - g * g)), sin: dot(cross(unit(cross(n, at)), unit(cross(m, at))), at) }
}

const measures: Measures = { size: 1, distance: ball.distance, offCircle: ball.offCircle, crossed, invert: ball.invert }

const tools: Tools = { gives: new Set(['through', 'touching', 'across']), curvesOf: (locus, at) => circlesOf(locus, at) ?? [] }

const domain: Domain = {
  infinity: INFINITY,
  sample: sphere.domain.sample,
  start: sphere.domain.start,
  // A figure to be drawn: within a circle of the canvas, as Euclid's are.
  sampleToDraw(random) {
    const r = Math.sqrt(random()), a = 2 * Math.PI * random()
    return [r * Math.cos(a), r * Math.sin(a)]
  },
}

const pens: Pens = {
  line: () => null,
  segment: () => null,
  circle: () => null,
  circleThrough(pts) {
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
      const found = through(pts[i], pts[j], pts[k])
      if (found) return found
    }
    return null
  },
}

export const inversive: Plane = {
  id: 'inversive', measures, tools, domain, energies: sphere.energies, pens,
  models: [
    { id: 'flat', label: 'the plane, and infinity', map: identity },
    { id: 'ball', label: 'a ball, infinity its top', map: identity, globe: true },
  ],
}
