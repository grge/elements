/**
 * Quadrance placed by the planner (planner.ts, the quadrance locus): Q(a-b) + Q(c-d) = Q(e-f).
 * A point in one segment is on a circle about its other end, whose radius is a right triangle's leg
 * or hypotenuse; in both parts, on a circle about the midpoint (Apollonius' median law); in a part
 * and the whole, on a line perpendicular to the segment between their other ends.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { parseSource } from '../src/language/parser'
import { buildRuntimeState } from '../src/logic/runtime'
import { extract } from '../src/figure/extraction'
import { buildModel, plan, realise } from '../src/figure/planner'
import { holds } from '../src/figure/words'
import { libraryRules } from './library'
import { numericEvidence } from '../src/standing/evidence'
import { parseLemmas } from '../src/language/parser'

const kb = new KnowledgeBase(libraryRules)

const drawn = (text: string, free?: string[]) => {
  const rt = buildRuntimeState(kb, parseSource(text))
  const x = extract(rt.kb, rt.configuration.allFacts())
  const cp = plan(buildModel(x.constraints), free ? { free } : {})
  return { cp, ...realise(cp) }
}
const placedBy = (cp: ReturnType<typeof plan>, p: string) => {
  const s = cp.steps.find(s => s.point === p)!
  return s.kind === 'on' ? [s.locus] : s.kind === 'meet' ? s.loci : []
}
const sums = (drawing: ReturnType<typeof realise>['drawing'], args: string[]) =>
  holds({ name: 'sum-of-squares', args }, drawing.coords)

describe('the planner places points by quadrance', () => {
  const cases: [string, string, string[]][] = [
    ['p in a part: a leg, about its other end', 'sum-of-squares p a c d e f', ['a', 'c', 'd', 'e', 'f']],
    ['p in the whole: a hypotenuse', 'sum-of-squares a b c d p f', ['a', 'b', 'c', 'd', 'f']],
    ['p in both parts: about the midpoint', 'sum-of-squares p a p b e f', ['a', 'b', 'e', 'f']],
    ['p in a part and the whole: a line', 'sum-of-squares p a c d p b', ['a', 'b', 'c', 'd']],
  ]
  for (const [title, text, free] of cases) {
    it(title, () => {
      const { cp, drawing } = drawn(text, free)
      expect(placedBy(cp, 'p').some(l => l.kind === 'quadrance')).toBe(true)
      expect(drawing.violations).toEqual([])
      expect(sums(drawing, text.split(' ').slice(1))).toBe(true)
    })
  }

  it('with nothing chosen, still a figure where the quadrances add', () => {
    const { drawing } = drawn('sum-of-squares a b c d e f')
    expect(drawing.violations).toEqual([])
    expect(sums(drawing, ['a', 'b', 'c', 'd', 'e', 'f'])).toBe(true)
  })

  it('a leg longer than the hypotenuse has no circle: not a figure, not a crash', () => {
    const rt = buildRuntimeState(kb, parseSource('sum-of-squares p a c d e f'))
    const x = extract(rt.kb, rt.configuration.allFacts())
    expect(() => realise(plan(buildModel(x.constraints), { free: ['a', 'c', 'd', 'e', 'f'] }))).not.toThrow()
  })
})

describe('numeric evidence for the rules that take sum-of-squares as a hypothesis', () => {
  // Before sum-of-squares was placed, these had no figure: evidence could say nothing of them.
  // The book's rules (equals for equals, which the knowledge base supplies, is no module's).
  const rules = kb.allRules().filter(r => r.module && r.body.some(a => a.name === 'sum-of-squares'))

  it('the book has such rules, and each holds in the figures', () => {
    expect(rules.length).toBeGreaterThanOrEqual(8)
    for (const r of rules) expect(numericEvidence({ head: r.head, hypotheses: r.body }, kb).kind).toBe('holds')
  })

  it('a false one is refuted: the parts exchanged with the whole', () => {
    const [l] = parseLemmas('? sum-of-squares a b e f c d: sum-of-squares a b c d e f')
    expect(numericEvidence(l, kb).kind).toBe('fails')
  })

  it('two circles about one centre are one condition between their radii, not two on a point', () => {
    const { drawing } = drawn('sum-of-squares a b c d e f\nsum-of-squares a b c d g h')
    expect(drawing.failure).toBeUndefined()
    expect(drawing.violations).toEqual([])
  })
})
