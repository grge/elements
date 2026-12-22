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
import { solve } from '../figure/solver'
import { meaningOf, wordOf, MARGIN } from '../figure/words'
import { numericEvidence, uniquenessMerged } from './evidence'

/** What sampling found of one axiom in a plane. */
export type AxiomVerdict =
  /** It held in every figure sampled (`samples`, 0 when it says no figure can be drawn and none could; `solved`, a figure of the solver's). */
  | { kind: 'holds'; samples: number; solved?: boolean; logic?: boolean }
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
/** As the page judges a solved figure (useWorkspace's SOLVED_TOL). */
const SOLVED_TOL = 1e-3

/** The rule with the names its body says are one point made one, and those hypotheses dropped. */
function merged(rule: Rule): Rule {
  const parent = new Map<string, string>()
  const find = (x: string): string => { const p = parent.get(x); return p && p !== x ? find(p) : x }
  for (const b of rule.body) if (b.name === 'eq-point') { const [x, y] = b.args.map(find); if (x !== y) parent.set(x, y) }
  const rename = (p: Predicate): Predicate => ({ ...p, args: p.args.map(find) })
  return { ...rule, head: rename(rule.head), body: rule.body.filter(b => b.name !== 'eq-point').map(rename) }
}

/** A figure of the body by the numeric solver: every body fact held to the page's tolerance, every two points apart. */
function solvedFigure(body: readonly GroundPredicate[], kb: KnowledgeBase, plane: Plane, fresh: FreshNames): { coords: Map<string, Point>; facts: GroundPredicate[] } | null {
  const given = inPlane(extract(kb, body, { fresh }), plane)
  if (given.unread.length) return null
  const model = buildModel(given.constraints)
  if (!model.points.length) return null
  const { coords, energy } = solve(model, 12, undefined, undefined, plane)
  if (!(energy < 1e-4)) return null
  const ps = [...coords.values()]
  const size = Math.max(1e-12, ...ps.flatMap(p => ps.map(q => plane.measures.distance(p, q))))
  if (ps.some((p, i) => ps.some((q, j) => j > i && plane.measures.distance(p, q) < MARGIN * size))) return null
  const ok = given.constraints.every(f => {
    const w = wordOf(f), at = f.args.map(q => coords.get(q)!)
    const meaning = w && meaningOf(w, plane.measures)
    return !meaning || (meaning.residual ? !(meaning.residual(plane.measures, at) > SOLVED_TOL) : meaning.holds(plane.measures, at, SOLVED_TOL * size))
  })
  return ok ? { coords, facts: given.constraints } : null
}

/** One axiom in a plane. */
export function satisfies(axiom: Rule, kb: KnowledgeBase, plane: Plane = DEFAULT_PLANE, samples?: number): AxiomVerdict {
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
    const solved = solvedFigure(body, kb, plane, fresh)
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
  const solved = solvedFigure(body, kb, plane, fresh)
  if (!solved) return { kind: 'unread', why: 'no figure of its body, by construction or by the solver' }
  const claim = extract(kb, [{ name: rule.head.name, args: rule.head.args }], { fresh })
  const goal = [...claim.constraints, ...claim.unread]
  if (goal.some(f => !wordOf(f) || !meaningOf(wordOf(f)!, plane.measures) || f.args.some(q => !solved.coords.has(q)))) return { kind: 'unread', why: 'its head cannot be measured on the solver\'s figure' }
  const ps = [...solved.coords.values()]
  const size = Math.max(1e-12, ...ps.flatMap(p => ps.map(q => plane.measures.distance(p, q))))
  const failing = goal.find(f => {
    const w = meaningOf(wordOf(f)!, plane.measures)!, at = f.args.map(q => solved.coords.get(q)!)
    return w.residual ? w.residual(plane.measures, at) > SOLVED_TOL : !w.holds(plane.measures, at, SOLVED_TOL * size)
  })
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
