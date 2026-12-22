/** The globe (figure/globe.ts): what is seen where, turning it, dragging on it, and the scene drawn on it. */
import { describe, it, expect } from 'vitest'
import { ball, facing, from, heading, placeAt, round, turned, way, type Turn } from '../src/figure/globe'
import { down, dot, up, unit, type V } from '../src/planes/sphere/space'
import { PLANES } from '../src/planes'
import type { Point } from '../src/planes/plane'
import { drawFigure } from '../src/figure/figure'
import { extract } from '../src/figure/extraction'
import { buildScene } from '../src/figure/scene'
import { firstModel } from '../src/figure/view'
import { buildModel, plan, realise } from '../src/figure/planner'
import { KnowledgeBase } from '../src/logic/inference'
import { parseLemmas } from '../src/language/parser'
import { allRules } from './library'

const { sphere } = PLANES
const t = { minX: 0, minY: 0, scale: 200, offsetX: 300, offsetY: 250 }
let seed = 5
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
const anywhere = (): V => up(sphere.domain.sample(random))
const orthonormal = (turn: Turn) => turn.forEach((a, i) => turn.forEach((b, j) => expect(dot(a, b)).toBeCloseTo(i === j ? 1 : 0, 9)))
const numbers = (d: string) => d.match(/-?[\d.]+/g)!.map(Number)

describe('the globe', () => {
  it('shows every place within the ball\'s edge, and finds it again from where it is seen', () => {
    const turn = facing([down(anywhere())]), b = ball(turn, t)
    for (let i = 0; i < 300; i++) {
      const v = anywhere(), { at: [x, y], far } = b.see(v)
      expect(Math.hypot(x - 300, y - 250)).toBeLessThanOrEqual(200 + 1e-6)
      if (Math.hypot(x - 300, y - 250) < 199) expect(dot(up(placeAt(x, y, turn, t, far)), v)).toBeGreaterThan(1 - 1e-6)
    }
  })
  it('turns what is in front with the pointer, and stays a rotation', () => {
    let turn = facing([[0.3, 0.2]])
    const v = up([0.3, 0.2]), before = ball(turn, t).see(v).at
    turn = turned(turn, 6, -4, t)
    const after = ball(turn, t).see(v).at
    expect(after[0] - before[0]).toBeCloseTo(6, 1)
    expect(after[1] - before[1]).toBeCloseTo(-4, 1)
    for (let i = 0; i < 500; i++) turn = turned(turn, 40 * random() - 20, 40 * random() - 20, t)
    orthonormal(turn)
    expect(turn[0][0] * (turn[1][1] * turn[2][2] - turn[1][2] * turn[2][1]) + turn[0][1] * (turn[1][2] * turn[2][0] - turn[1][0] * turn[2][2]) + turn[0][2] * (turn[1][0] * turn[2][1] - turn[1][1] * turn[2][0])).toBeCloseTo(1, 9)
  })
  it('faces the figure: points within a quarter of a middle are all in front', () => {
    for (let i = 0; i < 40; i++) {
      const c = anywhere(), ps = Array.from({ length: 5 }, () => from(c, heading(c, anywhere()), random()))
      const turn = facing(ps.map(down)), b = ball(turn, t)
      orthonormal(turn)
      for (const p of ps) expect(b.see(p).far).toBe(false)
    }
  })
  it('draws a line in two parts that meet at the edge', () => {
    const b = ball(facing([[0, 0]]), t)
    const seen = b.path(round({ kind: 'circle', c: [0.5, 0], r: Math.sqrt(1.25) }))
    for (const d of [seen.near, seen.far]) expect(d).not.toBe('')
    const ends = numbers(seen.far), first = Math.hypot(ends[0] - 300, ends[1] - 250)
    expect(first).toBeGreaterThan(150)
    expect(b.path(way(up([0, 0]), up([0.2, 0.1]))).far).toBe('')
  })
  it('hatches a triangle over the edge on both sides, each part within its triangle\'s side of the ball', () => {
    const b = ball(facing([[0, 0]]), t)
    const [p, q, r] = [up([0.2, 0.1]), unit([0.9, 0.3, 0.5]), unit([0.2, 0.9, 0.5])]
    const whole = b.inside(p, up([0.3, 0.4]), up([-0.2, 0.3]))
    expect(whole.far).toBe('')
    const cut = b.inside(p, q, r)
    expect(cut.near).not.toBe(''); expect(cut.far).not.toBe('')
    // Along the edge, the way that lies in the triangle: its near part never reaches the ball's other half.
    const ys = numbers(cut.near).filter((_, i) => i % 2)
    expect(Math.min(...ys)).toBeGreaterThan(220)
  })
})

describe('a figure on the globe', () => {
  const kb = new KnowledgeBase(allRules)
  const drawn = (statement: string) => {
    const lemma = parseLemmas(statement)[0], x = extract(kb, lemma.hypotheses)
    const r = realise(plan(buildModel(x.constraints), { plane: sphere }))
    expect(r.valid).toBe(true)
    return { r, scene: buildScene(drawFigure(kb, x, [lemma], [lemma], 'off')!, r.drawing.coords, t, 600, 500, 16, [], sphere, firstModel(sphere)) }
  }
  it('is chosen to be seen whole: every point in front', () => {
    for (const s of ['? eq-angle a b c d e f: eq-length a b d e, eq-length b c e f, eq-length c a f d, triangle a b c', '? eq-length p a p b: right p a b, right p b a'])
      expect(drawn(s).scene.points.some(p => p.far)).toBe(false)
  })
  it('is drawn as strokes, each with what made it', () => {
    const { scene } = drawn('? eq-length p a p b: right p a b, right p b a')
    const strokes = scene.ball!.strokes
    expect(strokes.filter(s => s.mark === 'square')).toHaveLength(2)
    expect(scene.segments).toHaveLength(0)
    for (const s of strokes) {
      const m = scene.meta
      expect(s.kind === 'circles' ? m.circles[s.i] : s.kind === 'ticks' ? m.segments[m.ticks[s.i]] : m[s.kind][s.i]).toBeDefined()
      expect(`${s.near}${s.far}`).not.toMatch(/NaN|Infinity/)
    }
  })
  it('draws no one line between opposite points', () => {
    const lemma = parseLemmas('? eq-length a b a b: between a x b')[0]
    const p: Point = [0.4, 0.3], coords = new Map<string, Point>([['a', p], ['b', sphere.domain.twin!(p)], ['x', [0.1, 0.9]]])
    expect(() => buildScene(drawFigure(kb, extract(kb, lemma.hypotheses), [], [], 'off')!, coords, t, 600, 500, 16, [], sphere, firstModel(sphere))).not.toThrow()
  })
})
