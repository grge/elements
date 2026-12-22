/**
 * The vocabulary (vocabulary.ts): every word the knowledge base mentions, with where each of its
 * capabilities comes from: the relation table, its definition, or its rules.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { vocabulary } from '../src/figure/vocabulary'
import { WORDS } from '../src/figure/words'
import { parseRules } from '../src/language/parser'
import { libraryRules } from './library'

const rows = vocabulary(new KnowledgeBase(libraryRules))
const row = (name: string) => rows.find(r => r.name === name)!

describe('the vocabulary', () => {
  it('has every word the book mentions, and every word of the plane', () => {
    const mentioned = new Set(libraryRules.flatMap(r => [r.head.name, ...r.body.map(b => b.name)]).filter(n => n !== 'false'))
    expect(new Set(rows.map(r => r.name))).toEqual(new Set([...mentioned, ...WORDS.keys()]))
    expect(rows.filter(r => r.plane)).toHaveLength(WORDS.size)
  })

  it('says where each capability comes from', () => {
    expect(row('eq-length')).toMatchObject({ plane: true, defined: false, constructs: { source: 'itself' }, marks: { source: 'itself', detail: ['ticks'] }, discovered: ['equivalence'] })
    expect(row('eq-point').discovered).toEqual(['the equality'])
    expect(row('distinct').convention).toBe(true)
    // right is drawn itself, but measured and placed by its definition (decision register, question 37)
    expect(row('right')).toMatchObject({ defined: true, draws: { source: 'itself' }, measured: { source: 'definition' } })
    expect(row('right').constructs).toMatchObject({ source: 'definition' })
    expect(row('right').constructs.detail).toContain('supplementary')
    // a vesica has nothing of its own: it is drawn and placed as its equal lengths and which side each
    // apex is on
    expect(row('vesica')).toMatchObject({ plane: false, defined: true, draws: { source: 'definition', detail: ['eq-length', 'other-side'] }, constructs: { source: 'definition', detail: ['eq-length', 'other-side'] } })
  })

  it('measures a claim as numeric evidence does', () => {
    expect(row('vesica').measured.source).toBe('definition')
    // transfer's construction brings in points of its own: measurable only as a hypothesis
    expect(row('transfer').measured.source).toBe('hypothesis')
    // a word with no definition and no reading cannot be measured
    const user = vocabulary(new KnowledgeBase([...libraryRules, ...parseRules('tall a b: eq-length a b a b\nnice a: tall a a')]))
    expect(user.find(r => r.name === 'tall')!.measured.source).toBe('definition')
    const open = vocabulary(new KnowledgeBase([...libraryRules, ...parseRules('shiny a b: glows a\nshiny a b: hums b')]))
    expect(open.find(r => r.name === 'glows')!.measured).toEqual({ source: 'none', detail: ['glows'] })
  }, 20_000)
})
