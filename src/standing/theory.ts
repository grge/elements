/**
 * A plane's theory, the theories worked out from the planes, and the lemmas that hold in a plane by
 * their proofs (docs/map.md, *How they meet*, *A lemma's standing*).
 *
 * A plane's theory is the modules that hold in it and whose needs all hold in it too: a module's
 * lemmas are proved from its needs, so only then are they proved there. Which modules hold is
 * discovered (discovery.ts), once, by `scripts/standing.ts --write`, into `library/discovery.json`,
 * which a test holds to the library (tests/standing.test.ts). A module with no `needs` line needs
 * nothing; a module outside the library (none, today) is taken to need the modules its rules use.
 *
 * Nothing is declared: the neutral theory is the theory the Euclidean and hyperbolic planes have in
 * common.
 *
 * A ✓ holds in a plane by its proof when the modules its proof rests on (its reach) are in the plane's
 * theory. The library's lemmas' reaches are worked out once too, into `library/reach.json`.
 */

import { KnowledgeBase } from '../logic/inference'
import { modulesOf } from '../logic/saturate'
import type { Lemma } from '../language/parser'
import type { ModuleFile } from '../language/library'
import { order } from '../language/book'
import type { Plane } from '../planes/plane'
import reach from '../library/reach.json'
import proved from '../library/proved.json'
import discovery from '../library/discovery.json'
import { scopeOf } from '../language/library'
import { libraryModuleFiles } from '../language/libraryLemmas'
import type { ModuleDiscovery } from './discovery'

/** A lemma by its text: `head args: hypothesis args, …`. */
export const lemmaKey = (l: Lemma) =>
  `${l.head.name} ${l.head.args.join(' ')}: ${l.hypotheses.map(h => `${h.name} ${h.args.join(' ')}`).join(', ')}`

/** The modules each library lemma's proof rests on, by its text; absent for one not proved. */
export const REACH: Readonly<Record<string, readonly string[]>> = reach

/** In each plane, the lemmas its theory proves that their reaches do not show it does (standing/proved.ts), by their text. */
export const PROVED: Readonly<Record<string, readonly string[]>> = proved

/** Each plane's discovery, module by module (library/discovery.json): every module of the library. */
export const DISCOVERY: Readonly<Record<string, Readonly<Record<string, ModuleDiscovery>>>> =
  discovery as Record<string, Record<string, ModuleDiscovery>>

/**
 * A plane's theory, in the library's order: the modules that hold in it whose needs (for a module with
 * no `needs` line, the modules its rules use) are all in it. Null for a plane never discovered.
 */
export function theoryOf(planeId: string, kb: KnowledgeBase): string[] | null {
  const column = DISCOVERY[planeId]
  if (!column) return null
  const uses = modulesOf(kb).uses
  const needs = (m: string): Iterable<string> => {
    const file = libraryModuleFiles.find(f => f.id === m)
    return file ? scopeOf(file.needs ?? [], libraryModuleFiles)! : uses.get(m) ?? []
  }
  const theory = new Set(order.filter(m => column[m]?.verdict === 'holds'))
  for (let shrank = true; shrank;) {
    shrank = false
    for (const m of [...theory]) if ([...needs(m)].some(n => !theory.has(n))) { theory.delete(m); shrank = true }
  }
  return order.filter(m => theory.has(m))
}

/** A plane's theory as a set; null when it is every module (the Euclidean plane), so that nothing need be filtered. */
export function planeTheory(plane: Plane, kb: KnowledgeBase): ReadonlySet<string> | null {
  const theory = theoryOf(plane.id, kb)
  return theory === null || theory.length === order.length ? null : new Set(theory)
}

/** The theory some planes have in common: the modules in every one of theirs, in the library's order. */
export function commonTheory(planeIds: readonly string[], kb: KnowledgeBase): string[] {
  const theories = planeIds.map(id => new Set(theoryOf(id, kb) ?? order))
  return order.filter(m => theories.every(t => t.has(m)))
}

/** The theories worked out from the planes, by name: the neutral theory, common to the Euclidean and hyperbolic planes. */
export function namedTheories(kb: KnowledgeBase): Record<string, string[]> {
  return { neutral: commonTheory(['euclidean', 'hyperbolic'], kb) }
}

/** A theory's modules, in the library's order. */
export function theoryModules(modules: readonly ModuleFile[], theory: readonly string[]): ModuleFile[] {
  return modules.filter(m => theory.includes(m.id))
}

/** Does a reach lie within a theory (every module, when the theory is null)? */
export const within = (reach: readonly string[] | undefined, theory: ReadonlySet<string> | null) =>
  theory === null || (!!reach && reach.every(m => theory.has(m)))

/** The library lemmas that hold in a plane by their proofs. */
export function lemmasIn(lemmas: readonly Lemma[], theory: ReadonlySet<string> | null): Lemma[] {
  return theory === null ? [...lemmas] : lemmas.filter(l => within(REACH[lemmaKey(l)], theory))
}

/** A knowledge base as a theory has it: the rules of its modules, and every rule of no module (the user's). */
export function theoryKb(kb: KnowledgeBase, theory: ReadonlySet<string> | null): KnowledgeBase {
  return theory === null ? kb : new KnowledgeBase(kb.allRules().filter(r => !r.module || theory.has(r.module)))
}
