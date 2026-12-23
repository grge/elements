/**
 * The Euclidean plane: its measures, its ruler and compass, where its points are and how to sample them,
 * the solver's energies, its pens, and its one model, itself.
 */

import type { Domain, Plane, Point } from '../plane'
import { measures } from './measure'
import { tools } from './tools'
import { energies } from './energy'
import { pens } from './pens'
import { withCrossRatios } from '../conics'
import { identity } from '../mobius'

export const domain: Domain = {
  // A free point: uniformly in the unit disk about the origin (the figure's scale is set by its first points).
  sample(random) {
    const r = Math.sqrt(random()), a = 2 * Math.PI * random()
    return [r * Math.cos(a), r * Math.sin(a)]
  },
  // Even restarts put the points round a circle in order (a convex figure, often the right start); odd
  // ones scatter them, so that a figure whose answer is not convex in alphabetical order (a strip of
  // triangles, whose second triangle can fold back onto the first) has a chance from somewhere else.
  // While dragging, restarts stay near where the figure was.
  start(n, restart, random, near) {
    const x0 = new Float64Array(n * 2)
    const radius = 1.5 + restart * 0.6
    const angleOffset = restart * 0.37
    for (let i = 0; i < n; i++) {
      const θ = restart % 2 === 0
        ? (2 * Math.PI * i / n) + angleOffset + (random() - 0.5) * 0.4
        : 2 * Math.PI * random()
      const ρ = restart % 2 === 0 ? radius : radius * Math.sqrt(random())
      x0[i*2]   = Math.cos(θ) * ρ
      x0[i*2+1] = Math.sin(θ) * ρ
      const w: Point | undefined = near?.(i)
      if (w) {
        x0[i*2] = w[0] + (random()-0.5)*0.3
        x0[i*2+1] = w[1] + (random()-0.5)*0.3
      }
    }
    return x0
  },
}

export const euclidean: Plane = { id: 'euclidean', measures, domain, energies, ...withCrossRatios({ measures, tools, pens }), models: [{ id: 'euclidean', label: 'the plane', map: identity }] }
