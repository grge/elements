/**
 * Numeric evidence: every lemma of the book that can be sampled holds in every sample (anything else
 * is an alarm), and the regression lemmas that are not provable get the verdict they deserve: false
 * with a counterexample, or probably true where they fail only in a degenerate configuration.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { numericEvidence, isWitness } from '../src/standing/evidence'
import { verdict } from '../src/standing/verdict'
import { parseLemmas, type Lemma } from '../src/language/parser'
import { bookLemmas, firstPlaneOf, libraryRules, scopedKb } from './library'

const kb = new KnowledgeBase(libraryRules)
const show = (l: Lemma) =>
  `${l.head.name} ${l.head.args.join(' ')}: ${l.hypotheses.map(h => `${h.name} ${h.args.join(' ')}`).join(', ') || '-'}`
const lemma = (s: string) => parseLemmas(`? ${s}`)[0]

/** Each book lemma in its module's first plane, from its module's scope; none for a module no plane holds. */
const drawn = bookLemmas.flatMap(b => { const plane = firstPlaneOf(b.module); return plane ? [{ ...b, plane }] : [] })

describe('the book holds numerically, each lemma in its first plane', () => {
  for (const { lemma: l, module, plane } of drawn) {
    it(show(l), () => expect(numericEvidence(l, scopedKb(module), undefined, plane).kind).not.toBe('fails'), 10000)
  }
  it('samples most of it', () => {
    const sampled = drawn.filter(({ lemma: l, module, plane }) => numericEvidence(l, scopedKb(module), undefined, plane).kind === 'holds').length
    expect(sampled / drawn.length).toBeGreaterThan(0.6)
  })
})

describe('false lemmas are refuted by a sampled figure', () => {
  for (const s of [
    'eq-point a b: -',
    'between a b c: collinear a b c',
    'eq-point a b: eq-length a c b c',
    'eq-length a b b c: circle a b c',
    'midpoint m a b: between a m b',
    'equilateral a b c: circle a b c',
    'eq-length a b a c: double a b c',
    'between a b d: vesica a b c d',
    // False only at one crossing (the triangles both outward): caught because samples take either.
    'eq-length a e c d: triangle a b c, equilateral a b d, equilateral b c e',
  ]) {
    it(s, () => {
      const l = lemma(s)
      const v = verdict(checkLemma(l, kb), numericEvidence(l, kb))
      expect(v.type).toBe('false')
    }, 10000)
  }
})

describe('lemmas false only when two points coincide are probably true', () => {
  for (const s of [
    'collinear a c d: collinear a b c, collinear a b d',
    'collinear a b d: between a b c, collinear a c d',
  ]) {
    it(s, () => {
      const l = lemma(s)
      const v = verdict(checkLemma(l, kb), numericEvidence(l, kb))
      expect(v.type).toBe('unproven')
      expect(v.message).toMatch(/holds in all \d+ sampled figures/)
    }, 10000)
  }
})

describe('verdicts', () => {
  it('a proof that a sample refutes raises an alarm', () => {
    const v = verdict({ result: 'verified', facts: [] }, { kind: 'fails', samples: 3, coords: new Map(), failing: 'circle a b c' })
    expect(v.type).toBe('alarm')
  })
  it('a search that ran out of budget says so', () => {
    const v = verdict({ result: 'out-of-budget', facts: [] }, { kind: 'none', why: 'eq-point cannot be drawn' })
    expect(v).toEqual({ type: 'unproven', message: 'the search ran out of its budget (no figures to test: eq-point cannot be drawn)' })
  })
  it('a lemma whose hypotheses cannot be drawn gets no evidence', () => {
    expect(numericEvidence(lemma('eq-point b a: eq-point a b'), kb).kind).toBe('none')
  })
})

describe('witnesses', () => {
  // Every book lemma has one in its first plane, or is listed as not drawn yet: lemmas.test.ts.

  it('Playfair draws: two parallels to one line through two points are one condition, not two', () => {
    expect(numericEvidence(lemma('collinear c d e: parallel a b c d, parallel a b c e'), kb).witness).toBeTruthy()
  })

  it('a figure that only just scrapes through witnesses nothing', () => {
    const at = (ps: Record<string, [number, number]>) => new Map(Object.entries(ps))
    const distinct = [{ name: 'distinct', args: ['a', 'b'] }]
    expect(isWitness(distinct, at({ a: [0, 0], b: [1, 0], c: [0, 1] }))).toBe(true)
    expect(isWitness(distinct, at({ a: [0, 0], b: [1e-6, 0], c: [0, 1] }))).toBe(false)
    const triangle = [{ name: 'triangle', args: ['a', 'b', 'c'] }]
    expect(isWitness(triangle, at({ a: [0, 0], b: [1, 0], c: [0.5, 1] }))).toBe(true)
    expect(isWitness(triangle, at({ a: [0, 0], b: [1, 0], c: [0.5, 1e-6] }))).toBe(false)
  })

  it('a witness spares the checker its search for a contradiction; without one, a search out of budget is not a ✓', () => {
    const l = lemma('eq-area a b c c d a: parallelogram a b c d')
    expect(checkLemma(l, kb, undefined, { consistent: () => true }).witnessed).toBe(true)
    // A budget too small to finish the search for `false`, but enough to find the goal (between about
    // 1,000 and 5,000 derivations since signed classes and the head check, November 2026).
    const small = checkLemma(l, kb, 2_000, { strict: true })
    expect(small.result).toBe('unshown')
    expect(verdict(small, null).type).toBe('unproven')
  })
})

describe('a claim whose definition adds points is measured as itself', () => {
  // `right` unfolds to an angle and an extension point the hypotheses do not name; the relation table
  // measures a right angle directly, so such a claim is still tested.
  const one = (text: string) => numericEvidence(parseLemmas(text)[0], kb)
  it('a right angle that holds: the angle in a semicircle', () => {
    expect(one('? right a b c: circle o a b, circle o a c, between a o c, distinct b a, distinct b c').kind).toBe('holds')
  })
  it('a right angle that does not', () => {
    expect(one('? right a b c: circle o a b, circle o a c, distinct b a, distinct b c').kind).toBe('fails')
  })
})

describe('a claim that the hypotheses contradict each other (decision register, question 27)', () => {
  it('is ✓ when they do', () => {
    const l = lemma('false: triangle a b c, collinear a b c')
    expect(checkLemma(l, kb).result).toBe('verified')
    expect(verdict(checkLemma(l, kb), numericEvidence(l, kb)).type).toBe('verified')
  })

  it('is not when they do not', () => {
    expect(checkLemma(lemma('false: triangle a b c'), kb).result).toBe('not-provable')
  })

  it('leaves any other claim from contradictory hypotheses vacuous', () => {
    expect(checkLemma(lemma('between a b c: triangle a b c, collinear a b c'), kb).result).toBe('vacuous')
  })
})
