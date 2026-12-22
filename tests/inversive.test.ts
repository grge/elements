/** The inversive plane (planes/inversive): the canvas and a point at infinity, circles, and no lines. */
import { describe, it, expect } from 'vitest'
import { PLANES } from '../src/planes'
import type { Locus, Point } from '../src/planes/plane'
import { INFINITY, atInfinity, offCurve } from '../src/planes/substrate'
import { apply, type Mobius } from '../src/planes/mobius'
import { holds, meaningOf, WORDS } from '../src/figure/words'
import { buildModel, configurations, drag, execute, plan, realise } from '../src/figure/planner'
import { drawFigure } from '../src/figure/figure'
import { extract } from '../src/figure/extraction'
import { buildScene } from '../src/figure/scene'
import { computeRenderTransform } from '../src/figure/view'
import { theoryOf } from '../src/standing/theory'
import { KnowledgeBase } from '../src/logic/inference'
import { allRules } from './library'

const { inversive, euclidean, hyperbolic, sphere } = PLANES, m = inversive.measures
const kb = new KnowledgeBase(allRules)
const fact = (s: string) => { const [name, ...args] = s.split(' '); return { name, args } }
const figure = (facts: string[], plane = inversive, n = 6) => {
  const { constraints } = extract(kb, facts.map(fact))
  const cp = plan(buildModel(constraints), { plane })
  return { cp, constraints, found: configurations(cp, n) }
}

describe('the inversive plane\'s readings', () => {
  it('are of circles alone', () =>
    expect([...WORDS.values()].filter(w => meaningOf(w, m)).map(w => w.name).sort()).toEqual(['concyclic', 'distinct', 'eq-point', 'inverse', 'off-circle', 'orthogonal', 'touch'].sort()))
  it('are kept by its maps, one that sends a point to infinity among them', () => {
    for (const f of ['touch a b c d e', 'orthogonal a b c d e f', 'inverse p q a b c', 'concyclic a b c d']) for (const at of figure([f]).found) {
      const [x, y] = at.get('a')!
      const maps: Mobius[] = [{ a: [0.3, 1], b: [2, 0], c: [0.7, -0.2], d: [1, 0.4] }, { a: [0, 0], b: [1, 0], c: [1, 0], d: [-x, -y] }]
      for (const g of maps) {
        const moved = new Map([...at].map(([p, z]) => { const w = apply(g, z); return [p, Number.isFinite(w[0]) && !atInfinity(w) ? w : INFINITY] as [string, Point] }))
        expect(holds(fact(f), moved, m), f).toBe(true)
      }
    }
  })
  it('take a straight circle as any other', () => {
    const at = (ps: Record<string, Point>) => new Map(Object.entries(ps))
    const row = at({ a: INFINITY, b: [0, 0], c: [1, 0], d: [2, 0], e: [0, 1], f: [1, 1] })
    expect(holds(fact('concyclic a b c d'), row, m)).toBe(true)
    expect(holds(fact('concyclic a b c e'), row, m)).toBe(false)
    expect(holds(fact('touch a b c e f'), row, m)).toBe(true)          // parallels
    expect(holds(fact('touch a b c e d'), row, m)).toBe(false)
    expect(holds(fact('orthogonal a b c a b e'), row, m)).toBe(true)
    expect(holds(fact('orthogonal a b c a b f'), row, m)).toBe(false)
  })
})

describe('the circle tools', () => {
  for (const plane of [inversive, euclidean, hyperbolic, sphere]) it(`construct circles that touch, cross at right angles and map to each other in the ${plane.id} plane`, () => {
    for (const f of ['touch a b c d e', 'orthogonal a b c d e f', ...(plane.measures.invert ? ['inverse p q a b c'] : [])]) {
      const { cp, constraints, found } = figure([f], plane)
      expect(found.length, f).toBe(6)
      expect(cp.used, f).toBe(cp.equations)
      for (const at of found) for (const c of constraints) expect(holds(c, at, plane.measures)).toBe(true)
    }
  })
  it('give a circle through the points it is asked through', () => {
    const at = new Map<string, Point>([['a', [0.1, 0.2]], ['b', [1, 0.3]], ['c', [-0.4, 0.9]], ['d', [0.5, -0.7]], ['e', [0.2, 1.4]]])
    const loci: [Locus, string[]][] = [
      [{ kind: 'touching', circle: ['a', 'b', 'c'], through: 'd' }, ['a', 'd']],
      [{ kind: 'across', through: ['d', 'e'], circle: ['a', 'b', 'c'] }, ['d', 'e']],
    ]
    for (const [l, on] of loci) for (const p of on) expect(offCurve(at.get(p)!, inversive.tools.curvesOf(l, at)[0])).toBeLessThan(1e-9)
  })
  it('do not place a point where two circles through the same two points meet', () => {
    const { cp } = figure(['orthogonal a b c d e f', 'concyclic a b c x'])
    expect(cp.steps.some(s => s.kind === 'meet')).toBe(false)
  })
})

describe('a point at infinity', () => {
  const x = extract(kb, [fact('touch a b c d e')]), cp = plan(buildModel(x.constraints), { plane: inversive }), r = realise(cp)
  const sent = execute(cp, drag(cp, r.params, 'a', INFINITY, r.drawing.coords))
  it('goes there when it is dragged, every fact still met and the rest in sight', () => {
    expect(cp.steps.find(s => s.point === 'a')!.kind).toBe('free')
    expect(sent.failure).toBeUndefined()
    expect(sent.violations).toEqual([])
    for (const [p, z] of sent.coords) expect(atInfinity(z), p).toBe(p === 'a')
  })
  it('makes the circles through it straight, and stands in the corner of the picture', () => {
    const fig = drawFigure(kb, x, [], [], 'off')!
    const t = computeRenderTransform({ coords: sent.coords, energy: 0 }, 600, 500, 40, fig, 0, 0, inversive)!
    const s = buildScene(fig, sent.coords, t, 600, 500, 7, [], inversive)
    expect([s.circles.length, s.lines.length]).toEqual([0, 2])
    const [u, v] = s.lines.map(([x1, y1, x2, y2]) => [x2 - x1, y2 - y1])
    expect(Math.abs(u[0] * v[1] - u[1] * v[0]) / Math.hypot(...u) / Math.hypot(...v)).toBeLessThan(1e-6)
    const a = s.points.find(p => p.name === 'a')!
    expect(Math.hypot(a.x - s.infinity!.x, a.y - s.infinity!.y)).toBeLessThan(40)
    for (const p of s.points) { expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(600); expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(500) }
  })
  it('is the top of the ball', () => {
    const fig = drawFigure(kb, x, [], [], 'off')!, ball = inversive.models[1]
    const t = computeRenderTransform({ coords: sent.coords, energy: 0 }, 600, 500, 40, fig, 0, 0, inversive, ball)!
    const s = buildScene(fig, sent.coords, t, 600, 500, 7, [], inversive, ball)
    const a = s.points.find(p => p.name === 'a')!
    expect(Math.hypot(a.x - s.infinity!.x, a.y - s.infinity!.y)).toBeLessThan(1e-3)
  })
})

describe('its theory', () => {
  it('is the circles named by their points', () =>
    expect([...theoryOf('inversive', kb)!].sort()).toEqual(['points', 'points-on-a-circle', 'miquel-theorem', 'circles-that-touch', 'circles-at-right-angles', 'inversion'].sort()))
})
