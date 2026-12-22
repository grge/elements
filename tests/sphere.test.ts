/**
 * The sphere (planes/sphere; decision register, questions 51 and 54): its readings, its ruler and compass
 * against them, opposite points, and the theory discovery finds.
 */
import { describe, it, expect } from 'vitest'
import { PLANES } from '../src/planes'
import type { Locus, Point } from '../src/planes/plane'
import type { Curve } from '../src/planes/substrate'
import { down, opposite, type V } from '../src/planes/sphere/space'
import { holds } from '../src/figure/words'
import { buildModel, configurations, plan } from '../src/figure/planner'
import { exactFigure } from '../src/figure/newton'
import { extract } from '../src/figure/extraction'
import { satisfies } from '../src/standing/satisfaction'
import { numericEvidence } from '../src/standing/evidence'
import { theoryOf } from '../src/standing/theory'
import { KnowledgeBase } from '../src/logic/inference'
import { parseLemmas, parseRules } from '../src/language/parser'
import { allRules } from './library'

const { sphere } = PLANES, m = sphere.measures
const kb = new KnowledgeBase(allRules)
const fact = (s: string) => { const [name, ...args] = s.split(' '); return { name, args } }
const s = Math.SQRT1_2
/** Places on the sphere, none at the top: a pole, two points of its line a quarter apart, one between them, and opposites. */
const places: Record<string, V> = { p: [0, 0, -1], a: [1, 0, 0], b: [0, 1, 0], x: [s, s, 0], A: [-1, 0, 0], B: [0, -1, 0], q: [0.6, 0, 0.8], Q: [-0.6, 0, -0.8] }
const at = new Map(Object.entries(places).map(([k, v]) => [k, down(v)]))
const is = (f: string) => holds(fact(f), at, m)

describe('the sphere\'s readings', () => {
  it.each(['eq-length p a a b', 'quarter-apart p a', 'supplementary p a b p a b', 'between a x b', 'eq-angle a p b p a b', 'eq-area p a b p b A',
    'collinear a b A', 'collinear a A q', 'concyclic a b A B', 'distinct a A', 'other-side p q a b', 'parallel a b x A', 'triangle p a b'])('%s', f => expect(is(f)).toBe(true))
  it.each(['defines-a-line a A', 'triangle a A q', 'between a b A', 'eq-angle a A b a A b', 'eq-area a A b a A b', 'between a A b', 'quarter-apart a x', 'parallel a b p q', 'same-side p q a b'])('not %s', f => expect(is(f)).toBe(false))
  it('gives a triangle of three right angles an eighth of the sphere', () =>
    expect(Math.abs(m.area!(at.get('p')!, at.get('a')!, at.get('b')!))).toBeCloseTo(4 * Math.PI / 8))
})

describe('the sphere\'s ruler and compass', () => {
  let seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const on = (c: Extract<Curve, { kind: 'circle' }>, share: number): Point => {
    const t = c.arc ? c.arc.from + share * c.arc.sweep : 2 * Math.PI * share
    return [c.c[0] + c.r * Math.cos(t), c.c[1] + c.r * Math.sin(t)]
  }
  const tools: [string, Locus, (p: Point, q: Record<string, Point>) => number][] = [
    ['line', { kind: 'line', through: ['a', 'b'] }, (p, q) => m.offLine(p, q.a, q.b)],
    ['circle', { kind: 'circle', center: 'a', radius: ['b', 'c'] }, (p, q) => m.distance(p, q.a) - m.distance(q.b, q.c)],
    ['bisector', { kind: 'bisector', of: ['a', 'b'] }, (p, q) => m.distance(p, q.a) - m.distance(p, q.b)],
    ['perpendicular', { kind: 'perpendicular', at: 'a', to: 'b' }, (p, q) => m.angle!(p, q.a, q.b) - Math.PI / 2],
    ['angle', { kind: 'angle', vertex: 'a', from: 'b', angle: ['b', 'c', 'd'], supplement: false }, (p, q) => m.angle!(p, q.a, q.b) - m.angle!(q.b, q.c, q.d)],
    ['quarter', { kind: 'quarter', from: 'a' }, (p, q) => m.quarter!(p, q.a)],
    ['through', { kind: 'through', points: ['a', 'b', 'c'] }, (p, q) => m.offCircle!([q.a, q.b, q.c, p])!],
  ]
  it.each(tools)('draws what its measures measure: %s', (_, locus, off) => {
    for (let i = 0; i < 50; i++) {
      const q = Object.fromEntries(['a', 'b', 'c', 'd'].map(n => [n, sphere.domain.sample(random)]))
      for (const c of sphere.tools.curvesOf(locus, new Map(Object.entries(q)))) if (c.kind === 'circle')
        for (const share of [0.2, 0.7]) expect(Math.abs(off(on(c, share), q))).toBeLessThan(1e-8)
    }
  })
  it('puts a point where an order wants it on a line that closes up', () => {
    const { constraints } = extract(kb, [fact('between a b c'), fact('between b c d')])
    const figures = configurations(plan(buildModel(constraints), { plane: sphere }), 10)
    expect(figures).toHaveLength(10)
    for (const f of figures) for (const c of constraints) expect(holds(c, f, m)).toBe(true)
  })
})

describe('opposite points', () => {
  const axiom = (rule: string) => satisfies({ ...parseRules(rule)[0], module: 'x' }, kb, sphere)
  it('refute what is false only of them', () => {
    for (const rule of ['defines-a-line a b: distinct a b', 'eq-point x y: triangle a c x, collinear a x y, collinear c x y',
      'same-side p q a c: same-side p q a b, collinear a b c, distinct a c', 'eq-point d e: eq-cross-ratio a b c d a b c e']) {
      const v = axiom(rule)
      expect(v.kind, rule).toBe('fails')
      const ps = v.kind === 'fails' ? [...v.coords.values()] : []
      expect(ps.some(p => ps.some(q => m.distance(q, opposite(p)) < 1e-6)), rule).toBe(true)
    }
  })
  it('do not refute it said of points that define a line', () =>
    expect(axiom('same-side p q a c: same-side p q a b, collinear a b c, defines-a-line a c').kind).toBe('holds'))
  it('are put opposite exactly, the rest of the figure exact with them', () => {
    let seed = 3
    const f = exactFigure([fact('eq-length o a o b'), fact('collinear a b c')], sphere, () => (seed = seed * 16807 % 2147483647) / 2147483647, { twins: ['a', 'b'] })!
    expect(m.opposite!(f.get('a')!, f.get('b')!)).toBeLessThan(1e-9)
    expect(m.quarter!(f.get('o')!, f.get('a')!)).toBeLessThan(1e-8)
  })
})

describe('the sphere\'s theory', () => {
  const theory = theoryOf('sphere', kb)!
  it('goes Euclid\'s way as far as the exterior angle, then its own', () => {
    for (const x of ['sides-of-a-line', 'congruent-triangles', 'right-angles', 'curved-planes', 'poles', 'triangles-on-a-sphere', 'desargues', 'conics']) expect(theory).toContain(x)
    for (const x of ['one-line', 'two-lines-meet-once', 'exterior-angle', 'one-perpendicular', 'one-parallel', 'lines-go-on-for-ever', 'cross-ratio', 'pythagoras']) expect(theory).not.toContain(x)
  })
  it('draws a triangle of two right angles, and finds its sides equal', () =>
    expect(numericEvidence(parseLemmas('? eq-length p a p b: right p a b, right p b a')[0], kb, 6, sphere).kind).toBe('holds'))
})
