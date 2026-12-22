/**
 * Named theories (standing/theory.ts, `namedTheories`): worked out from the planes, not declared. The
 * neutral theory is the theory the Euclidean and hyperbolic planes have in common (docs/map.md): every
 * module discovered holding in both (library/discovery.json) whose needs do too. Its lemmas are proved
 * with its rules alone (foundations.md, *Checking by module*; scripts/standing.ts --recheck reports a
 * whole theory this way).
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { parseLemmas } from '../src/language/parser'
import { rulesOf, scopeOf } from '../src/language/library'
import { namedTheories, theoryModules } from '../src/standing/theory'
import { library, libraryRules } from './library'

const all = new KnowledgeBase(libraryRules)
const neutral = namedTheories(all).neutral
const kb = new KnowledgeBase(rulesOf(theoryModules(library, neutral)))
const proves = (text: string, k: KnowledgeBase) => checkLemma(parseLemmas(`? ${text}`)[0], k, undefined, { distinctNames: true }).result === 'verified'

describe('the neutral theory, worked out', () => {
  it('is what the Euclidean and hyperbolic planes have in common: no parallel postulate, nor what rests on it', () => {
    expect(neutral).toEqual([
      'points', 'lines', 'parallel-lines', 'two-lines-meet-once', 'one-line', 'between', 'sides-of-a-line',
      'lines-go-on-for-ever', 'length', 'angle', 'midpoints', 'congruent-triangles', 'isosceles-triangles',
      'ratio', 'area', 'exterior-angle', 'points-on-a-circle', 'circles', 'right-angles',
      'one-perpendicular', 'saccheri-quadrilateral', 'circles-that-touch', 'miquel-theorem', 'four-points', 'cross-ratio',
      'diagonal-triangle', 'pappus', 'seen-from-a-point', 'conics', 'harmonic-points',
      'circles-are-conics', 'desargues', 'separation',
    ])
    for (const m of ['one-parallel', 'parallels-and-angles', 'parallelograms', 'turns', 'similar-triangles', 'curved-planes', 'limiting-parallels']) expect(neutral).not.toContain(m)
  })

  it('proves, with its rules alone, every lemma of its modules', () => {
    // A book lemma is proved from its module's scope (lemmas.test.ts holds every one to that), and more
    // rules prove no less: so a neutral module whose scope lies in the theory has its lemmas proved by
    // the theory's rules alone.
    const outside = library.filter(m => neutral.includes(m.id))
      .flatMap(m => [...scopeOf(m.needs ?? [], library, m.id)!].filter(s => !neutral.includes(s)).map(s => `${m.id} needs ${s}`))
    expect(outside).toEqual([])
  })

  it('tells a ✓ that needs the postulate from one that does not', () => {
    // Alternate angles (I.29) need it: in the hyperbolic plane a line can miss another and still cross
    // a third at unequal angles. Equal radii make an isosceles triangle's base angles equal without it.
    const alternate = 'eq-angle a e f d f e: parallel a e f d, other-side a d e f'
    expect(proves(alternate, kb)).toBe(false)
    expect(proves('eq-angle o a b o b a: circle o a b, triangle o a b', kb)).toBe(true)
    expect(proves(alternate, all)).toBe(true)
  })
})
