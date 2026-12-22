/**
 * What the engine holds in memory (docs/architecture.md, *Memory*): how many finished searches are kept,
 * and where one search stops.
 */
import { describe, it, expect } from 'vitest'
import { KnowledgeBase, type GroundPredicate } from '../src/logic/inference'
import { Core } from '../src/logic/core'
import { parseRules } from '../src/language/parser'
import { MAX_HELD, Saturation, prepare, saturate } from '../src/logic/saturate'

const g = (s: string): GroundPredicate => { const [name, ...args] = s.split(' '); return { name, args } }
/** `link` on n points, each to the next; its closure has a fact for every ordered pair, n² of them round a ring. */
const kb = new KnowledgeBase(parseRules('link a c: link a b, link b c\nmark a b: link a b\n'))
const ring = (n: number) => Array.from({ length: n }, (_, i) => g(`link p${i} p${(i + 1) % n}`))

describe('a search\'s limit', () => {
  for (const [name, engine] of [['the core', Core], ['Saturation', Saturation]] as const) {
    const run = (goal: string, maxHeld?: number) => {
      const s = new engine(prepare(kb), { goal: g(goal), maxHeld })
      for (const f of ring(12)) s.assert(f)
      s.run()
      return s
    }
    it(`stops ${name} undecided, no fuller than it allows`, () => {
      const s = run('link p0 q', 60)
      expect(s.exhausted).toBe(true)
      expect(s.held).toBeLessThanOrEqual(60)
      expect(s.holds(g('link p0 q'))).toBe(false)
      expect(s.holds(g('link p0 p1'))).toBe(true)
    })
    it(`leaves ${name} alone when there is room`, () => {
      const s = run('link p0 q')
      expect(s.exhausted).toBe(false)
      expect(s.held).toBeLessThan(MAX_HELD)
      expect(s.holds(g('link p0 p0'))).toBe(true)
    })
    it(`keeps ${name} stopped when it is asked for more`, () => {
      const s = run('link p0 q', 60)
      s.resume(g('link p0 p1'))
      expect([s.exhausted, s.holds(g('link p0 p1'))]).toEqual([false, true])
      s.resume(g('link p0 r'))
      expect(s.exhausted).toBe(true)
      expect(s.held).toBeLessThanOrEqual(60)
    })
  }
})

describe('the searches kept', () => {
  const ask = (from: number) => saturate(kb, [g(`link a${from} b`), g('link b c')], { goal: g(`mark a${from} c`) })
  it('shares a search asked again', () => { expect(ask(0)).toBe(ask(0)) })
  it('keeps the last eight, of every knowledge base together', () => {
    const first = ask(0)
    const others = Array.from({ length: 8 }, (_, i) => new KnowledgeBase(parseRules(`link a c: link a b, link b c\nmark${i} a b: link a b\n`)))
    others.slice(0, 7).forEach((k, i) => saturate(k, ring(3), { goal: g(`mark${i} p0 p2`) }))
    expect(ask(0)).toBe(first)
    others.forEach((k, i) => saturate(k, ring(3), { goal: g(`mark${i} p0 p1`), maxWork: 1000 }))
    expect(ask(0)).not.toBe(first)
  })
})

describe('a long rule body', () => {
  it('is the core\'s to match, beyond the 30 atoms a word of bits would hold', () => {
    const body = Array.from({ length: 40 }, (_, i) => `link x${i} x${i + 1}`)
    const long = new KnowledgeBase(parseRules(`chain x0 x40: ${body.join(', ')}\n`))
    const s = saturate(long, Array.from({ length: 40 }, (_, i) => g(`link p${i} p${i + 1}`)), { goal: g('chain p0 p40') })
    expect(s).toBeInstanceOf(Core)
    expect(s.holds(g('chain p0 p40'))).toBe(true)
  })
})
