/**
 * Books (language/book.ts, `books`): a book is a list of pages, and its lemmas are checked with its rules
 * alone (foundations.md, *Checking by module*; scripts/books.ts reports the whole book this way).
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/kb/inference'
import { checkLemma } from '../src/kb/checker'
import { parseLemmas } from '../src/language/parser'
import { books, pagesOf, rulesOf } from '../src/language/book'
import { pages } from './book'

const neutral = pagesOf(pages, 'neutral')
// The neutral book, with the definitions of the construction pages it can read (they assert nothing).
const withConstructions = new KnowledgeBase(rulesOf([...neutral, ...pages.filter(p => ['parallelograms', 'chords-and-tangents'].includes(p.id))]))
const proves = (text: string, kb: KnowledgeBase) => checkLemma(parseLemmas(`? ${text}`)[0], kb, undefined, { distinctNames: true }).result === 'verified'

describe('the neutral book', () => {
  it('leaves out the parallel postulate and the theories resting on it', () => {
    expect(books.neutral).not.toContain('parallels')
    for (const m of ['turns', 'area', 'quadrance', 'cyclic', 'ratio']) expect(books.neutral).not.toContain(m)
    expect(books.euclid).toEqual(pages.map(p => p.id))
  })

  it('proves every lemma on its own pages with its own rules', () => {
    const kb = new KnowledgeBase(rulesOf(neutral))
    const lost = neutral.flatMap(p => parseLemmas(p.source)).filter(l => checkLemma({ ...l, steps: undefined }, kb, undefined, { distinctNames: true }).result !== 'verified')
    expect(lost.map(l => `${l.head.name} ${l.head.args.join(' ')}`)).toEqual([])
  })

  it('tells a ✓ that needs the postulate from one that does not', () => {
    // I.34 needs it: in the hyperbolic plane a quadrilateral with opposite sides parallel need not have
    // them equal. The perpendicular from the centre to a chord does not.
    expect(proves('eq-lines a b c d: parallelogram a b c d', withConstructions)).toBe(false)
    expect(proves('right a m o: chord-midpoint o a b m', withConstructions)).toBe(true)
    // Both are ✓ in the whole book.
    const euclid = new KnowledgeBase(rulesOf(pages))
    expect(proves('eq-lines a b c d: parallelogram a b c d', euclid)).toBe(true)
  })
})
