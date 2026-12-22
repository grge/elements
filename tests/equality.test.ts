/**
 * Equals for equals (src/logic/equality.ts): the knowledge base supplies it for every word that is not
 * a definition, where the rules have an equality, and never twice.
 */

import { describe, it, expect } from 'vitest'
import { parseRules, parseLemmas } from '../src/language/parser'
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { equalityRules } from '../src/logic/equality'
import { libraryRules } from './library'

const proves = (rules: string, lemma: string) =>
  checkLemma(parseLemmas(lemma)[0], new KnowledgeBase(parseRules(rules))).result

describe('equals for equals', () => {
  const book = 'eq-point a b: eq-point b a\nr a b: r b a'

  it('holds of a word no rule says it of', () => {
    expect(proves(book, '? r x b: r a b, eq-point x a')).toBe('verified')
    expect(proves(book, '? r a x: r a b, eq-point x b')).toBe('verified')
  })

  it('is not needed by a definition, which unfolds into words that have it', () => {
    const added = equalityRules(parseRules(book + '\nd a b: r a b, r b b'))
    expect(added.some(r => r.head.name === 'd')).toBe(false)
    expect(added.filter(r => r.head.name === 'r')).toHaveLength(2)
  })

  it('is not supplied without an equality', () => {
    expect(equalityRules(parseRules('r a b: r b a'))).toEqual([])
  })

  it('is not added again where a module states it, under any names', () => {
    const stated = equalityRules(parseRules(book + '\nr y q: eq-point p y, r p q'))
    expect(stated.filter(r => r.head.name === 'r')).toHaveLength(1)
    // The book leaves it to the engine, for its measures as for every word: one rule a place.
    const added = equalityRules(libraryRules).filter(r => r.head.name === 'eq-length')
    expect(added).toHaveLength(4)
    expect(equalityRules([...libraryRules, ...added]).filter(r => r.head.name === 'eq-length')).toEqual([])
  })
})
