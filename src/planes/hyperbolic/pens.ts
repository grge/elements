/**
 * The hyperbolic plane's pens in the Poincaré disk (planes/plane.ts, `Pens`): its lines are diameters
 * and arcs meeting the rim at right angles, its finite lines the parts of them between their points,
 * and its circles circles of the canvas (whose hyperbolic centre is nearer the middle of the disk than
 * the canvas's centre of them).
 */

import type { Pens, Point } from '../plane'
import type { Arc, Circline } from '../substrate'
import { image, inverse, toOrigin } from '../mobius'
import { cycle, distance, end, geodesic, horocycle } from './measure'

/** The part of a line from one place of it to another that stays inside the disk: anticlockwise round its circle, or clockwise. */
function part(curve: Circline | null, a: Point, b: Point): Arc | null {
  if (!curve) return null
  if (curve.kind === 'line') return { curve, from: a, to: b }
  const ta = Math.atan2(a[1] - curve.c[1], a[0] - curve.c[0]), tb = Math.atan2(b[1] - curve.c[1], b[0] - curve.c[0])
  let sweep = tb - ta
  while (sweep < 0) sweep += 2 * Math.PI
  const mid: Point = [curve.c[0] + curve.r * Math.cos(ta + sweep / 2), curve.c[1] + curve.r * Math.sin(ta + sweep / 2)]
  return { curve, from: a, to: b, clockwise: Math.hypot(...mid) >= 1 }
}

export const pens: Pens = {
  line: (a, b) => geodesic(a, b),
  segment: (a, b) => part(geodesic(a, b), a, b),
  ray: (a, b) => part(geodesic(a, b), a, end(a, b)),
  horocycle: (p, a, b) => distance(a, b) > 1e-12 ? horocycle(p, end(a, b)) : null,
  circle(c, through) {
    if (!through.length) return null
    const r = through.reduce((sum, p) => sum + distance(c, p), 0) / through.length
    if (!(r > 1e-12) || !Number.isFinite(r)) return null
    const found = image(inverse(toOrigin(c)), { kind: 'circle', c: [0, 0], r: Math.tanh(r / 2) })
    return found?.kind === 'circle' ? found : null
  },
  circleThrough(pts) {
    // A circle, a horocycle or a curve at a fixed distance from a line, which runs out through the rim.
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
      const found = cycle(pts[i], pts[j], pts[k])
      if (found) return { kind: 'circle', c: found.c, r: found.r }
    }
    return null
  },
}
