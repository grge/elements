/**
 * Modules (docs/architecture.md, *Modules*). A module is a book file, and a rule's
 * module is the file it is written in (`Rule.module`). Nothing else is declared: which module owns
 * each word, and which modules use which, are worked out from the rules. (What a module needs, its first line, is
 * checked against that: language/needs.ts.)
 *
 *   ownership  A word belongs to the module holding its own rules: those whose body mentions nothing
 *              but the word and the equality (its symmetries, its equivalence axioms, the exchange of
 *              equal points). A defined word belongs to the module holding its definition. Every
 *              primitive word has such a rule; one whose own rules are in two modules, or in none, is
 *              a problem ("one fact, one home").
 *   uses       Module M uses module N when M's rule bodies mention a word N owns. The uses give the
 *              modules a partial order; a cycle is a problem.
 *   crossings  Rules concluding another module's word. They are not uses: they send results back
 *              across, and are what makes a search need a second level.
 *
 * Logic is no module's: `false`, the equality, and the objects.
 *
 * Strata (saturate.ts, `levelOf`): a search runs first the rules of the modules its words need (those
 * owning the goal's and the hypotheses' words, and all they use), then the rest. Scheduling, not
 * meaning: the closure is the same.
 */

import type { Rule } from '../language/parser'
import type { Proof } from './proof'

/** The rules of a book file, each marked with its module. */
export function inModule(rules: readonly Rule[], module: string): Rule[] {
  return rules.map(r => ({ ...r, module }))
}

export type ModuleProblem =
  | { kind: 'two homes'; word: string; modules: string[] }
  | { kind: 'no home'; word: string; modules: string[] }
  | { kind: 'cycle'; modules: string[] }

export interface Crossing { rule: Rule; module: string; word: string; owner: string }

export interface ModuleAnalysis {
  /** The modules, in an order the uses respect (ties by name). */
  modules: string[]
  owner: Map<string, string>
  /**
   * Modules adding own rules to a word another module owns (One parallel, `parallel`): by module, the
   * words it extends. The word's owner is the module with most of its own rules.
   */
  extensions: Map<string, Set<string>>
  uses: Map<string, Set<string>>
  crossings: Crossing[]
  problems: ModuleProblem[]
}

export interface ModuleOptions {
  /** Words read as definitions: owned by the module holding the definition. */
  defined: ReadonlySet<string>
  /** Words of logic, owned by no module (`false`, the equality, the objects). */
  logic: ReadonlySet<string>
}

export function analyseModules(rules: readonly Rule[], options: ModuleOptions): ModuleAnalysis {
  const { defined, logic } = options
  const moduled = rules.filter((r): r is Rule & { module: string } => !!r.module)
  const names = [...new Set(moduled.map(r => r.module))].sort()

  // Own rules: a definition's clause, or a rule mentioning only its head's word and logic. Counted per
  // module, so that a module with a lone own rule for a word another module mostly owns extends it.
  const homes = new Map<string, Map<string, number>>()
  const concludedIn = new Map<string, Set<string>>()
  for (const r of moduled) {
    const w = r.head.name
    if (logic.has(w)) continue
    if (!concludedIn.has(w)) concludedIn.set(w, new Set())
    concludedIn.get(w)!.add(r.module)
    if (defined.has(w) || r.body.every(b => b.name === w || logic.has(b.name))) {
      if (!homes.has(w)) homes.set(w, new Map())
      homes.get(w)!.set(r.module, (homes.get(w)!.get(r.module) ?? 0) + 1)
    }
  }
  const owner = new Map<string, string>()
  const extensions = new Map<string, Set<string>>()
  const problems: ModuleProblem[] = []
  for (const [w, ms] of concludedIn) {
    const h = homes.get(w)
    if (!h) { problems.push({ kind: 'no home', word: w, modules: [...ms].sort() }); continue }
    const ranked = [...h].sort((a, b) => b[1] - a[1])
    if (ranked.length > 1 && (defined.has(w) || ranked[0][1] === ranked[1][1])) {
      problems.push({ kind: 'two homes', word: w, modules: [...h.keys()].sort() })
      continue
    }
    owner.set(w, ranked[0][0])
    for (const [m] of ranked.slice(1)) {
      if (!extensions.has(m)) extensions.set(m, new Set())
      extensions.get(m)!.add(w)
    }
  }

  const uses = new Map(names.map(m => [m, new Set<string>()]))
  const crossings: Crossing[] = []
  for (const r of moduled) {
    for (const b of r.body) {
      const o = owner.get(b.name)
      if (o && o !== r.module) uses.get(r.module)!.add(o)
    }
    const o = owner.get(r.head.name)
    if (o && o !== r.module) crossings.push({ rule: r, module: r.module, word: r.head.name, owner: o })
  }

  // The uses' order: a module after those it uses; modules on a cycle last, reported.
  const order: string[] = [], left = new Set(names)
  while (left.size) {
    const ready = [...left].filter(m => [...uses.get(m)!].every(u => !left.has(u)))
    if (!ready.length) {
      problems.push({ kind: 'cycle', modules: [...left].sort() })
      order.push(...[...left].sort())
      break
    }
    for (const m of ready.sort()) { order.push(m); left.delete(m) }
  }
  return { modules: order, owner, extensions, uses, crossings, problems }
}

/**
 * The modules that words need: those owning them, every module those use, and every module extending
 * a word one of them owns (with what it uses).
 */
export function needs(analysis: ModuleAnalysis, words: Iterable<string>): Set<string> {
  const out = new Set<string>(), todo: string[] = []
  for (const w of words) { const o = analysis.owner.get(w); if (o) todo.push(o) }
  for (;;) {
    while (todo.length) {
      const m = todo.pop()!
      if (out.has(m)) continue
      out.add(m)
      todo.push(...analysis.uses.get(m) ?? [])
    }
    for (const [m, ws] of analysis.extensions ?? []) {
      if (!out.has(m) && [...ws].some(w => out.has(analysis.owner.get(w)!))) todo.push(m)
    }
    if (!todo.length) return out
  }
}

/**
 * A book's list of modules, checked against the uses: each listed module that uses (or extends a word
 * of) a module the list leaves out, with what it is missing. A book must list every module its modules
 * use; nothing is dropped quietly.
 */
export function unlistedUses(analysis: ModuleAnalysis, list: readonly string[]): { module: string; missing: string[] }[] {
  const listed = new Set(list)
  return list.flatMap(m => {
    const missing = [...analysis.uses.get(m) ?? []].filter(u => !listed.has(u)).sort()
    return missing.length ? [{ module: m, missing }] : []
  })
}

/** A problem, as a line for a report or a test. */
export function showProblem(p: ModuleProblem): string {
  return p.kind === 'cycle' ? `a cycle among ${p.modules.join(', ')}` : `${p.word}: ${p.kind} (${p.modules.join(', ')})`
}

/**
 * The modules a proof rests on: its reach (docs/map.md, *A lemma's standing*). The module of each rule
 * it applies; for a step the engine takes by a relation's recognised structure (an equivalence's
 * chain, a difference's solver, an unfolded definition), the modules holding that relation's own rules,
 * which are what the structure was proven from (its owner, and any module extending it); and the modules
 * owning the words the lemma is stated in. A ✓ whose reach a plane's theory includes holds in that plane
 * with no further search.
 */
export function proofModules(proof: Proof, analysis: ModuleAnalysis): Set<string> {
  const out = new Set<string>()
  const ownRules = (word: string) => {
    const o = analysis.owner.get(word)
    if (o) out.add(o)
    for (const [m, words] of analysis.extensions) if (words.has(word)) out.add(m)
  }
  for (const step of proof.steps) {
    if (step.by.kind === 'rule') { if (step.by.rule.module) out.add(step.by.rule.module) }
    else ownRules(step.by.kind === 'solver' ? step.by.relation : step.fact.name)
  }
  for (const f of [proof.goal, ...proof.hypotheses]) { const o = analysis.owner.get(f.name); if (o) out.add(o) }
  return out
}
