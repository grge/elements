/**
 * Proofs (src/logic/proof.ts, engine.md): every book lemma's check, as the page makes it, gives a proof
 * whose every step is a hypothesis or an earlier step, and which replays: checked step by step on a
 * store that fires no rule.
 */
import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { checkByReplay, checkLemma, checkWrittenProof } from '../src/logic/checker'
import { checkConstruction } from '../src/figure/constructionStep'
import { showRule } from '../src/logic/rules'
import { Saturation, prepare } from '../src/logic/saturate'
import { replay, showProof } from '../src/logic/proof'
import { parseLemmas, type Lemma } from '../src/language/parser'
import { bookLemmas, libraryRules, overBudget, scopedKb } from './library'
import { DRAWABILITY } from '../src/standing/drawability'
import { lemmaKey } from '../src/standing/theory'

const kb = new KnowledgeBase(libraryRules)
const show = (l: Lemma) => `${l.head.name} ${l.head.args.join(' ')}: ${l.hypotheses.map(h => `${h.name} ${h.args.join(' ')}`).join(', ')}`
const kbAgain = new KnowledgeBase(structuredClone(libraryRules))
const fresh = () => new Saturation(prepare(kb), {})
const yieldToRunner = () => new Promise(resolve => setTimeout(resolve, 0))

/**
 * Book lemmas the checker verifies whose proof explain.ts cannot yet give, or gives with a step read
 * through the equality being proved (two points found one, then facts read through that): a gap in the
 * explanation, not in the proof. Listed, so the suite says when one is fixed.
 */
const unexplained = new Set([
  'eq-point x y: triangle a b c, meet x a b c d, meet y a b c d',
  'eq-point d e: parallelogram a b c d, parallelogram a b c e',
  'eq-point b c: between a b c, eq-length a b a c',
  'collinear c f g: triangle a b c, collinear b c d, collinear c a e, collinear a b f, meet g a d b e',
  'eq-point p q: inverse p q a b c, concyclic a b c p',
  'collinear o d h: eq-cross-ratio a b c d a f g h, triangle a b f, collinear o b f, collinear o c g, triangle o a b, triangle o a f',
])

describe('every book lemma has a proof that replays', () => {
  for (const { lemma, module, citable } of bookLemmas) {
    const test = overBudget.has(show(lemma)) ? it.skip : unexplained.has(show(lemma)) ? it.fails : it
    test(show(lemma), async () => {
      await yieldToRunner()
      // From its module's scope, as the page checks it (decision register, question 5).
      const kb = scopedKb(module)
      const kbAgain = new KnowledgeBase(structuredClone(kb.allRules().filter(r => r.module)))
      const fresh = () => new Saturation(prepare(kb), {})
      // A construction of a lemma not drawn yet is granted (lemmas.test.ts).
      const granted = () => ({ ok: true, apart: false, determined: true, existence: 'witnessed' as const })
      if (lemma.steps) {
        // A written proof: each step's proof, and the head's, replays.
        const written = checkWrittenProof(lemma, kb, {
          consistent: () => true, strict: true, distinctNames: true, explain: true,
          lemmas: citable,
          construct: DRAWABILITY[lemmaKey(lemma)] ? granted : (s, above, np) => checkConstruction(kb, s, above, np),
        })
        expect(written.head.result).toBe('verified')
        for (const p of [...written.steps.flatMap(s => s.proof ? [s.proof] : []), written.head.proof!]) {
          expect(replay(p, fresh, prepare(kb).structure.equality), showProof(p)).toBe(-1)
        }
        return
      }
      const check = checkLemma(lemma, kb, undefined, { consistent: () => true, strict: true, distinctNames: true, explain: true })
      expect(check.result).toBe('verified')
      const proof = check.proof!
      expect(proof, 'a proof').toBeTruthy()
      expect(replay(proof, fresh, prepare(kb).structure.equality), showProof(proof)).toBe(-1)
      // Kept, it checks the lemma again with no search, on the same rules parsed again (other objects).
      const again = checkByReplay(lemma, kbAgain, { proof, apart: !!check.apart }, showRule, { consistent: () => true })
      expect(again?.result).toBe('verified')
      expect(!!again?.apart).toBe(!!check.apart)
    }, 120_000)
  }
})

describe('proofs', () => {
  it('the isosceles triangle is one step of side-angle-side, as Pappus has it', () => {
    const proof = checkLemma(parseLemmas('? eq-angle a b c a c b: eq-length a b a c')[0], kb, undefined, { explain: true }).proof!
    expect(proof.steps).toHaveLength(1)
    expect(proof.steps[0].by.kind).toBe('rule')
  })

  it('a replay finds a broken step: a premise that does not hold', () => {
    const proof = checkLemma(parseLemmas('? eq-angle a b c a c b: eq-length a b a c')[0], kb, undefined, { explain: true }).proof!
    const broken = { ...proof, hypotheses: [] }
    expect(replay(broken, fresh, prepare(kb).structure.equality)).toBe(0)
  })

  it('a kept proof is not used once a rule it cites is gone, nor for other hypotheses', () => {
    const lemma = parseLemmas('? eq-angle a b c a c b: eq-length a b a c')[0]
    const check = checkLemma(lemma, kb, undefined, { explain: true })
    const kept = { proof: check.proof!, apart: false }
    const rule = check.proof!.steps[0].by.kind === 'rule' ? check.proof!.steps[0].by.rule : null
    const without = new KnowledgeBase(libraryRules.filter(r => showRule(r) !== showRule(rule!)))
    expect(checkByReplay(lemma, without, kept, showRule)).toBeNull()
    expect(checkByReplay(parseLemmas('? eq-angle a b c a c b: eq-length b a b c')[0], kb, kept, showRule)).toBeNull()
  })
})
