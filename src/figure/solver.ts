/**
 * Numerical solver: finds coordinates satisfying a construction model (planner.ts, the same model the
 * planner builds from) by minimising an energy with Adam gradient descent (random restarts). Used only
 * when no configuration satisfies every fact with the ruler-and-compass construction. It names no word
 * and computes no geometry: the figure's structures (lines, equal lengths, orders, points kept apart)
 * are the plane's energies, with analytic gradients (planes/plane.ts, `Energies`); its measure facts
 * are the word table's residuals in the plane's measures, with gradients by central differences; and
 * where restarts begin is the plane's domain.
 */

import type { ConstructionModel } from './planner'
import { WORDS, meaningOf } from './words'
import type { Plane } from '../planes/plane'
import { DEFAULT_PLANE } from '../planes'

/** Positions for every point, and the energy left (0 when every fact holds). */
export interface WitnessModel {
  coords: Map<string, [number, number]>
  energy: number
}

// ── Types ─────────────────────────────────────────────────────────────

type Coords = Float64Array
type Grad   = Float64Array
type CoordIdx = Map<string, number>  // point name → flat index (x at i, y at i+1)

// Equal angles and spreads: energy (difference)², gradient by central differences on the points
// involved (a handful of coordinates per fact).
function measureGrad(plane: Plane, cs: ConstructionModel['measures'], x: Coords, g: Grad, cidx: CoordIdx, w = 1e3): number {
  let e = 0
  for (const c of cs) {
    const ids = c.args.map(p => cidx.get(p)!)
    const word = WORDS.get(c.name)
    const residualOf = word && meaningOf(word, plane.measures)?.residual
    if (!residualOf) continue
    const residual = () => {
      const r = residualOf(plane.measures, c.args.map(p => { const i = cidx.get(p)!; return [x[i * 2], x[i * 2 + 1]] as [number, number] }))
      return Number.isNaN(r) ? 0 : r
    }
    const r0 = residual()
    e += w * r0 * r0
    const h = 1e-6
    for (const i of new Set(ids)) for (const k of [i * 2, i * 2 + 1]) {
      const v = x[k]
      x[k] = v + h; const rp = residual()
      x[k] = v - h; const rm = residual()
      x[k] = v
      g[k] += w * (rp * rp - rm * rm) / (2 * h)
    }
  }
  return e
}

function buildConstrainedPairs(model: ConstructionModel, cidx: CoordIdx): Set<string> {
  const s = new Set<string>()
  const pair = (a: number, b: number) => { const lo=Math.min(a,b), hi=Math.max(a,b); s.add(`${lo},${hi}`) }
  for (const line of model.lines) {
    const pts = line.map(p => cidx.get(p)!)
    for (let i = 0; i < pts.length; i++) for (let j = i+1; j < pts.length; j++) pair(pts[i], pts[j])
  }
  // A segment's ends, and the far ends of equal segments from a shared point (points on a circle).
  for (const cls of model.lengths) {
    for (const [a, b] of cls) pair(cidx.get(a)!, cidx.get(b)!)
    for (const [a, b] of cls) for (const [c, d] of cls) {
      const shared = a === c ? [b, d] : a === d ? [b, c] : b === c ? [a, d] : b === d ? [a, c] : null
      if (shared && shared[0] !== shared[1]) pair(cidx.get(shared[0])!, cidx.get(shared[1])!)
    }
  }
  return s
}

/** Points of a figure by index: its structures as the plane's energies take them. */
interface Indexed {
  lines: number[][]
  lengths: (readonly [number, number])[][]
  between: (readonly [number, number, number])[]
  apart: (readonly [number, number])[]
}

function indexed(model: ConstructionModel, cidx: CoordIdx): Indexed {
  const i = (p: string) => cidx.get(p)!
  return {
    // Each line's points in name order: the first two anchor it.
    lines: model.lines.map(line => [...line].sort().map(i)),
    lengths: model.lengths.map(cls => cls.map(([a, b]) => [i(a), i(b)] as const)),
    between: model.between.map(([a, b, c]) => [i(a), i(b), i(c)] as const),
    apart: model.distinct.filter(([p, q]) => cidx.has(p) && cidx.has(q)).map(([p, q]) => [i(p), i(q)] as const),
  }
}

/** Points that must differ, and points nothing ties together, are held this far apart (on the gauge's scale, where the first two points are 1 apart). */
const MIN_SEP = 0.3

function computeGradient(plane: Plane, x: Coords, model: ConstructionModel, shape: Indexed, pts: string[], cidx: CoordIdx, constrained: Set<string>, pin?: Map<string, [number, number]>): [number, Grad] {
  const g = new Float64Array(x.length)
  const E = plane.energies
  // While dragging, the dragged point is held under the pointer (instead of the gauge).
  let e = pin?.size ? E.pin(x, g, [...pin].filter(([p]) => cidx.has(p)).map(([p, at]) => [cidx.get(p)!, at] as const))
    : pts.length < 2 ? 0 : E.gauge(x, g, cidx.get(pts[0])!, cidx.get(pts[1])!)
  e = e
    + E.collinear(x, g, shape.lines)
    + E.equalLengths(x, g, shape.lengths)
    + E.between(x, g, shape.between)
    + E.apart(x, g, shape.apart, MIN_SEP)
    + measureGrad(plane, model.measures, x, g, cidx)
    + E.separation(x, g, constrained, MIN_SEP)
  if (E.confine) e += E.confine(x, g)
  return [e, g]
}

// ── Adam ──────────────────────────────────────────────────────────────

/** A seeded generator, so a figure the solver draws is the same every time. */
function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function adam(
  plane: Plane,
  x0: Float64Array,
  model: ConstructionModel,
  shape: Indexed,
  pts: string[],
  cidx: CoordIdx,
  constrained: Set<string>,
  steps = 800,
  lr = 0.05,
  pin?: Map<string, [number, number]>,
): { x: Float64Array; energy: number } {
  const x = new Float64Array(x0)
  const m = new Float64Array(x.length)
  const v = new Float64Array(x.length)
  const β1 = 0.9, β2 = 0.999, ε = 1e-8
  let energy = Infinity

  for (let t = 1; t <= steps; t++) {
    const [e, g] = computeGradient(plane, x, model, shape, pts, cidx, constrained, pin)
    energy = e
    for (let i = 0; i < x.length; i++) {
      m[i] = β1*m[i] + (1-β1)*g[i]
      v[i] = β2*v[i] + (1-β2)*g[i]**2
      const mHat = m[i]/(1-β1**t)
      const vHat = v[i]/(1-β2**t)
      x[i] -= lr * mHat / (Math.sqrt(vHat) + ε)
    }
    if (t % 100 === 0 && energy < 1e-4) break
  }

  return { x, energy }
}

// ── Public solver ─────────────────────────────────────────────────────

export function solve(
  model: ConstructionModel,
  maxRestarts = 12,
  warmStart?: Map<string, [number, number]>,
  /** Points to hold where they are (the point being dragged). */
  pin?: Map<string, [number, number]>,
  /** The plane to solve in. */
  plane: Plane = DEFAULT_PLANE,
): WitnessModel {
  // A finite plane's figures can all be tried, so what the planner did not find there is not there to be solved for.
  if (plane.finite) return { coords: new Map(), energy: Infinity }
  const random = rng([...model.points].sort().join(' ').split('').reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261))
  const pts = [...model.points].sort()
  const cidx = new Map(pts.map((p, i) => [p, i]))
  const n = pts.length
  const constrained = buildConstrainedPairs(model, cidx)
  const shape = indexed(model, cidx)

  let best: { x: Float64Array; energy: number } | null = null

  // A warm start is first moved into the gauge's frame (the first two points at (0,0) and (1,0)) by a
  // similarity, which keeps every fact that held: otherwise the gauge's stiff pull yanks it there in
  // the first steps, and can throw points across the lines they are ordered on.
  if (warmStart && !pin?.size) warmStart = plane.energies.toGauge(warmStart, pts[0], pts[1])

  // If we have warm-start coords for ALL points, try them first as restart 0
  const warmPts = warmStart ? pts.filter(p => warmStart.has(p)) : []
  const hasFullWarm = warmPts.length === n
  const startR = hasFullWarm ? -1 : 0  // -1 = do warm run before random restarts

  for (let r = startR; r < maxRestarts; r++) {
    const x0 = new Float64Array(n * 2)

    if (r < 0) {
      // Warm start: seed all points from previous witness
      for (let i = 0; i < n; i++) {
        const [wx, wy] = warmStart!.get(pts[i])!
        x0[i*2] = wx
        x0[i*2+1] = wy
      }
    } else {
      // Where a restart begins is the plane's: while dragging, near where the figure was; otherwise
      // truly random, so that a warm start that leads nowhere does not decide every run.
      x0.set(plane.domain.start(n, r, random, pin?.size && warmStart ? i => warmStart!.get(pts[i]) : undefined))
    }

    const steps = n > 6 ? 1200 : 800
    // A warm start continues from where the figure was: a short run, so a drag follows the pointer.
    const result = adam(plane, x0, model, shape, pts, cidx, constrained, r < 0 && pin ? 300 : steps, 0.05, pin)
    if (!best || result.energy < best.energy) best = result
    if (best.energy < 1e-4) break
  }

  const { x, energy } = best!
  const coords = new Map<string, [number, number]>(
    pts.map((p, i) => [p, [x[i*2], x[i*2+1]]])
  )
  return { coords, energy }
}
