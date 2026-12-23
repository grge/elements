/** What a cross-ratio and a conic give, in every plane that has them (planes/conics.ts), and a conic drawn. */
import { describe, expect, it } from 'vitest'
import { PLANES } from '../src/planes'
import type { Point } from '../src/planes/plane'
import { clipToRim, intersect, offCurve, paramOf, pointAt, type Path } from '../src/planes/substrate'
import { holds } from '../src/figure/words'
import { extract } from '../src/figure/extraction'
import { buildModel, configurations, drag, execute, plan, realise } from '../src/figure/planner'
import { drawFigure } from '../src/figure/figure'
import { KnowledgeBase } from '../src/logic/inference'
import type { GroundPredicate } from '../src/logic/types'
import { allRules } from './library'

const kb = new KnowledgeBase(allRules)
const fact = (s: string): GroundPredicate => { const [name, ...args] = s.split(' '); return { name, args } }
const five = new Map<string, Point>([['a', [0.5, 0.1]], ['b', [0.1, 0.45]], ['c', [-0.4, 0.2]], ['d', [-0.3, -0.35]], ['e', [0.25, -0.4]]])
const HAVE = ['euclidean', 'affine', 'projective', 'hyperbolic', 'elliptic', 'sphere']

describe.each(HAVE)('in the %s plane', id => {
  const plane = PLANES[id]
  const conics = plane.pens.conic!([...five.values()]) as Path[]

  it('a conic goes through its five points, and every point of it is on it', () => {
    expect(conics).toHaveLength(id === 'sphere' ? 2 : 1)
    for (const p of five.values()) expect(Math.min(...conics.map(c => offCurve(p, c)))).toBeLessThan(1e-9)
    for (const c of conics) for (let t = 0.05; t < 6.28; t += 0.4) {
      const p = pointAt(c, t)
      if (Number.isNaN(p[0]) || Math.hypot(...p) > 20) continue
      expect(holds(fact('conic a b c d e f'), new Map([...five, ['f', p]]), plane.measures), `${t}`).toBe(true)
    }
  })
  it('draws none through points of two lines, nor through four', () => {
    expect(plane.pens.conic!([[0, 0], [0.2, 0], [0.4, 0], [0, 0.3], [0, 0.6]])).toEqual([])
    expect(plane.pens.conic!([...five.values()].slice(0, 4))).toEqual([])
  })
  it.each([
    'harmonic a b c d', 'separate a c b d', 'eq-cross-ratio a b c d e f g h', 'conic a b c d e f',
  ])('constructs %s, and what it constructs holds', text => {
    const f = fact(text), x = extract(kb, [f]), cp = plan(buildModel(x.constraints), { plane }), figures = configurations(cp, 4)
    expect(x.unread).toEqual([])
    expect(figures.length).toBeGreaterThan(0)
    for (const at of figures) for (const c of x.constraints) expect(holds(c, at, plane.measures), `${c.name} ${c.args}`).toBe(true)
  })
})

describe('a conic', () => {
  it('is met by a line twice, once or not at all', () => {
    const [c] = PLANES.euclidean.pens.conic!([[2, 0], [-2, 0], [0, 1], [0, -1], [Math.SQRT2, Math.SQRT1_2]])
    const at = (y: number) => intersect(c, { kind: 'line', p: [0, y], d: [1, 0] }) as Point[]
    expect(at(0).map(p => p[0]).sort()).toEqual([expect.closeTo(-2, 9), expect.closeTo(2, 9)])
    expect(at(0.6)).toHaveLength(2)
    expect(at(1.5)).toEqual([])
    expect(pointAt(c, paramOf(c, [2, 0]))).toEqual([expect.closeTo(2, 9), expect.closeTo(0, 6)])
    expect(clipToRim(c, 5)).toEqual({ curve: c, bounds: null })
  })
  it('is drawn once, for facts that share five of its points', () => {
    const x = extract(kb, [fact('conic a b c d e f'), fact('conic a b c d e g'), fact('conic a b c h i j')])
    expect(drawFigure(kb, x, [], [], 'off')!.conics.map(c => c.points.join(''))).toEqual(['abcdefg', 'abchij'])
  })
  it.each(['euclidean', 'hyperbolic'])('keeps a point sliding on it near where it was, as another is dragged (%s)', id => {
    const cp = plan(buildModel(extract(kb, [fact('conic a b c d e f')]).constraints), { plane: PLANES[id] })
    let { params, drawing: { coords } } = realise(cp)
    const [x, y] = coords.get('a')!
    for (let i = 1; i <= 12; i++) {
      params = drag(cp, params, 'a', [x * (1 - i / 60), y * (1 - i / 60)], coords)
      const next = execute(cp, params, { previous: coords })
      expect(next.failure).toBeFalsy()
      const [p, q] = [coords.get('f')!, next.coords.get('f')!]
      expect(Math.hypot(p[0] - q[0], p[1] - q[1])).toBeLessThan(0.1)
      coords = next.coords
    }
  })
})
