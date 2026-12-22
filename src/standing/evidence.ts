/**
 * Numeric evidence for a lemma: does its head hold in figures that satisfy its hypotheses?
 *
 * The hypotheses are unfolded and planned as a construction, like any figure (extraction.ts); a
 * couple of dozen well-spread configurations are sampled, and the head, unfolded too, is evaluated
 * on each. One configuration where it fails refutes the lemma (a counterexample); holding in all of
 * them makes it probably true, not proven. Evidence is only offered when every hypothesis can be
 * drawn: a hypothesis the figure ignores would make a "counterexample" meaningless.
 *
 * In a finite plane there is no sampling: every figure is tried (figure/finite.ts), so what holds is true,
 * and hypotheses with no figure have none (`every`).
 *
 * The drawing takes distinct names for distinct points, so a lemma that is false only in a
 * degenerate configuration (two of its points coinciding) holds in every sample.
 */

import type { GroundPredicate, KnowledgeBase } from '../logic/inference'
import { FreshNames, displayName } from '../logic/names'
import type { Lemma } from '../language/parser'
import { buildModel, configurations, plan, type ConstructionModel, type Point } from '../figure/planner'
import { solve } from '../figure/solver'
import { extract, inPlane } from '../figure/extraction'
import { everyFigure } from '../figure/finite'
import { holds, lineGap, meaningOf, wordOf, MARGIN } from '../figure/words'
import type { Plane } from '../planes/plane'
import { DEFAULT_PLANE } from '../planes'
import { say } from '../text'

export { holds, MARGIN }

/**
 * Evidence carries, where it found one, a witness: a figure in which every hypothesis holds, with a
 * margin against degenerate figures (`isWitness`). Hypotheses that have a figure are consistent, so
 * the checker need not search for a contradiction (checker.ts). A witness needs only the hypotheses,
 * so it is found even when the claim cannot be measured.
 */
export type Evidence =
  | { kind: 'none'; why: string; witness?: Map<string, Point>; every?: boolean }
  | { kind: 'holds'; samples: number; witness?: Map<string, Point>; solved?: boolean; every?: boolean }
  | { kind: 'fails'; samples: number; coords: Map<string, Point>; failing: string; witness?: Map<string, Point>; solved?: boolean }

const SAMPLES = 24


/**
 * Is this figure a witness of these facts? Each must hold (the figure was constructed to make them
 * hold, and checked), and those that rule out degenerate figures must hold with a margin: distinct
 * points well apart, a triangle well clear of a line. A figure that only just scrapes through
 * witnesses nothing.
 */
export function isWitness(facts: readonly GroundPredicate[], coords: ReadonlyMap<string, Point>, plane: Plane = DEFAULT_PLANE): boolean {
  const ps = [...coords.values()]
  if (!ps.length) return false
  const xs = ps.map(p => p[0]), ys = ps.map(p => p[1])
  const size = plane.measures.size ?? Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))
  if (!(size > 0)) return false
  const at = (q: string) => coords.get(q)
  return facts.every(f => {
    const pts = f.args.map(at)
    if (pts.some(p => !p)) return false
    if (!holds(f, coords as Map<string, Point>, plane.measures)) return false
    const apart = wordOf(f)?.apart
    return !apart || apart(plane.measures, pts as Point[], size)
  })
}

/**
 * A claim that two named points are one, read for a figure (decision register, question 51): with them
 * made one. Its hypotheses can have no figure with them apart, which is what it says; a figure of them
 * with the two one shows it applies. Its head is then its first hypothesis, which such a figure meets.
 * Null for any other lemma.
 */
export function uniquenessMerged(lemma: Lemma): Lemma | null {
  const [x, y] = lemma.head.args
  if (lemma.head.name !== 'eq-point' || x === y || !lemma.hypotheses.length) return null
  const rename = (p: Lemma['head']) => ({ ...p, args: p.args.map(a => a === y ? x : a) })
  const hypotheses = lemma.hypotheses.map(rename)
  return { head: hypotheses[0], hypotheses }
}

/** As the page judges a solved figure (useWorkspace's SOLVED_TOL). */
export const SOLVED_TOL = 1e-3

/**
 * A figure of a model by the numeric solver: every fact held to the page's tolerance, every two points
 * apart. Null when the solver finds none.
 */
export function solvedFigure(model: ConstructionModel, facts: readonly GroundPredicate[], plane: Plane): Map<string, Point> | null {
  if (!model.points.length) return null
  const { coords, energy } = solve(model, 12, undefined, undefined, plane)
  if (!(energy < 1e-4)) return null
  const ps = [...coords.values()]
  const size = Math.max(1e-12, ...ps.flatMap(p => ps.map(q => plane.measures.distance(p, q))))
  if (ps.some((p, i) => ps.some((q, j) => j > i && lineGap(plane.measures, p, q) < MARGIN * size))) return null
  const ok = facts.every(f => {
    const w = wordOf(f), at = f.args.map(q => coords.get(q)!)
    const meaning = w && meaningOf(w, plane.measures)
    return !meaning || (meaning.residual ? !(meaning.residual(plane.measures, at) > SOLVED_TOL) : meaning.holds(plane.measures, at, SOLVED_TOL * size))
  })
  return ok ? coords : null
}

/**
 * Evidence in a plane: the hypotheses' figures planned with its tools, the claim measured with its
 * measures. With `solve`, where the planner draws no figure the numeric solver may draw one, as a new
 * plane is first read (decision register, question 36): discovery asks for it, the page does not.
 */
export function numericEvidence(lemma: Lemma, kb: KnowledgeBase, samples = SAMPLES, plane: Plane = DEFAULT_PLANE, options: { solve?: boolean } = {}): Evidence {
  // Hypotheses and head are read like a page's facts (extraction.ts), sharing auxiliary names.
  const fresh = new FreshNames()
  // A hypothesis with no meaning in the plane (a turn, in the disk) cannot be drawn there.
  const given = inPlane(extract(kb, lemma.hypotheses.map(h => ({ name: h.name, args: h.args })), { fresh }), plane)
  if (given.unread.length) return { kind: 'none', why: say('mark.cannot-draw', { word: given.unread[0].name }) }
  const hypotheses = given.constraints

  // Points only the head mentions are arbitrary: free points of the figure.
  const model = buildModel(hypotheses)
  for (const p of lemma.head.args) if (!model.points.includes(p)) model.points.push(p)
  const known = new Set(hypotheses.flatMap(f => f.args))
  const aim = claimOf(lemma.head, kb, plane, fresh, known)
  if (plane.finite) {
    let witness: Map<string, Point> | undefined, bad: { coords: Map<string, Point>; failing: string } | undefined
    const { every, figures } = everyFigure(plane, hypotheses, model.points, coords => {
      witness ??= coords
      const failing = 'goal' in aim && failingIn(aim.goal, coords, plane)
      if (failing) bad = { coords, failing }
      return !!bad || !('goal' in aim)
    })
    if (!witness) return { kind: 'none', why: say('mark.no-figure'), every }
    if (!('goal' in aim)) return { kind: 'none', why: aim.why, witness }
    return bad ? { kind: 'fails', samples: figures, ...bad, witness } : { kind: 'holds', samples: figures, witness, every }
  }
  let figures = configurations(plan(model, { plane }), samples)
  let solved = false
  if (figures.length === 0 && options.solve) {
    const coords = solvedFigure(model, hypotheses, plane)
    if (coords) { figures = [coords]; solved = true }
  }
  const witness = figures.find(coords => isWitness(hypotheses, coords, plane))
  if (figures.length === 0) return { kind: 'none', why: say('mark.no-figure') }
  const how = solved ? { solved } : {}

  if (!('goal' in aim)) return { kind: 'none', why: aim.why, witness }
  for (const coords of figures) {
    const failing = failingIn(aim.goal, coords, plane)
    if (failing) return { kind: 'fails', samples: figures.length, coords, failing, witness, ...how }
  }
  return { kind: 'holds', samples: figures.length, witness, ...how }
}

/**
 * A claim as what is measured of a figure of its hypotheses, whose points are `known`, or why it cannot be.
 * It is evaluated, not drawn: a relation the figure cannot impose can still be measured.
 */
export function claimOf(head: GroundPredicate, kb: KnowledgeBase, plane: Plane, fresh: FreshNames, known: ReadonlySet<string>): { goal: GroundPredicate[] } | { why: string } {
  const claim = extract(kb, [{ name: head.name, args: head.args }], { fresh }), goal = [...claim.constraints, ...claim.unread]
  const measurable = (f: { name: string; args: readonly string[] }) => { const w = wordOf(f); return !!w && !!meaningOf(w, plane.measures) }
  const unmeasurable = goal.find(f => !measurable(f))
  if (unmeasurable) return { why: say('mark.cannot-measure', { word: unmeasurable.name }) }
  // Points the head's own definition introduces would need witnesses: some point exists such that…
  // Unless the word table can measure the head itself.
  if (!goal.some(f => f.args.some(a => a.includes('#') && !known.has(a)))) return { goal }
  const whole = { name: head.name, args: [...head.args] }
  return measurable(whole) ? { goal: [whole] } : { why: say('mark.own-points') }
}

/** The first of a claim's facts to fail on a figure, as it is said. */
export function failingIn(goal: readonly GroundPredicate[], coords: Map<string, Point>, plane: Plane): string | undefined {
  const failing = goal.find(f => !holds(f, coords, plane.measures))
  return failing && `${failing.name} ${failing.args.map(displayName).join(' ')}`
}
