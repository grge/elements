/**
 * The words the new library adds (decision register, question 54 and the renamings), read in the
 * Euclidean plane and the disk on figures whose answer is known. Each reading's sentence is in its
 * plane's file (src/planes/<plane>/plane.md).
 */
import { describe, it, expect } from 'vitest'
import { holds, meaningOf, WORDS } from '../src/figure/words'
import { PLANES } from '../src/planes'
import { apply, toOrigin } from '../src/planes/mobius'
import type { Point } from '../src/planes/plane'

const E = PLANES.euclidean.measures, H = PLANES.hyperbolic.measures
const at = (o: Record<string, Point>) => new Map(Object.entries(o))
const fact = (text: string) => { const [name, ...args] = text.split(' '); return { name, args } }
const on = (cx: number, cy: number, r: number, t: number): Point => [cx + r * Math.cos(t), cy + r * Math.sin(t)]

describe('in the Euclidean plane', () => {
  it('defines-a-line: two different points', () => {
    const p = at({ a: [0, 0], b: [1, 0], c: [0, 0] })
    expect(holds(fact('defines-a-line a b'), p, E)).toBe(true)
    expect(holds(fact('defines-a-line a c'), p, E)).toBe(false)
  })

  it('off-circle: four points on no circle, and points on a line on none', () => {
    const p = at({ a: on(0, 0, 1, 0), b: on(0, 0, 1, 1), c: on(0, 0, 1, 2), d: on(0, 0, 1, 3), e: [0.3, 0.1], f: [5, 0], g: [6, 0], h: [7, 0], i: [8, 0] })
    expect(holds(fact('off-circle a b c d'), p, E)).toBe(false)
    expect(holds(fact('off-circle a b c e'), p, E)).toBe(true)
    expect(holds(fact('off-circle f g h i'), p, E)).toBe(true)
    expect(holds(fact('off-circle a a b c'), p, E)).toBe(false)
  })

  it('orthogonal and touch: circles at right angles, and circles touching', () => {
    // The unit circle, the circle about (2, 0) of radius √3 (at right angles to it), and the circle
    // about (2, 0) through (1, 0), which touches it there.
    const r = Math.sqrt(3)
    const p = at({ a: on(0, 0, 1, 0.3), b: on(0, 0, 1, 1.9), c: on(0, 0, 1, 4), d: on(2, 0, r, 1), e: on(2, 0, r, 2.5), f: on(2, 0, r, 4),
      t: [1, 0], u: on(2, 0, 1, 1), v: on(2, 0, 1, 2), w: on(2, 0, 1.2, 1), x: on(2, 0, 1.2, 2) })
    expect(holds(fact('orthogonal a b c d e f'), p, E)).toBe(true)
    expect(holds(fact('orthogonal a b c t u v'), p, E)).toBe(false)
    expect(holds(fact('touch t a b u v'), p, E)).toBe(true)
    expect(holds(fact('touch a b c w x'), p, E)).toBe(false)
  })

  it('inverse: (2, 0) and (½, 0) in the unit circle', () => {
    const p = at({ p: [2, 0], q: [0.5, 0], r: [0.4, 0], a: on(0, 0, 1, 0.5), b: on(0, 0, 1, 2), c: on(0, 0, 1, 4) })
    expect(holds(fact('inverse p q a b c'), p, E)).toBe(true)
    expect(holds(fact('inverse p r a b c'), p, E)).toBe(false)
  })

  it('eq-cross-ratio, separate and conic', () => {
    // (0, 1; 2, 3) on one line, and the same after stretching by 2 and sliding onto another line.
    const p = at({ a: [0, 0], b: [1, 0], c: [2, 0], d: [3, 0], e: [1, 1], f: [1, 3], g: [1, 5], h: [1, 7], i: [1, 8],
      ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(k => [`k${k}`, [2 * Math.cos(k), Math.sin(k)] as Point])), x: [0.1, 0.2] })
    expect(holds(fact('eq-cross-ratio a b c d e f g h'), p, E)).toBe(true)
    expect(holds(fact('eq-cross-ratio a b c d e f g i'), p, E)).toBe(false)
    expect(holds(fact('separate a c b d'), p, E)).toBe(true)
    expect(holds(fact('separate a b c d'), p, E)).toBe(false)
    expect(holds(fact('separate a c b e'), p, E)).toBe(false)
    expect(holds(fact('conic k0 k1 k2 k3 k4 k5'), p, E)).toBe(true)
    expect(holds(fact('conic k0 k1 k2 k3 k4 x'), p, E)).toBe(false)
  })

  it('has no limiting rays', () => expect(meaningOf(WORDS.get('limiting')!, E)).toBeUndefined())
})

describe('in the disk', () => {
  it('reads points on a circle as on one cycle: a circle, a horocycle, never a line', () => {
    const p = at({
      a: on(0.2, 0.1, 0.3, 0), b: on(0.2, 0.1, 0.3, 1), c: on(0.2, 0.1, 0.3, 2), d: on(0.2, 0.1, 0.3, 4),
      // a horocycle: a circle of the canvas touching the rim
      h1: on(0.5, 0, 0.5, 1), h2: on(0.5, 0, 0.5, 2), h3: on(0.5, 0, 0.5, 3), h4: on(0.5, 0, 0.5, 4),
      // a diameter, a line of the plane
      l1: [-0.5, 0], l2: [-0.1, 0], l3: [0.2, 0], l4: [0.6, 0],
    })
    expect(holds(fact('concyclic a b c d'), p, H)).toBe(true)
    expect(holds(fact('concyclic h1 h2 h3 h4'), p, H)).toBe(true)
    expect(holds(fact('concyclic a b c h1'), p, H)).toBe(false)
    expect(holds(fact('concyclic l1 l2 l3 l4'), p, H)).toBe(false)
    expect(holds(fact('off-circle l1 l2 l3 l4'), p, H)).toBe(true)
  })

  it('keeps cross-ratios, separation and conics under a motion of the plane', () => {
    const pts: Point[] = [[-0.6, 0], [-0.2, 0], [0.1, 0], [0.5, 0]]
    const move = toOrigin([0.3, 0.4])
    const moved = pts.map(q => apply(move, q))
    const p = at({ a: pts[0], b: pts[1], c: pts[2], d: pts[3], e: moved[0], f: moved[1], g: moved[2], h: moved[3], i: apply(move, [0.55, 0]) })
    expect(holds(fact('eq-cross-ratio a b c d e f g h'), p, H)).toBe(true)
    expect(holds(fact('eq-cross-ratio a b c d e f g i'), p, H)).toBe(false)
    expect(holds(fact('separate e g f h'), p, H)).toBe(true)
    expect(holds(fact('separate e f g h'), p, H)).toBe(false)
    // A circle of the plane is a conic in the Klein model.
    const k = at(Object.fromEntries([0, 1, 2, 3, 4, 5].map(j => [`k${j}`, on(0.1, 0.2, 0.4, j)])))
    expect(holds(fact('conic k0 k1 k2 k3 k4 k5'), k, H)).toBe(true)
  })

  it('limiting: two rays to one ideal point', () => {
    // Along the diameter towards (1, 0); and from c, along the line of the plane from c to (1, 0): in
    // the frame with c at the centre (z → (z − c)/(1 − c̄z)) that line is a diameter, so halfway along
    // it, carried back (by z → (z + c)/(1 + c̄z)), is a point e of it.
    const a: Point = [-0.3, 0], b: Point = [0.4, 0], c: Point = [0, 0.5]
    const ideal = apply(toOrigin(c), [1, 0])
    const e = apply(toOrigin([-c[0], -c[1]]), [ideal[0] / 2, ideal[1] / 2])
    const p = at({ a, b, c, e, f: [0, -0.5] })
    expect(holds(fact('limiting a b c e'), p, H)).toBe(true)
    expect(holds(fact('limiting a b c f'), p, H)).toBe(false)
  })

  it('has no inverse: inversion in a cycle is no map of the plane', () => expect(meaningOf(WORDS.get('inverse')!, H)).toBeUndefined())
})
