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
import { checkLemma, checkWrittenProof, citedLemma, type CheckResponse, type WrittenCheck } from '../logic/checker'
import { proofModules, type ModuleAnalysis } from '../logic/modules'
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

/**
 * The modules a book lemma's ✓ rests on: its reach (logic/modules.ts, `proofModules`), in the library's
 * order. Of a written proof, those of every step, not only of what is left to its head; of a lemma cited,
 * those of its own reach (`reachFor`); of a construction, those of the words it is said in, its point being
 * found on figures. Where some part has no proof written out (explain.ts), the lemma's whole `scope`: it was
 * proved from nothing more.
 */
export function reachOf({ written, head }: BookCheck, analysis: ModuleAnalysis, scope: ReadonlySet<string>, reachFor: (lemma: Lemma) => readonly string[] | undefined): string[] {
  const out = new Set<string>()
  const inOrder = (modules: ReadonlySet<string>) => analysis.modules.filter(m => modules.has(m))
  for (const step of written?.steps ?? []) if (step.result === 'constructed') { const m = analysis.owner.get(step.step.name); if (m) out.add(m) }
  for (const proof of [head.proof, ...(written?.steps ?? []).filter(s => s.result === 'follows').map(s => s.proof)]) {
    if (!proof) return inOrder(scope)
    for (const m of proofModules(proof, analysis)) out.add(m)
    for (const { by } of proof.steps) {
      const cited = by.kind === 'rule' ? citedLemma(by.rule) : undefined
      if (!cited) continue
      const reach = reachFor(cited)
      if (!reach) return inOrder(scope)
      for (const m of reach) out.add(m)
    }
  }
  return inOrder(out)
}
