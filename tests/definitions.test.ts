import { describe, it, expect } from 'vitest'
import { parseRules, parseLemmas } from '../src/language/parser'
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { libraryRules, fixtureRules } from './library'

const geometry = [...libraryRules, ...fixtureRules]  // the fixtures add Euclid I.2 and I.3

const status = (rules: string, pred: string, base = geometry) =>
  new KnowledgeBase([...base, ...parseRules(rules)]).definitions().get(pred)
const proves = (rules: string, lemma: string, base = geometry) =>
  checkLemma(parseLemmas(lemma)[0], new KnowledgeBase([...base, ...parseRules(rules)])).result

describe('definitions', () => {
  it('reads a predicate\'s only clause as a definition (if-and-only-if)', () => {
    expect(status('', 'equilateral')?.kind).toBe('definition')
    // The language's stated semantics: a lone clause is a definition, so this follows.
    expect(proves('tall x: giraffe x', '? giraffe x: tall x', [])).toBe('verified')
  })

  it('does not treat a lone recursive clause as a definition', () => {
    // An axiom about r, not a definition of r: reading it backwards would invent "s a".
    expect(status('r a b: r b a, s a', 'r', [])).toMatchObject({ kind: 'open', reason: 'every clause is recursive' })
    expect(proves('r a b: r b a, s a', '? s a: r a b', [])).toBe('not-provable')
  })

  it('keeps a word defined when a rule concluding one of its own words mentions it', () => {
    // Circular only if unfolding through definitions alone goes on for ever (decisions.md, question 23):
    // the rule about q is read with the definition of d in its place, so d is still defined.
    // (q has rules of its own, so unfolding d stops at q.)
    const rules = 'd a b: q a b, s a\nq a b: d a b, t b\nq a b: q b a'
    expect(status(rules, 'd', [])?.kind).toBe('definition')
    // Unfolding for ever is still circular: d through e and back.
    expect(status('d a: e a, s a\ne a: d a, t a', 'd', [])?.kind).not.toBe('definition')
  })

  it('keeps a predicate defined when an extra clause follows from the definition', () => {
    const extra = 'equilateral a b c: equilateral b c a'
    expect(status(extra, 'equilateral')?.kind).toBe('definition')
    expect(proves(extra, '? eq-length a b b c: equilateral a b c')).toBe('verified')
  }, 20_000)

  it('makes a weaker extra clause the definition, since that is what the clauses now say', () => {
    const weaker = 'equilateral a b c: circle a b c'
    const st = status(weaker, 'equilateral')
    expect(st?.kind === 'definition' && st.clause.body.length).toBe(1)
    expect(proves(weaker, '? eq-length a b b c: equilateral a b c')).toBe('not-provable')
  })

  it('opens a predicate whose clauses are genuine alternatives, and says why', () => {
    const st = status('equilateral a b c: collinear a b c', 'equilateral')
    expect(st?.kind).toBe('open')
    expect(st?.kind === 'open' && st.reason).toMatch(/none of its clauses implies all the others/)
  })

  it('treats the geometry primitives as open', () => {
    for (const p of ['collinear', 'between', 'eq-length', 'eq-point']) {
      expect(status('', p)?.kind).toBe('open')
    }
  })
})

describe('auxiliary objects are existential (no capture)', () => {
  it('does not identify a construction\'s auxiliary point with a caller\'s point of the same name', () => {
    // cut-segment uses copy-segment, whose auxiliary apex is called d; the given segment is c-d.
    // Captured, it would follow at once; not captured, it is not shown (refuted, or past the budget).
    expect(proves('', '? eq-length a d a c: cut-segment a b x c d')).not.toBe('verified')
  }, 20_000)

  it('gives the same verdict under renaming', () => {
    expect(proves('', '? eq-length a x c d: cut-segment a b x c d')).toBe('verified')
    expect(proves('', '? eq-length a y p q: cut-segment a b y p q')).toBe('verified')
  })
})
