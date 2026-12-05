/**
 * Named theories (language/library.ts, `theories`): a theory is a list of modules, and its lemmas are
 * checked with its rules alone (foundations.md, *Checking by module*; scripts/standing.ts --recheck reports a whole
 * theory this way). The neutral theory is a stand-in until phase 2 works it out from the planes
 * (docs/map.md).
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { parseLemmas } from '../src/language/parser'
import { theories, theoryModules, rulesOf } from '../src/language/library'
import { library } from './library'

const neutral = theoryModules(library, 'neutral')
// The neutral theory, with the definitions of the construction modules it can read (they assert nothing).
const withConstructions = new KnowledgeBase(rulesOf([...neutral, ...library.filter(m => ['parallelograms', 'chords-and-tangents'].includes(m.id))]))
const proves = (text: string, kb: KnowledgeBase) => checkLemma(parseLemmas(`? ${text}`)[0], kb, undefined, { distinctNames: true }).result === 'verified'

describe('the neutral theory', () => {
  it('leaves out the parallel postulate and the theories resting on it', () => {
    expect(theories.neutral).not.toContain('parallels')
    for (const m of ['turns', 'area', 'quadrance', 'cyclic', 'ratio']) expect(theories.neutral).not.toContain(m)
  })

  it('proves every lemma in its own modules with its own rules', () => {
    const kb = new KnowledgeBase(rulesOf(neutral))
    const lost = neutral.flatMap(m => parseLemmas(m.source)).filter(l => checkLemma({ ...l, steps: undefined }, kb, undefined, { distinctNames: true }).result !== 'verified')
    expect(lost.map(l => `${l.head.name} ${l.head.args.join(' ')}`)).toEqual([])
  })

  it('tells a ✓ that needs the postulate from one that does not', () => {
    // I.34 needs it: in the hyperbolic plane a quadrilateral with opposite sides parallel need not have
    // them equal. The perpendicular from the centre to a chord does not.
    expect(proves('eq-lines a b c d: parallelogram a b c d', withConstructions)).toBe(false)
    expect(proves('right a m o: chord-midpoint o a b m', withConstructions)).toBe(true)
    // Both are ✓ with the whole library.
    const all = new KnowledgeBase(rulesOf(library))
    expect(proves('eq-lines a b c d: parallelogram a b c d', all)).toBe(true)
  })
})
