/**
 * A plane's theory, and the lemmas that hold in it by their proofs (docs/map.md, *A lemma's standing*).
 *
 * A plane's theory is the modules that hold in it. The Euclidean plane's is every module. The disk's is
 * taken, until phase 2.3 measures it (satisfaction in two planes), to be the neutral theory and the
 * modules of definitions only, which assert nothing: what the map expects it to be.
 *
 * A ✓ holds in a plane by its proof when the modules its proof rests on (its reach) are in the plane's
 * theory. The library's lemmas' reaches are worked out once, by `scripts/standing.ts --write-reach`,
 * into `library/reach.json`, which a test holds to the library (tests/standing.test.ts): the page reads
 * them there rather than search every lemma again.
 */

import type { KnowledgeBase } from '../logic/inference'
import type { Lemma } from '../language/parser'
import { order, theories } from '../language/library'
import type { Plane } from '../planes/plane'
import reach from '../library/reach.json'
import { axiomsOf } from './satisfaction'

/** A lemma by its text: `head args: hypothesis args, …`. */
export const lemmaKey = (l: Lemma) =>
  `${l.head.name} ${l.head.args.join(' ')}: ${l.hypotheses.map(h => `${h.name} ${h.args.join(' ')}`).join(', ')}`

/** The modules each library lemma's proof rests on, by its text; absent for one not proved. */
export const REACH: Readonly<Record<string, readonly string[]>> = reach

/** A plane's theory: the modules that hold in it; null for every module (the Euclidean plane). */
export function planeTheory(plane: Plane, kb: KnowledgeBase): ReadonlySet<string> | null {
  if (plane.id === 'euclidean') return null
  const withAxioms = new Set(axiomsOf(kb).map(r => r.module))
  return new Set([...theories.neutral, ...order.filter(m => !withAxioms.has(m))])
}

/** Does a reach lie within a theory (every module, when the theory is null)? */
export const within = (reach: readonly string[] | undefined, theory: ReadonlySet<string> | null) =>
  theory === null || (!!reach && reach.every(m => theory.has(m)))

/** The library lemmas that hold in a plane by their proofs. */
export function lemmasIn(lemmas: readonly Lemma[], theory: ReadonlySet<string> | null): Lemma[] {
  return theory === null ? [...lemmas] : lemmas.filter(l => within(REACH[lemmaKey(l)], theory))
}
