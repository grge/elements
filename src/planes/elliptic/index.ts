/**
 * The elliptic plane: the sphere with each point and its opposite made one (decision register, questions
 * 35 and 54). Its lines are the sphere's, half as long and still closed; every two of them meet, once.
 * Two points have two finite lines between them, one each way round, and neither is the line's own, so
 * nothing is read here of lengths, angles, areas or sides: only incidence, what a projection keeps, and
 * a quarter turn, which is a quarter both ways round.
 *
 * It is the half of the sphere's canvas within the unit circle, the sphere's lower half: a point is
 * whichever of its two places is there. A line leaves at the rim and comes in at the opposite point of
 * it, which is the same point.
 */

import type { Domain, Energies, Measures, Plane, Point, Tools } from '../plane'
import { energiesOver, term } from '../energy'
import { identity } from '../mobius'
import { measures as ball } from '../sphere/measure'
import { down, len, opposite, times, up } from '../sphere/space'
import { tools as ballTools } from '../sphere/tools'
import { pens } from '../sphere/pens'
import { withCrossRatios } from '../conics'

/** The short way between them, as either of its places may be nearer. */
const distance = (a: Point, b: Point) => Math.min(ball.distance(a, b), ball.opposite!(a, b))

export const measures: Measures = {
  size: 1, distance, offLine: ball.offLine, quarter: ball.quarter, projective: ball.projective,
  placed: v => [down(times(v, (v[2] > 0 ? -1 : 1) / len(v)))],
}

const tools: Tools = { gives: new Set(['line', 'quarter']), curvesOf: ballTools.curvesOf }

/** The point of the plane at a place of the canvas: outside the rim, the opposite place, inside it. */
const home = (p: Point): Point => Math.hypot(p[0], p[1]) > 1 ? opposite(p) : p

/** A point of the lower half of the sphere, each part as likely as its size, as far from its bottom as this height. */
const cap = (random: () => number, height: number): Point => {
  const z = -1 + height * random(), t = 2 * Math.PI * random(), r = Math.sqrt((1 + z) / (1 - z))
  return [r * Math.cos(t), r * Math.sin(t)]
}

/** A figure to be drawn: its points this near the centre, clear of the rim, where one looks like two, and at least this wide. */
const NEAR = 1.2, WIDE = 0.9

export const domain: Domain = {
  rim: 1,
  home,
  sample: random => cap(random, 0.999),
  sampleToDraw: random => cap(random, 1 - Math.cos(NEAR)),
  viewed(points) {
    const out = Math.max(...points.map(p => Math.acos(Math.max(-1, Math.min(1, -up(p)[2])))))
    const wide = Math.max(...points.flatMap((p, i) => points.slice(i + 1).map(q => distance(p, q))), 0)
    return { points: [...points], share: Math.min(1, wide / WIDE) * Math.exp(-6 * Math.max(0, out - NEAR)) }
  },
  start(n, restart, random, near) {
    const x0 = new Float64Array(n * 2)
    for (let i = 0; i < n; i++) {
      const w = near?.(i), θ = 2 * Math.PI * i / n + restart * 0.37
      const [x, y] = w ? [w[0] + (random() - 0.5) * 0.1, w[1] + (random() - 0.5) * 0.1]
        : restart % 2 === 0 ? [0.6 * Math.cos(θ) + 0.1 * random(), 0.6 * Math.sin(θ) + 0.1 * random()] : cap(random, 0.8)
      x0[i * 2] = x; x0[i * 2 + 1] = y
    }
    return x0
  },
}

/** Kept inside the rim: a point beyond this is pushed back. */
const INSIDE = 0.97

export const energies: Energies = {
  ...energiesOver({ distance, offLine: ball.offLine!, along: ball.along! }, () => identity),
  // Nothing held still, as on the sphere: its motions carry no figure away.
  gauge: () => 0,
  toGauge: coords => coords,
  confine(x, g, w = 1e4) {
    let e = 0
    for (let i = 0; i < x.length / 2; i++) e += term(x, g, [i], ([p]) => Math.max(0, Math.hypot(p[0], p[1]) - INSIDE), w)
    return e
  },
}

export const elliptic: Plane = {
  id: 'elliptic', measures, domain, energies, ...withCrossRatios({ measures, tools, pens }),
  models: [{ id: 'disk', label: 'a disk whose opposite rim points are one', map: identity }],
}
