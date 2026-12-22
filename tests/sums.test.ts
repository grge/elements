/**
 * Sums (structure.ts `Sum`, saturate.ts): a relation of three pairs the engine proves, from its own
 * rules, to be a sum of the pairs' values; a solver adds and takes away, and gives equal values back.
 * The book's case is quadrance (chapter 4): squared lengths, added by Pythagoras.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { analyseStructure } from '../src/logic/structure'
import { checkLemma } from '../src/logic/checker'
import { parseLemmas } from '../src/language/parser'
import { libraryRules } from './library'
import { holds } from '../src/figure/words'
import { numericEvidence } from '../src/standing/evidence'

const kb = new KnowledgeBase(libraryRules)
const check = (text: string) => checkLemma(parseLemmas(text)[0], kb, 2_000_000, { distinctNames: true }).result

describe('quadrance is recognised as a sum', () => {
  it('from its own rules, over equal lengths; nothing named', () => {
    expect(analyseStructure(kb.allRules()).sums.get('sum-of-squares')).toEqual({ values: 'eq-length' })
  })

  it('stays an open word: its bridge is not its definition', () => {
    // A lone clause would be read as a definition, its facts never stored: the trap a prototype fell in.
    expect(kb.definitions().get('sum-of-squares')?.kind).toBe('open')
  })
})

describe('equal lengths by adding and taking away quadrances', () => {
  it('equal tangents from a point (hypotenuse-leg)', () => {
    expect(check('? eq-length p a p b: circle o a b, right o a p, right o b p')).toBe('verified')
  })

  it('but not from one tangent alone', () => {
    expect(check('? eq-length p a p b: circle o a b, right o a p')).not.toBe('verified')
  })

  it('nor hypotenuse-leg with the legs crossed', () => {
    expect(check('? eq-length b c e f: right a b c, right d e f, eq-length a c d f, eq-length a b e f')).not.toBe('verified')
  })
}, 120_000)

describe('the plane measures quadrance', () => {
  it('3, 4 and 5: the legs make the hypotenuse; not the other way round', () => {
    const at = new Map<string, [number, number]>([['a', [0, 0]], ['b', [3, 0]], ['c', [3, 4]]])
    expect(holds({ name: 'sum-of-squares', args: 'a b b c a c'.split(' ') }, at)).toBe(true)
    expect(holds({ name: 'sum-of-squares', args: 'a b a c b c'.split(' ') }, at)).toBe(false)
  })

  // Its hypothesis is a right angle, drawn again in step 4 (decision register, question 50).
  it.skip('so the Pythagoras bridge is checked on figures, as every rule can be', () => {
    const r = libraryRules.find(r => r.head.name === 'sum-of-squares' && r.body.some(b => b.name === 'right'))!
    expect(numericEvidence({ head: r.head, hypotheses: r.body }, kb, 30).kind).toBe('holds')
  })
})
