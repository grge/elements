/**
 * Extraction: unfolding as the logic does, then reading constraints, drawing and the unreadable off
 * the tree. The planner must not notice that circles now arrive as their definition.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { extract } from '../src/figure/extraction'
import { buildModel, plan } from '../src/figure/construction'
import { relationOf } from '../src/figure/relations'
import { libraryRules, libraryLemmas } from './library'
import { drawFigure } from '../src/figure/figure'
import { parseRules } from '../src/language/parser'

const kb = new KnowledgeBase(libraryRules)
const keys = (fs: { name: string; args: readonly string[]; depth?: number }[]) =>
  fs.map(f => `${f.name} ${f.args.join(' ')}${f.depth === undefined ? '' : ` @${f.depth}`}`).sort()

describe('extraction', () => {
  it('draws a circle as a circle, and constrains with what it means: equal radii', () => {
    const x = extract(kb, [{ name: 'eq-triangle', args: ['a', 'b', 'c'] }])
    expect(keys(x.depicted)).toEqual(['circle a b c @1', 'circle b a c @1'])
    expect(keys(x.constraints)).toEqual(['eq-lines a b a c @2', 'eq-lines b a b c @2'])
    expect(x.unread).toEqual([])
  })

  it('reports open predicates the figure cannot read instead of dropping them', () => {
    const k = new KnowledgeBase([...libraryRules, ...parseRules('hidden a b c: hidden b a c')])
    const x = extract(k, [{ name: 'hidden', args: ['a', 'b', 'c'] }, { name: 'eq-point', args: ['a', 'd'] }])
    expect(keys(x.unread)).toEqual(['eq-point a d @0', 'hidden a b c @0'])
  })

  it('draws the first drawn node on each path: a circle, not its radii again', () => {
    const x = extract(kb, [{ name: 'circle', args: ['o', 'a', 'b'] }])
    expect(keys(x.depicted)).toEqual(['circle o a b @0'])
    expect(keys(x.constraints)).toEqual(['eq-lines o a o b @1'])
  })

  it('a user predicate is unfolded like any other, through its definition', () => {
    const k = new KnowledgeBase([...libraryRules, ...parseRules('kite a b c d: circle a b d, circle c b d')])
    const x = extract(k, [{ name: 'kite', args: ['a', 'b', 'c', 'd'] }])
    expect(keys(x.depicted)).toEqual(['circle a b d @1', 'circle c b d @1'])
  })
})

describe('the planner does not notice', () => {
  // Every predicate in the book, drawn from its signature: planning from the constraints (circles as
  // equal radii) gives the same plan as planning from the drawn facts (circles as circles).
  const names = [...new Set(libraryRules.map(r => r.head.name))]
  for (const name of names) {
    const def = kb.definitionOf(name)
    if (!def) continue
    it(name, () => {
      const x = extract(kb, [{ name, args: def.head.args }])
      // Only where the planner can read what is drawn (`right` is drawn as itself, a square).
      if (!x.depicted.length || x.depicted.some(f => !relationOf(f)?.read)) return
      const fromConstraints = plan(buildModel(x.constraints))
      const fromDepicted = plan(buildModel(x.depicted))
      expect(fromConstraints.steps).toEqual(fromDepicted.steps)
      expect(fromConstraints.dof).toBe(fromDepicted.dof)
    })
  }
})

describe('no point is hidden', () => {
  // A definition may keep its lower levels' marks to itself, but every point the figure places is
  // drawn: a point outside a definition's head is part of what it says (right's d), not scaffolding.
  it('draws every point the planner places, on every page of the book', () => {
    const seen = new Set<string>()
    for (const r of libraryRules) {
      const { name, args } = r.head
      if (seen.has(name) || new Set(args).size !== args.length) continue
      seen.add(name)
      const x = extract(kb, [{ name, args: [...args] }])
      const drawn = new Set(drawFigure(kb, x, libraryLemmas)?.points ?? [])
      const hidden = [...new Set(x.constraints.flatMap(f => f.args))].filter(p => !drawn.has(p))
      expect({ page: name, hidden }).toEqual({ page: name, hidden: [] })
    }
  })
})
