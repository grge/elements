/**
 * Planes (planes/plane.ts) and the substrate (planes/substrate.ts): what a plane supplies, and the
 * boundary that keeps the planner and the solver free of words and geometry (docs/map.md, *The code*).
 */

import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'
import { parseSource } from '../src/language/parser'
import { KnowledgeBase } from '../src/logic/inference'
import { buildRuntimeState } from '../src/logic/runtime'
import { extract } from '../src/figure/extraction'
import { buildModel, plan, realise } from '../src/figure/planner'
import { WORDS, holds, wordOf } from '../src/figure/words'
import { DEPICTION } from '../src/figure/depiction'
import { solve } from '../src/figure/solver'
import { DEFAULT_PLANE, PLANES } from '../src/planes'
import type { Plane, Point } from '../src/planes/plane'
import { intersect, offCurve, paramOf, pointAt, startDirection, type Curve } from '../src/planes/substrate'
import { libraryRules } from './library'

const kb = new KnowledgeBase(libraryRules)
const factsOf = (text: string) => { const rt = buildRuntimeState(kb, parseSource(text)); return extract(rt.kb, rt.configuration.allFacts()).constraints }
const source = (file: string) => readFileSync(resolve(__dirname, '../src', file), 'utf8')

describe('the planner and the solver', () => {
  // A word in quotes, as code would name one. Comments may mention words; code may not.
  const code = (file: string) => source(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
  const words = [...new Set([...WORDS.keys(), ...DEPICTION.keys()])]

  for (const file of ['figure/planner.ts', 'figure/solver.ts', 'figure/loci.ts']) {
    it(`${file} names no word`, () => {
      // Locus kinds share some names with words (a 'parallel' locus, a 'circle' locus): they are tools,
      // read as `kind`.
      const named = words.filter(w => new RegExp(`(?<!kind: |kind === |case |k === )'${w}'`).test(code(file)))
      expect(named).toEqual([])
    })
  }

  it('compute no geometry of their own: no trigonometry or distances outside the plane and the substrate', () => {
    for (const file of ['figure/planner.ts', 'figure/solver.ts', 'figure/loci.ts']) {
      expect(code(file), file).not.toMatch(/Math\.(hypot|atan2|cos|sin|tan)\b/)
    }
  })
})

describe('a plane', () => {
  it('is the default one, the Euclidean, until the reader can choose', () => {
    expect(DEFAULT_PLANE).toBe(PLANES.euclidean)
    expect(DEFAULT_PLANE.models.map(m => m.id)).toEqual(['euclidean'])
  })

  it('plans with the tools it has: without a parallel ruler, a parallelogram is placed another way or not at all', () => {
    const facts = factsOf('parallel a b d c\nparallel a d b c')
    const withRuler = plan(buildModel(facts))
    expect(withRuler.plane).toBe(DEFAULT_PLANE)
    expect(withRuler.steps.some(s => s.kind === 'meet' && s.loci.every(l => l.kind === 'parallel'))).toBe(true)
    const gives = new Set([...DEFAULT_PLANE.tools.gives].filter(k => k !== 'parallel'))
    const without: Plane = { ...DEFAULT_PLANE, id: 'no-parallels', tools: { ...DEFAULT_PLANE.tools, gives } }
    const cp = plan(buildModel(facts), { plane: without })
    expect(cp.plane).toBe(without)
    const kinds = cp.steps.flatMap(s => s.kind === 'on' ? [s.locus.kind] : s.kind === 'meet' ? s.loci.map(l => l.kind) : [])
    expect(kinds).not.toContain('parallel')
    expect(cp.dof).toBeGreaterThan(withRuler.dof)
  })

  it('measures what its words mean: a fact holds by the plane passed, the default otherwise', () => {
    const at = new Map<string, Point>([['a', [0, 0]], ['b', [2, 0]], ['c', [1, 0]]])
    const fact = { name: 'between', args: ['a', 'c', 'b'] }
    expect(holds(fact, at)).toBe(true)
    // A plane whose lines are measured as if every point were off them: nothing is between.
    const skew: Plane = { ...DEFAULT_PLANE, measures: { ...DEFAULT_PLANE.measures, offLine: () => 1 } }
    expect(holds(fact, at, skew.measures)).toBe(false)
  })

  it('gives the solver its energies and its starts: a figure solved in it holds', () => {
    const model = buildModel(factsOf('eq-triangle a b c'))
    const { coords, energy } = solve(model, 4, undefined, undefined, DEFAULT_PLANE)
    expect(energy).toBeLessThan(1e-4)
    // As the page judges a solved figure (useWorkspace's SOLVED_TOL): to a thousandth of its scale.
    const scale = Math.max(1, ...[...coords.values()].map(p => Math.hypot(...p)))
    for (const f of model.facts) {
      const ps = f.args.map(q => coords.get(q)!)
      expect(wordOf(f)!.holds(DEFAULT_PLANE.measures, ps, 1e-3 * scale), `${f.name} ${f.args.join(' ')}`).toBe(true)
    }
  })

  it('samples where its points can be: a realised figure is drawn in it', () => {
    const cp = plan(buildModel(factsOf('eq-triangle a b c')))
    expect(realise(cp).valid).toBe(true)
  })
})

describe('a plane\'s pens', () => {
  const { pens } = DEFAULT_PLANE

  it('draw the Euclidean plane\'s lines and finite lines straight, through their points', () => {
    const line = pens.line([0, 0], [2, 1])!
    expect(line.kind).toBe('line')
    for (const p of [[0, 0], [2, 1], [4, 2]] as Point[]) expect(offCurve(p, line)).toBeLessThan(1e-12)
    const seg = pens.segment([1, 1], [4, 5])!
    expect(seg.curve.kind).toBe('line')
    expect([seg.from, seg.to]).toEqual([[1, 1], [4, 5]])
    expect(startDirection(seg)).toEqual([3, 4])
    expect(pens.line([1, 1], [1, 1])).toBeNull()
    expect(pens.segment([1, 1], [1, 1])).toBeNull()
  })

  it('draw a circle about its centre as far out as its points are on average, or through three of its points', () => {
    expect(pens.circle([0, 0], [[3, 4], [0, 5]])).toEqual({ kind: 'circle', c: [0, 0], r: 5 })
    expect(pens.circle([0, 0], [])).toBeNull()
    const c = pens.circleThrough([[1, 0], [-1, 0], [0, 1]])!
    expect(c.c[0]).toBeCloseTo(0, 12); expect(c.c[1]).toBeCloseTo(0, 12); expect(c.r).toBeCloseTo(1, 12)
    // The first three on one line make none; a fourth off it does.
    expect(pens.circleThrough([[0, 0], [1, 0], [2, 0]])).toBeNull()
    expect(pens.circleThrough([[0, 0], [1, 0], [2, 0], [1, 1]])).not.toBeNull()
  })

  it('set a circular arc out along its tangent, the way it runs', () => {
    const curve: Curve = { kind: 'circle', c: [0, 0], r: 1 }
    expect(startDirection({ curve, from: [1, 0], to: [0, 1] })).toEqual([-0, 1])
    expect(startDirection({ curve, from: [1, 0], to: [0, -1], clockwise: true })).toEqual([0, -1])
  })
})

describe('the substrate', () => {
  const line: Curve = { kind: 'line', p: [1, 1], d: [2, 1] }
  const circle: Curve = { kind: 'circle', c: [0, 0], r: 2 }

  it('places a point along a curve by a parameter, and reads the parameter back', () => {
    for (const curve of [line, circle]) for (const t of [-1.5, 0, 0.3, 2]) {
      const p = pointAt(curve, t)
      expect(offCurve(p, curve)).toBeLessThan(1e-12)
      expect(paramOf(curve, p)).toBeCloseTo(t, 12)
    }
  })

  it('finds where generalised circles meet, and says when two are one', () => {
    const meet = intersect(line, circle) as Point[]
    expect(meet).toHaveLength(2)
    for (const p of meet) expect(offCurve(p, line) + offCurve(p, circle)).toBeLessThan(1e-9)
    expect(intersect(circle, { kind: 'circle', c: [0, 0], r: 2 })).toBe('same')
    expect(intersect(line, { kind: 'line', p: [3, 2], d: [-4, -2] })).toBe('same')
    expect(intersect(circle, { kind: 'circle', c: [10, 0], r: 1 })).toEqual([])
  })

  it('measures a ray from its start behind it', () => {
    const ray: Curve = { kind: 'line', p: [0, 0], d: [1, 0], ray: true }
    expect(offCurve([-3, 0], ray)).toBe(3)
    expect(offCurve([3, 4], ray)).toBe(4)
  })
})
