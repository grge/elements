/** Rays that run to one end, and horocycles: the hyperbolic plane's own tools, and how they are drawn. */
import { describe, expect, it } from 'vitest'
import { hyperbolic } from '../src/planes/hyperbolic'
import { cayley } from '../src/planes/mobius'
import type { Point } from '../src/planes/plane'
import { clipToRim, offCurve, pointAt } from '../src/planes/substrate'
import { extract } from '../src/figure/extraction'
import { buildModel, configurations, plan, realise } from '../src/figure/planner'
import { drawFigure } from '../src/figure/figure'
import { buildScene } from '../src/figure/scene'
import { holds } from '../src/figure/words'
import { KnowledgeBase } from '../src/logic/inference'
import type { GroundPredicate } from '../src/logic/types'
import { allRules } from './library'

const kb = new KnowledgeBase(allRules), { measures: m, tools, pens } = hyperbolic
const facts = (s: string): GroundPredicate[] => s.split(', ').map(f => { const [name, ...args] = f.split(' '); return { name, args } })
const at = new Map<string, Point>([['a', [0.1, -0.3]], ['b', [0.4, 0.1]], ['c', [-0.5, 0.2]]])
const X = m.end!(at.get('a')!, at.get('b')!)

describe('limiting rays', () => {
  it('never meet, in any figure: they touch at the rim, and rounding must not bring that inside', () => {
    const figures = configurations(plan(buildModel(extract(kb, facts('limiting a b c d')).constraints), { plane: hyperbolic }), 200)
    expect(figures.length).toBeGreaterThan(100)
    expect(figures.filter(f => m.meet!(f.get('a')!, f.get('b')!, f.get('c')!, f.get('d')!) !== null)).toEqual([])
  })
  it('run from a point to the end of another ray, or away from it', () => {
    for (const away of [false, true]) {
      const [ray] = tools.curvesOf({ kind: 'limiting', from: 'c', like: ['a', 'b'], away }, at), { curve, bounds } = clipToRim(ray, 1)!
      const p = pointAt(curve, bounds![0] + 0.4 * (bounds![1] - bounds![0])), c = at.get('c')!
      const end = away ? m.end!(p, c) : m.end!(c, p)
      expect(end[0]).toBeCloseTo(X[0], 9); expect(end[1]).toBeCloseTo(X[1], 9)
    }
  })
  it('are drawn as far as the rim', () => {
    const arc = pens.ray!(at.get('a')!, at.get('b')!)!
    expect(arc.from).toEqual(at.get('a')); expect(arc.to).toEqual(X)
    expect(offCurve(X, arc.curve)).toBeLessThan(1e-9)
  })
})

describe('a horocycle', () => {
  it('is through its point, touches the rim at its end, and makes equal angles with the rays there', () => {
    const [curve] = tools.curvesOf({ kind: 'horocycle', through: 'a', about: ['a', 'b'] }, at)
    expect(offCurve(at.get('a')!, curve)).toBeLessThan(1e-12); expect(offCurve(X, curve)).toBeLessThan(1e-12)
    const c = pointAt(curve, 2.2), d = pointAt(clipToRim(tools.curvesOf({ kind: 'limiting', from: 'c', like: ['a', 'b'] }, new Map([...at, ['c', c]]))[0], 1)!.curve, 0.1)
    expect(m.angle(at.get('b')!, at.get('a')!, c)).toBeCloseTo(m.angle(d, c, at.get('a')!), 9)
  })
})

describe('the words', () => {
  it.each([
    'limiting a b c d', 'limiting a b c d, limiting c d e f', 'horocycle a b c d', 'horocycle a b c d, horocycle c d e f',
    'right p m a, between a m b, limiting p u m a, limiting p v m b',
  ])('construct %s, and what is constructed holds', text => {
    const x = extract(kb, facts(text)), figures = configurations(plan(buildModel(x.constraints), { plane: hyperbolic }), 4)
    expect(x.unread).toEqual([]); expect(figures.length).toBeGreaterThan(0)
    for (const f of figures) for (const c of x.constraints) expect(holds(c, f, m), `${c.name} ${c.args}`).toBe(true)
  })

  const T = { minX: 0, minY: 0, scale: 200, offsetX: 200, offsetY: 200 }
  const drawn = (text: string) => { const x = extract(kb, facts(text)); return { figure: drawFigure(kb, x, [], [], 'off')!, coords: realise(plan(buildModel(x.constraints), { plane: hyperbolic })).drawing.coords } }

  it('draw a horocycle once for facts about one, with its rays meeting on the rim', () => {
    const { figure, coords } = drawn('horocycle a b c d, horocycle c d e f')
    expect(figure.circles.map(c => c.points)).toEqual([['a', 'c', 'e']])
    const s = buildScene(figure, coords, T, 400, 400, 7, [], hyperbolic, hyperbolic.models[0]), rays = s.segments.filter((_, i) => s.meta.keys.segments[i].startsWith('ray'))
    expect(rays).toHaveLength(3)
    for (const [, , x, y] of rays) { expect(Math.hypot(x - 200, y - 200)).toBeCloseTo(200, 3); expect(Math.hypot(x - rays[0][2], y - rays[0][3])).toBeLessThan(1e-3) }
  })
  it('draw rays to the edge of the half-plane', () => {
    const { figure, coords } = drawn('limiting a b c d'), half = hyperbolic.models.find(x => x.map === cayley)!
    const s = buildScene(figure, coords, T, 400, 400, 7, [], hyperbolic, half)
    for (const [, , , y] of s.segments) expect(y).toBeCloseTo(200, 3)
  })
  it('draw points on a curve at a fixed distance from a line, which runs out through the rim', () => {
    expect(pens.circleThrough([[-0.6, 0.3], [0, 0.4], [0.6, 0.3]])).toMatchObject({ kind: 'circle' })
    expect(pens.circleThrough([[-0.6, 0], [0, 0], [0.6, 0]])).toBeNull()
  })
})
