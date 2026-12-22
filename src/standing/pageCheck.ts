/**
 * Checking a page: a verdict for each of its `?` lines. The checking worker runs this off the main thread
 * on what the reader writes; how the library's own statements stand is on record (standing.ts), and the
 * tests run its pages through here as well, a check on the record (tests/pageChecks.test.ts).
 *
 * - A lemma's verdict combines the search with numeric evidence (evidence.ts, verdict.ts): a lemma not
 *   derived but failing in a sampled figure is false; holding in every sample, probably true; derived
 *   yet failing in a sample, an alarm (a false axiom or a bug). Evidence comes first: its figures also
 *   witness that the hypotheses are consistent, which spares the checker its search for a contradiction.
 * - A lemma with a written proof has a verdict for each step, then one for itself (checker.ts,
 *   `checkWrittenProof`; constructions on the figures, constructionStep.ts).
 * - Every lemma is checked with the page's rules, as the tests check it: a page with a `needs` line, its
 *   own and what its needs bring in (library.ts, `scopeOf`); any other, the whole book's. The search
 *   runs in strata (logic/modules.ts), so a lemma's own modules come first.
 * - A written proof cites only lemmas above it, so that citations cannot go round in a circle: a book
 *   lemma, the book's lemmas before it; any other, the book's and the page's own found ✓ above it.
 * - A lemma once found ✓ keeps its proof (`KeptProofs`); a later check replays it before it searches.
 *
 * The verdicts carry the proofs found, for the cache and for tests. The page shows a mark for each
 * (marks.ts): what a reader should see of a proof is a question for the redesign (docs/roadmap.md, *Next*).
 */

import { parseSource, type Lemma, type Predicate, type Rule } from '../language/parser'
import { buildRuntimeState } from '../logic/runtime'
import { KnowledgeBase } from '../logic/inference'
import { checkByReplay, checkGroundQuery, checkLemma, checkWrittenProof } from '../logic/checker'
import { showRule } from '../logic/rules'
import type { Proof } from '../logic/proof'
import { proofModules } from '../logic/modules'
import { modulesOf } from '../logic/saturate'
import { libraryLemmas, libraryLemmaModules, libraryModuleFiles } from '../language/libraryLemmas'
import { inScope, scopeOf } from '../language/library'
import { checkConstruction } from '../figure/constructionStep'
import { numericEvidence, type Evidence } from './evidence'
import { DEFAULT_PLANE, PLANES } from '../planes'
import { say } from '../text'
import { verdict, writtenVerdicts, type Verdict } from './verdict'

export interface PageCheckRequest {
  text: string
  rules: readonly Rule[]
  /** The plane the page is read in: its lemmas' evidence is sampled there (the Euclidean, if none). */
  plane?: string
  /** Whether the page's own rules are assumed (not those of a module its plane's theory leaves out). */
  ownRules?: boolean
  /** The library module the page is, for the tests' check of the library: in its scope, beside what its needs bring in. */
  module?: string
  /**
   * For a page gathered from several modules (a word's page: its clauses wherever the book has them),
   * the modules they are written in: it is proved in all their scopes.
   */
  modules?: readonly string[]
}

/** A verdict for one `?` line of the page (0-based). */
export interface PageMark extends Verdict {
  line: number
  /** The proof found, for a ✓ that has one. */
  proof?: Proof
  /** For a ✓ with a proof, the modules it rests on (logic/modules.ts, `proofModules`): which planes it holds in by that proof. */
  reach?: string[]
}

/**
 * Proofs kept from earlier checks, by the lemma's text, the most recent last: a later check
 * replays one before it searches (checker.ts, `checkByReplay`), so an edit elsewhere on the page, which
 * changes the knowledge base, does not send every lemma back to its search.
 */
export class KeptProofs {
  private kept = new Map<string, { proof: Proof; apart: boolean }>()
  constructor(private limit = 200) {}
  get(key: string) { return this.kept.get(key) }
  set(key: string, value: { proof: Proof; apart: boolean }) {
    this.kept.delete(key)
    this.kept.set(key, value)
    if (this.kept.size > this.limit) this.kept.delete(this.kept.keys().next().value!)
  }
}

const lemmaKey = (l: Lemma) =>
  `${l.head.name} ${l.head.args.join(' ')}: ${l.hypotheses.map(h => `${h.name} ${h.args.join(' ')}`).join(', ')}`

/** Each book lemma's place in the book, by its text (the first, if two are written alike). */
const bookPlace = new Map<string, number>()
libraryLemmas.forEach((l, i) => { if (!bookPlace.has(lemmaKey(l))) bookPlace.set(lemmaKey(l), i) })

/** Check every `?` line of the page, calling `emit` with each verdict as it is decided. */
export function checkPage(request: PageCheckRequest, kept: KeptProofs, emit: (mark: PageMark) => void): void {
  const { text } = request
  const plane = PLANES[request.plane ?? ''] ?? DEFAULT_PLANE
  const parsed = parseSource(text)
  const needs = parsed.find(i => i.kind === 'needs')
  // A library module's page needs what its needs line says (nothing, without one); a reader's page
  // without a needs line sees the whole book.
  const scope = scopeOf(needs?.kind === 'needs' ? needs.modules : request.modules ?? (request.module ? [] : undefined), libraryModuleFiles, request.module)
  const rules = inScope(request.rules, scope)
  const runtime = buildRuntimeState(new KnowledgeBase([...rules]), request.ownRules === false ? parsed.filter(i => i.kind !== 'rule') : parsed)
  const present = new Set(rules.flatMap(r => r.module ? [r.module] : []))
  let analysis: ReturnType<typeof modulesOf> | undefined
  const reachOf = (proof: Proof) => [...proofModules(proof, analysis ??= modulesOf(runtime.kb))]

  // Lemmas a written proof may cite above it: for a book lemma, the book's
  // before it; for any other, the book's, which are all ✓, and this page's own found ✓ above it.
  const pageCitable: Lemma[] = []
  const citableFor = (lemma: Lemma) => {
    const place = bookPlace.get(lemmaKey(lemma))
    const book = place !== undefined ? libraryLemmas.slice(0, place) : libraryLemmas
    return [...book.filter((_, i) => !scope || scope.has(libraryLemmaModules[i])), ...(place !== undefined ? [] : pageCitable)]
  }

  for (const item of parsed) {
    if (item.kind !== 'lemma' && item.kind !== 'ground-query') continue
    const line = (item.sourceRef?.startLine ?? 1) - 1
    try {
      if (item.kind === 'ground-query') {
        // Asked of the page's own figure: its evidence is on figures of all the page says.
        let ev: Evidence | null = null
        try { ev = numericEvidence({ head: item.pred, hypotheses: runtime.configuration.allFacts().map(f => ({ name: f.name, args: [...f.args] })) }, runtime.kb, undefined, plane) } catch { ev = null }
        emit({ line, ...verdict(checkGroundQuery(item.pred, runtime.kb, runtime.configuration), ev) })
        continue
      }
      const lemma = item.lemma
      const kb = runtime.kb
      let ev: Evidence | null = null
      try { ev = numericEvidence(lemma, kb, undefined, plane) } catch { ev = null }

      let v: Verdict, proof: Proof | undefined
      if (lemma.steps) {
        // The hypotheses' figure, with the constructions, witnesses that they are consistent; the
        // lemma's own is the evidence.
        const built: Predicate[] = []
        const written = checkWrittenProof(lemma, kb, {
          strict: true, distinctNames: true,
          construct: (step, above, newPoints) => {
            const c = checkConstruction(kb, step, above, newPoints, undefined, plane)
            // A new point that is a named one in every figure is drawn as that one.
            const is = c.is
            if (c.ok) built.push(is ? { ...step, args: step.args.map(a => a === is.point ? is.named : a) } : step)
            return c
          },
          lemmas: citableFor(lemma),
          consistent: () => {
            if (!built.length) return !!ev?.witness
            try { return !!numericEvidence({ head: lemma.head, hypotheses: [...lemma.hypotheses, ...built] }, kb, undefined, plane).witness } catch { return false }
          },
        })
        const vs = writtenVerdicts(written, ev)
        written.steps.forEach((s, i) => emit({ ...vs.steps[i], line: s.line - 1, ...(s.proof ? { proof: s.proof } : {}) }))
        v = vs.head
        proof = written.head.proof
      } else {
        const options = { consistent: () => !!ev?.witness, strict: true, distinctNames: true, explain: true }
        const key = lemmaKey(lemma)
        // A proof kept from an earlier check is replayed only if its rules are all here: one found in
        // another plane's theory (the Euclidean, when the page is read in the disk) is not.
        const kept0 = kept.get(key)
        const keptProof = kept0 && kept0.proof.steps.every(st => st.by.kind !== 'rule' || !st.by.rule.module || present.has(st.by.rule.module)) ? kept0 : undefined
        const check = (keptProof && checkByReplay(lemma, kb, keptProof, showRule, options)) ?? checkLemma(lemma, kb, undefined, options)
        if (check.result === 'verified' && check.proof) kept.set(key, { proof: check.proof, apart: !!check.apart })
        v = verdict(check, ev)
        proof = check.proof
      }
      if (v.type === 'verified' && !bookPlace.has(lemmaKey(lemma))) pageCitable.push(lemma)
      emit({ line, ...v, ...(v.type === 'verified' && proof ? { proof, reach: reachOf(proof) } : {}) })
    } catch (error) {
      emit({ line, type: 'unproven', message: say('mark.uncheckable', { error: `${error}` }) })
    }
  }
}
