/**
 * The lemmas a plane's theory proves that the reaches do not show it does.
 *
 * A lemma's reach (library/reach.json) is that of one proof, from its own module's scope; and a proof the
 * checker does not write out has none. So a lemma may hold in a plane by a proof of its own there: it is
 * searched for in the plane's theory alone. Only for a lemma with a figure in the plane, on every one of
 * which it holds: without a figure, nothing shows that its conditions can be met there.
 *
 * Worked out once by `scripts/standing.ts --write`, into library/proved.json, which a test holds to the
 * library (tests/proved.test.ts).
 */
import { parseLemmas } from '../language/parser'
import type { ModuleFile } from '../language/library'
import { checkLemma } from '../logic/checker'
import type { KnowledgeBase } from '../logic/inference'
import type { Plane } from '../planes/plane'
import { tried } from './standing'
import { lemmaKey, planeTheory, REACH, theoryKb, within } from './theory'

/** The lemmas a plane's theory proves beyond those whose reach it includes, by their text, in the library's order. The reaches are those on record, unless new ones are given. */
export function provedBeyondReach(plane: Plane, kb: KnowledgeBase, modules: readonly ModuleFile[], reaches: Readonly<Record<string, readonly string[]>> = REACH): string[] {
  const theory = planeTheory(plane, kb), rules = theoryKb(kb, theory)
  return [...new Set(modules.flatMap(m => parseLemmas(m.source)).filter(lemma => {
    const reach = reaches[lemmaKey(lemma)]
    if (reach && within(reach, theory)) return false
    const v = tried({ kind: 'lemma', lemma }, kb, plane)
    // In a finite plane what holds is known to be true, every figure tried; whether it is proved is another question.
    if (v.type !== 'verified' && (v.type !== 'unproven' || !v.samples)) return false
    return checkLemma({ ...lemma, steps: undefined }, rules, undefined, { consistent: () => true, strict: true, distinctNames: true }).result === 'verified'
  }).map(lemmaKey))]
}
