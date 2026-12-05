/**
 * The hyperbolic plane in the Poincaré disk (planes/hyperbolic/): its measures, and Möbius maps
 * (planes/mobius.ts). Roadmap, phase 2.1.
 */

import { describe, it, expect } from 'vitest'
import { along, angle, area, distance, geodesic, meet, measures, offLine } from '../src/planes/hyperbolic/measure'
import { apply, compose, inverse, rotation, toOrigin } from '../src/planes/mobius'
import { offCurve } from '../src/planes/substrate'
import { meaningOf, WORDS } from '../src/figure/words'
import { DEFAULT_PLANE } from '../src/planes'
import type { Point } from '../src/planes/plane'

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
    expect(meaningOf(WORDS.get('cyclic')!, m)).toBeUndefined()
    expect(meaningOf(WORDS.get('eq-lines')!, m)).toBeDefined()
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
