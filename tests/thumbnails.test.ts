import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { PLANES } from '../src/planes'
import { computeModuleThumbnail, computeThumbnail } from '../src/composables/useThumbnails'
import { buildScene } from '../src/figure/scene'
import { computeRenderTransform } from '../src/figure/view'
import { libraryRules } from './library'

const kb = new KnowledgeBase(libraryRules)

describe('contents thumbnails', () => {
  it('draws every construction in chapter 1', () => {
    for (const [name, args] of [
      ['equilateral', 'a b c'], ['vesica', 'a b c d'], ['midpoint', 'm a b'], ['double', 'a b c'],
      ['hexagon', 'o a b c d e f'], ['circle', 'a b c'], ['between', 'a b c'],
    ] as const) {
      const th = computeThumbnail(kb, name, args.split(' '))
      expect(th, name).not.toBeNull()
      expect(th!.coords.size, name).toBe(new Set(args.split(' ')).size)
    }
  })

  it('has nothing to draw for a relation the drawing layer does not know', () => {
    expect(computeThumbnail(kb, 'eq-point', ['a', 'b'])).toBeNull()
  })

  it('draws a module with no words of its own as its first figure', () => {
    // Pappus: its first axiom's conditions, with the line it claims.
    const th = computeModuleThumbnail(kb, 'pappus')
    expect([...th!.coords.keys()].sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'p', 'q', 'r'])
  })

  it('draws in the plane the book is read in', () => {
    // In the disk every point is within the rim, and what the plane cannot read is left out.
    const th = computeThumbnail(kb, 'midpoint', ['m', 'a', 'b'], [], PLANES.hyperbolic)
    expect(th!.plane).toBe(PLANES.hyperbolic)
    expect([...th!.coords.values()].every(p => Math.hypot(...p) < 1)).toBe(true)
  })

  it('is stable: the same figure every time', () => {
    const one = computeThumbnail(kb, 'vesica', ['a', 'b', 'c', 'd'])!
    const two = computeThumbnail(kb, 'vesica', ['a', 'b', 'c', 'd'])!
    for (const [p, xy] of one.coords) expect(two.coords.get(p)).toEqual(xy)
  })
})

describe('scene', () => {
  it('marks equal segments with ticks, a different number per class', () => {
    const th = computeThumbnail(kb, 'eq-length', ['a', 'b', 'c', 'd'])!
    const t = computeRenderTransform({ coords: th.coords, energy: 0 }, 160, 112, 14, th.figure)!
    const scene = buildScene(th.figure, th.coords, t, 160, 112)
    expect(scene.segments).toHaveLength(2)
    expect(scene.ticks).toHaveLength(2)   // one class, one tick on each segment
  })
})
