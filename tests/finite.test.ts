/**
 * The finite planes (src/planes/finite/): their numbers, their points and lines, the pictures they are
 * drawn in, and the search that tries every figure there is (figure/finite.ts).
 */
import { describe, it, expect } from 'vitest'
import { PLANES } from '../src/planes'
import type { Plane, Point } from '../src/planes/plane'
import { field, ORDERS } from '../src/planes/finite/field'
import { everyFigure } from '../src/figure/finite'
import { buildModel, configurations, drag, execute, plan, realise } from '../src/figure/planner'
import { extract, inPlane } from '../src/figure/extraction'
import { figureOf } from '../src/figure/figure'
import { buildScene } from '../src/figure/scene'
import { computeRenderTransform } from '../src/figure/view'
import { solve } from '../src/figure/solver'
import { satisfies } from '../src/standing/satisfaction'
import { numericEvidence } from '../src/standing/evidence'
import { KnowledgeBase } from '../src/logic/inference'
import { parseLemmas, parseRules } from '../src/language/parser'
import { allRules } from './library'

const kb = new KnowledgeBase(allRules)
const finite = Object.values(PLANES).filter(p => p.finite)
const facts = (text: string) => text.split(',').map(f => { const [name, ...args] = f.trim().split(/\s+/); return { name, args } })
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

describe('a finite field', () => {
  for (const q of ORDERS) it(`of ${q} adds, multiplies and divides`, () => {
    const { add, sub, mul, inv } = field(q), all = range(q)
    for (const a of all) {
      expect(add(a, 0)).toBe(a)
      expect(mul(a, 1)).toBe(a)
      expect(sub(a, a)).toBe(0)
      if (a) expect(mul(a, inv(a))).toBe(1)
      for (const b of all) {
        expect(add(a, b)).toBe(add(b, a))
        expect(mul(a, b)).toBe(mul(b, a))
        expect(add(sub(a, b), b)).toBe(a)
        for (const c of all) {
          expect(add(add(a, b), c)).toBe(add(a, add(b, c)))
          expect(mul(mul(a, b), c)).toBe(mul(a, mul(b, c)))
          expect(mul(a, add(b, c))).toBe(add(mul(a, b), mul(a, c)))
        }
      }
    }
  })
})

describe('the planes', () => {
  it('are projective and affine, of orders 2 to 5', () => {
    expect(finite.map(p => p.id)).toEqual(['projective', 'affine'].flatMap(k => ORDERS.map(q => `${k}-${q}`)))
  })

  for (const plane of finite) describe(plane.id, () => {
    const { structure: s, order: q, places, strands, indexOf } = plane.finite!, projective = s.kind === 'projective'

    it('has as many points and lines as its order says, every two points on one line', () => {
      expect(s.points).toHaveLength(projective ? q * q + q + 1 : q * q)
      expect(s.lines).toHaveLength(q * q + q + (projective ? 1 : 0))
      for (const l of s.lines) expect(l).toHaveLength(q + (projective ? 1 : 0))
      for (const a of range(s.points.length)) for (const b of range(s.points.length)) if (a !== b) {
        expect(s.lines.filter(l => l.includes(a) && l.includes(b))).toEqual([s.lines[s.join(a, b)]])
      }
    })

    it(projective ? 'has every two lines meet' : 'has one parallel through a point off a line', () => {
      const n = s.lines.length
      if (projective) for (const k of range(n)) for (const l of range(k)) expect(s.cross(k, l)).not.toBeNull()
      else for (const l of range(n)) for (const p of range(s.points.length)) if (!s.on(p, l)) {
        expect(range(n).filter(k => s.on(p, k) && s.cross(k, l) === null)).toHaveLength(1)
      }
    })

    // What the picture owes the reader (layout.ts): every line through its points, and clear of the others.
    const gap = (p: Point, a: Point, b: Point) => {
      const d = [b[0] - a[0], b[1] - a[1]], l = d[0] ** 2 + d[1] ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l)) : 0
      return Math.hypot(p[0] - a[0] - t * d[0], p[1] - a[1] - t * d[1])
    }
    const off = (p: Point, line: number) => Math.min(...strands[line].flatMap(st => st.slice(1).map((b, i) => gap(p, st[i], b))))

    it('draws every line through its points, and clear of every other point', () => {
      places.forEach((ps, i) => { for (const p of ps) for (const l of range(s.lines.length)) {
        if (s.on(i, l)) expect(off(p, l)).toBeLessThan(0.002)
        else expect(off(p, l)).toBeGreaterThan(0.055)
      } })
    })

    it('puts its points well apart, inside its picture', () => {
      const all = places.flat()
      all.forEach((p, i) => { expect(Math.max(...p.map(Math.abs))).toBeLessThan(1.0001); for (const r of all.slice(0, i)) expect(Math.hypot(p[0] - r[0], p[1] - r[1])).toBeGreaterThan(0.2) })
    })

    it('knows each point by its place, or by a place near it', () => {
      places.forEach((ps, i) => { for (const [x, y] of ps) { expect(indexOf([x, y])).toBe(i); expect(indexOf([x + 0.03, y - 0.04])).toBe(i) } })
    })
  })
})

describe('trying every figure', () => {
  // Trying only one of what the plane's motions exchange is to say of all of them what trying all does.
  const cases = ['collinear a b c, triangle a b d', 'collinear a b c, collinear a d e, triangle a b d', 'eq-cross-ratio a b c d b a c d', 'triangle a b c, collinear a b d, collinear b c e, collinear c a f, collinear d e f']
  for (const id of ['projective-2', 'projective-3', 'affine-3', 'affine-4']) it(`leaves out none that differ, in ${id}`, () => {
    const plane = PLANES[id], { structure: s } = plane.finite!
    /** What a figure is, whichever way it is moved: which threes of its points are on a line, and the ratios of fours. */
    const shape = (f: Map<string, Point>) => {
      const v = [...f.keys()].sort().map(p => plane.finite!.indexOf(f.get(p)!)), out: unknown[] = []
      v.forEach((a, i) => v.forEach((b, j) => v.forEach((c, k) => { if (i < j && j < k) { out.push(s.on(c, s.join(a, b))); v.forEach((d, l) => { if (k < l) out.push(s.ratio(a, b, c, d)) }) } })))
      return out.join()
    }
    for (const text of cases.slice(0, id === 'affine-4' ? 3 : 4)) {
      const fs = facts(text), names = [...new Set(fs.flatMap(f => f.args))]
      const seen = [true, false].map(alike => { const shapes = new Set<string>(); const { every, figures } = everyFigure(plane, fs, names, f => { shapes.add(shape(f)) }, { alike }); expect(every).toBe(true); return { shapes: [...shapes].sort(), figures } })
      expect(seen[0].shapes).toEqual(seen[1].shapes)
      expect(seen[0].figures).toBeLessThanOrEqual(seen[1].figures)
    }
  })

  it('says when it gave up', () => {
    const names = [...'abcdefgh']
    expect(everyFigure(PLANES['projective-5'], [], names, () => {}, { limit: 1000 }).every).toBe(false)
  })
})

describe('what is true', () => {
  const holds = (rule: string, id: string) => { const v = satisfies(parseRules(rule)[0], kb, PLANES[id]); return v.kind === 'holds' ? [v.every, v.samples > 0] : v.kind }
  const fano = 'collinear p q r: quadrangle a b c d p q r'

  it('of the diagonal points is told by the order, for certain', () => {
    for (const q of ORDERS) expect(holds(fano, `projective-${q}`), `order ${q}`).toEqual(q % 2 ? 'fails' : [true, true])
  })

  it('of parallels, among so many points, is as among all', () => {
    const one = 'collinear p q r: parallel p q a b, parallel p r a b, defines-a-line p q, defines-a-line p r, defines-a-line q r'
    for (const q of ORDERS) expect(holds(one, `affine-${q}`), `order ${q}`).toEqual([true, q > 2])
  })

  it('of a claim is known, not sampled, with a figure for what is false', () => {
    const [yes, no] = parseLemmas('? collinear a b d: collinear a b c, collinear b c d, distinct b c\n? collinear a b c: distinct a b, distinct b c')
    expect(numericEvidence(yes, kb, undefined, PLANES['projective-4'])).toMatchObject({ kind: 'holds', every: true })
    const v = numericEvidence(no, kb, undefined, PLANES['affine-3'])
    expect(v.kind).toBe('fails')
    if (v.kind === 'fails') expect(PLANES['affine-3'].measures.offLine(...(['c', 'a', 'b'].map(p => v.coords.get(p)!) as [Point, Point, Point]))).toBe(1)
  })
})

describe('a figure drawn', () => {
  const draw = (text: string, plane: Plane) => {
    const x = inPlane(extract(kb, facts(text)), plane), model = buildModel(x.constraints, facts(text).flatMap(f => f.args))
    return { x, model, plan: plan(model, { plane }) }
  }
  const met = (plane: Plane, fs: ReturnType<typeof draw>, coords: Map<string, Point>) => execute(fs.plan, fs.plan.steps.flatMap(st => coords.get(st.point)!)).violations

  for (const plane of finite) it(`meets its facts, and keeps to them when dragged, in ${plane.id}`, () => {
    for (const text of ['triangle a b c', 'four-points a b c d', ...(plane.id === 'affine-2' ? [] : ['triangle a b c, collinear a b d']), ...(plane.finite!.structure.kind === 'affine' ? ['parallelogram a b c d'] : ['triangle a b c, meet p a b c d, distinct p d'])]) {
      const f = draw(text, plane), r = realise(f.plan)
      expect(r.valid, text).toBe(true)
      expect(new Set([...r.drawing.coords.values()].map(plane.finite!.indexOf)).size).toBe(r.drawing.coords.size)
      expect(met(plane, f, r.drawing.coords)).toEqual([])
      // The same facts, the same figure.
      expect(realise(plan(f.model, { plane })).drawing.coords).toEqual(r.drawing.coords)
      let params = r.params
      for (const to of [[0.4, -0.3], [-0.9, 0.1], [0, 0], [0.7, 0.7]] as Point[]) {
        params = drag(f.plan, params, 'a', to)
        const d = execute(f.plan, params)
        expect(d.violations).toEqual([])
        expect(new Set([...d.coords.values()].map(plane.finite!.indexOf)).size).toBe(d.coords.size)
      }
    }
  })

  it('moves only what must move', () => {
    const plane = PLANES['affine-5'], f = draw('triangle a b c, collinear a b d', plane), r = realise(f.plan), was = r.drawing.coords
    const now = execute(f.plan, drag(f.plan, r.params, 'c', plane.finite!.places.map(p => p[0]).find(p => plane.measures.offLine(p, was.get('a')!, was.get('b')!) === 1 && ![...was.values()].includes(p))!)).coords
    expect([...now].filter(([p, at]) => was.get(p) !== at).map(([p]) => p)).toEqual(['c'])
  })

  it('is none where there is none: nothing is left to solve for', () => {
    // Four points on a line, where a line has three.
    const plane = PLANES['projective-2'], f = draw('collinear a b c, collinear a b d', plane)
    expect(realise(f.plan).valid).toBe(false)
    expect(configurations(f.plan, 3)).toEqual([])
    expect(solve(f.model, undefined, undefined, undefined, plane).coords.size).toBe(0)
  })

  it('has every line whole, once, over the whole plane', () => {
    const plane = PLANES['projective-3'], f = draw('triangle a b c, collinear a b d', plane), { coords } = realise(f.plan).drawing
    const figure = figureOf(f.x.depicted)!, t = computeRenderTransform({ coords, energy: 0 }, 500, 400, 40, figure, 0, 0, plane)!
    const scene = buildScene(figure, coords, t, 500, 400, 7, [], plane)
    expect(scene.strokes!.filter(s => s.kind === 'lines')).toHaveLength(3)
    expect(scene.diagram!.dots).toHaveLength(9 + 8)   // the rim's four at both ends
    expect(new Set(scene.points.map(p => p.name))).toEqual(new Set(['a', 'b', 'c', 'd']))
    for (const { x, y } of scene.diagram!.dots) { expect(x).toBeGreaterThan(39); expect(x).toBeLessThan(461); expect(y).toBeGreaterThan(39); expect(y).toBeLessThan(361) }
  })

  it('has arrows on its parallels, all one way', () => {
    const plane = PLANES['affine-3'], f = draw('parallel a b c d, triangle a b c', plane), { coords } = realise(f.plan).drawing
    const figure = figureOf(f.x.depicted, [{ name: 'parallel', k: 2, members: [{ points: ['a', 'b'], depth: 0 }, { points: ['c', 'd'], depth: 0 }], edges: [{ from: 0, to: 1, source: { kind: 'stated', fact: facts('parallel a b c d')[0] } }] } as never])!
    const t = computeRenderTransform({ coords, energy: 0 }, 500, 400, 40, figure, 0, 0, plane)!
    const arrows = buildScene(figure, coords, t, 500, 400, 7, [], plane).strokes!.filter(s => s.mark === 'arrow')
    expect(arrows).toHaveLength(2)
    const way = (d: string) => { const n = d.match(/-?[\d.]+/g)!.map(Number); return [n[2] - (n[0] + n[4]) / 2, n[3] - (n[1] + n[5]) / 2] }
    const [u, v] = arrows.map(a => way(a.near))
    expect(u[0] * v[0] + u[1] * v[1]).toBeGreaterThan(0)
  })
})
