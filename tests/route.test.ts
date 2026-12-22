/** What is open, as the address says it (src/composables/useRoute.ts). */
import { describe, it, expect } from 'vitest'
import { hashOf, routeOf, type Route } from '../src/composables/useRoute'

describe('the address', () => {
  it('says what is open, and is read back', () => {
    const routes: Route[] = [
      { kind: 'contents' }, { kind: 'index' }, { kind: 'graph' }, { kind: 'scratch' }, { kind: 'chapter', name: 'circles' },
      { kind: 'module', name: 'two-lines-meet-once' }, { kind: 'word', name: 'eq-length' }, { kind: 'yours', name: 'my_word' },
    ]
    for (const r of routes) expect(routeOf(hashOf(r))).toEqual(r)
    expect(hashOf({ kind: 'word', name: 'eq-length' })).toBe('#/word/eq-length')
  })

  it('opens the contents for what it does not know', () => {
    for (const h of ['', '#', '#/', '#/word', '#/word/', '#/nothing/here', '#/word/%E0%A4%A']) expect(routeOf(h), h).toEqual({ kind: 'contents' })
  })
})
