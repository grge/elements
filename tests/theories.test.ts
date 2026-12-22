/**
 * Named theories (standing/theory.ts, `namedTheories`): worked out from the planes, not declared. The
 * neutral theory is the theory the Euclidean and hyperbolic planes have in common (docs/map.md): every
 * module discovered holding in both (library/discovery.json) whose needs do too. Its lemmas are checked
 * with its rules alone (foundations.md, *Checking by module*; scripts/standing.ts --recheck reports a
 * whole theory this way).
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { parseLemmas } from '../src/language/parser'
import { rulesOf } from '../src/language/library'
import { lemmaKey, namedTheories, REACH, theoryModules } from '../src/standing/theory'
import { library, libraryRules } from './library'

const all = new KnowledgeBase(libraryRules)
const neutral = namedTheories(all).neutral
const kb = new KnowledgeBase(rulesOf(theoryModules(library, neutral)))
const proves = (text: string, k: KnowledgeBase) => checkLemma(parseLemmas(`? ${text}`)[0], k, undefined, { distinctNames: true }).result === 'verified'

describe('the neutral theory, worked out', () => {
  it('is what the Euclidean and hyperbolic planes have in common: no parallel postulate, nor what rests on it', () => {
    expect(neutral).toEqual([
      'points-and-lines', 'order', 'pasch', 'length', 'circles', 'angle', 'angle-constructions', 'direction',
      'parallelograms', 'area', 'squaring',
    ])
    for (const m of ['parallels', 'shear', 'turns', 'quadrance', 'cyclic', 'ratio']) expect(neutral).not.toContain(m)
    // Today's chords and tangents, and regular figures, mix neutral constructions with lemmas in turns,
    // which the disk does not read: so they are meaningless there, and out (the new library splits them).
    for (const m of ['chords-and-tangents', 'regular-figures']) expect(neutral).not.toContain(m)
  })

  it('proves, with its rules alone, every library lemma whose proof rests within it', () => {
    const inside = theoryModules(library, neutral).flatMap(m => parseLemmas(m.source)).filter(l => REACH[lemmaKey(l)]?.every(m => neutral.includes(m)))
    expect(inside.length).toBeGreaterThan(40)
    const lost = inside.filter(l => checkLemma({ ...l, steps: undefined }, kb, undefined, { distinctNames: true }).result !== 'verified')
    expect(lost.map(lemmaKey)).toEqual([])
  }, 120_000)

  it('tells a ✓ that needs the postulate from one that does not', () => {
    // I.34 needs it: in the hyperbolic plane a quadrilateral with opposite sides parallel need not have
    // them equal. Equal radii make an isosceles triangle's base angles equal without it.
    expect(proves('eq-length a b c d: parallelogram a b c d', kb)).toBe(false)
    expect(proves('eq-angle o a b o b a: circle o a b, triangle o a b', kb)).toBe(true)
    expect(proves('eq-length a b c d: parallelogram a b c d', all)).toBe(true)
  })
})
