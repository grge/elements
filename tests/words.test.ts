/**
 * The word table (words.ts): what each word means, over a plane's measures, and what the planner reads
 * of it; and depiction (depiction.ts): how it is drawn. Extraction, the construction model, the checks
 * a drawing is held to and numeric evidence all read them.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { extract, CONSTRAINT_RELATIONS, DEPICTED_RELATIONS } from '../src/figure/extraction'
import { buildModel, plan, execute } from '../src/figure/planner'
import { WORDS, wordOf, holds, type Point } from '../src/figure/words'
import { depictionOf } from '../src/figure/depiction'
import { libraryRules } from './library'

const kb = new KnowledgeBase(libraryRules)

describe('the word table and depiction', () => {
  it('is where extraction learns which words are constraints and which are drawn', () => {
    expect([...CONSTRAINT_RELATIONS].sort()).toEqual(['between', 'collinear', 'concyclic', 'conic', 'defines-a-line', 'distinct', 'eq-angle', 'eq-area', 'eq-cross-ratio', 'eq-length', 'eq-ratio', 'eq-spread', 'eq-turn', 'inverse', 'limiting', 'off-circle', 'orthogonal', 'other-side', 'parallel', 'quarter-apart', 'same-side', 'separate', 'sum-of-squares', 'supplementary', 'touch', 'triangle'])
    expect(DEPICTED_RELATIONS.has('circle')).toBe(true)     // drawn as itself, read and measured through its definition
    expect(CONSTRAINT_RELATIONS.has('circle')).toBe(false)
    expect(DEPICTED_RELATIONS.has('right')).toBe(true)     // drawn as itself, read through its definition
    expect(CONSTRAINT_RELATIONS.has('right')).toBe(false)
    expect(CONSTRAINT_RELATIONS.has('eq-point')).toBe(false)
  })

  it('knows each word\'s number of points: a fact with the wrong number is unread, not drawn', () => {
    expect(depictionOf({ name: 'circle', args: ['a', 'b'] })).toBeUndefined()
    expect(depictionOf({ name: 'circle', args: ['a', 'b', 'c'] })).toBeDefined()
    expect(wordOf({ name: 'collinear', args: ['a', 'b', 'c', 'd'] })).toBe(WORDS.get('collinear'))
    const x = extract(kb, [{ name: 'circle', args: ['a', 'b'] }])
    expect(x.depicted).toEqual([])
    expect(x.unread.map(f => f.name)).toEqual(['circle'])
  })

  it('reads a circle through its definition: an open one (none in the knowledge base) is drawn but unread', () => {
    const x = extract(new KnowledgeBase([]), [{ name: 'circle', args: ['o', 'a', 'b'] }])
    expect(x.depicted.map(f => f.name)).toEqual(['circle'])
    expect(x.unread.map(f => f.name)).toEqual(['circle'])
    const defined = extract(kb, [{ name: 'circle', args: ['o', 'a', 'b'] }])
    expect(buildModel(defined.constraints).lengths).toEqual([[['a', 'o'], ['b', 'o']]])
  })

  it('evaluates every word, with tolerance on the figure\'s scale', () => {
    const at = new Map<string, Point>([['a', [0, 0]], ['b', [2, 0]], ['c', [1, 0]], ['d', [0, 2]], ['e', [1e-9, 0]]])
    expect(holds({ name: 'between', args: ['a', 'c', 'b'] }, at)).toBe(true)
    expect(holds({ name: 'between', args: ['a', 'b', 'c'] }, at)).toBe(false)
    expect(holds({ name: 'collinear', args: ['a', 'b', 'c'] }, at)).toBe(true)
    expect(holds({ name: 'eq-length', args: ['a', 'b', 'a', 'd'] }, at)).toBe(true)
    expect(holds({ name: 'eq-length', args: ['a', 'c', 'c', 'b'] }, at)).toBe(true)
    // e is within tolerance of a: the same point, as far as the figure can tell.
    expect(holds({ name: 'eq-point', args: ['a', 'e'] }, at)).toBe(true)
    expect(holds({ name: 'distinct', args: ['a', 'e'] }, at)).toBe(false)
    expect(holds({ name: 'distinct', args: ['a', 'c'] }, at)).toBe(true)
    expect(holds({ name: 'supplementary', args: ['d', 'a', 'b', 'd', 'a', 'b'] }, at)).toBe(true)     // two right angles
    expect(holds({ name: 'triangle', args: ['a', 'b', 'd'] }, at)).toBe(true)
    expect(holds({ name: 'triangle', args: ['a', 'b', 'c'] }, at)).toBe(false)              // on one line
    // Equal areas, by their sizes: a-b-d and a-c-d are 2 and 1; a-b-d and b-a-d one triangle.
    expect(holds({ name: 'eq-area', args: ['a', 'b', 'd', 'b', 'a', 'd'] }, at)).toBe(true)
    expect(holds({ name: 'eq-area', args: ['a', 'b', 'd', 'a', 'c', 'd'] }, at)).toBe(false)
  })
})

describe('the plan checks every fact it read', () => {
  it('a fact the construction does not imply is reported as the fact, when it fails', () => {
    // An equilateral triangle a b c, and d the other apex: c-d is not equal to a-b.
    const facts = [['a', 'b', 'a', 'c'], ['a', 'b', 'b', 'c'], ['a', 'b', 'a', 'd'], ['a', 'b', 'b', 'd'], ['c', 'd', 'a', 'b']]
      .map(args => ({ name: 'eq-length', args }))
    const cp = plan(buildModel(facts))
    expect(cp.checks.map(c => `${c.fact.args.join('')}@${c.step}`)).toEqual(['abac@2', 'abbc@2', 'abad@3', 'abbd@3', 'cdab@3'])
    const d = execute(cp, [0, 0, 1, 0])
    expect(d.failure).toBeUndefined()
    expect(d.violations.map(v => v.what)).toEqual(['eq-length c d a b'])
  })
})
