/**
 * The matching core (src/logic/core.ts) against its oracle, `Saturation` (engine-review.md: "saturate.ts
 * as the oracle, every closure compared"). Both run the same prepared rules on the same facts. On every
 * lemma of the book, from its module's scope as the checker proves it, and unfolded as it unfolds them
 * (with the convention), a goal search must agree in everything: whether the goal holds, whether the budget ran out, the join steps
 * (the budget's unit, which only the join order fixes) and the complete matches. A budget a small part
 * of the checker's keeps the suite quick and catches the searches that run out alike. Full closures (no
 * goal) must hold the same facts both ways. Recording provenance must not change the search; that the
 * core's proofs replay is tests/proof.test.ts's (the checker searches with the core).
 */
import { describe, it, expect } from 'vitest'
import { KnowledgeBase, unfold, type GroundPredicate } from '../src/logic/inference'
import { FreshNames } from '../src/logic/names'
import { Saturation, prepare, relevant, strata, type SaturateOptions } from '../src/logic/saturate'
import { Core } from '../src/logic/core'
import type { Lemma } from '../src/language/parser'
import { bookLemmas, libraryRules, regressionLemmas, scopedKb } from './library'

const book = new KnowledgeBase(libraryRules)
const BUDGET = 100_000
const show = (l: Lemma) => `${l.head.name} ${l.head.args.join(' ')}: ${l.hypotheses.map(h => `${h.name} ${h.args.join(' ')}`).join(', ')}`
const yieldToRunner = () => new Promise(resolve => setTimeout(resolve, 0))

/** The lemma's hypotheses as the checker searches from them: unfolded, with every two points distinct. */
function seedsOf(l: Lemma, kb: KnowledgeBase): GroundPredicate[] {
  const fresh = new FreshNames()
  const unfolded = l.hypotheses.flatMap(h => unfold({ name: h.name, args: h.args }, kb, new Set(), { fresh }).frontier)
  const points = [...new Set([...unfolded.flatMap(f => f.args), ...l.head.args])]
  const missing = l.head.args.filter(a => !unfolded.some(f => f.args.includes(a))).map(a => ({ name: '__object__', args: [a] }))
  const distinct = points.flatMap((p, i) => points.slice(i + 1).map(q => ({ name: 'distinct', args: [p, q] })))
  return [...unfolded, ...missing, ...distinct]
}

function both(kb: KnowledgeBase, seeds: readonly GroundPredicate[], names: readonly string[], opts: SaturateOptions) {
  const prep = relevant(prepare(kb), names)
  const s = new Saturation(prep, opts), c = new Core(prep, opts)
  for (const f of seeds) { s.assert(f); c.assert(f) }
  s.run(); c.run()
  return { s, c }
}

describe('the core agrees with Saturation, step for step', () => {
  for (const { lemma, module } of bookLemmas) {
    it(show(lemma), async () => {
      await yieldToRunner()
      const kb = scopedKb(module), seeds = seedsOf(lemma, kb)
      const goal = { name: lemma.head.name, args: lemma.head.args }
      // In strata, as saturate() runs them.
      const levelOf = strata(kb, [goal.name, ...seeds.map(f => f.name)])?.levelOf
      const { s, c } = both(kb, seeds, [goal.name], { goal, maxWork: BUDGET, levelOf })
      // Counts first: asking whether a defined goal holds is a search of its own, and counts.
      const p = new Core(relevant(prepare(kb), [goal.name]), { goal, maxWork: BUDGET, provenance: true, levelOf })
      for (const f of seeds) p.assert(f)
      p.run()
      const count = (e: Saturation | Core) => ({ exhausted: e.exhausted, work: e.work, matches: e.matches, level: e.level })
      const [cs, ss, ps] = [count(c), count(s), count(p)]
      expect({ ...cs, holds: c.holds(goal) }).toEqual({ ...ss, holds: s.holds(goal) })
      // Recording provenance changes nothing of the search.
      expect({ ...ps, holds: p.holds(goal) }).toEqual({ ...cs, holds: c.holds(goal) })
    }, 60_000)
  }
})

describe('full closures are the same', () => {
  for (const lemma of regressionLemmas.slice(0, 40)) {
    it(show(lemma), async () => {
      await yieldToRunner()
      const { s, c } = both(book, seedsOf(lemma, book), ['false'], { maxWork: BUDGET })
      expect(c.exhausted).toBe(s.exhausted)
      expect(c.work).toBe(s.work)
      // Fact for fact, both ways (each engine names a class by its own representative).
      expect(s.allFacts().filter(f => !c.holds(f)).map(f => `${f.name} ${f.args.join(' ')}`)).toEqual([])
      expect(c.allFacts().filter(f => !s.holds(f)).map(f => `${f.name} ${f.args.join(' ')}`)).toEqual([])
    }, 60_000)
  }
})
