/**
 * Figures in a finite plane (planes/finite/): found by trying its points one name at a time, giving up as
 * soon as a fact fails. There is no locus to slide along and no curve to intersect, so the planner's
 * steps say only how a figure can be thought of as built; where its points are comes from here. In
 * three ways:
 *
 *   everyFigure  all of them: what is true of every one is true, not probable (standing/evidence.ts).
 *                A figure moved by one of the plane's motions is as true as it was, so of the places that
 *                such a motion exchanges, the points already placed staying where they are, one is tried
 *                (planes/finite/incidence.ts, `alike`);
 *   clearest     one to be drawn: many at random, and the one that reads best;
 *   nearest      one with a point dragged to a place, the others moved as few as can be.
 *
 * Distinct names are distinct points, as in every figure.
 */
import type { GroundPredicate } from '../logic/inference'
import { isAuxiliary } from '../logic/names'
import type { Finite, Plane, Point } from '../planes/plane'
import { depictionOf } from './depiction'
import { meaningOf, wordOf, type Meaning } from './words'

/** A figure as the number of each name's point, in the search's order of names. */
type Places = Int16Array

/** The facts of a figure ready to be tried: names in the order they are placed, each with the facts it completes. */
interface Trial {
  names: string[]
  /** By name's turn: does every fact it completes hold? */
  holds: ((at: Places) => boolean)[]
  /** By name's turn: two names placed before it whose line it is on, if a fact says so: only that line's points need trying. */
  on: ([number, number] | null)[]
  finite: Finite
}

/** The facts that say something in the plane, and what they say of fewer points (words.ts, `early`). */
function stated(facts: readonly GroundPredicate[], plane: Plane): { fact: GroundPredicate; meaning: Meaning }[] {
  const out: { fact: GroundPredicate; meaning: Meaning }[] = []
  const add = (fact: GroundPredicate) => {
    const w = wordOf(fact), meaning = w && meaningOf(w, plane.measures)
    if (!meaning) return
    out.push({ fact, meaning })
    meaning.early?.(fact.args).forEach(add)
  }
  facts.forEach(add)
  return out
}

/** Whether a word of up to three points holds of each: worked out once for a plane. */
const tables = new WeakMap<Plane, Map<string, Int8Array>>()
function table(plane: Plane, name: string, meaning: Meaning, arity: number): (at: readonly number[]) => boolean {
  const { places } = plane.finite!, n = places.length
  const ask = (at: readonly number[]) => meaning.holds(plane.measures, at.map(i => places[i][0]), TOL)
  if (arity > 3) return ask
  let of = tables.get(plane)
  if (!of) tables.set(plane, of = new Map())
  const key = `${name} ${arity}`
  let known = of.get(key)
  if (!known) of.set(key, known = new Int8Array(n ** arity).fill(-1))
  const seen = known
  return at => {
    const k = at.reduce((s, i) => s * n + i, 0)
    if (seen[k] < 0) seen[k] = Number(ask(at))
    return seen[k] === 1
  }
}
const TOL = 1e-7

/** The facts to be met by `names`, placed first those that most facts of points already placed tell of. */
function trial(facts: readonly GroundPredicate[], names: readonly string[], plane: Plane, first: readonly string[] = []): Trial {
  const all = stated(facts, plane), order: string[] = [...first], left = new Set(names.filter(p => !first.includes(p)))
  const about = (p: string) => all.filter(({ fact }) => fact.args.includes(p))
  while (left.size) {
    let best = '', most = -1
    for (const p of left) {
      const told = about(p), done = told.filter(({ fact }) => fact.args.every(q => q === p || order.includes(q))).length
      if (done * 100 + told.length > most) { most = done * 100 + told.length; best = p }
    }
    order.push(best); left.delete(best)
  }
  const turn = new Map(order.map((p, i) => [p, i]))
  const holds = order.map((p, i) => {
    const mine = about(p).filter(({ fact }) => fact.args.every(q => turn.get(q)! <= i))
      .map(({ fact, meaning }) => ({ of: fact.args.map(q => turn.get(q)!), ask: table(plane, fact.name, meaning, fact.args.length) }))
    return (at: Places) => mine.every(({ of, ask }) => ask(of.map(k => at[k])))
  })
  const groups: (readonly string[])[] = [], none = () => {}
  for (const { fact } of all) wordOf(fact)?.read?.(fact.args, { collinear: ps => { groups.push(ps) }, equal: none, between: none, together: none, distinct: none, measure: none })
  const on = order.map((p, i): [number, number] | null => {
    for (const g of groups) if (g.includes(p)) { const before = g.map(q => turn.get(q)!).filter(k => k < i); if (before.length > 1) return [before[0], before[1]] }
    return null
  })
  return { names: order, holds, on, finite: plane.finite! }
}

const ALL = new WeakMap<Finite, readonly number[]>()
/** The places the name whose turn it is could have: on a line of points before it, or anywhere. */
function open(t: Trial, i: number, at: Places): readonly number[] {
  const on = t.on[i], line = on ? t.finite.structure.join(at[on[0]], at[on[1]]) : -1
  if (line >= 0) return t.finite.structure.lines[line]
  let all = ALL.get(t.finite)
  if (!all) ALL.set(t.finite, all = t.finite.places.map((_, v) => v))
  return all
}

const coordsOf = ({ names, finite }: Trial, at: Places): Map<string, Point> => new Map(names.map((p, i) => [p, finite.places[at[i]][0]]))

/** Places tried for one question before giving up on trying them all. */
const LIMIT = 2_000_000

export interface Every {
  /** Were all of them tried (or enough: `visit` ended it)? */
  every: boolean
  /** How many were visited, of those that differ by more than a motion of the plane. */
  figures: number
}

/**
 * Every figure in which the facts hold, up to the plane's motions, until `visit` returns true. With
 * `together`, two names can be one point: for a rule, which holds of them too.
 */
export function everyFigure(plane: Plane, facts: readonly GroundPredicate[], names: readonly string[], visit: (figure: Map<string, Point>) => boolean | void, options: { together?: boolean; limit?: number; alike?: boolean } = {}): Every {
  const t = trial(facts, names, plane), n = t.names.length, { structure, places } = t.finite
  const at: Places = new Int16Array(n), used = new Uint8Array(places.length), limit = options.limit ?? LIMIT
  let work = 0, figures = 0, ended = false
  const place = (i: number) => {
    if (i === n) { figures++; ended = !!visit(coordsOf(t, at)); return }
    // Of the places alike as seen from the points placed, one.
    const kind = i < 6 && options.alike !== false ? structure.alike(Array.from(at.subarray(0, i))) : null
    const seen = kind && new Set<number>()
    for (const v of open(t, i, at)) {
      if (used[v] && !options.together) continue
      // Points alike are never ones already placed, so what `used` says of one is so of the rest.
      if (kind) { if (seen!.has(kind[v])) continue; seen!.add(kind[v]) }
      if (++work > limit) return
      at[i] = v
      if (!t.holds[i](at)) continue
      used[v]++
      place(i + 1)
      used[v]--
      if (ended || work > limit) return
    }
  }
  place(0)
  return { every: ended || work <= limit, figures }
}

// ───────────────────────────── one figure ─────────────────────────────

/** A figure to be drawn: its facts, its names in the order it is built, and the lines drawn through them. */
export interface Sought {
  plane: Plane
  facts: readonly GroundPredicate[]
  names: readonly string[]
}

/** Seeded, so that the same facts give the same figure. */
function random(seed: string): () => number {
  let a = 2166136261
  for (let i = 0; i < seed.length; i++) a = Math.imul(a ^ seed.charCodeAt(i), 16777619)
  a = (a >>> 0) % 2147483646 + 1
  return () => (a = (a * 48271) % 2147483647) / 2147483647
}

/** How hard each line is to follow: 0 for one straight strand, more for each further strand and for its bends. */
const efforts = new WeakMap<Finite, number[]>()
function effort(f: Finite, line: number): number {
  let of = efforts.get(f)
  if (!of) efforts.set(f, of = f.strands.map(strands => strands.reduce((sum, s) => {
    let turned = 0
    for (let k = 2; k < s.length; k++) {
      const [a, b, c] = [s[k - 2], s[k - 1], s[k]], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]
      turned += Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]))
    }
    return sum + 1 + turned / Math.PI
  }, -1)))
  return of[line]
}

/** The names each line drawn in the figure is drawn through (depiction.ts). */
function drawnLines(facts: readonly GroundPredicate[]): string[][] {
  const out: string[][] = [], line = (...ps: string[]) => { if (new Set(ps).size > 1) out.push(ps) }, none = () => {}
  for (const f of facts) depictionOf(f)?.draw?.(f.args, {
    line: ps => line(...ps), segment: (a, b) => line(a, b), angle: (a, b, c) => { line(b, a); line(b, c) }, arms: (a, b, c) => { line(b, a); line(b, c) },
    circle: none, circleThrough: none, conic: none, ray: none, horocycle: none, sameLength: none,
  })
  return out
}

/**
 * How well a figure reads. There is no choosing how a line looks, only which lines the figure falls on: the
 * plainest ones, its points well apart, no point on a line that is not said to be, no two lines one
 * that need not be, and a point drawn twice (at the two ends of a rim) only if it must be.
 */
function reads(f: Finite, lines: readonly (readonly string[])[], at: ReadonlyMap<string, number>): number {
  let score = 0
  const { structure: s, places } = f, seen = new Set<number>(), named = [...at].filter(([p]) => !isAuxiliary(p))
  for (const group of lines) {
    const [a, b] = [at.get(group[0]), group.map(p => at.get(p)).find(v => v !== at.get(group[0]))]
    if (a === undefined || b === undefined) continue
    const line = s.join(a, b)
    if (seen.has(line)) continue
    seen.add(line)
    score -= effort(f, line)
    const said = new Set(lines.filter(g => g.some(p => group.includes(p)) && g.every(p => { const v = at.get(p); return v !== undefined && s.on(v, line) })).flat())
    for (const [p, v] of named) if (!said.has(p) && s.on(v, line)) score -= 1.5
  }
  score += seen.size * 0.5
  let near = Infinity
  for (const [p, v] of named) {
    if (places[v].length > 1) score -= 0.6
    for (const [q, w] of named) if (p < q) for (const x of places[v]) for (const y of places[w]) near = Math.min(near, Math.hypot(x[0] - y[0], x[1] - y[1]))
  }
  // Well apart is far enough; of figures as good, the largest.
  return score + (Number.isFinite(near) ? 1.5 * Math.min(near, 0.8) + 0.2 * near : 0)
}

const placed = (names: readonly string[], at: Places) => new Map(names.map((p, i) => [p, at[i]] as const))
const shown = (f: Finite, figure: ReadonlyMap<string, number>): Map<string, Point> => new Map([...figure].map(([p, v]) => [p, f.places[v][0]]))
/** Figures drawn at random to choose from, and the places tried for each. */
const TRIES = 240, WORK = 3000

/** The figure to be drawn, `kept` points where they are: the best of many at random, each made as good as moving one point makes it. Null if there is none. */
export function clearest({ plane, facts, names }: Sought, kept: ReadonlyMap<string, Point> = new Map()): Map<string, Point> | null {
  const f = plane.finite!, held = names.filter(p => kept.has(p))
  const t = trial(facts, names, plane, held), n = names.length, at: Places = new Int16Array(n), used = new Uint8Array(f.places.length)
  if (n > f.places.length) return null
  held.forEach((p, i) => { at[i] = f.indexOf(kept.get(p)!) })
  if (new Set(at.subarray(0, held.length)).size < held.length || !held.every((_, i) => t.holds[i](at))) return null
  // Whether there is one at all is asked of every figure; tried at random, one that is hard to find could be missed.
  if (!held.length && !everyFigure(plane, facts, names, () => true).figures) return null
  const next = random(JSON.stringify([facts, names])), lines = drawnLines(facts)
  let work = 0
  const place = (i: number): boolean => {
    if (i === n) return true
    const from = open(t, i, at), start = Math.floor(next() * from.length)
    for (let k = 0; k < from.length && work < WORK; k++) {
      const v = from[(start + k) % from.length]
      work++
      if (used[v]) continue
      at[i] = v
      if (!t.holds[i](at)) continue
      used[v] = 1
      const done = place(i + 1)
      used[v] = 0
      if (done) return true
    }
    return false
  }
  for (let i = 0; i < held.length; i++) used[at[i]] = 1
  let best: Places | null = null, most = -Infinity
  for (let k = 0; k < TRIES; k++) {
    work = 0
    if (!place(held.length)) { if (k > 8 && !best) break; continue }
    const score = reads(f, lines, placed(t.names, at))
    if (score > most) { most = score; best = at.slice() }
  }
  if (!best) {
    if (held.length) return null
    // Hard to come by at random: the first there is.
    let first: Map<string, Point> | null = null
    everyFigure(plane, facts, names, coords => { first = coords; return true })
    return first
  }
  // One point at a time, wherever else it could be.
  for (let better = true; better;) {
    better = false
    for (let i = held.length; i < n; i++) for (let v = 0; v < f.places.length; v++) {
      const was = best[i]
      if (best.includes(v)) continue
      best[i] = v
      const score = t.holds.every(h => h(best!)) ? reads(f, lines, placed(t.names, best)) : -Infinity
      if (score > most + 1e-9) { most = score; better = true } else best[i] = was
    }
  }
  return shown(f, placed(t.names, best))
}

/** Places tried for one place of a dragged point, while it is dragged. */
const DRAG_WORK = 20_000

/**
 * The figure with `point` as near `to` as it can be, and of those the one that leaves most of the others
 * where they were, the ones built last giving way first (`names` is in the order they are built).
 */
export function nearest({ plane, facts, names }: Sought, now: ReadonlyMap<string, Point>, point: string, to: Point): Map<string, Point> {
  const f = plane.finite!, was = new Map(names.map(p => [p, f.indexOf(now.get(p)!)]))
  const away = (v: number) => Math.min(...f.places[v].map(c => Math.hypot(c[0] - to[0], c[1] - to[1])))
  const gap = (v: number, w: number) => Math.hypot(f.places[v][0][0] - f.places[w][0][0], f.places[v][0][1] - f.places[w][0][1])
  const t = trial(facts, names, plane, [point]), n = names.length
  const from = t.names.map(p => was.get(p)!), dear = t.names.map(p => 1 + 2 * (n - names.indexOf(p)) / n)
  for (const v of f.places.map((_, i) => i).sort((a, b) => away(a) - away(b))) {
    if (v === was.get(point)) break
    const at: Places = new Int16Array(n), used = new Uint8Array(f.places.length)
    let least = Infinity, best: Places | null = null, work = 0
    const place = (i: number, cost: number) => {
      if (cost >= least) return
      if (i === n) { least = cost; best = at.slice(); return }
      const near = [...open(t, i, at)].sort((a, b) => gap(a, from[i]) - gap(b, from[i]))
      for (const w of near) {
        if (++work > DRAG_WORK) return
        if (used[w]) continue
        at[i] = w
        if (!t.holds[i](at)) continue
        used[w] = 1
        place(i + 1, cost + (w === from[i] ? 0 : dear[i] + gap(w, from[i]) / 10))
        used[w] = 0
      }
    }
    at[0] = v; used[v] = 1
    if (t.holds[0](at)) place(1, 0)
    if (best) return shown(f, placed(t.names, best))
  }
  return new Map(now)
}
