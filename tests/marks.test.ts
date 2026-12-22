/**
 * Marks from statements and proofs (marks.ts): ticks and arcs only for equalities a fact states or a
 * ✓ lemma proves, lemmas travelling with their constructions, classes joined into chains.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { analyseStructure } from '../src/logic/structure'
import { parseLemmas, parseSource } from '../src/language/parser'
import { buildRuntimeState } from '../src/logic/runtime'
import { extract } from '../src/figure/extraction'
import { drawFigure } from '../src/figure/figure'
import { markClasses, chain, closureQueries, mergeByClosure, equalities, settledClasses, type Equality, type MarkClass } from '../src/figure/marks'
import { saturate } from '../src/logic/saturate'
import { closureAnswers, assumedOf } from '../src/figure/closure'
import { buildModel, plan, realise } from '../src/figure/planner'
import { computeRenderTransform } from '../src/figure/view'
import { buildScene } from '../src/figure/scene'
import { libraryRules, libraryLemmas } from './library'

const kb = new KnowledgeBase(libraryRules)
const structure = analyseStructure(kb.allRules())

/**
 * Lemmas these tests mark with that the book does not state (it proves what it needs, not every
 * equality a figure shows): true, and drawn as the book's are.
 */
const fixtureLemmas = parseLemmas(`
? eq-angle a b c b c a: equilateral a b c
? eq-angle b c a c a b: equilateral a b c
? eq-length a d b c: parallelogram a b c d
? eq-angle e m p f m p: drop-perpendicular p e f m
? eq-angle a b c b c d: square a b c d
`)
const lemmas = [...libraryLemmas, ...fixtureLemmas]

function figureFor(text: string, given = lemmas) {
  const rt = buildRuntimeState(kb, parseSource(text))
  const x = extract(rt.kb, rt.configuration.allFacts())
  return { x, figure: drawFigure(rt.kb, x, given)! }
}
const segmentClasses = (f: ReturnType<typeof figureFor>['figure']) =>
  f.marks.filter(m => m.k === 2).map(m => m.members.map(x => `${x.points.join('')}@${x.depth}`).sort())

describe('marks come from statements and proofs, not from the drawing', () => {
  it('an equilateral triangle alone draws its circles and marks nothing', () => {
    const { figure } = figureFor('equilateral a b c', [])
    expect(figure.circles).toHaveLength(2)
    expect(figure.marks).toEqual([])
  })

  it('its lemmas mark its sides: a proof becomes a mark', () => {
    const { figure } = figureFor('equilateral a b c')
    expect(segmentClasses(figure)).toEqual([['ab@0', 'ac@0', 'bc@0']])
  })

  it('a stated equality is marked', () => {
    const { figure } = figureFor('eq-length a b c d', [])
    expect(segmentClasses(figure)).toEqual([['ab@0', 'cd@0']])
  })

  it('lemmas travel with their constructions, at their depth', () => {
    // I.2: a-l = b-c by transfer's own lemma; inside it, the equilateral triangle's sides, one level down.
    const { figure } = figureFor('transfer a b c l')
    const classes = segmentClasses(figure)
    expect(classes).toContainEqual(['al@0', 'bc@0'])
    expect(classes.some(c => c.length === 3 && c.every(m => m.endsWith('@1')))).toBe(true)
  })

  it('does not reach inside what is drawn: a circle\'s radii are not marked through it', () => {
    // `eq-length o p o q: circle o a p, circle o a q` matches two drawn circles, never the radii they unfold to.
    const { x } = figureFor('circle o a b')
    expect(x.outline.map(f => f.name)).toEqual(['circle'])
    const { figure } = figureFor('circle o a b')
    expect(figure.marks).toEqual([])
  })
})

describe('equality chains', () => {
  const eq = (args: string, source = 'stated'): Equality =>
    ({ name: 'eq-length', args: args.split(' '), depth: 0, source: { kind: 'stated', fact: { name: source, args: [], depth: 0 } } })

  it('joins p = x, x = y, y = q into one class, and explains p = q as the chain', () => {
    const [cls] = markClasses([eq('p a x b', 'one'), eq('x b y c', 'two'), eq('y c q d', 'three')], structure)
    expect(cls.members.map(m => m.points.join(''))).toEqual(['ap', 'bx', 'cy', 'dq'])
    const path = chain(cls, 0, 3)
    expect(path.map(e => (e.source as { fact: { name: string } }).fact.name)).toEqual(['one', 'two', 'three'])
  })

  it('takes a segment either way round, and drops a statement of a segment equal to itself', () => {
    expect(markClasses([eq('a b b a'), eq('a a c d')], structure)).toEqual([])
  })

  it('marks a class only where two members are on screen', () => {
    const { x, figure } = figureFor('eq-length a b c d')
    const { drawing } = realise(plan(buildModel(x.constraints)))
    const coords = new Map(drawing.coords)
    const t = computeRenderTransform({ coords, energy: 0 }, 800, 600, 40, figure)!
    expect(buildScene(figure, coords, t, 800, 600).ticks).toHaveLength(2)
    coords.delete('d')
    expect(buildScene(figure, coords, t, 800, 600).ticks).toHaveLength(0)
  })
})

describe('classes merged by the closure', () => {
  // Union-find joins only what a stated or proven equality links: the hexagon's five equilateral
  // triangles would be five classes of 60° angles. The forward closure joins them.
  const merged = (name: string, args: string) => {
    const x = extract(kb, [{ name, args: args.split(' ') }])
    const classes = markClasses(equalities(x.outline, x.depicted, lemmas, structure), structure)
    const queries = closureQueries(classes)
    const sat = saturate(kb, [...x.constraints, ...x.outline])
    return { before: classes, after: mergeByClosure(classes, queries, queries.map(q => sat.holds(q.fact))) }
  }

  it('the hexagon\'s angles are one class, and its sides another', () => {
    const { before, after } = merged('hexagon', 'o a b c d e f')
    expect(before.filter(c => c.k === 3)).toHaveLength(5)
    expect(after.map(c => `${c.name} ${c.members.length}`).sort()).toEqual(['eq-angle 15', 'eq-length 11'])
    const angles = after.find(c => c.k === 3)!
    expect(angles.edges.filter(e => e.source.kind === 'derived')).toHaveLength(4)
    expect(chain(angles, 0, 14).length).toBeGreaterThan(0)
  })

  it('the vesica\'s two equilateral triangles, on a shared side, merge', () => {
    const { before, after } = merged('vesica', 'a b c d')
    expect(before.filter(c => c.k === 3)).toHaveLength(2)
    expect(after.filter(c => c.k === 3)).toHaveLength(1)
  })
}, 60000)

describe('while the closure is pending', () => {
  it('draws only the classes that cannot change: the hexagon keeps its sides, its angles wait', () => {
    const x = extract(kb, [{ name: 'hexagon', args: 'o a b c d e f'.split(' ') }])
    const classes = markClasses(equalities(x.outline, x.depicted, lemmas, structure), structure)
    expect(settledClasses(classes, closureQueries(classes)).map(c => c.name)).toEqual(['eq-length'])
  })
})

describe('right angles', () => {
  it('a right angle a lemma proves is drawn as a square: perpendicular', () => {
    const { figure } = figureFor('perpendicular a c d')
    expect(figure.angles.map(a => `${a.points.join('')} ${a.as}`)).toEqual(['acd square'])
    expect(figure.provenBy.get('right(a,c,d)')?.map(f => f.name)).toEqual(['perpendicular'])   // distinct a c: met by two names
  })

  it('a class of equal angles the closure knows to be right is drawn as squares: drop-perpendicular', () => {
    const x = extract(kb, [{ name: 'drop-perpendicular', args: 'p e f m'.split(' ') }])
    const classes = markClasses(equalities(x.outline, x.depicted, lemmas, structure), structure)
    const queries = closureQueries(classes, [{ name: 'right', of: 'eq-angle' }])
    const holds = closureAnswers(kb, [...x.constraints, ...x.outline], queries.map(q => q.fact), assumedOf([...new Set(x.constraints.flatMap(f => f.args))]))
    const merged = mergeByClosure(classes, queries, holds)
    expect(merged.filter(c => c.as === 'right').map(c => c.members.map(m => m.points.join('')).sort())).toEqual([['emp', 'fmp']])
  })

  // The square is not drawn yet (library/drawability.json: right angles are the planner's next step).
  it.skip('a right angle is a property of angles, not of a class of equal areas: the square', () => {
    // The square's equal halves, a-b-c among them, are a class of three points like an angle's; that
    // a-b-c is a right angle says nothing of a-c-d or a-b-d.
    const x = extract(kb, [{ name: 'square', args: 'a b c d'.split(' ') }])
    const classes = markClasses(equalities(x.outline, x.depicted, lemmas, structure), structure)
    const queries = closureQueries(classes, [{ name: 'right', of: 'eq-angle' }])
    expect(queries.every(q => !('property' in q) || classes[q.property.cls].name === 'eq-angle')).toBe(true)
    const holds = closureAnswers(kb, [...x.constraints, ...x.outline], queries.map(q => q.fact), assumedOf([...new Set(x.constraints.flatMap(f => f.args))]))
    const merged = mergeByClosure(classes, queries, holds)
    expect(merged.filter(c => c.as === 'right').map(c => c.name)).toEqual(['eq-angle'])
  })
}, 60000)

describe('parallels are marked with arrows, not ticks', () => {
  const sceneOf = (text: string, given = lemmas) => {
    const { x, figure } = figureFor(text, given)
    const { drawing } = realise(plan(buildModel(x.constraints)))
    const t = computeRenderTransform({ coords: drawing.coords, energy: 0 }, 800, 600, 40, figure)!
    return { figure, scene: buildScene(figure, drawing.coords, t, 800, 600, 16) }
  }

  it('a stated parallel draws its two finite lines and arrows on both, one class one arrow each', () => {
    const { figure, scene } = sceneOf('parallel a b c d', [])
    expect(figure.strokes.map(s => s.ends.join(''))).toEqual(['ab', 'cd'])
    expect(scene.ticks).toHaveLength(0)
    expect(scene.arcs.filter(a => a.kind === 'arrow')).toHaveLength(2)
  })

  it('a parallelogram: arrows for its parallel sides, ticks only for sides proven equal', () => {
    const { figure, scene } = sceneOf('parallelogram a b c d')
    const kinds = figure.marks.map(m => m.name).sort()
    expect(kinds.filter(k => k === 'parallel')).toHaveLength(2)
    // Two classes of parallels: one arrow on each side of the first, two on each of the second.
    expect(scene.arcs.filter(a => a.kind === 'arrow')).toHaveLength(2 * 1 + 2 * 2)
    // Ticks come from equal lengths alone (the sides I.34 proves equal), never from a parallel: one
    // class of two sides with one tick each, the other with two.
    expect(figure.marks.filter(m => m.name === 'eq-length').map(m => m.members.length)).toEqual([2, 2])
    expect(scene.ticks).toHaveLength(2 * 1 + 2 * 2)
    expect(new Set(scene.meta.ticks.map(si => figure.marks[scene.meta.segments[si].mark!.mark].name))).toEqual(new Set(['eq-length']))
  })

  it('arrows of one class point one way', () => {
    const { scene } = sceneOf('parallel a b d c', [])
    const tips = scene.arcs.filter(a => a.kind === 'arrow').map(a => a.d.split(/[ML ]+/).filter(Boolean).map(Number))
    // Each chevron: back-left, tip, back-right; its direction is tip minus the middle of the backs.
    const dir = (p: number[]) => [p[2] - (p[0] + p[4]) / 2, p[3] - (p[1] + p[5]) / 2]
    const [u, v] = tips.map(dir)
    expect(u[0] * v[0] + u[1] * v[1]).toBeGreaterThan(0)
  })

  it('a proven parallel is drawn where its construction is: parallel-through shows its parallel', () => {
    const { figure, scene } = sceneOf('parallel-through a b p q')
    const cls = figure.marks.find(m => m.name === 'parallel')!
    expect(cls.members.map(m => m.points.join('')).sort()).toEqual(['ab', 'pq'])
    expect(scene.arcs.filter(a => a.kind === 'arrow')).toHaveLength(2)
  })
})

describe('triangles of equal area are hatched alike', () => {
  const sceneOf = (text: string, given = lemmas) => {
    const { x, figure } = figureFor(text, given)
    const { drawing } = realise(plan(buildModel(x.constraints)))
    const t = computeRenderTransform({ coords: drawing.coords, energy: 0 }, 800, 600, 40, figure)!
    return { figure, scene: buildScene(figure, drawing.coords, t, 800, 600, 16) }
  }

  it('a stated equal area hatches both triangles with one hatching, and draws their sides', () => {
    const { scene } = sceneOf('eq-area a b c d e f', [])
    expect(scene.fills.map(f => f.n)).toEqual([1, 1])
    expect(scene.meta.segments.map(s => s.ends.join('')).sort()).toEqual(['ab', 'bc', 'ca', 'de', 'ef', 'fd'])
    expect(scene.ticks).toHaveLength(0)
  })

  it('a parallelogram\'s halves, which chapter 4 proves equal, share a hatching', () => {
    const { figure, scene } = sceneOf('parallelogram a b c d')
    const halves = figure.marks.filter(m => m.name === 'eq-area')
    expect(halves).toHaveLength(1)
    expect(halves[0].members.length).toBeGreaterThanOrEqual(2)
    expect(new Set(scene.fills.map(f => f.n))).toEqual(new Set([1]))
  })
})

describe('a page marks what it talks about', () => {
  // A page's statement: the book's `?` lines shown on its page (useKB `pageLemmas`).
  const relationsMarked = async (text: string, name: string) => {
    const { pageLemmas } = await import('../src/composables/useKB')
    const rt = buildRuntimeState(kb, parseSource(text))
    const x = extract(rt.kb, rt.configuration.allFacts())
    return new Set(drawFigure(rt.kb, x, lemmas, pageLemmas(name))!.marks.map(m => m.name))
  }

  it('the parallelogram says nothing of area, so the area lemmas of a later chapter do not hatch it', async () => {
    expect(new Set(figureFor('parallelogram a b c d').figure.marks.map(m => m.name)).has('eq-area')).toBe(true)   // every lemma, as before
    const marked = await relationsMarked('parallelogram a b c d', 'parallelogram')
    expect(marked.has('eq-area')).toBe(false)
    expect(marked.has('parallel')).toBe(true)   // what it states
  })

  it('a page whose own lemma concludes equal areas draws its hatching', async () => {
    expect((await relationsMarked('drop-corner a b c d e', 'drop-corner')).has('eq-area')).toBe(true)
  })
})

describe('supplements are marked as equal angles, one of them on its other side', () => {
  const stated = (args: string, flip = false): Equality => ({ name: 'eq-angle', args: args.split(' '), depth: 0, source: { kind: 'derived' }, ...(flip ? { flip: true } : {}) })
  const show = (c: MarkClass) => c.members.map(m => `${m.points.join('')}${m.flipped ? '*' : ''}`).sort()

  it('a supplement joins one class, its second angle flipped: two marks, not four', () => {
    const [cls] = markClasses([stated('a b c d e f', true)], structure)
    expect(show(cls)).toEqual(['abc', 'def*'])
  })

  it('an angle equal to one and supplementary to another: one class, the flipped one the fewer', () => {
    const classes = markClasses([stated('a b c x y z'), stated('a b c d e f', true)], structure)
    expect(classes).toHaveLength(1)
    expect(show(classes[0])).toEqual(['abc', 'def*', 'xyz'])
    // supplementary to two angles: those two are equal, and drawn as themselves; it is the flipped one
    const [two] = markClasses([stated('a b c d e f', true), stated('a b c x y z', true)], structure)
    expect(show(two)).toEqual(['abc*', 'def', 'xyz'])
  })

  it('an angle beside itself is a right angle: the class clashes', () => {
    const [cls] = markClasses([stated('a b c x y z'), stated('a b c x y z', true)], structure)
    expect(cls.clash).toBe(true)
    expect(cls.members.some(m => m.flipped)).toBe(false)
  })

  it('reads supplementary facts, stated and proven, as flipped equal angles', () => {
    const x = extract(kb, [{ name: 'supplementary', args: ['a', 'b', 'c', 'd', 'e', 'f'] }])
    const known = equalities(x.outline, x.depicted, [], structure)
    expect(known).toMatchObject([{ name: 'eq-angle', args: ['a', 'b', 'c', 'd', 'e', 'f'], flip: true }])
  })

  it('the closure joins classes as supplements, flipping the joined part', () => {
    const classes = markClasses([stated('a b c d e f'), stated('p q r s t u')], structure)
    const queries = closureQueries(classes, [], [{ name: 'supplementary', of: 'eq-angle' }])
    expect(queries.map(q => q.fact.name)).toEqual(['eq-angle', 'supplementary'])
    const merged = mergeByClosure(classes, queries, [false, true])
    expect(merged).toHaveLength(1)
    expect(merged[0].members.filter(m => m.flipped)).toHaveLength(2)
    expect(merged[0].edges.filter(e => e.flip)).toHaveLength(1)
  })

  it('on the page: two supplements apart share arcs, one beside itself; side by side, no mark', () => {
    const sceneOf = (text: string) => {
      const { x, figure } = figureFor(text, [])
      const { drawing } = realise(plan(buildModel(x.constraints)))
      const t = computeRenderTransform({ coords: drawing.coords, energy: 0 }, 800, 600, 40, figure)!
      return buildScene(figure, drawing.coords, t, 800, 600, 16)
    }
    expect(sceneOf('supplementary a b c d e f').arcs.filter(a => a.kind === 'arc')).toHaveLength(2)
    expect(sceneOf('between a b d\nsupplementary a b c c b d').arcs.filter(a => a.kind === 'arc')).toHaveLength(0)
  })
})
