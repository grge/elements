/**
 * saturate (structured store) must compute the same closure as the plain reference engine
 * (forwardClosure) running the very same rules.
 */
import { describe, it, expect } from 'vitest'
import { parseRules, type Lemma } from '../src/language/parser'
import { libraryLemmas, libraryRules, regressionLemmas } from './library'
import { KnowledgeBase, forwardClosure, groundKey, unfold, type GroundPredicate } from '../src/logic/inference'
import { saturate } from '../src/logic/saturate'

const rules = libraryRules
const fastKB = new KnowledgeBase(rules)
const refKB = new KnowledgeBase(rules)

const g = (name: string, ...args: string[]): GroundPredicate => ({ name, args })

describe('saturate: structure recognised in chapter 1', () => {
  it('substitutes equal points everywhere', () => {
    const sat = saturate(fastKB, [g('eq-point', 'a', 'x'), g('between', 'a', 'b', 'c')])
    expect(sat.holds(g('between', 'x', 'b', 'c'))).toBe(true)
    expect(sat.holds(g('collinear', 'c', 'x', 'b'))).toBe(true)
  })

  it('treats eq-length as an equivalence on unordered segments', () => {
    const sat = saturate(fastKB, [g('eq-length', 'a', 'b', 'c', 'd')])
    expect(sat.holds(g('eq-length', 'd', 'c', 'b', 'a'))).toBe(true)
    expect(sat.holds(g('eq-length', 'c', 'd', 'a', 'b'))).toBe(true)
    expect(sat.holds(g('eq-length', 'a', 'b', 'a', 'c'))).toBe(false)
  })

  it('propagates point merges into segment classes', () => {
    const sat = saturate(fastKB, [g('eq-length', 'a', 'b', 'c', 'd'), g('eq-point', 'a', 'x')])
    expect(sat.holds(g('eq-length', 'x', 'b', 'c', 'd'))).toBe(true)
  })

  it('collapses endpoints of a segment equal to a zero-length one', () => {
    const sat = saturate(fastKB, [g('eq-length', 'a', 'b', 'c', 'c')])
    expect(sat.holds(g('eq-point', 'a', 'b'))).toBe(true)
  })

  it('applies common notion 3 (segment subtraction)', () => {
    const sat = saturate(fastKB, [
      g('between', 'd', 'a', 'l'), g('between', 'd', 'b', 'g'),
      g('eq-length', 'd', 'a', 'd', 'b'), g('eq-length', 'd', 'l', 'd', 'g'),
    ])
    expect(sat.holds(g('eq-length', 'a', 'l', 'b', 'g'))).toBe(true)
  })

  it('stops at the derivation budget instead of looping', () => {
    const kb = new KnowledgeBase(parseRules('next a b: edge a b\nedge a c: next a b'))
    const sat = saturate(kb, [g('edge', 'a', 'b')], { maxDerivations: 50 })
    expect(sat.holds(g('edge', 'a', 'b'))).toBe(true)
  })
})

// The reference engine fires the equality rules one by one (segment equality alone has n^4 facts):
// at four objects a single lemma takes 1.5-9 s, at five 20-30 s and it runs into its step cap.
const MAX_REFERENCE_OBJECTS = 3
const objectCount = (l: Lemma) =>
  new Set([...l.hypotheses.flatMap(h => h.args), ...l.head.args]).size

/**
 * Each comparison is long and synchronous. Yielding to the event loop before each (a macrotask, not
 * only the microtask an async test gives) lets the worker answer the test runner, which otherwise
 * reports "Timeout calling onTaskUpdate" and fails the run though every test passes (as lemmas.test.ts).
 */
const yieldToRunner = () => new Promise(resolve => setTimeout(resolve, 0))

describe('saturate agrees with the reference engine on small lemmas', () => {
  // Hypotheses unfolded, as the checker gives a search its hypotheses: a defined word is what it means
  // (its own points counted).
  const unfolded = (l: Lemma) => l.hypotheses.flatMap(h => unfold(g(h.name, ...h.args), fastKB).frontier)
  const small = [...libraryLemmas, ...regressionLemmas].filter(l => objectCount(l) <= MAX_REFERENCE_OBJECTS)
    .map(l => ({ lemma: l, seeds: unfolded(l) }))
    .filter(({ lemma: l, seeds }) => new Set([...seeds.flatMap(s => s.args), ...l.head.args]).size <= MAX_REFERENCE_OBJECTS)
  for (const { lemma, seeds } of small) {
    const label = `${lemma.head.name} ${lemma.head.args.join(' ')} : ${lemma.hypotheses.map(h => `${h.name} ${h.args.join(' ')}`).join(', ') || '-'}`
    it(label, async () => {
      await yieldToRunner()
      const goal = g(lemma.head.name, ...lemma.head.args)
      const objs = new Set([...seeds.flatMap(s => s.args), ...goal.args])
      const withObjs = [...seeds, ...[...objs].map(o => g('__object__', o))]
      const ref = forwardClosure(refKB, withObjs, 5000, groundKey(goal))
      const refHolds = ref.some(f => groundKey(f) === groundKey(goal))
      const fast = saturate(fastKB, withObjs, { goal })
      expect(fast.holds(goal)).toBe(refHolds)
    }, 60000)
  }
})

describe('a search shared by lemmas with the same hypotheses (November 2026)', () => {
  // The second lemma carries the first's search on from where it stopped; the verdict must be the one
  // a fresh search gives, and so must the first's when asked again.
  const goal = (s: string) => { const [name, ...args] = s.split(' '); return { name, args } }
  const seeds = ['parallel a b d c', 'parallel a d b c', 'between a m c', 'between b m d', 'triangle a b c', 'triangle c d a'].map(goal)
  it('gives fresh verdicts, and is the same search', () => {
    const kb = new KnowledgeBase(libraryRules)
    const first = saturate(kb, seeds, { goal: goal('eq-length a b c d') })
    const second = saturate(kb, seeds, { goal: goal('eq-length a d b c') })
    expect(second).toBe(first)
    for (const g of ['eq-length a b c d', 'eq-length a d b c', 'eq-length a c b d']) {
      // a budget of its own is a search of its own: not the shared one
      const fresh = saturate(new KnowledgeBase([...libraryRules]), seeds, { goal: goal(g), maxWork: 3_000_001 })
      expect(saturate(kb, seeds, { goal: goal(g) }).holds(goal(g)), g).toBe(fresh.holds(goal(g)))
    }
  })
})
