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
import { allRules, bookLemmas, firstPlaneOf, libraryRules, overBudget, regressionLemmas, scopedKb } from './library'
import { DRAWABILITY, undrawable } from '../src/standing/drawability'
import { lemmaKey, REACH } from '../src/standing/theory'
import { checkBookLemma } from '../src/standing/bookCheck'
import { proofModules, type ModuleAnalysis } from '../src/logic/modules'
import { modulesOf } from '../src/logic/saturate'

const kb = new KnowledgeBase(libraryRules)


const expectedFalse = new Set([
  'eq-point a b: -',
  'between a b c: collinear a b c',
  'eq-point a b: eq-length a c b c',
  'collinear a c d: collinear a b c, collinear a b d',
  'eq-length a b b c: circle a b c',
  'midpoint m a b: between a m b',
  'equilateral a b c: circle a b c',
  'eq-length a e b c: double a b c, double b c d, double c d e',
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

let modules: ModuleAnalysis | undefined
const analysis = () => modules ??= modulesOf(new KnowledgeBase(allRules))

describe('the book', () => {
  for (const { lemma, module, citable } of bookLemmas) {
    const test = overBudget.has(show(lemma)) ? it.skip : it
    test(`✓ ? ${show(lemma)}`, async () => {
      await yieldToRunner()
      const kb = scopedKb(module), plane = firstPlaneOf(module)
      // Drawn in its first plane, unless the drawability record lists it (decision register, question
      // 38): and then not drawable still, or the record is out of date.
      const listed = DRAWABILITY[lemmaKey(lemma)]
      const { why, evidence } = undrawable(lemma, kb, plane)
      expect(why ?? undefined, listed ? 'drawn now: regenerate library/drawability.json (scripts/standing.ts --write)' : 'no figure of the hypotheses').toEqual(listed)
      // Derived (as the page derives it: under the convention that different names are different
      // points, where it must), and no contradiction found by the full search (which may run out of
      // budget). A written proof: every step shown, every construction allowed, citing the lemmas
      // before it (standing/bookCheck.ts).
      const { written, head: check } = checkBookLemma(lemma, kb, { citable, plane, drawn: !listed })
      expect(written?.steps.filter(s => s.result === 'not-shown' || s.result === 'refused').map(s => `l. ${s.line}`) ?? []).toEqual([])
      expect(['verified', 'unshown']).toContain(check.result)
      // Its reach, as the page reads it (library/reach.json): the modules its proof rests on. A lemma
      // stated twice has the first one's.
      const key = lemmaKey(lemma)
      if (bookLemmas.find(b => lemmaKey(b.lemma) === key)!.lemma === lemma) {
        const reach = check.result === 'verified' && check.proof ? [...proofModules(check.proof, analysis())].sort((x, y) => analysis().modules.indexOf(x) - analysis().modules.indexOf(y)) : undefined
        expect(REACH[key], 'regenerate library/reach.json (scripts/standing.ts --write)').toEqual(reach)
      }
      // What the closure derived about the lemma's own points holds in the witness: otherwise an axiom
      // is false, or there is a bug.
      const witness = evidence?.witness
      if (!witness) return
      const failing = check.facts.filter(f => wordOf(f) && f.args.every(a => !a.includes('#') && witness.has(a)) && !holds(f, witness, plane!.measures))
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
