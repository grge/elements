/**
 * Modules (src/logic/modules.ts): which module owns each word, which modules use which, and the rules
 * that cross; and strata, the search's levels, worked out from them (saturate.ts).
 */

import { describe, it, expect } from 'vitest'
import { parseRules, parseLemmas } from '../src/language/parser'
import { KnowledgeBase } from '../src/logic/inference'
import { analyseModules, inModule, needs, showProblem, unlistedUses } from '../src/logic/modules'
import { order } from '../src/language/library'
import { parseLemmas as lemmasIn } from '../src/language/parser'
import { missingNeeds, needsProblems, showNeedsProblem, unusedNeeds } from '../src/language/needs'
import { lemmaKey, namedTheories, REACH } from '../src/standing/theory'
import { modulesOf, prepare, saturate, strata } from '../src/logic/saturate'
import { checkLemma } from '../src/logic/checker'
import { unfold } from '../src/logic/inference'
import { FreshNames } from '../src/logic/names'
import { showRule } from '../src/logic/rules'
import { library, libraryRules, moduleFiles } from './library'

const logic = new Set(['false', 'eq-point'])
const analyse = (files: Record<string, string>, defined: string[] = []) =>
  analyseModules(Object.entries(files).flatMap(([m, src]) => inModule(parseRules(src), m)), { defined: new Set(defined), logic })

describe('module analysis', () => {
  const files = {
    length: `
      eq-lines c d a b: eq-lines a b c d
      eq-lines a b c d: between a b c, eq-lines a c c d
      between c b a: between a b c`,
    ratio: `
      eq-ratio e f g h a b c d: eq-ratio a b c d e f g h
      eq-ratio a b c d a b a b: eq-lines a b c d
      eq-lines a b c d: eq-ratio a b c d a b a b`,
  }

  it('gives each word the module holding its own rules', () => {
    const a = analyse(files)
    expect(Object.fromEntries(a.owner)).toEqual({ 'eq-lines': 'length', between: 'length', 'eq-ratio': 'ratio' })
    expect(a.problems).toEqual([])
  })

  it('orders modules by what their rule bodies mention, not by what they conclude', () => {
    const a = analyse(files)
    expect([...a.uses.get('ratio')!]).toEqual(['length'])
    expect([...a.uses.get('length')!]).toEqual([])
    expect(a.modules).toEqual(['length', 'ratio'])
    expect(a.crossings.map(c => `${c.module} → ${c.word} (${c.owner})`)).toEqual(['ratio → eq-lines (length)'])
  })

  it('reports a word with two homes, or none, and a cycle', () => {
    const twoHomes = analyse({ a: 'p y x: p x y', b: 'p x x: -' })
    expect(twoHomes.problems.map(showProblem)).toEqual(['p: two homes (a, b)'])
    const noHome = analyse({ a: 'p x y: q x y', b: 'q y x: q x y' })
    expect(noHome.problems.map(showProblem)).toEqual(['p: no home (a)'])
    const cycle = analyse({ a: 'p y x: p x y\np x y: q x y', b: 'q y x: q x y\nq x y: p x y' })
    expect(cycle.problems.map(showProblem)).toEqual(['a cycle among a, b'])
  })

  it('lets a module extend a word another module mostly owns, and brings it in with its owner', () => {
    // The parallel postulate as Playfair: an own rule of parallel, in a module of its own.
    const a = analyse({
      direction: 'parallel a b a b: -\nparallel c d a b: parallel a b c d\nparallel b a c d: parallel a b c d',
      parallels: 'parallel a b e f: parallel a b c d, parallel c d e f',
    })
    expect(a.owner.get('parallel')).toBe('direction')
    expect([...a.extensions.get('parallels')!]).toEqual(['parallel'])
    expect(a.problems).toEqual([])
    expect([...needs(a, ['parallel'])].sort()).toEqual(['direction', 'parallels'])
  })

  it('gives a defined word to the module holding its definition', () => {
    const a = analyse({ length: files.length, shapes: 'midpoint m a b: between a m b, eq-lines a m m b' }, ['midpoint'])
    expect(a.owner.get('midpoint')).toBe('shapes')
    expect([...needs(a, ['midpoint'])].sort()).toEqual(['length', 'shapes'])
  })
})

describe('the library as modules', () => {
  const analysis = modulesOf(new KnowledgeBase(libraryRules))
  const files = moduleFiles.map(f => f.replace(/\.geo$/, ''))

  it('has a file for every module in its order, and nothing else', () => {
    expect(files).toEqual([...order])
  })

  it('has every word in one home, and no cycle', () => {
    expect(analysis.problems.map(showProblem)).toEqual([])
  })

  // A module's needs (decision register, questions 4 to 6) must name modules, never go round, and bring
  // in what the module rests on: the modules its rules use, and its lemmas' reach (library/reach.json).
  // A need nothing comes through is a warning. Today's modules have no needs lines (until the new library).
  it('has needs that bring in what each module rests on', () => {
    expect(needsProblems(library).map(showNeedsProblem)).toEqual([])
    for (const m of library.filter(f => f.needs)) {
      const required = new Set([...analysis.uses.get(m.id) ?? [], ...lemmasIn(m.source).flatMap(l => REACH[lemmaKey(l)] ?? [])])
      expect(missingNeeds(m, library, required), `${m.id} rests on these, not in its needs`).toEqual([])
      const unused = unusedNeeds(m, library, required)
      if (unused.length) console.warn(`${m.id} needs ${unused.join(', ')}, which nothing it says uses`)
    }
  })

  it('reads in an order its logic allows: every module uses only earlier modules', () => {
    for (const [m, uses] of analysis.uses) {
      for (const u of uses) expect(files.indexOf(u), `${m} uses ${u}`).toBeLessThan(files.indexOf(m))
    }
  })

  it('has named theories that list every module their modules use', () => {
    expect(unlistedUses(analysis, order)).toEqual([])
    for (const [theory, list] of Object.entries(namedTheories(new KnowledgeBase(libraryRules)))) expect(unlistedUses(analysis, list), theory).toEqual([])
    // Leaving out a module others use is an error naming them, not a quiet drop.
    const noLength = namedTheories(new KnowledgeBase(libraryRules)).neutral.filter(m => m !== 'length')
    expect(unlistedUses(analysis, noLength).map(u => u.module).sort())
      .toEqual(['angle', 'angle-constructions', 'area', 'chords-and-tangents', 'circles', 'parallelograms', 'regular-figures', 'squaring'])
    expect(unlistedUses(analysis, noLength).every(u => u.missing.includes('length'))).toBe(true)
  })

  it('keeps each axiom with its theory: on the page of the latest word it mentions, or one extending a word it mentions', () => {
    // A page owning no words (Pasch) holds rules about other pages' words, kept apart on purpose so that
    // a search reaches them only when its own theories fall short.
    const defined = prepare(new KnowledgeBase(libraryRules)).defined
    const owning = new Set([...analysis.owner.values(), ...analysis.extensions.keys()])
    const off: string[] = []
    for (const r of libraryRules) {
      if (!r.module || defined.has(r.head.name) || !owning.has(r.module)) continue
      const words = [r.head, ...r.body].map(a => a.name).filter(w => analysis.owner.has(w))
      const latest = words.map(w => analysis.owner.get(w)!).sort((a, b) => files.indexOf(b) - files.indexOf(a))[0]
      const extending = words.some(w => analysis.extensions.get(r.module!)?.has(w))
      if (latest && latest !== r.module && !extending) off.push(`${r.module}, belongs on ${latest}: ${showRule(r)}`)
    }
    expect(off).toEqual([])
  })
})

describe('strata', () => {
  const kb = new KnowledgeBase(libraryRules)
  const lemmaOf = (text: string) => parseLemmas(`? ${text}`)[0]
  const searchFor = (text: string) => {
    const lemma = lemmaOf(text)
    const fresh = new FreshNames()
    const frontier = lemma.hypotheses.flatMap(h => unfold({ name: h.name, args: h.args }, kb, new Set(), { fresh }).frontier)
    return saturate(kb, frontier, { goal: { name: lemma.head.name, args: lemma.head.args } })
  }

  it('finds the windmill among the modules its words need: Pasch waits, and ratio never runs', () => {
    // Pages owning no words would join next, before the rest: Pasch's pieces (about order's words), and
    // the shear and the median (about area's), which hold in fewer planes.
    const s = searchFor('eq-area a b d f b c: windmill a b c f g d e l')
    expect(s.holds({ name: 'eq-area', args: ['a', 'b', 'd', 'f', 'b', 'c'] })).toBe(true)
    expect(s.level).toBe(0)
    expect(strata(kb, ['eq-area', 'triangle', 'square', 'between', 'parallel', 'distinct'])!.first).toMatch(/ \| pasch shear$/)
  })

  it('keeps each knowledge base\'s own modules, though their rules read alike', () => {
    // Prepared rules are shared between knowledge bases; the levels read each rule's module from them.
    const source = 'p y x: p x y\nq y x: q x y\nq x y: p x y'
    const one = new KnowledgeBase(inModule(parseRules(source), 'one'))
    const split = new KnowledgeBase(parseRules(source).map((r, i) => ({ ...r, module: i === 0 ? 'p' : 'q' })))
    expect(prepare(one)).not.toBe(prepare(split))
    expect(new Set(prepare(split).rules.concat(prepare(split).axioms).map(r => r.module))).not.toContain('one')
  })

  it('goes on to the rest of the book when those modules fall short', () => {
    // Chapter 2's midpoint: its proof, with the whole book, uses a rule of a later module.
    const s = searchFor('midpoint m a b: bisect a b m')
    expect(s.level).toBe(2)
    expect(checkLemma(lemmaOf('midpoint m a b: bisect a b m'), kb).result).toBe('verified')
  })
})
