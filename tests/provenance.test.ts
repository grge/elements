/** Where each element came from: the figure says what made an element, and a mark explains its chain. */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase, type GroundPredicate } from '../src/logic/inference'
import { parseSource } from '../src/language/parser'
import { buildRuntimeState } from '../src/logic/runtime'
import { extract } from '../src/figure/extraction'
import { drawFigure } from '../src/figure/figure'
import { provenance } from '../src/figure/provenance'
import { libraryRules, libraryLemmas } from './library'

const kb = new KnowledgeBase(libraryRules)

function page(text: string) {
  const items = parseSource(text)
  const rt = buildRuntimeState(kb, items)
  const written = rt.configuration.allFacts()
  const figure = drawFigure(rt.kb, extract(rt.kb, written), libraryLemmas)!
  const lineOf = (f: GroundPredicate) => {
    const item = items.find(i => i.kind === 'goal' && i.pred.name === f.name && i.pred.args.join() === f.args.join())
    return item?.sourceRef?.startLine ?? null
  }
  return { figure, say: (el: Parameters<typeof provenance>[1]) => provenance(figure, el, written, lineOf) }
}

describe('provenance', () => {
  it('says which written fact a circle came from, and how deep', () => {
    const { figure, say } = page('circle o a b\neq-triangle a b c')
    const deep = figure.circles.find(c => c.depth === 1)!
    expect(say({ facts: deep.facts, mark: null })).toEqual({ text: expect.stringMatching(/^circle [ab] [ab] c, in eq-triangle a b c \(line 2\), one level down/), origins: [1] })
    const top = figure.circles.find(c => c.center === 'o')!
    expect(say({ facts: top.facts, mark: null }).text).toBe('circle o a b (line 1)')
  })

  it('explains a mark as its chain: stated and proven equalities', () => {
    const { figure, say } = page('eq-triangle a b c\neq-length a b p q')
    const ci = figure.marks.findIndex(m => m.k === 2)
    const cls = figure.marks[ci]
    const pq = cls.members.findIndex(m => m.points.join('') === 'pq')
    const { text, origins } = say({ facts: [], mark: { mark: ci, member: pq } })
    expect(text).toMatch(/^pq = ab \(stated: eq-length a b p q \(line 2\)\) = /)
    expect(text).toContain('(proven, of eq-triangle a b c (line 1))')
    expect(origins.sort()).toEqual([0, 1])
  })

  it('reads a class of parallels with ∥', () => {
    const { figure, say } = page('parallel a b c d')
    const ci = figure.marks.findIndex(m => m.name === 'parallel')
    const cd = figure.marks[ci].members.findIndex(m => m.points.join('') === 'cd')
    expect(say({ facts: [], mark: { mark: ci, member: cd } }).text).toBe('cd ∥ ab (stated: parallel a b c d (line 1))')
  })

  it('names equal triangles as triangles, not angles', () => {
    const { figure, say } = page('eq-area a b c d e f')
    const ci = figure.marks.findIndex(m => m.name === 'eq-area')
    expect(say({ facts: [], mark: { mark: ci, member: 1 } }).text).toBe('△def = △abc (stated: eq-area a b c d e f (line 1))')
  })
})
