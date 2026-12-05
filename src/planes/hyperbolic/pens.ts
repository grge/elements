/**
 * The hyperbolic plane's pens in the Poincaré disk (planes/plane.ts, `Pens`): its lines are diameters
 * and arcs meeting the rim at right angles, its finite lines the parts of them between their points,
 * and its circles circles of the canvas (whose hyperbolic centre is nearer the middle of the disk than
 * the canvas's centre of them).
 */

import type { Pens, Point } from '../plane'
import { circumcircle } from '../substrate'
import { inverse, toOrigin } from '../mobius'
import { distance, geodesic } from './measure'
import { image } from './tools'

export const pens: Pens = {
  line: (a, b) => geodesic(a, b),
  segment(a, b) {
    const curve = geodesic(a, b)
    if (!curve) return null
    if (curve.kind === 'line') return { curve, from: a, to: b }
    // The way from a to b that stays inside the disk: anticlockwise round the circle, or clockwise.
    const ta = Math.atan2(a[1] - curve.c[1], a[0] - curve.c[0]), tb = Math.atan2(b[1] - curve.c[1], b[0] - curve.c[0])
    let sweep = tb - ta
    while (sweep < 0) sweep += 2 * Math.PI
    const mid: Point = [curve.c[0] + curve.r * Math.cos(ta + sweep / 2), curve.c[1] + curve.r * Math.sin(ta + sweep / 2)]
    return { curve, from: a, to: b, clockwise: Math.hypot(...mid) >= 1 }
  },
  circle(c, through) {
    if (!through.length) return null
    const r = through.reduce((sum, p) => sum + distance(c, p), 0) / through.length
    if (!(r > 1e-12) || !Number.isFinite(r)) return null
    const found = image(inverse(toOrigin(c)), { kind: 'circle', c: [0, 0], r: Math.tanh(r / 2) })
    return found?.kind === 'circle' ? found : null
  },
  circleThrough(pts) {
    // A circle of the canvas through them is a hyperbolic circle only if it lies within the rim.
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
      const found = circumcircle(pts[i], pts[j], pts[k])
      if (found) return Math.hypot(...found.c) + found.r < 1 ? { kind: 'circle', c: found.c, r: found.r } : null
    }
    return null
  },
}
