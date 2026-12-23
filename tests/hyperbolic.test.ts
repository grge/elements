/**
 * The hyperbolic plane in the Poincaré disk (planes/hyperbolic/): its measures, and Möbius maps
 * (planes/mobius.ts).
 */

import { describe, it, expect } from 'vitest'
import { along, angle, area, distance, geodesic, meet, measures, offLine } from '../src/planes/hyperbolic/measure'
import { apply, compose, derivative, inverse, mul, rotation, toOrigin } from '../src/planes/mobius'
import { circumcircle, clipToRim, offCurve, paramOf, pointAt, type Curve } from '../src/planes/substrate'
import { holds, meaningOf, WORDS } from '../src/figure/words'
import { DEFAULT_PLANE, PLANES } from '../src/planes'
import type { Point } from '../src/planes/plane'
import { KnowledgeBase } from '../src/logic/inference'
import { extract } from '../src/figure/extraction'
import { buildModel, plan, realise } from '../src/figure/planner'
import { drawFigure } from '../src/figure/figure'
import { arcPath, buildScene, strokeLength } from '../src/figure/scene'
import { computeRenderTransform } from '../src/figure/view'
import { namedTheories } from '../src/standing/theory'
import { libraryRules } from './library'

const a: Point = [0.1, 0.2], b: Point = [-0.4, 0.3], c: Point = [0.3, -0.5], d: Point = [0.6, 0.55]
const close = (x: number, y: number, digits = 10) => expect(x).toBeCloseTo(y, digits)

describe('Möbius maps', () => {
  it('compose, invert, and move the disk: a point to its centre, the rim to itself', () => {
    const m = compose(rotation(0.7), toOrigin(a))
    const z = apply(inverse(m), apply(m, c))
    close(z[0], c[0]); close(z[1], c[1])
    const o = apply(toOrigin(a), a)
    close(o[0], 0); close(o[1], 0)
    const rim = apply(m, [Math.cos(2), Math.sin(2)])
    close(Math.hypot(...rim), 1)
  })
})

describe('the disk\'s measures', () => {
  it('are kept by its motions', () => {
    const m = compose(rotation(-1.3), toOrigin(d))
    const [A, B, C] = [a, b, c].map(p => apply(m, p))
    close(distance(A, B), distance(a, b))
    close(angle(A, B, C), angle(a, b, c))
    close(area(A, B, C), area(a, b, c))
    close(offLine(C, A, B), offLine(c, a, b))
  })

  it('measure a small figure as the Euclidean plane does, at twice the scale (ds = 2|dz| / (1 − |z|²))', () => {
    const s = 1e-5
    close(distance([0, 0], [s, 0]) / s, 2, 6)
    close(angle([s, 0], [0, 0], [0, s]), Math.PI / 2)
    close(area([0, 0], [s, 0], [0, s]) / (s * s), 2, 4)
  })

  it('give a triangle angles summing to less than two right angles, its area the defect', () => {
    const sum = angle(b, a, c) + angle(a, b, c) + angle(a, c, b)
    expect(sum).toBeLessThan(Math.PI)
    close(Math.abs(area(a, b, c)), Math.PI - sum)
    expect(Math.sign(area(a, b, c))).toBe(-Math.sign(area(a, c, b)))
  })

  it('obey the triangle inequality, strictly off a line', () => {
    expect(distance(a, b) + distance(b, c)).toBeGreaterThan(distance(a, c))
  })

  it('measure distance from a line, by side, and where a foot falls along it', () => {
    close(offLine(a, a, b), 0); close(offLine(b, a, b), 0)
    close(offLine(c, a, b), -offLine(c, b, a))
    expect(Math.sign(offLine(c, a, b))).toBe(Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])))
    close(along(a, a, b), 0); close(along(b, a, b), 1)
    // The point of the line half way from a to b, by distance, has its foot half way.
    const g = geodesic(a, b)!
    const mid = (() => { let lo = 0, hi = 1; const at = (t: number): Point => { const m = inverse(compose(rotation(-Math.atan2(apply(toOrigin(a), b)[1], apply(toOrigin(a), b)[0])), toOrigin(a))); return apply(m, [t, 0]) }
      for (let i = 0; i < 80; i++) { const t = (lo + hi) / 2; if (distance(a, at(t)) < distance(a, b) / 2) lo = t; else hi = t } return at(lo) })()
    close(offCurve(mid, g), 0, 9)
    close(along(mid, a, b), 0.5, 8)
  })

  it('draw a line as an arc meeting the rim at right angles, or a diameter', () => {
    const g = geodesic(a, b)!
    expect(g.kind).toBe('circle')
    if (g.kind === 'circle') close(g.c[0] ** 2 + g.c[1] ** 2, 1 + g.r ** 2)
    close(offCurve(a, g), 0); close(offCurve(b, g), 0)
    expect(geodesic([0.2, 0.1], [-0.4, -0.2])!.kind).toBe('line')
  })

  it('find where lines meet, and that some never do', () => {
    const x = meet(a, b, a, c) as Point
    close(x[0], a[0]); close(x[1], a[1])
    expect(meet(a, b, b, a)).toBe('same')
    // Two diameters' perpendiculars near the rim: lines that never meet.
    expect(meet([0.9, -0.1], [0.9, 0.1], [-0.9, -0.1], [-0.9, 0.1])).toBeNull()
  })
})

describe('words in the disk', () => {
  const m = measures

  it('have no meaning where they need a direction of lines', () => {
    expect(meaningOf(WORDS.get('eq-turn')!, m)).toBeUndefined()
    expect(meaningOf(WORDS.get('eq-spread')!, m)).toBeUndefined()
    // Points on a circle are read as on one cycle (planes/hyperbolic/measure.ts, `offCircle`).
    expect(meaningOf(WORDS.get('concyclic')!, m)).toBeDefined()
    expect(meaningOf(WORDS.get('eq-length')!, m)).toBeDefined()
  })

  it('read parallel as not meeting: a condition there, an equation in the Euclidean plane', () => {
    const parallel = WORDS.get('parallel')!
    const there = meaningOf(parallel, m)!, here = meaningOf(parallel, DEFAULT_PLANE.measures)!
    expect(there.residual).toBeUndefined()
    expect(here.residual).toBeDefined()
    expect(there.holds(m, [[0.9, -0.1], [0.9, 0.1], [-0.9, -0.1], [-0.9, 0.1]], 1e-9)).toBe(true)
    expect(there.holds(m, [a, b, a, c], 1e-9)).toBe(false)
  })
})

describe('the disk\'s ruler and compass', () => {
  const { tools } = PLANES.hyperbolic
  const at = new Map<string, Point>([['a', a], ['b', b], ['c', c], ['o', [0.2, -0.1]]])
  const onAll = (curve: Curve, ps: Point[]) => ps.forEach(p => close(offCurve(p, curve), 0, 9))
  const pointsOf = (curve: Curve): Point[] => [0.3, 1.1, 2.4].map(t => pointAt(curve, curve.kind === 'circle' && curve.arc ? t / 10 : t / 3))

  it('draws a circle about a centre: its points all as far from it, in the disk\'s distance', () => {
    const [circle] = tools.curvesOf({ kind: 'circle', center: 'o', radius: ['a', 'b'] }, at)
    for (const p of pointsOf(circle)) close(distance(p, [0.2, -0.1]), distance(a, b), 8)
  })

  it('draws the perpendicular bisector: its points as far from both ends', () => {
    const [bis] = tools.curvesOf({ kind: 'bisector', of: ['a', 'b'] }, at)
    const inside = clipToRim(bis, 1)!
    for (const t of [0.2, 0.5, 0.8]) {
      const p = pointAt(inside.curve, inside.bounds ? inside.bounds[0] + t * (inside.bounds[1] - inside.bounds[0]) : t)
      close(distance(p, a), distance(p, b), 8)
    }
  })

  it('draws the perpendicular at a point, at right angles to the line', () => {
    const [perp] = tools.curvesOf({ kind: 'perpendicular', at: 'a', to: 'b' }, at)
    const inside = clipToRim(perp, 1)!
    const p = pointAt(inside.curve, inside.bounds![0] + 0.3 * (inside.bounds![1] - inside.bounds![0]))
    close(angle(p, a, b), Math.PI / 2, 8)
  })

  it('draws the rays at an angle, either side of an arm', () => {
    const rays = tools.curvesOf({ kind: 'angle', vertex: 'a', from: 'b', angle: ['b', 'c', 'a'], supplement: false }, at)
    expect(rays).toHaveLength(2)
    for (const ray of rays) {
      const inside = clipToRim(ray, 1)!
      const p = pointAt(inside.curve, inside.bounds![0] + 0.4 * (inside.bounds![1] - inside.bounds![0]))
      close(angle(p, a, b), angle(b, c, a), 8)
    }
  })

  it('gives no parallel ruler and no Thales circle', () => {
    expect(tools.gives.has('parallel')).toBe(false)
    expect(tools.gives.has('thales')).toBe(false)
  })
})

describe('clipping to the rim', () => {
  it('keeps a line\'s chord, and a geodesic\'s arc inside', () => {
    const chord = clipToRim({ kind: 'line', p: [0, 0], d: [1, 0] }, 1)!
    expect(chord.bounds).toEqual([-1, 1])
    const g = geodesic(a, b)!
    const inside = clipToRim(g, 1)!
    expect(inside.curve.kind === 'circle' && inside.curve.arc).toBeTruthy()
    for (const t of [0.01, 0.5, 0.99]) expect(Math.hypot(...pointAt(inside.curve, inside.bounds![1] * t))).toBeLessThan(1)
    for (const p of [a, b]) expect(paramOf(inside.curve, p)).toBeLessThan(inside.bounds![1])
  })

  it('keeps a circle inside whole, and drops one outside', () => {
    expect(clipToRim({ kind: 'circle', c: [0.1, 0], r: 0.3 }, 1)).toMatchObject({ bounds: null })
    expect(clipToRim({ kind: 'circle', c: [5, 0], r: 0.3 }, 1)).toBeNull()
  })
})

describe('the neutral words\' figures in the disk', () => {
  const kb = new KnowledgeBase(libraryRules)
  const neutral = new Set(namedTheories(kb).neutral)
  const words = [...kb.definitions()].filter(([name, s]) => s.kind === 'definition' && name !== 'false' && neutral.has(s.clause.module ?? ''))

  it('are the neutral modules\' words', () => expect(words.length).toBeGreaterThan(20))

  for (const [name, status] of words) {
    it(`${name} draws, inside the rim, with every fact holding`, () => {
      if (status.kind !== 'definition') return
      const x = extract(kb, [{ name, args: status.clause.head.args }])
      const cp = plan(buildModel(x.constraints, status.clause.head.args), { plane: PLANES.hyperbolic })
      const r = realise(cp)
      const ok = r.valid && [...r.drawing.coords.values()].every(p => Math.hypot(...p) < 1)
        && x.constraints.every(f => holds(f, r.drawing.coords, measures))
      expect(ok).toBe(true)
    })
  }
})

describe('the disk on the page', () => {
  const kb = new KnowledgeBase(libraryRules)
  const sceneOf = (name: string, plane = PLANES.hyperbolic) => {
    const def = kb.definitionOf(name)!
    const x = extract(kb, [{ name, args: def.head.args }])
    const r = realise(plan(buildModel(x.constraints, def.head.args), { plane }))
    const figure = drawFigure(kb, x, [])!
    const t = computeRenderTransform({ coords: r.drawing.coords, energy: 0 }, 400, 400, 30, figure, 0, 0, plane)!
    return buildScene(figure, r.drawing.coords, t, 400, 400, 7, [], plane)
  }

  it('shows the rim, whole, and runs every line from rim to rim', () => {
    const s = sceneOf('circumcentre')
    const [cx, cy, r] = s.rim!
    expect(cx - r).toBeGreaterThanOrEqual(0); expect(cx + r).toBeLessThanOrEqual(400)
    expect(s.lines.length).toBeGreaterThan(0)
    for (const l of s.lines) for (const i of [0, 2]) close(Math.hypot(l[i] - cx, l[i + 1] - cy), r, 6)
  })

  it('draws a finite line off a diameter as an arc, with its bulge', () => {
    const s = sceneOf('circumcentre')
    expect(s.segments.some(l => l.length === 6 && Math.abs(l[5]) > 1e-6)).toBe(true)
  })

  it('draws an arc the way the line runs: its path passes through the arc\'s middle', () => {
    const d = arcPath([0, 0, 2, 0, 0, 0.5])
    expect(d).toBe(`M 0 0 A ${(1 + 0.25) / 1} ${(1 + 0.25) / 1} 0 0 0 2 0`)
    expect(strokeLength([0, 0, 2, 0, 0, 1])).toBeCloseTo(Math.PI, 10)   // a half circle of radius 1
  })

  it('leaves the Euclidean plane as it was: no rim, no arcs', () => {
    const s = sceneOf('circumcentre', PLANES.euclidean)
    expect(s.rim).toBeUndefined()
    expect([...s.lines, ...s.segments].every(l => l.length === 5)).toBe(true)
  })
})

describe('the half-plane, a second model', () => {
  const [disk, halfPlane] = PLANES.hyperbolic.models

  it('is reached from the disk by the Cayley transform: the disk to one side of a line, the rim to the line', () => {
    expect(disk.id).toBe('disk'); expect(halfPlane.id).toBe('half-plane')
    for (const z of [a, b, c, d, [0, 0] as Point]) {
      const w = apply(halfPlane.map, z)
      expect(w[1]).toBeLessThan(0)
      const back = apply(inverse(halfPlane.map), w)
      close(back[0], z[0]); close(back[1], z[1])
    }
    close(apply(halfPlane.map, [Math.cos(2), Math.sin(2)])[1], 0)
  })

  it('turns directions by its derivative, keeping angles', () => {
    const m = halfPlane.map, z: Point = [0.2, -0.3], h = 1e-6
    for (const dir of [[1, 0], [0.6, 0.8]] as Point[]) {
      const moved = apply(m, [z[0] + h * dir[0], z[1] + h * dir[1]]), at = apply(m, z)
      const numeric: Point = [(moved[0] - at[0]) / h, (moved[1] - at[1]) / h]
      const exact = mul(derivative(m, z), dir)
      close(numeric[0], exact[0], 4); close(numeric[1], exact[1], 4)
    }
  })

  it('shows a disk figure above its edge: points carried by the map, lines ending on the edge', () => {
    const kb = new KnowledgeBase(libraryRules)
    const def = kb.definitionOf('circumcentre')!
    const x = extract(kb, [{ name: 'circumcentre', args: def.head.args }])
    const r = realise(plan(buildModel(x.constraints, def.head.args), { plane: PLANES.hyperbolic }))
    const figure = drawFigure(kb, x, [])!
    const t = computeRenderTransform({ coords: r.drawing.coords, energy: 0 }, 400, 400, 30, figure, 0, 0, PLANES.hyperbolic, halfPlane)!
    const s = buildScene(figure, r.drawing.coords, t, 400, 400, 7, [], PLANES.hyperbolic, halfPlane)
    expect(s.rim).toBeUndefined()
    expect(s.edge).toBeDefined()
    const edgeY = s.edge!.line[1]
    for (const p of s.points) {
      const w = apply(halfPlane.map, r.drawing.coords.get(p.name)!)
      close(p.x, t.offsetX + (w[0] - t.minX) * t.scale, 6); close(p.y, t.offsetY + (w[1] - t.minY) * t.scale, 6)
      expect(p.y).toBeLessThan(edgeY)
    }
    for (const l of s.lines) for (const i of [1, 3]) expect(Math.abs(l[i] - edgeY)).toBeLessThan(2)
  })
})

describe('the half-plane\'s lines, as drawn', () => {
  /** The circle a scene's arc entry is drawn on (from its chord and bulge), or null for a straight one. */
  const drawnCircle = ([x1, y1, x2, y2, , bulge]: number[]) => {
    if (!bulge) return null
    const len = Math.hypot(x2 - x1, y2 - y1), n: Point = [-(y2 - y1) / len, (x2 - x1) / len]
    const middle: Point = [(x1 + x2) / 2 + n[0] * bulge, (y1 + y2) / 2 + n[1] * bulge]
    return circumcircle([x1, y1], [x2, y2], middle)
  }
  const kb = new KnowledgeBase(libraryRules)

  for (const name of ['meet', 'circumcentre', 'perpendicular']) {
    it(`pass through their points: ${name}`, () => {
      const def = kb.definitionOf(name)!
      const x = extract(kb, [{ name, args: def.head.args }])
      const r = realise(plan(buildModel(x.constraints, def.head.args), { plane: PLANES.hyperbolic }))
      const figure = drawFigure(kb, x, [])!
      const model = PLANES.hyperbolic.models[1]
      const t = computeRenderTransform({ coords: r.drawing.coords, energy: 0 }, 400, 400, 30, figure, 0, 0, PLANES.hyperbolic, model)!
      const s = buildScene(figure, r.drawing.coords, t, 400, 400, 7, [], PLANES.hyperbolic, model)
      const shown = new Map(s.points.map(p => [p.name, [p.x, p.y] as Point]))
      const through = (entry: number[], names: string[]) => {
        const circle = drawnCircle(entry)
        for (const n of names) {
          const p = shown.get(n)
          if (!p) continue
          const off = circle ? Math.abs(Math.hypot(p[0] - circle.c[0], p[1] - circle.c[1]) - circle.r)
            : Math.abs((entry[2] - entry[0]) * (p[1] - entry[1]) - (entry[3] - entry[1]) * (p[0] - entry[0])) / Math.hypot(entry[2] - entry[0], entry[3] - entry[1])
          expect(off, `${name}: ${n}`).toBeLessThan(1e-3)
        }
      }
      s.lines.forEach((l, i) => through(l, s.meta.keys.lines[i].split(' ').slice(1)))
      s.segments.forEach((l, i) => through(l, s.meta.segments[i].ends))
    })
  }
})

describe('Klein\'s disk, a third model', () => {
  const klein = PLANES.hyperbolic.models.find(m => m.id === 'klein')!, { to, back } = klein.straight!
  const kb = new KnowledgeBase(libraryRules)
  const scene = (name: string) => {
    const def = kb.definitionOf(name)!, x = extract(kb, [{ name, args: def.head.args }]), figure = drawFigure(kb, x, [])!
    const { drawing } = realise(plan(buildModel(x.constraints, def.head.args), { plane: PLANES.hyperbolic }))
    const t = computeRenderTransform({ coords: drawing.coords, energy: 0 }, 400, 400, 30, figure, 0, 0, PLANES.hyperbolic, klein)!
    return buildScene(figure, drawing.coords, t, 400, 400, 7, [], PLANES.hyperbolic, klein)
  }

  it('has the same rim, every line straight, and a way back', () => {
    for (const z of [a, b, c, d, [0, 0] as Point]) { const p = back(to(z)); close(p[0], z[0]); close(p[1], z[1]) }
    close(Math.hypot(...to([Math.cos(2), Math.sin(2)])), 1)
    const line = geodesic(a, b)!, ps = [0.2, 0.5, 0.8].map(k => { const { curve, bounds } = clipToRim(line, 1)!; return to(pointAt(curve, bounds![0] + k * (bounds![1] - bounds![0]))) })
    close((ps[1][0] - ps[0][0]) * (ps[2][1] - ps[0][1]) - (ps[1][1] - ps[0][1]) * (ps[2][0] - ps[0][0]), 0)
  })
  it('draws lines as chords of the rim, and circles as curves inside it', () => {
    const s = scene('circumcentre'), [cx, cy, r] = s.rim!
    for (const l of s.lines) { expect(l).toHaveLength(5); close(Math.hypot(l[0] - cx, l[1] - cy), r, 3); close(Math.hypot(l[2] - cx, l[3] - cy), r, 3) }
    expect(s.segments.every(l => l.length === 5)).toBe(true)
    const round = scene('circle')
    expect(round.circles).toEqual([])
    expect(round.strokes!.filter(k => k.kind === 'circles')).toHaveLength(1)
  })
})

describe('a figure to be drawn', () => {
  it('sits near the middle of the disk, and is not tiny', () => {
    for (const name of ['midpoint', 'circumcentre', 'perpendicular']) {
      const def = kbOf().definitionOf(name)!, x = extract(kbOf(), [{ name, args: def.head.args }])
      const ps = [...realise(plan(buildModel(x.constraints, def.head.args), { plane: PLANES.hyperbolic })).drawing.coords.values()]
      expect(Math.hypot(...[0, 1].map(i => ps.reduce((s, p) => s + p[i], 0) / ps.length)), name).toBeLessThan(0.45)
      expect(Math.max(...ps.flatMap(p => ps.map(q => Math.hypot(p[0] - q[0], p[1] - q[1])))), name).toBeGreaterThan(0.5)
    }
  })
})
const kbOf = () => new KnowledgeBase(libraryRules)
