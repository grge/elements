/** What is open, and in which planes, as the address says it (src/composables/useRoute.ts). */
import { describe, it, expect } from 'vitest'
import { addressOf, hashOf, type PlaneId, type Route } from '../src/composables/useRoute'
import { PLANES } from '../src/planes'
import { PLANE_LOOKS } from '../src/composables/usePlanes'

const ROUTES: Route[] = [
  { kind: 'contents' }, { kind: 'index' }, { kind: 'graph' }, { kind: 'scratch' }, { kind: 'chapter', name: 'circles' },
  { kind: 'module', name: 'two-lines-meet-once' }, { kind: 'word', name: 'eq-length' }, { kind: 'yours', name: 'my_word' },
]

describe('the address', () => {
  it('says what is open, and is read back', () => {
    for (const r of ROUTES) expect(addressOf(hashOf(r)).route).toEqual(r)
    expect(hashOf({ kind: 'word', name: 'eq-length' })).toBe('#/word/eq-length')
  })

  it('opens the contents for what it does not know', () => {
    for (const h of ['', '#', '#/', '#/word', '#/word/', '#/nothing/here', '#/word/%E0%A4%A']) expect(addressOf(h).route, h).toEqual({ kind: 'contents' })
  })

  it('says the planes only when they are not the Euclidean plane alone', () => {
    const several: PlaneId[][] = [['hyperbolic'], ['affine', 'euclidean'], ['projective', 'affine', 'euclidean', 'hyperbolic']]
    for (const r of ROUTES) for (const planes of several) expect(addressOf(hashOf(r, planes))).toEqual({ route: r, planes })
    expect(hashOf({ kind: 'contents' }, ['euclidean'])).toBe('#/')
    expect(hashOf({ kind: 'module', name: 'circles' }, ['hyperbolic', 'euclidean'])).toBe('#/module/circles?in=euclidean,hyperbolic')
    for (const h of ['#/', '#/?in=', '#/?in=nowhere', '#/?other=affine']) expect(addressOf(h).planes, h).toEqual(['euclidean'])
  })

  it('knows every plane the app has, and how each looks', () => {
    expect(PLANE_LOOKS.map(p => p.id).sort()).toEqual(Object.keys(PLANES).sort())
    for (const p of PLANE_LOOKS) expect(addressOf(hashOf({ kind: 'contents' }, [p.id])).planes).toEqual([p.id])
  })
})
