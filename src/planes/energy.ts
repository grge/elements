/**
 * The numeric solver's energies (planes/plane.ts, `Energies`) for a plane with a curved metric, the
 * hyperbolic plane and the sphere: written over the plane's measures, with gradients by central
 * differences. The Euclidean plane has its own, by hand (euclidean/energy.ts).
 */

import type { Coords, Energies, Measures, Point } from './plane'
import { apply, compose, rotation, type Mobius } from './mobius'


const at = (x: Coords, i: number): Point => [x[i * 2], x[i * 2 + 1]]

/** Add w·f² over the points `idx` to the energy, and its gradient by central differences. */
export function term(x: Coords, g: Coords, idx: readonly number[], f: (ps: Point[]) => number, w: number): number {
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

/**
 * A curved plane's energies, over its measures. Its motions (Möbius maps) take any point to the centre
 * of the planning model (`toCentre`) and turn any direction onto the real axis, but do not scale: the
 * gauge puts the first point at the centre and the second on the positive real axis.
 */
export function energiesOver(measures: Pick<Required<Measures>, 'distance' | 'offLine' | 'along'>, toCentre: (p: Point) => Mobius): Energies { return {
  gauge(x, g, p0, p1, w = 1e6) {
    const e = w * (x[p0 * 2] ** 2 + x[p0 * 2 + 1] ** 2 + x[p1 * 2 + 1] ** 2)
    g[p0 * 2] += 2 * w * x[p0 * 2]; g[p0 * 2 + 1] += 2 * w * x[p0 * 2 + 1]; g[p1 * 2 + 1] += 2 * w * x[p1 * 2 + 1]
    return e
  },
  toGauge(coords, p0, p1) {
    const z0 = coords.get(p0), z1 = coords.get(p1)
    if (!z0 || !z1) return coords
    const m0 = toCentre(z0), w = apply(m0, z1)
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
} }
