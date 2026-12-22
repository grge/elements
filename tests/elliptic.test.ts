/** The elliptic plane (planes/elliptic): the sphere with opposite points made one. */
import { describe, it, expect } from 'vitest'
import { PLANES } from '../src/planes'
import type { Point } from '../src/planes/plane'
import { opposite } from '../src/planes/sphere/space'
import { holds, meaningOf, WORDS } from '../src/figure/words'
import { buildModel, configurations, drag, execute, plan, realise } from '../src/figure/planner'
import { drawFigure } from '../src/figure/figure'
import { extract } from '../src/figure/extraction'
import { buildScene } from '../src/figure/scene'
import { numericEvidence } from '../src/standing/evidence'
import { theoryOf } from '../src/standing/theory'
import { KnowledgeBase } from '../src/logic/inference'
import { parseLemmas } from '../src/language/parser'
import { allRules } from './library'

const { elliptic, projective } = PLANES, m = elliptic.measures
const kb = new KnowledgeBase(allRules)
const fact = (s: string) => { const [name, ...args] = s.split(' '); return { name, args } }

describe('the elliptic plane\'s readings', () => {
  it('do not care which of a point\'s two places is taken', () => {
    const at: [string, Point][] = [['a', [0.2, 0.1]], ['b', [-0.5, 0.3]], ['c', [0.1, -0.7]], ['d', [0.6, 0.4]]]
    for (const f of ['collinear a b c', 'distinct a b', 'triangle a b c', 'quarter-apart a b'].map(fact)) {
      const here = holds(f, new Map(at), m)
      for (const [p] of at) expect(holds(f, new Map(at.map(([q, z]) => [q, p === q ? opposite(z) : z])), m)).toBe(here)
    }
    expect(m.distance([0.2, 0.1], opposite([0.2, 0.1]))).toBeLessThan(1e-12)
  })
  it('are the projective plane\'s, and a quarter', () => {
    const read = (ms: typeof m) => [...WORDS.values()].filter(w => meaningOf(w, ms)).map(w => w.name)
    expect(read(m).sort()).toEqual([...read(projective.measures), 'quarter-apart'].sort())
  })
})

describe('its figures', () => {
  it('have every point within the rim, and meet every fact', () => {
    const { constraints } = extract(kb, parseLemmas('? collinear p q r: pole p x a, pole q x b, pole r x c')[0].hypotheses)
    const found = configurations(plan(buildModel(constraints), { plane: elliptic }), 10)
    expect(found).toHaveLength(10)
    for (const f of found) {
      for (const p of f.values()) expect(Math.hypot(...p)).toBeLessThanOrEqual(1)
      for (const c of constraints) expect(holds(c, f, m)).toBe(true)
    }
  })
  it('take a point out through the rim and in across from there', () => {
    const cp = plan(buildModel([fact('collinear a b c')]), { plane: elliptic }), r = realise(cp)
    const free = cp.steps.find(s => s.kind === 'free')!.point
    const at = execute(cp, drag(cp, r.params, free, [1.25, 0], r.drawing.coords)).coords.get(free)!
    expect(at[0]).toBeCloseTo(-0.8, 6)
    expect(at[1]).toBeCloseTo(0, 6)
  })
  it('draw each line from the rim to the opposite point of it, and say how the rim is joined', () => {
    const x = extract(kb, [fact('collinear a b c')]), { drawing } = realise(plan(buildModel(x.constraints), { plane: elliptic }))
    const s = buildScene(drawFigure(kb, x, [], [], 'off')!, drawing.coords, { minX: 0, minY: 0, scale: 100, offsetX: 0, offsetY: 0 }, 400, 400, 7, [], elliptic)
    expect(s.joins).toBeTruthy()
    expect(s.lines).toHaveLength(1)
    const [x1, y1, x2, y2] = s.lines[0]
    expect(x1 + x2).toBeCloseTo(0, 4); expect(y1 + y2).toBeCloseTo(0, 4)
  })
})

describe('its theory', () => {
  const theory = theoryOf('elliptic', kb)!
  it('is the projective plane\'s, and poles', () => expect([...theory].sort()).toEqual([...theoryOf('projective', kb)!, 'poles'].sort()))
  it('leaves out what needs order, length or a parallel', () => {
    for (const x of ['between', 'sides-of-a-line', 'length', 'angle', 'parallel-lines', 'lines-of-three-points']) expect(theory).not.toContain(x)
  })
  it('holds of the polar triangle on drawn figures', () =>
    expect(numericEvidence(parseLemmas('? polar-triangle p q r a b c: polar-triangle a b c p q r')[0], kb, 6, elliptic).kind).toBe('holds'))
})
