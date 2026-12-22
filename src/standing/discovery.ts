/**
 * Discovery (decision register, questions 1, 51 and 53): which modules hold in a plane, found by
 * checking figures there, never declared. For each module and plane, a verdict and how it is known:
 *
 *   meaningless  it uses a word the plane does not read (a word taken as given with no reading there,
 *                or a definition that unfolds into one): nothing it says can be put to the plane;
 *   fails        an axiom fails on a figure, its counterexample (satisfaction.ts);
 *   empty        none of its statements has a figure there: every one is true because none applies
 *                (right angles in the affine plane). Empty modules are left out of a theory;
 *   holds        every axiom held on every figure sampled.
 *
 * How it is known: `sampled`, on figures drawn in the plane (the planes elements has are continuous);
 * `every figure` tried, which is certain, for a finite plane; `no figure` found, for an empty module.
 *
 * A module's statements are its axioms and its lemmas. A claim of `false` is skipped (no figure is what
 * it says); a claim that two points are one is tried with them one (satisfaction.ts). A module some of
 * whose statements have figures, but not all, still holds; the record says how many have, for review.
 *
 * The result is a record (library/discovery.json, written by scripts/standing.ts --write), so that a
 * module that starts or stops holding somewhere shows as a diff. Checking it again is slow, so that is
 * done on demand and before a release (`npm run test:full`, tests/discovery.test.ts; question 32).
 */
import type { KnowledgeBase } from '../logic/inference'
import { showRule } from '../logic/rules'
import type { Lemma } from '../language/parser'
import type { Plane } from '../planes/plane'
import { WORDS, meaningOf } from '../figure/words'
import { axiomsOf, satisfies, type AxiomSatisfaction, type AxiomVerdict } from './satisfaction'
import { numericEvidence, uniquenessMerged } from './evidence'

export type DiscoveryVerdict = 'holds' | 'fails' | 'meaningless' | 'empty'

export interface ModuleDiscovery {
  verdict: DiscoveryVerdict
  /** How it is known (absent when meaningless, which is a matter of reading, not of figures). */
  known?: 'sampled' | 'every figure' | 'no figure'
  /** Statements with a figure, of those tried ("1/9"), when some have and some have not: for review. */
  figures?: string
  /** The axioms that fail, as written. */
  failing?: string[]
  /** The words it uses, directly or through definitions, that the plane does not read. */
  unread?: string[]
}

/** Words of logic: read in every plane by the drawing's convention (`eq-point`), or never put to a figure. */
const LOGIC = new Set(['false', 'eq-point', '__object__'])

/** The words of `words`, unfolded through definitions, that the plane does not read. */
export function unreadIn(words: Iterable<string>, kb: KnowledgeBase, plane: Plane): string[] {
  const defined = kb.definitions()
  const seen = new Set<string>(), out = new Set<string>()
  const visit = (w: string) => {
    if (seen.has(w) || LOGIC.has(w)) return
    seen.add(w)
    const d = defined.get(w)
    if (d?.kind === 'definition') { for (const b of d.clause.body) visit(b.name); return }
    const word = WORDS.get(w)
    if (!word || !meaningOf(word, plane.measures)) out.add(w)
  }
  for (const w of words) visit(w)
  return [...out].sort()
}

/** Has an axiom a figure in the plane: a counterexample, or a sample its body held in? Null: not counted. */
function axiomFigure(v: AxiomVerdict, head: string): boolean | null {
  if (head === 'false') return null
  if (v.kind === 'fails') return true
  if (v.kind === 'holds') return v.logic ? null : v.samples > 0
  return false
}

/**
 * Has a lemma a figure in the plane: its hypotheses drawn, the head holding or not? Null: not counted.
 * Drawn by the planner, or else by the numeric solver, as a plane is first read (question 36): the
 * affine plane's ruler has no locus for its equal angles yet (checklist.ts lists such words).
 */
function lemmaFigure(l: Lemma, kb: KnowledgeBase, plane: Plane, samples?: number): boolean | null {
  if (l.head.name === 'false') return null
  try {
    const ev = numericEvidence(uniquenessMerged(l) ?? { ...l, steps: undefined }, kb, samples, plane, { solve: true })
    return ev.kind !== 'none'
  } catch { return false }
}

/**
 * Every module of `modules` in the plane. `lemmas` gives each module's lemmas; the axioms are the kb's
 * (satisfaction.ts, `axiomsOf`), and `tell` is told what was found of each.
 */
export function discover(kb: KnowledgeBase, plane: Plane, modules: readonly { id: string; lemmas: readonly Lemma[] }[], samples?: number, tell?: (axiom: AxiomSatisfaction) => void): Record<string, ModuleDiscovery> {
  const axioms = axiomsOf(kb)
  const rulesOf = new Map<string, typeof axioms>()
  for (const r of kb.allRules()) if (r.module) rulesOf.set(r.module, [...rulesOf.get(r.module) ?? [], r as typeof axioms[number]])
  const out: Record<string, ModuleDiscovery> = {}
  for (const { id, lemmas } of modules) {
    const own = rulesOf.get(id) ?? []
    const words = [...own, ...lemmas.map(l => ({ head: l.head, body: l.hypotheses }))].flatMap(r => [r.head, ...r.body].map(a => a.name))
    const unread = unreadIn(words, kb, plane)
    if (unread.length) { out[id] = { verdict: 'meaningless', unread }; continue }

    const tried = axioms.filter(a => a.module === id).map(rule => ({ rule, verdict: satisfies(rule, kb, plane, samples) }))
    if (tell) for (const t of tried) tell({ ...t, module: id })
    const failing = tried.filter(t => t.verdict.kind === 'fails').map(t => showRule(t.rule))
    const figures = [
      ...tried.map(t => axiomFigure(t.verdict, t.rule.head.name)),
      ...lemmas.map(l => lemmaFigure(l, kb, plane, samples)),
    ].filter((f): f is boolean => f !== null)
    const some = figures.filter(Boolean).length
    const count = some > 0 && some < figures.length ? { figures: `${some}/${figures.length}` } : {}
    const known = plane.finite && tried.every(t => t.verdict.kind !== 'holds' || t.verdict.logic || t.verdict.every) ? 'every figure' as const : 'sampled' as const
    if (failing.length) out[id] = { verdict: 'fails', known, failing, ...count }
    else if (figures.length > 0 && some === 0) out[id] = { verdict: 'empty', known: 'no figure' }
    else out[id] = { verdict: 'holds', ...(figures.length ? { known } : {}), ...count }
  }
  return out
}
