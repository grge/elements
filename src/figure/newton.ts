/**
 * Figures found by Newton's method: from points at random, the equations of some facts met exactly, to
 * rounding, and the rest checked. For checking what is true of a plane, not for drawing: the figure is
 * whatever it comes to, and may be ugly. The solver (solver.ts) finds figures good to look at, but only
 * near enough for the eye, and a claim about points close together needs better (standing/satisfaction.ts).
 * It names no word: the word table says how far each fact is from holding (words.ts, `gapsOf`).
 */

import type { GroundPredicate } from '../logic/inference'
import type { Plane, Point } from '../planes/plane'
import { gapsOf, lineGap, meaningOf, wordOf, MARGIN } from './words'

/** Two points held to define no line (`Domain.twin`): the second is the first's. */
export type Twins = readonly [string, string]

const ROUNDS = 60
/** Where to stop; what an equation is met to; and the tolerance every fact is then held to. */
const DONE = 1e-13, MET = 1e-10, HOLDS = 1e-7
/** How far apart its points are, at least: closer, and what is true of them is lost in the rounding. */
const APART = 100 * MARGIN
/** And how clearly a condition is met (three points off a line, four off a circle): only just, and what follows from it is loose. */
const CLEAR = 20 * MARGIN

/**
 * A figure of `facts` in a plane, every two of its points apart (but `twins`), or null when `starts`
 * tries find none. Every fact must have a meaning there.
 */
export function exactFigure(facts: readonly GroundPredicate[], plane: Plane, random: () => number, { twins, starts = 40 }: { twins?: Twins; starts?: number } = {}): Map<string, Point> | null {
  const m = plane.measures
  const names = [...new Set(facts.flatMap(f => f.args))].filter(p => p !== twins?.[1])
  const n = names.length * 2
  const place = (x: readonly number[]) => {
    const at = new Map(names.map((p, i) => [p, [x[2 * i], x[2 * i + 1]] as Point]))
    if (twins) at.set(twins[1], plane.domain.twin!(at.get(twins[0])!))
    return at
  }
  const off = (x: readonly number[]) => {
    const at = place(x)
    return facts.flatMap(f => gapsOf(f, m, f.args.map(p => at.get(p)!))).map(v => Number.isFinite(v) ? v : 1)
  }
  const size = (r: readonly number[]) => r.reduce((s, v) => s + v * v, 0)

  for (let start = 0; start < starts; start++) {
    let x = names.flatMap(() => plane.domain.sample(random))
    let r = off(x), damping = 1e-3
    for (let round = 0; round < ROUNDS && size(r) > DONE * DONE; round++) {
      // Levenberg and Marquardt's step: (JᵀJ + λ)dx = −Jᵀr, the slopes by differences.
      // A step shorter than what is left to go, for a gap is often a size, with a corner where it is none.
      const J = r.map(() => new Array<number>(n)), short = Math.min(1e-7, Math.max(1e-11, 1e-2 * Math.sqrt(size(r))))
      for (let k = 0; k < n; k++) {
        const h = short * Math.max(1, Math.abs(x[k])), y = [...x]
        y[k] += h
        off(y).forEach((v, i) => { J[i][k] = (v - r[i]) / h })
      }
      const A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => r.reduce((s, _v, e) => s + J[e][i] * J[e][j], 0)))
      const b = Array.from({ length: n }, (_, i) => -r.reduce((s, v, e) => s + J[e][i] * v, 0))
      let better = false
      const before = size(r)
      for (let tries = 0; tries < 8 && !better; tries++) {
        const dx = solveLinear(A.map((row, i) => row.map((v, j) => i === j ? v + damping * (v + 1e-9) : v)), b)
        const y = x.map((v, i) => v + dx[i]), s = off(y)
        if (size(s) < size(r)) { x = y; r = s; damping = Math.max(1e-12, damping / 10); better = true } else damping *= 10
      }
      // Nearer by next to nothing: as near as rounding lets it come, or stuck where there is no figure.
      if (!better || size(r) > 0.98 * before || (size(r) < MET * MET && size(r) > 0.1 * before)) break
    }
    if (size(r) > MET * MET) continue
    const at = place(x), ps = [...at]
    const twin = (p: string, q: string) => !!twins && twins.includes(p) && twins.includes(q)
    if (ps.some(([p, u], i) => ps.slice(i + 1).some(([q, v]) => (twin(p, q) ? m.distance(u, v) : lineGap(m, u, v)) < APART))) continue
    if (facts.every(f => {
      const w = meaningOf(wordOf(f)!, m)!, places = f.args.map(p => at.get(p)!)
      return w.holds(m, places, HOLDS) && (gapsOf(f, m, places).length > 0 || w.holds(m, places, CLEAR))
    })) return at
  }
  return null
}

/** Ax = b, by elimination with the largest pivot; a direction nothing settles is left alone. */
function solveLinear(A: number[][], b: readonly number[]): number[] {
  const n = b.length, M = A.map((row, i) => [...row, b[i]])
  for (let i = 0; i < n; i++) {
    let k = i
    for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[k][i])) k = j
    ;[M[i], M[k]] = [M[k], M[i]]
    if (Math.abs(M[i][i]) < 1e-300) continue
    for (let j = i + 1; j < n; j++) { const f = M[j][i] / M[i][i]; if (f) for (let c = i; c <= n; c++) M[j][c] -= f * M[i][c] }
  }
  const x = new Array<number>(n).fill(0)
  for (let i = n - 1; i >= 0; i--) {
    if (Math.abs(M[i][i]) < 1e-300) continue
    x[i] = (M[i][n] - x.reduce((s, v, j) => j > i ? s + v * M[i][j] : s, 0)) / M[i][i]
  }
  return x
}
