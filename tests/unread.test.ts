/**
 * Words taken as given that no plane reads (src/standing/unread.ts; decision register, question 22):
 * the warning that stands in for marking definitions.
 */

import { describe, it, expect } from 'vitest'
import { parseRules } from '../src/language/parser'
import { KnowledgeBase } from '../src/logic/inference'
import { unreadWords } from '../src/standing/unread'
import { allRules } from './library'

/** The book's own: the sphere's quarter-apart, which no plane of the app reads until the sphere is one. */
const BOOK = ['quarter-apart']
const withBook = (rules: string) => unreadWords(new KnowledgeBase([...allRules, ...parseRules(rules)])).filter(w => !BOOK.includes(w))

describe('words taken as given that no plane reads', () => {
  it('are the sphere\'s alone in the book', () => {
    expect(unreadWords(new KnowledgeBase(allRules))).toEqual(BOOK)
  })

  it('include a definition given a second rule', () => {
    const definition = 'giraffe a b c: triangle a b c, eq-length a b a c'
    expect(withBook(definition)).toEqual([])
    expect(withBook(definition + '\ngiraffe a b c: parallel a b b c')).toEqual(['giraffe'])
  }, 20_000)

  it('leave out a new axiom about a word the planes read', () => {
    expect(withBook('parallel a b c d: eq-length a b c d, between a b c')).toEqual([])
  })

  it('include a new word with axioms of its own, which no plane can place yet', () => {
    expect(withBook('around a b c d: around b c d a\naround a b c d: around d c b a')).toEqual(['around'])
  })
})
