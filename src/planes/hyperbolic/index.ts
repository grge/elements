/**
 * The hyperbolic plane, in the Poincaré disk: its measures, its ruler and compass, its domain (inside
 * the rim), the solver's energies, its pens, and its models, the disk (which plans) and the
 * half-plane.
 */

import type { Domain, Energies, Plane } from '../plane'
import { energiesOver, term } from '../energy'
import { cayley, identity, toOrigin } from '../mobius'
import { offLine, along, measures } from './measure'
import { tools } from './tools'
import { pens } from './pens'
import { withCrossRatios } from '../conics'

/** Where sampled points lie: within this much of the rim, so that figures come at every scale but none touches the rim. */
const REACH = 0.85

const domain: Domain = {
  rim: 1,
  sample(random) {
    const r = REACH * Math.sqrt(random()), a = 2 * Math.PI * random()
    return [r * Math.cos(a), r * Math.sin(a)]
  },
  // As the Euclidean plane's restarts, inside the rim: round a circle in order, or scattered.
  start(n, restart, random, near) {
    const x0 = new Float64Array(n * 2)
    const radius = Math.min(0.75, 0.35 + restart * 0.05)
    for (let i = 0; i < n; i++) {
      const θ = restart % 2 === 0 ? (2 * Math.PI * i / n) + restart * 0.37 + (random() - 0.5) * 0.4 : 2 * Math.PI * random()
      const ρ = restart % 2 === 0 ? radius : radius * Math.sqrt(random())
      x0[i * 2] = Math.cos(θ) * ρ
      x0[i * 2 + 1] = Math.sin(θ) * ρ
      const w = near?.(i)
      if (w) { x0[i * 2] = w[0] + (random() - 0.5) * 0.1; x0[i * 2 + 1] = w[1] + (random() - 0.5) * 0.1 }
    }
    return x0
  },
}

/** Kept inside the rim: a point beyond this is pushed back. */
const INSIDE = 0.97

const energies: Energies = {
  ...energiesOver({ ...measures, along, offLine }, toOrigin),
  // Every point pushed back inside the rim.
  confine(x, g, w = 1e4) {
    let e = 0
    for (let i = 0; i < x.length / 2; i++) e += term(x, g, [i], ([p]) => Math.max(0, Math.hypot(p[0], p[1]) - INSIDE), w)
    return e
  },
}

export const hyperbolic: Plane = { id: 'hyperbolic', measures, domain, energies, ...withCrossRatios({ measures, tools, pens }), models: [{ id: 'disk', label: 'the Poincaré disk', map: identity }, { id: 'half-plane', label: 'the half-plane', map: cayley }] }
