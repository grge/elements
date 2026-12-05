/**
 * The Euclidean plane's pens (planes/plane.ts, `Pens`): its lines and finite lines are straight, and
 * its circles are the canvas's.
 */

import type { Pens, Point } from '../plane'
import { circumcircle } from '../substrate'

const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

export const pens: Pens = {
  line: (a, b) => dist(a, b) < 1e-12 ? null : { kind: 'line', p: a, d: [b[0] - a[0], b[1] - a[1]] },
  segment: (a, b) => dist(a, b) < 1e-12 ? null : { curve: { kind: 'line', p: a, d: [b[0] - a[0], b[1] - a[1]] }, from: a, to: b },
  circle(c, through) {
    if (!through.length) return null
    return { kind: 'circle', c, r: through.reduce((sum, p) => sum + Math.hypot(p[0] - c[0], p[1] - c[1]), 0) / through.length }
  },
  circleThrough(pts) {
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
      const found = circumcircle(pts[i], pts[j], pts[k])
      if (found) return { kind: 'circle', c: found.c, r: found.r }
    }
    return null
  },
}
