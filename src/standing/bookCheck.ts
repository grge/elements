/**
 * A book lemma checked as the tests and the standing script check it, so that the reach the script
 * records (library/reach.json) is the reach of the proof the tests require.
 *
 * From its module's scope (decision register, question 5), under the convention that different names
 * are different points, with its proof. A written proof by its steps, the lemmas before it in scope
 * citable, its constructions checked on figures in its module's first plane; for a lemma not drawn yet
 * (standing/drawability.ts) there are no figures, so its constructions are granted, the new points
 * not taken as apart, and the proof must go through then.
 */
import type { KnowledgeBase } from '../logic/inference'
import type { Lemma } from '../language/parser'
import type { Plane } from '../planes/plane'
import { checkLemma, checkWrittenProof, type CheckResponse, type WrittenCheck } from '../logic/checker'
import { checkConstruction } from '../figure/constructionStep'

export interface BookCheck {
  /** The written proof's steps, when it has one. */
  written: WrittenCheck | null
  /** The verdict on its head, with the proof. */
  head: CheckResponse
}

export function checkBookLemma(lemma: Lemma, kb: KnowledgeBase, how: { citable: readonly Lemma[]; plane?: Plane; drawn: boolean }): BookCheck {
  const granted = () => ({ ok: true, apart: false, determined: true, existence: 'witnessed' as const })
  const written = lemma.steps ? checkWrittenProof(lemma, kb, {
    strict: true, distinctNames: true, explain: true, lemmas: [...how.citable],
    construct: how.drawn ? (s, above, np) => checkConstruction(kb, s, above, np, undefined, how.plane) : granted,
  }) : null
  return { written, head: written ? written.head : checkLemma(lemma, kb, undefined, { strict: true, distinctNames: true, explain: true }) }
}
