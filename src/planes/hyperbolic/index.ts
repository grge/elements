/**
 * The hyperbolic plane, in the Poincaré disk: its measures, its ruler and compass, its domain (inside
 * the rim), the solver's energies, its pens, and its one model so far, the disk (the half-plane comes
 * in phase 2.6). Roadmap, phase 2.1.
 */

import type { Coords, Domain, Energies, Plane, Point } from '../plane'
import { apply, cayley, compose, identity, rotation, toOrigin } from '../mobius'
import { measures } from './measure'
import { tools } from './tools'
import { pens } from './pens'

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

// ── The solver's energies, over the disk's measures, with gradients by central differences ──

const at = (x: Coords, i: number): Point => [x[i * 2], x[i * 2 + 1]]

/** Add w·f² over the points `idx` to the energy, and its gradient by central differences. */
function term(x: Coords, g: Coords, idx: readonly number[], f: (ps: Point[]) => number, w: number): number {
  const value = () => { const v = f(idx.map(i => at(x, i))); return Number.isFinite(v) ? v : 0 }
  const v0 = value()
  const h = 1e-7
  for (const i of new Set(idx)) for (const k of [i * 2, i * 2 + 1]) {
    const xk = x[k]
    x[k] = xk + h; const vp = value()
    x[k] = xk - h; const vm = value()
    x[k] = xk
    g[k] += w * (vp * vp - vm * vm) / (2 * h)
  }
  return w * v0 * v0
}

/** Kept inside the rim: a point beyond this is pushed back. */
const INSIDE = 0.97

const energies: Energies = {
  // The disk's motions move any point to the centre and turn any direction onto the real axis, but do
  // not scale: the first point at the centre, the second on the positive real axis.
  gauge(x, g, p0, p1, w = 1e6) {
    const e = w * (x[p0 * 2] ** 2 + x[p0 * 2 + 1] ** 2 + x[p1 * 2 + 1] ** 2)
    g[p0 * 2] += 2 * w * x[p0 * 2]; g[p0 * 2 + 1] += 2 * w * x[p0 * 2 + 1]; g[p1 * 2 + 1] += 2 * w * x[p1 * 2 + 1]
    return e
  },
  toGauge(coords, p0, p1) {
    const z0 = coords.get(p0), z1 = coords.get(p1)
    if (!z0 || !z1) return coords
    const m0 = toOrigin(z0), w = apply(m0, z1)
    const m = compose(rotation(-Math.atan2(w[1], w[0])), m0)
    return new Map([...coords].map(([p, z]) => [p, apply(m, z)]))
  },
  pin(x, g, pins, w = 1e4) {
    let e = 0
    for (const [i, [px, py]] of pins) {
      const dx = x[i * 2] - px, dy = x[i * 2 + 1] - py
      e += w * (dx * dx + dy * dy)
      g[i * 2] += 2 * w * dx; g[i * 2 + 1] += 2 * w * dy
    }
    return e
  },
  collinear(x, g, lines, w = 1e4) {
    let e = 0
    for (const pts of lines) {
      if (pts.length < 2) continue
      const [p0, p1] = pts
      // The anchors kept apart, then every other point on their line.
      e += term(x, g, [p0, p1], ([a, b]) => Math.max(0, 0.5 - measures.distance(a, b)), w)
      for (let i = 2; i < pts.length; i++) e += term(x, g, [p0, p1, pts[i]], ([a, b, c]) => measures.offLine(c, a, b), w)
    }
    return e
  },
  equalLengths(x, g, classes, w = 1e3) {
    let e = 0
    for (const ends of classes) {
      const idx = ends.flat()
      const n = ends.length
      for (let j = 0; j < n; j++) {
        e += term(x, g, idx, ps => {
          const lens = ends.map((_, k) => measures.distance(ps[2 * k], ps[2 * k + 1]))
          return lens[j] - lens.reduce((s, l) => s + l, 0) / n
        }, w)
      }
    }
    return e
  },
  between(x, g, triples, w = 1e4) {
    let e = 0
    for (const [a, b, c] of triples) {
      e += term(x, g, [a, b, c], ([pa, pb, pc]) => measures.offLine(pb, pa, pc), w)
      e += term(x, g, [a, b, c], ([pa, pb, pc]) => { const t = measures.along(pb, pa, pc); return t < 0 ? t : t > 1 ? t - 1 : 0 }, w)
    }
    return e
  },
  apart(x, g, pairs, minSep, w = 1e3) {
    let e = 0
    for (const [i, j] of pairs) e += term(x, g, [i, j], ([p, q]) => Math.max(0, minSep - measures.distance(p, q)), w)
    return e
  },
  separation(x, g, tied, minSep, w = 1.0) {
    const n = x.length / 2
    let e = 0
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (tied.has(`${i},${j}`)) continue
      e += term(x, g, [i, j], ([p, q]) => Math.max(0, minSep - measures.distance(p, q)), w)
    }
    return e
  },
  // Every point pushed back inside the rim.
  confine(x, g, w = 1e4) {
    let e = 0
    for (let i = 0; i < x.length / 2; i++) e += term(x, g, [i], ([p]) => Math.max(0, Math.hypot(p[0], p[1]) - INSIDE), w)
    return e
  },
}

export const hyperbolic: Plane = { id: 'hyperbolic', measures, tools, domain, energies, pens, models: [{ id: 'disk', label: 'the Poincaré disk', map: identity }, { id: 'half-plane', label: 'the half-plane', map: cayley }] }
