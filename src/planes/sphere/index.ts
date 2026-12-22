/**
 * The sphere (decision register, questions 35 and 54): points a unit from a middle, lines its great
 * circles. It is planned by stereographic projection, where its lines and circles are circles.
 */

import type { Domain, Plane, Point } from '../plane'
import { energiesOver } from '../energy'
import { identity, type Mobius } from '../mobius'
import { along, measures } from './measure'
import { opposite, down } from './space'
import { tools } from './tools'
import { pens } from './pens'

/** The turn of the sphere taking p to the canvas's centre: z ↦ (z − p)/(1 + p̄z). */
const toCentre = (p: [number, number]): Mobius => ({ a: [1, 0], b: [-p[0], -p[1]], c: [p[0], -p[1]], d: [1, 0] })

/** How near the top a sampled point comes: it has no place on the canvas. */
const TOP = 0.85

const domain: Domain = {
  twin: opposite,
  // Anywhere on the sphere but near the top, each part as likely as its size: a figure is as often
  // large as small, and what is true only of small triangles fails.
  sample(random) {
    const z = -1 + (1 + TOP) * random(), t = 2 * Math.PI * random(), r = Math.sqrt(1 - z * z)
    return down([r * Math.cos(t), r * Math.sin(t), z])
  },
  // As the disk's restarts: round a circle in order, or scattered.
  start(n, restart, random, near) {
    const x0 = new Float64Array(n * 2)
    const radius = Math.min(1.5, 0.4 + restart * 0.12)
    for (let i = 0; i < n; i++) {
      const w = near?.(i)
      const θ = restart % 2 === 0 ? (2 * Math.PI * i / n) + restart * 0.37 + (random() - 0.5) * 0.4 : 2 * Math.PI * random()
      const ρ = restart % 2 === 0 ? radius : radius * Math.sqrt(random())
      const [x, y] = w ? [w[0] + (random() - 0.5) * 0.1, w[1] + (random() - 0.5) * 0.1] : [Math.cos(θ) * ρ, Math.sin(θ) * ρ]
      x0[i * 2] = x; x0[i * 2 + 1] = y
    }
    return x0
  },
}

const energies = {
  ...energiesOver({ ...measures, along }, toCentre),
  // Nothing held still: the sphere's motions are turns, which carry no figure away, and a point held at
  // the centre would have its opposite point off the canvas.
  gauge: () => 0,
  toGauge: (coords: Map<string, Point>) => coords,
}

export const sphere: Plane = {
  id: 'sphere', measures, tools, domain, energies, pens,
  models: [{ id: 'stereographic', label: 'the sphere, seen from its top', map: identity }],
}
