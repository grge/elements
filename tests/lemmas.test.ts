/**
 * Every lemma in the book must be provable, as the app checks it: derived, with a witness, a figure in
 * which every hypothesis holds (standing/evidence.ts). Here the search for a contradiction still runs
 * in full, so a false axiom still shows even though the app no longer searches; and every fact the
 * closure derives about the lemma's points must hold in the witness.
 *
 * Every regression lemma (tests/fixtures/regression.geo) must be provable too, except the ones listed
 * below as expected to fail.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma, checkWrittenProof } from '../src/logic/checker'
import { checkConstruction } from '../src/figure/constructionStep'
import { numericEvidence } from '../src/standing/evidence'
import { holds, wordOf } from '../src/figure/words'
import { parseLemmas, type Lemma } from '../src/language/parser'
import { inScope, scopeOf } from '../src/language/library'
import { library, libraryLemmas, libraryRules, overBudget, regressionLemmas } from './library'

const kb = new KnowledgeBase(libraryRules)

/**
 * The knowledge base each book lemma is proved from: its module and what the module's needs bring in
 * (decision register, question 5); for a module with no `needs` line, the whole book, until the new
 * library replaces today's.
 */
const kbOf = new Map<Lemma, KnowledgeBase>()
/** Each book lemma's module, and its scope (undefined: the whole book). */
const moduleOf = new Map<Lemma, string>(), scopeOfLemma = new Map<Lemma, Set<string> | undefined>()
{
  // libraryLemmas are the modules' lemmas, module by module, in order.
  let i = 0
  for (const m of library) {
    const scope = scopeOf(m.needs, library, m.id)
    const own = scope ? new KnowledgeBase(inScope(libraryRules, scope)) : kb
    for (const _ of parseLemmas(m.source)) {
      const l = libraryLemmas[i++]
      kbOf.set(l, own); moduleOf.set(l, m.id); scopeOfLemma.set(l, scope)
    }
  }
  if (i !== libraryLemmas.length) throw new Error('the book\'s lemmas and its modules\' disagree')
}

const expectedFalse = new Set([
  'eq-point a b: -',
  'between a b c: collinear a b c',
  'eq-point a b: eq-length a c b c',
  'collinear a c d: collinear a b c, collinear a b d',
  'eq-length a b b c: circle a b c',
  'midpoint m a b: between a m b',
  'eq-triangle a b c: circle a b c',
  'eq-length a e b c: march a b c d e',
  'between a b d: vesica a b c d',
  // Known gap: true only for a != c; the language cannot say that yet.
  'collinear a b d: between a b c, collinear a c d',
])

const show = (l: Lemma) =>
  `${l.head.name} ${l.head.args.join(' ')}: ${l.hypotheses.map(h => `${h.name} ${h.args.join(' ')}`).join(', ') || '-'}`

const provable = (l: Lemma) => checkLemma(l, kb).result === 'verified'

/**
 * Checks are long and synchronous (chapter 4's Pythagoras takes about 12 s). Yielding to the event loop
 * before each lets the worker answer the test runner, which gives up on a worker silent for a minute.
 */
const yieldToRunner = () => new Promise(resolve => setTimeout(resolve, 0))

describe('the book', () => {
  for (const lemma of libraryLemmas) {
    const test = overBudget.has(show(lemma)) ? it.skip : it
    test(`✓ ? ${show(lemma)}`, async () => {
      await yieldToRunner()
      const kb = kbOf.get(lemma)!
      // Derived (as the page derives it: under the convention that different names are different
      // points, where it must), and no contradiction found by the full search (which may run out of
      // budget).
      // A written proof: every step shown, every construction allowed, citing the lemmas before it.
      const written = lemma.steps ? checkWrittenProof(lemma, kb, {
        strict: true, distinctNames: true,
        lemmas: libraryLemmas.slice(0, libraryLemmas.indexOf(lemma)).filter(l => scopeOfLemma.get(lemma)?.has(moduleOf.get(l)!) ?? true),
        construct: (s, above, np) => checkConstruction(kb, s, above, np),
      }) : null
      expect(written?.steps.filter(s => s.result === 'not-shown' || s.result === 'refused').map(s => `l. ${s.line}`) ?? []).toEqual([])
      const check = written ? written.head : checkLemma(lemma, kb, undefined, { strict: true, distinctNames: true })
      expect(['verified', 'unshown']).toContain(check.result)
      // A witness, as the app requires instead of the search.
      const { witness } = numericEvidence(lemma, kb)
      expect(witness, 'no figure of the hypotheses').toBeTruthy()
      // What the closure derived about the lemma's own points holds in the witness: otherwise an axiom
      // is false, or there is a bug.
      const failing = check.facts.filter(f => wordOf(f) && f.args.every(a => !a.includes('#') && witness!.has(a)) && !holds(f, witness!))
      expect(failing.map(f => `${f.name} ${f.args.join(' ')}`)).toEqual([])
    }, 120_000)   // the full search for a contradiction runs to the budget of work (about 45 s at most)
  }
})

describe('regression lemmas', () => {
  for (const lemma of regressionLemmas) {
    const key = show(lemma)
    if (expectedFalse.has(key)) {
      it(`✗ ? ${key} (should not be provable)`, async () => { await yieldToRunner(); expect(provable(lemma)).toBe(false) }, 30000)
    } else {
      it(`✓ ? ${key}`, async () => { await yieldToRunner(); expect(provable(lemma)).toBe(true) }, 30000)
    }
  }

  it('lists only expected failures that exist', () => {
    const keys = new Set(regressionLemmas.map(show))
    expect([...expectedFalse].filter(k => !keys.has(k))).toEqual([])
  })
})
