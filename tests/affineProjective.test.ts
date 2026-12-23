/**
 * The affine and projective planes (decision register, question 35): a Euclidean figure read with fewer
 * words, and the elliptic plane's. Their readings (planes/affine, planes/projective; figure/words.ts), and the theories discovery
 * finds for them, pinned: they are the proposal's lists.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { holds } from '../src/figure/words'
import { PLANES } from '../src/planes'
import type { Point } from '../src/planes/plane'
import { planeTheory } from '../src/standing/theory'
import { DISCOVERY } from '../src/standing/theory'
import { extract } from '../src/figure/extraction'
import { buildModel, configurations, plan, realise } from '../src/figure/planner'
import { drawFigure } from '../src/figure/figure'
import { buildScene } from '../src/figure/scene'
import { numericEvidence } from '../src/standing/evidence'
import { parseLemmas } from '../src/language/parser'
import { allRules } from './library'

const { affine, projective, euclidean } = PLANES
const at = (o: Record<string, Point>) => new Map(Object.entries(o))
const fact = (s: string) => { const [name, ...args] = s.split(' '); return { name, args } }

describe('the affine plane reads equal as a slide, or a slide and a half turn', () => {
  // A parallelogram a-b-c-d, its sides 1 and 2 long, and a segment e-f as long as a-b in another direction.
  const fig = at({ a: [0, 0], b: [1, 0], c: [1.5, 2], d: [0.5, 2], e: [3, 3], f: [3, 4] })

  it('makes opposite sides of a parallelogram equal, and a segment as long in another direction not', () => {
    expect(holds(fact('eq-length a b d c'), fig, affine.measures)).toBe(true)
    expect(holds(fact('eq-length a b c d'), fig, affine.measures)).toBe(true)   // a half turn
    expect(holds(fact('eq-length a b e f'), fig, euclidean.measures)).toBe(true)
    expect(holds(fact('eq-length a b e f'), fig, affine.measures)).toBe(false)
  })

  it('makes angles equal whose arms run the same ways, or both the opposite ways', () => {
    expect(holds(fact('eq-angle d a b b c d'), fig, affine.measures)).toBe(true)    // opposite angles: a half turn
    expect(holds(fact('eq-angle d a b a b c'), fig, affine.measures)).toBe(false)
    expect(holds(fact('supplementary d a b a b c'), fig, affine.measures)).toBe(true)
  })

  it('has no lengths or angles of its own, nor circles', () => {
    expect(affine.measures.length).toBeUndefined()
    expect(affine.measures.angle).toBeUndefined()
    expect(affine.tools.gives.has('circle')).toBe(false)
  })
})

describe('the affine plane draws equal segments by sliding them', () => {
  const kb = new KnowledgeBase(allRules)
  const drawn = (hypotheses: string) => {
    const model = buildModel(extract(kb, parseLemmas(`? distinct a b: ${hypotheses}`)[0].hypotheses).constraints)
    const cp = plan(model, { plane: affine })
    return { cp, figures: configurations(cp, 8) }
  }

  it('to a new end, either way', () => {
    const { cp, figures } = drawn('eq-length a b c d')
    expect(cp.dof).toBe(6)                    // a, b and c anywhere, and d fixed
    expect(cp.equations).toBe(cp.used)
    const ways = figures.map(f => {
      const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(p => f.get(p)!)
      const [x, y] = [(d[0] - c[0]) / (b[0] - a[0]), (d[1] - c[1]) / (b[1] - a[1])]
      expect(x).toBeCloseTo(y, 6)
      return Math.round(x)
    })
    expect(new Set(ways)).toEqual(new Set([1, -1]))
  })

  it('to the point halfway, and on past it', () => {
    for (const [word, mid] of [['midpoint m a b', 'm'], ['double a m b', 'm']] as const) {
      const { cp, figures } = drawn(word)
      expect(cp.dof, word).toBe(4)
      expect(cp.equations, word).toBe(cp.used)
      for (const f of figures) for (const i of [0, 1]) expect(f.get(mid)![i], word).toBeCloseTo((f.get('a')![i] + f.get('b')![i]) / 2, 6)
      expect(figures.length, word).toBeGreaterThan(0)
    }
  })
})

describe('the projective plane has no order, parallels, lengths or areas', () => {
  it('reads lines, cross-ratios, separation and conics only', () => {
    for (const k of ['along', 'length', 'angle', 'area', 'crossing', 'slide'] as const) expect(projective.measures[k], k).toBeUndefined()
    expect(projective.measures.projective).toBeDefined()
  })

  it('draws Desargues\' theorem, and measures it', () => {
    const [l] = parseLemmas('? collinear p q r: triangle a b c, triangle d e f, meet o a d b e, collinear o c f, meet p b c e f, meet q c a f d, meet r a b d e, triangle a d b, triangle b e c, triangle c f a')
    const ev = numericEvidence(l, new KnowledgeBase(allRules), 6, projective, { solve: true })
    expect(ev.kind).toBe('holds')
  })
})

describe('the projective plane\'s pictures', () => {
  const kb = new KnowledgeBase(allRules), [disk, flat] = projective.models
  const T = { minX: 0, minY: 0, scale: 100, offsetX: 200, offsetY: 200 }
  const x = extract(kb, [fact('collinear a b c')]), figure = drawFigure(kb, x, [], [], 'off')!
  const { drawing } = realise(plan(buildModel(x.constraints), { plane: projective }))

  it('are a closed disk first, each line from the rim to the opposite point of it', () => {
    expect(disk.id).toBe('disk')
    const s = buildScene(figure, drawing.coords, T, 400, 400, 7, [], projective, disk), [x1, y1, x2, y2] = s.lines[0]
    expect(s.rim).toBeTruthy(); expect(s.joins).toBeTruthy()
    expect(x1 + x2).toBeCloseTo(400, 3); expect(y1 + y2).toBeCloseTo(400, 3)
  })
  it('and flat, every line straight across the page and the rim nowhere', () => {
    const s = buildScene(figure, drawing.coords, T, 400, 400, 7, [], projective, flat), l = s.lines[0]
    expect(s.rim).toBeUndefined()
    expect(l).toHaveLength(5)
    for (const p of s.points) expect(Math.abs((p.x - l[0]) * (l[3] - l[1]) - (p.y - l[1]) * (l[2] - l[0])) / Math.hypot(l[2] - l[0], l[3] - l[1]), p.name).toBeLessThan(1e-6)
  })
  it('one the other\'s, point for point, a point dragged in the flat one landing under the pointer', () => {
    for (const p of [[0.3, 0.4], [-0.7, 0.2], [0, 0]] as Point[]) {
      const back = flat.straight!.back(flat.straight!.to(p))
      expect(back[0]).toBeCloseTo(p[0], 12); expect(back[1]).toBeCloseTo(p[1], 12)
    }
  })
  it('take a point out through the rim and in across from there, onto the line at infinity on the way', () => {
    const at: [string, Point][] = [['a', [1, 0]], ['b', [0, 1]], ['c', [Math.SQRT1_2, Math.SQRT1_2]]]
    expect(holds(fact('collinear a b c'), new Map(at), projective.measures)).toBe(true)
    expect(projective.measures.distance([1, 0], [-1, 0])).toBeLessThan(1e-12)
  })
})

describe('the affine plane\'s equal angles, turns and ratios', () => {
  const kb = new KnowledgeBase(allRules)
  const facts = (s: string) => s.split(', ').map(fact)
  it.each([
    'eq-angle a b c d e f', 'supplementary a b c d e f', 'supplementary a b c c b d, other-side a d b c', 'eq-angle a e f d f e, other-side a d e f',
    'inside x a b c, inside y d e f, eq-angle a b x d e y, eq-angle x b c y e f',
    'eq-turn a b c d e f g h', 'eq-turn b a b c e d e f, eq-turn c b c a f e f d, triangle a b c, triangle d e f',
    'eq-ratio a b c d e f g h', 'triangle a b c, between a d b, between a e c, eq-ratio a d a b a e a c',
    'between a b c, between d e f, eq-ratio a c b c d f e f',
  ])('are parallels and scaled segments: %s is constructed, and holds', text => {
    const x = extract(kb, facts(text)), figures = configurations(plan(buildModel(x.constraints), { plane: affine }), 4)
    expect(figures.length).toBeGreaterThan(0)
    for (const at of figures) for (const c of x.constraints) expect(holds(c, at, affine.measures), `${c.name} ${c.args}`).toBe(true)
  })
  it('are as many conditions as they fix directions and lengths', () => {
    const equations = (s: string) => plan(buildModel(extract(kb, facts(s)).constraints), { plane: affine }).equations
    expect(equations('eq-angle a b c d e f')).toBe(2)
    expect(equations('eq-angle a b c a b d')).toBe(1)
    expect(equations('eq-ratio a b c d e f g h')).toBe(3)
    expect(equations('between a d b, between a e c, eq-ratio a d a b a e a c')).toBe(3)   // two lines and a ratio
  })
  it('make no isosceles triangle', () => {
    expect(configurations(plan(buildModel(extract(kb, facts('triangle a b c, eq-angle a b c a c b')).constraints), { plane: affine }), 1)).toEqual([])
  })
})

describe('their theories, discovered', () => {
  const kb = new KnowledgeBase(allRules)

  it('in the affine plane: parallels before length, and no circles or right angles', () => {
    expect([...planeTheory(affine, kb)!]).toEqual([
      'points', 'lines', 'parallel-lines', 'two-lines-meet-once', 'one-parallel', 'one-line', 'between', 'sides-of-a-line',
      'lines-go-on-for-ever', 'length', 'angle', 'midpoints', 'congruent-triangles', 'isosceles-triangles', 'ratio', 'area', 'exterior-angle',
      'parallels-and-angles', 'turns', 'parallelograms', 'similar-triangles', 'parallels-and-proportion',
      'triangles-between-parallels', 'four-points', 'cross-ratio', 'diagonal-triangle', 'pappus', 'seen-from-a-point',
      'conics', 'harmonic-points', 'desargues', 'desargues-among-parallels', 'pappus-among-parallels', 'separation',
    ])
    // Partly empty (question 34): base angles holds of a flat triangle, a halfway between b and c, and
    // nothing else it says has a figure.
    expect(DISCOVERY.affine['isosceles-triangles']).toEqual({ verdict: 'holds', known: 'sampled', figures: '1/9' })
    expect(DISCOVERY.affine['right-angles']).toEqual({ verdict: 'empty', known: 'no figure' })
    expect(DISCOVERY.affine.circles).toMatchObject({ verdict: 'meaningless' })
    expect(DISCOVERY.affine['curved-planes'].verdict).toBe('fails')
  })

  it('in the projective plane: incidence, the cross-ratio and conics, and the diagonal points never on a line', () => {
    expect([...planeTheory(projective, kb)!]).toEqual([
      'points', 'lines', 'two-lines-meet-once', 'one-line', 'four-points', 'cross-ratio', 'diagonal-triangle', 'pappus',
      'seen-from-a-point', 'conics', 'harmonic-points', 'desargues', 'separation',
    ])
    expect(DISCOVERY.projective['diagonal-line']).toMatchObject({ verdict: 'fails', failing: ['collinear p q r: quadrangle a b c d p q r'] })
    expect(DISCOVERY.projective.between).toMatchObject({ verdict: 'meaningless' })
  })
})
