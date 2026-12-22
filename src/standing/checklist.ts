/**
 * The drawing checklist (decision register, question 38): in each plane, how each word of its theory is
 * drawn, on its own points, and for each module of the theory whether all its words are. A word its
 * plane's construction tools do not draw, or draw only through the solver, is work for the planner, not
 * a bar to the module.
 *
 * The record (library/drawing.json) is written by scripts/standing.ts --write, and the tests hold it to
 * the code both ways, so a tool that starts to draw a word shows as a diff. drawability.ts is the same
 * question asked of whole lemmas, in one plane each.
 */
import type { KnowledgeBase, GroundPredicate } from '../logic/inference'
import type { ModuleFile } from '../language/library'
import { parseLemmas, parseRules, type Predicate } from '../language/parser'
import type { Plane } from '../planes/plane'
import { extract, inPlane } from '../figure/extraction'
import { buildModel, configurations, plan } from '../figure/planner'
import { solvedFigure } from './evidence'

/** With the plane's construction tools; only by the numeric solver; neither finds a figure; or it is only measured, nothing drawing it. */
export type Drawn = 'tools' | 'solver' | 'no figure' | 'measured'

export interface PlaneChecklist {
  words: Record<string, Drawn>
  /** The theory's modules in order: the words each uses that the tools do not draw. Empty when all are. */
  modules: Record<string, string[]>
}

/** Words that say nothing to draw: two names one point, two points apart, a contradiction. */
const SILENT = new Set(['eq-point', 'distinct', 'false'])

/** Tries at a figure before a word is taken as not drawn by the tools. */
const SAMPLES = 4

/** How a word is drawn in a plane, said of points of its own. */
export function drawnIn(word: string, arity: number, kb: KnowledgeBase, plane: Plane): Drawn {
  const points = Array.from({ length: arity }, (_, i) => `p${i + 1}`)
  const fact: GroundPredicate = { name: word, args: points }
  const read = inPlane(extract(kb, [fact]), plane)
  if (read.unread.length) return 'measured'
  const model = buildModel(read.constraints, points)
  if (configurations(plan(model, { plane }), SAMPLES).length) return 'tools'
  return solvedFigure(model, read.constraints, plane) ? 'solver' : 'no figure'
}

/** The words a module's statements use, in order, with how many points each takes. */
function wordsOf(m: ModuleFile): Map<string, number> {
  const out = new Map<string, number>()
  const see = (p: Predicate) => { if (!SILENT.has(p.name) && !out.has(p.name)) out.set(p.name, p.args.length) }
  for (const r of parseRules(m.source)) { see(r.head); r.body.forEach(see) }
  for (const l of parseLemmas(m.source)) { see(l.head); l.hypotheses.forEach(see); l.steps?.forEach(s => see(s.pred)) }
  return out
}

/** A plane's checklist, over the modules of its theory. */
export function checklist(plane: Plane, kb: KnowledgeBase, modules: readonly ModuleFile[], theory: ReadonlySet<string>): PlaneChecklist {
  const words: Record<string, Drawn> = {}, lists: Record<string, string[]> = {}
  for (const m of modules) {
    if (!theory.has(m.id)) continue
    const used = wordsOf(m)
    for (const [w, arity] of used) words[w] ??= drawnIn(w, arity, kb, plane)
    lists[m.id] = [...used.keys()].filter(w => words[w] !== 'tools')
  }
  return { words, modules: lists }
}
