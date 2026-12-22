/** The sphere's pens (planes/plane.ts, `Pens`), on the canvas: great circles, the short ways along them, and circles. */

import type { Pens } from '../plane'
import { circumcircle } from '../substrate'
import { distance } from './measure'
import { section, up } from './space'
import { line, way } from './tools'

export const pens: Pens = {
  line: (a, b) => line(up(a), up(b)),
  segment(a, b) {
    const arc = way(up(a), up(b))
    if (!arc) return null
    if (arc.kind === 'line') return { curve: { kind: 'line', p: arc.p, d: arc.d }, from: a, to: b }
    return { curve: { kind: 'circle', c: arc.c, r: arc.r }, from: a, to: b, clockwise: arc.arc!.sweep < 0 }
  },
  circle(c, through) {
    if (!through.length) return null
    const r = through.reduce((sum, p) => sum + distance(c, p), 0) / through.length
    const found = r > 1e-12 ? section(up(c), Math.cos(r)) : null
    return found?.kind === 'circle' ? found : null
  },
  circleThrough(pts) {
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
      const found = circumcircle(pts[i], pts[j], pts[k])
      if (found) return { kind: 'circle', ...found }
    }
    return null
  },
}
