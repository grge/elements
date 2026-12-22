/**
 * Satisfaction (docs/map.md, *How they meet*): which of the library's axioms hold in a plane, found by
 * sampling. Each axiom is read as a claim, its head from its body, and weighed as a lemma is: figures
 * in which its body holds are drawn in the plane, and its head is measured on each (evidence.ts). A
 * failure is a counterexample, and certain; a pass is evidence. A module holds in a plane when every
 * axiom of it does, and the plane's theory is the modules that hold.
 *
 * An axiom is every rule of a module but a definition's own clause: a definition asserts nothing, so a
 * module of definitions only holds wherever its words can be read. Three readings follow from the
 * drawing's convention that distinct names are distinct points:
 *   - equality's laws (a body saying `eq-point x a`) are logic: the names are made one, and what is
 *     left is sampled (`eq-point a b: eq-point b a` is then nothing at all);
 *   - a rule concluding `false`, or that two named points are one, says its body cannot be drawn with
 *     its points apart: it holds when no figure of its body can be, and a figure that can is its
 *     counterexample;
 *   - a body the planner cannot draw (it would need another order of construction than the one it
 *     chooses) is drawn by the numeric solver instead, as the page does: one figure, held to the page's
 *     tolerance, every two points apart.
 *
 * In a finite plane every figure is tried instead (figure/finite.ts), two names of an axiom at one point
 * among them, for a rule holds of those too: there what holds is certain.
 *
 * Sampling is only as good as its samples, so the matrix is pinned in a test (tests/standing.test.ts):
 * a module that starts or stops holding somewhere fails the suite until someone looks at it.
 */

import type { GroundPredicate, KnowledgeBase } from '../logic/inference'
import { FreshNames, displayName } from '../logic/names'
import type { Predicate, Rule } from '../language/parser'
import type { Plane, Point } from '../planes/plane'
import { DEFAULT_PLANE } from '../planes'
import { extract, inPlane } from '../figure/extraction'
import { buildModel } from '../figure/planner'
import { exactFigure } from '../figure/newton'
import { meaningOf, wordOf } from '../figure/words'
import { claimOf, failingIn, numericEvidence, solvedFigure, uniquenessMerged, SOLVED_TOL } from './evidence'
import { everyFigure } from '../figure/finite'
import { say } from '../text'

/** What sampling found of one axiom in a plane. */
export type AxiomVerdict =
  /** It held in every figure sampled (`samples`, 0 when it says no figure can be drawn and none could; `solved`, a figure of the solver's). */
  | { kind: 'holds'; samples: number; solved?: boolean; logic?: boolean; every?: boolean }
  | { kind: 'fails'; coords: Map<string, Point>; failing: string }
  /** Not sampled: its body cannot be drawn, or its head cannot be measured, in this plane. */
  | { kind: 'unread'; why: string }

export interface AxiomSatisfaction { rule: Rule; module: string; verdict: AxiomVerdict }

/**
 * A module in a plane: every axiom holds; one fails (with its counterexample); some hold and some fail
 * (the module could split there); or none can be read.
 */
export type ModuleSatisfaction = 'holds' | 'fails' | 'mixed' | 'unread'

/** The library's axioms: every rule of a module but a definition's own clause, in order. */
export function axiomsOf(kb: KnowledgeBase): (Rule & { module: string })[] {
  // `false` is logic, not a word: none of its clauses is a definition, whatever the reading of
  // definitions makes of them.
  const clauses = new Set([...kb.definitions()].flatMap(([name, s]) => s.kind === 'definition' && name !== 'false' ? [s.clause] : []))
  return kb.allRules().filter((r): r is Rule & { module: string } => !!r.module && !clauses.has(r))
}

const NO_FIGURE = 'no figure satisfies the hypotheses'
/** The rule with the names its body says are one point made one, and those hypotheses dropped. */
function merged(rule: Rule): Rule {
  const parent = new Map<string, string>()
  const find = (x: string): string => { const p = parent.get(x); return p && p !== x ? find(p) : x }
  for (const b of rule.body) if (b.name === 'eq-point') { const [x, y] = b.args.map(find); if (x !== y) parent.set(x, y) }
  const rename = (p: Predicate): Predicate => ({ ...p, args: p.args.map(find) })
  return { ...rule, head: rename(rule.head), body: rule.body.filter(b => b.name !== 'eq-point').map(rename) }
}

/** A figure of the body by the numeric solver (evidence.ts, `solvedFigure`), with the facts it was drawn from. */
function solvedBody(body: readonly GroundPredicate[], kb: KnowledgeBase, plane: Plane, fresh: FreshNames): { coords: Map<string, Point>; facts: GroundPredicate[] } | null {
  const given = inPlane(extract(kb, body, { fresh }), plane)
  if (given.unread.length) return null
  const coords = solvedFigure(buildModel(given.constraints), given.constraints, plane)
  return coords ? { coords, facts: given.constraints } : null
}

/**
 * An axiom with two of its points opposite, where different points can define no line (`Domain.twin`: the
 * sphere). The planner keeps names apart as points that do define one, so it never draws such a figure,
 * and an axiom false only there would pass (decision register, question 51). Each pair is tried, on
 * figures exact to rounding (figure/newton.ts); the first on which the axiom fails is its counterexample.
 */
function failsOnTwins(rule: Rule, kb: KnowledgeBase, plane: Plane): AxiomVerdict | null {
  if (!plane.domain.twin) return null
  const m = plane.measures
  const names = [...new Set(rule.body.flatMap(b => b.args))].sort()
  const fresh = new FreshNames()
  // Measured, not drawn: every word the plane reads will do, whether or not the planner can place it.
  const facts = ({ constraints, unread }: { constraints: readonly GroundPredicate[]; unread: readonly GroundPredicate[] }) => [...constraints, ...unread]
  const measurable = (f: GroundPredicate) => { const w = wordOf(f); return !!w && !!meaningOf(w, m) }
  const body = facts(extract(kb, rule.body.map(b => ({ name: b.name, args: b.args })), { fresh }))
  // For `false`, any figure of the body is a counterexample.
  const goal = rule.head.name === 'false' ? [] : facts(extract(kb, [{ name: rule.head.name, args: rule.head.args }], { fresh }))
  if (!body.every(measurable) || !goal.every(f => measurable(f) && f.args.every(q => body.some(b => b.args.includes(q))))) return null
  const random = seeded(names.length)
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    const coords = exactFigure(body, plane, random, { twins: [names[i], names[j]] })
    if (!coords) continue
    const failing = rule.head.name === 'false' ? { name: 'false', args: [] }
      : goal.find(f => !meaningOf(wordOf(f)!, m)!.holds(m, f.args.map(q => coords.get(q)!), EXACT_TOL))
    if (failing) return { kind: 'fails', coords, failing: `${failing.name} ${failing.args.map(displayName).join(' ')}`.trim() }
  }
  return null
}

/** What a claim is held to on a figure exact to rounding: looser than the figure, for points close together. */
const EXACT_TOL = 1e-5
const seeded = (seed: number) => { let a = seed + 1; return () => (a = (a * 16807) % 2147483647) / 2147483647 }

/** The first of these facts a solved figure does not meet, to the page's tolerance. */
function failingOn(goal: readonly GroundPredicate[], coords: ReadonlyMap<string, Point>, plane: Plane): GroundPredicate | undefined {
  const ps = [...coords.values()]
  const size = Math.max(1e-12, ...ps.flatMap(p => ps.map(q => plane.measures.distance(p, q))))
  return goal.find(f => {
    const w = meaningOf(wordOf(f)!, plane.measures)!, at = f.args.map(q => coords.get(q)!)
    return w.residual ? w.residual(plane.measures, at) > SOLVED_TOL : !w.holds(plane.measures, at, SOLVED_TOL * size)
  })
}

/** One axiom in a plane; or, `apart`, a lemma read as one, whose names are different points. */
export function satisfies(axiom: Rule, kb: KnowledgeBase, plane: Plane = DEFAULT_PLANE, samples?: number, { apart = false } = {}): AxiomVerdict {
  if (plane.finite) return onEveryFigure(axiom, kb, plane, !apart)
  const verdict = onFigures(axiom, kb, plane, samples)
  return verdict.kind === 'fails' || (verdict.kind === 'holds' && verdict.logic) ? verdict : failsOnTwins(merged(axiom), kb, plane) ?? verdict
}

/** Places tried for an axiom: enough for every figure of any in the book, in the largest finite plane (a few seconds, for the longest). */
const AXIOM_LIMIT = 30_000_000

/** One axiom, on every figure of a finite plane. With `together`, it holds of figures with points together too, and applies (`samples`) where it has one with them apart. */
function onEveryFigure(axiom: Rule, kb: KnowledgeBase, plane: Plane, together: boolean): AxiomVerdict {
  const rule = merged(axiom), [x, y] = rule.head.args, unique = rule.head.name === 'eq-point'
  if (unique && x === y) return { kind: 'holds', samples: 0, logic: true }
  const read = (r: Rule) => {
    const fresh = new FreshNames()
    const given = inPlane(extract(kb, r.body.map(b => ({ name: b.name, args: b.args })), { fresh }), plane)
    return { given, fresh, names: [...new Set([...given.constraints.flatMap(f => f.args), ...(r.head.name === 'false' ? [] : r.head.args)])] }
  }
  const { given, fresh, names } = read(rule)
  if (given.unread.length) return { kind: 'unread', why: say('mark.cannot-draw', { word: given.unread[0].name }) }
  const aim = rule.head.name === 'false' ? null : claimOf(rule.head, kb, plane, fresh, new Set(names))
  if (aim && 'why' in aim) return { kind: 'unread', why: aim.why }
  let bad: { coords: Map<string, Point>; failing: string } | undefined
  const { every } = everyFigure(plane, given.constraints, names, coords => {
    const failing = aim ? failingIn(aim.goal, coords, plane) : 'false'
    if (failing) bad = { coords, failing }
    return !!bad
  }, { together, limit: AXIOM_LIMIT })
  if (bad) return { kind: 'fails', ...bad }
  const one = unique ? uniquenessMerged({ head: rule.head, hypotheses: rule.body }) : null
  const met = one ? read({ ...rule, head: one.head, body: one.hypotheses }) : { given, names }
  const { figures } = everyFigure(plane, met.given.constraints, met.names, () => true)
  return { kind: 'holds', samples: figures, every }
}

/** One axiom, on figures with every two of its points apart. */
function onFigures(axiom: Rule, kb: KnowledgeBase, plane: Plane, samples?: number): AxiomVerdict {
  const rule = merged(axiom)
  const [x, y] = rule.head.args
  if (rule.head.name === 'eq-point' && x === y) return { kind: 'holds', samples: 0, logic: true }
  const lemma = { head: rule.head, hypotheses: rule.body }
  const body = rule.body.map(b => ({ name: b.name, args: b.args }))
  const fresh = new FreshNames()

  if (rule.head.name === 'false' || rule.head.name === 'eq-point') {
    // What it says: no figure of its body, with its points apart. A figure is its counterexample.
    // Sampled with a claim that holds wherever its body does: its first fact (for `false`, which is no
    // word to measure), or that the two points are apart.
    const claim = rule.head.name === 'false' ? rule.body[0] : { name: 'distinct', args: [x, y] }
    if (!claim) return { kind: 'unread', why: 'an empty body' }
    const evidence = numericEvidence({ head: claim, hypotheses: rule.body }, kb, samples, plane)
    if (evidence.kind === 'holds') return { kind: 'fails', coords: evidence.witness ?? new Map(), failing: rule.head.name === 'false' ? 'false' : `${displayName(x)} and ${displayName(y)} apart` }
    if (evidence.kind === 'fails') return { kind: 'holds', samples: evidence.samples }
    if (evidence.why !== NO_FIGURE) return { kind: 'unread', why: evidence.why }
    const solved = solvedBody(body, kb, plane, fresh)
    if (solved) return { kind: 'fails', coords: solved.coords, failing: 'a figure of its body (the solver\'s)' }
    // It holds. Whether it applies: a claim that two points are one is tried with them one
    // (decision register, question 51); a figure then shows its body can be met.
    const one = rule.head.name === 'eq-point' ? uniquenessMerged({ head: rule.head, hypotheses: rule.body }) : null
    const merged = one ? numericEvidence(one, kb, samples, plane) : null
    return { kind: 'holds', samples: merged?.witness ? 1 : 0 }
  }

  const evidence = numericEvidence(lemma, kb, samples, plane)
  if (evidence.kind === 'holds') return { kind: 'holds', samples: evidence.samples }
  if (evidence.kind === 'fails') return { kind: 'fails', coords: evidence.coords, failing: evidence.failing }
  if (evidence.why !== NO_FIGURE) return { kind: 'unread', why: evidence.why }
  // The planner drew no figure of the body: the solver may.
  const solved = solvedBody(body, kb, plane, fresh)
  if (!solved) return { kind: 'unread', why: 'no figure of its body, by construction or by the solver' }
  const claim = extract(kb, [{ name: rule.head.name, args: rule.head.args }], { fresh })
  const goal = [...claim.constraints, ...claim.unread]
  if (goal.some(f => !wordOf(f) || !meaningOf(wordOf(f)!, plane.measures) || f.args.some(q => !solved.coords.has(q)))) return { kind: 'unread', why: 'its head cannot be measured on the solver\'s figure' }
  const failing = failingOn(goal, solved.coords, plane)
  return failing ? { kind: 'fails', coords: solved.coords, failing: `${failing.name} ${failing.args.map(displayName).join(' ')}` }
    : { kind: 'holds', samples: 1, solved: true }
}

/** Every axiom of the library in a plane, and each module's satisfaction there. */
export function satisfaction(kb: KnowledgeBase, plane: Plane = DEFAULT_PLANE, samples?: number): { axioms: AxiomSatisfaction[]; modules: Map<string, ModuleSatisfaction> } {
  const axioms = axiomsOf(kb).map(rule => ({ rule, module: rule.module, verdict: satisfies(rule, kb, plane, samples) }))
  const modules = new Map<string, ModuleSatisfaction>()
  for (const m of new Set(axioms.map(a => a.module))) {
    const kinds = new Set(axioms.filter(a => a.module === m).map(a => a.verdict.kind))
    modules.set(m, kinds.has('fails') ? (kinds.has('holds') ? 'mixed' : 'fails') : kinds.has('holds') ? 'holds' : 'unread')
  }
  return { axioms, modules }
}
