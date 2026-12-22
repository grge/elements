/**
 * Standing (docs/map.md, *How they meet*): satisfaction, every axiom sampled in each plane, pinned here
 * so that a module that starts or stops holding somewhere fails the suite until someone looks at it;
 * and reach, the modules a ✓ rests on.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { modulesOf } from '../src/logic/saturate'
import { proofModules } from '../src/logic/modules'
import { showRule } from '../src/logic/rules'
import { parseLemmas, parseRules } from '../src/language/parser'
import { lemmasOf } from '../src/language/library'
import { DISCOVERY, lemmaKey, lemmasIn, namedTheories, planeTheory, REACH } from '../src/standing/theory'
import { discover } from '../src/standing/discovery'
import { extract, inPlane } from '../src/figure/extraction'
import { PLANES } from '../src/planes'
import { axiomsOf, satisfaction, satisfies } from '../src/standing/satisfaction'
import { allRules, library, libraryRules } from './library'

// Every module, as satisfaction samples them; the Euclidean plane's theory, as Euclid's lemmas are proved in.
const kb = new KnowledgeBase(allRules)
const euclid = new KnowledgeBase(libraryRules)
const neutral = namedTheories(kb).neutral

describe('satisfaction in the Euclidean plane (pinned)', () => {
  const { axioms, modules } = satisfaction(kb, PLANES.euclidean)

  it('samples every axiom: every rule of a module but a definition\'s own clause', () => {
    expect(axioms).toHaveLength(axiomsOf(kb).length)
    expect(axioms.length).toBeGreaterThan(200)
  })

  it('has every module holding but the hyperbolic plane\'s', () => {
    expect(Object.fromEntries(modules)).toEqual({
      'points-and-lines': 'holds', order: 'holds', pasch: 'holds', length: 'holds', angle: 'holds', direction: 'holds',
      hyperbolic: 'fails', parallels: 'holds', turns: 'holds', area: 'holds', shear: 'holds', quadrance: 'holds', cyclic: 'holds', ratio: 'holds',
    })
  })

  it('has every axiom holding but the hyperbolic plane\'s two, and one it cannot sample: Pythagoras by turns, whose quarter turn no figure draws', () => {
    // roadmap.md, *Later*: a quarter turn as a locus.
    const other = axioms.filter(a => a.verdict.kind !== 'holds').map(a => `${a.verdict.kind} ${showRule(a.rule)}`)
    expect(other).toEqual([
      'fails false: right d a b, right a b c, right b c d, right c d a, other-side a c b d, other-side b d a c',
      'fails eq-length a b d e: eq-angle b a c e d f, eq-angle a b c d e f, eq-angle b c a e f d, triangle a b c, triangle d e f',
      'unread sum-of-squares b a b c a c: eq-turn b a b c b c b a, triangle a b c',
    ])
  })

  it('reads equality\'s laws as logic, and a rule that two points are one as saying its body cannot be drawn', () => {
    const verdict = (text: string) => axioms.find(a => showRule(a.rule) === text)!.verdict
    expect(verdict('eq-point b a: eq-point a b')).toMatchObject({ kind: 'holds', logic: true })
    expect(verdict('eq-point a b: between a b a')).toMatchObject({ kind: 'holds', samples: 0 })
    expect(verdict('false: triangle a b c, collinear a b c')).toMatchObject({ kind: 'holds', samples: 0 })
  })
})

describe('an axiom that does not hold', () => {
  const rule = (text: string) => parseRules(text)[0]

  it('fails with a counterexample', () => {
    const v = satisfies(rule('eq-length a b a c: triangle a b c'), kb)
    expect(v.kind).toBe('fails')
    if (v.kind === 'fails') expect(v.coords.size).toBeGreaterThanOrEqual(3)
  })

  it('saying a body cannot be drawn, fails on a figure of it', () => {
    expect(satisfies(rule('false: triangle a b c'), kb).kind).toBe('fails')
    expect(satisfies(rule('eq-point a b: distinct a b'), kb).kind).toBe('fails')
  })
})

describe('reach: the modules a ✓ rests on', () => {
  const analysis = modulesOf(kb)
  const reach = (text: string) => {
    const r = checkLemma(parseLemmas(`? ${text}`)[0], euclid, undefined, { explain: true, distinctNames: true })
    expect(r.result).toBe('verified')
    return proofModules(r.proof!, analysis)
  }

  it('keeps I.5 within the neutral theory', () => {
    const modules = reach('eq-angle a b c a c b: eq-length a b a c, triangle a b c')
    expect([...modules].every(m => neutral.includes(m)), [...modules].join(', ')).toBe(true)
  })

  it('takes I.34 beyond it: its proof uses the parallel postulate\'s module', () => {
    expect(reach('eq-length a b c d: parallelogram a b c d').has('parallels')).toBe(true)
  })
})

describe('reach.json: every library lemma\'s reach, as the page reads it', () => {
  it('is the library\'s (regenerate with scripts/standing.ts --write-reach)', () => {
    // As the script finds them: in the Euclidean plane's theory, else in the disk's.
    const a = modulesOf(kb)
    const disk = new KnowledgeBase(allRules.filter(r => !r.module || planeTheory(PLANES.hyperbolic, kb)!.has(r.module)))
    const check = (l: ReturnType<typeof lemmasOf>[number], k: KnowledgeBase) => {
      const plain = { ...l, steps: undefined }
      const r = checkLemma(plain, k, undefined, { explain: true })
      return r.result === 'verified' ? r : checkLemma(plain, k, undefined, { explain: true, distinctNames: true })
    }
    const found: Record<string, string[]> = {}
    for (const l of lemmasOf(library)) {
      let r = check(l, euclid)
      if (r.result !== 'verified' || !r.proof) r = check(l, disk)
      if (r.result !== 'verified' || !r.proof) continue
      found[lemmaKey(l)] ??= [...proofModules(r.proof, a)].sort((x, y) => a.modules.indexOf(x) - a.modules.indexOf(y))
    }
    expect(REACH).toEqual(found)
  }, 120_000)
})

describe('a plane\'s theory, for now', () => {
  it('is every module but the hyperbolic plane\'s in the Euclidean plane, and the neutral ones, its own and those of definitions only in the disk', () => {
    const euclidean = planeTheory(PLANES.euclidean, kb)!
    expect(euclidean.has('hyperbolic')).toBe(false)
    expect(euclidean.has('parallels')).toBe(true)
    const disk = planeTheory(PLANES.hyperbolic, kb)!
    for (const m of neutral) expect(disk.has(m)).toBe(true)
    expect(disk.has('parallelograms')).toBe(true)
    expect(disk.has('parallels')).toBe(false)
    expect(disk.has('turns')).toBe(false)
    expect(disk.has('hyperbolic')).toBe(true)
  })

  it('keeps the lemmas whose proofs rest within it: I.5 marks a figure in the disk, I.34 does not', () => {
    const disk = planeTheory(PLANES.hyperbolic, kb)
    const kept = lemmasIn(lemmasOf(library), disk).map(lemmaKey)
    expect(kept).toContain('eq-length a c b c: eq-triangle a b c')
    expect(kept).not.toContain('eq-length a b c d: parallelogram a b c d')
    expect(lemmasIn(lemmasOf(library), null)).toHaveLength(lemmasOf(library).length)
  })

  it('reads a fact with no meaning in the plane as unread: a turn, in the disk', () => {
    const x = extract(kb, [{ name: 'eq-turn', args: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] }])
    expect(x.constraints.map(f => f.name)).toContain('eq-turn')
    const there = inPlane(x, PLANES.hyperbolic)
    expect(there.constraints.map(f => f.name)).not.toContain('eq-turn')
    expect(there.unread.map(f => f.name)).toContain('eq-turn')
    expect(inPlane(x, PLANES.euclidean)).toBe(x)
  })
})

describe('satisfaction in the disk (pinned)', () => {
  const { axioms, modules } = satisfaction(kb, PLANES.hyperbolic)

  it('has the neutral modules and its own holding, the parallel postulate and the shear failing, and turns unread', () => {
    expect(Object.fromEntries(modules)).toEqual({
      'points-and-lines': 'holds', order: 'holds', pasch: 'holds', length: 'holds', angle: 'holds', direction: 'holds',
      hyperbolic: 'holds', parallels: 'fails', turns: 'unread', area: 'holds', shear: 'fails', quadrance: 'mixed', cyclic: 'holds', ratio: 'mixed',
    })
  })

  it('finds Playfair\'s counterexample: two lines through one point, both parallel to a third', () => {
    const playfair = axioms.find(a => showRule(a.rule) === 'parallel a b e f: parallel a b c d, parallel c d e f')!
    expect(playfair.verdict.kind).toBe('fails')
    if (playfair.verdict.kind === 'fails') for (const p of playfair.verdict.coords.values()) expect(Math.hypot(...p)).toBeLessThan(1)
  })

  it('splits where the planes disagree: Pythagoras and the intercept theorem fail, the rest of quadrance and ratio unread or holding', () => {
    const failing = axioms.filter(a => a.verdict.kind === 'fails').map(a => a.module)
    expect([...new Set(failing)].sort()).toEqual(['parallels', 'quadrance', 'ratio', 'shear'])
  })
})

describe('discovery: each module\'s verdict in each plane', () => {
  const lemmas = library.map(m => ({ id: m.id, lemmas: parseLemmas(m.source) }))
  const found = Object.fromEntries(Object.values(PLANES).map(p => [p.id, discover(kb, p, lemmas)]))

  it('is the record the page reads, library/discovery.json (regenerate with scripts/standing.ts --write)', () => {
    for (const plane of Object.values(PLANES)) expect(DISCOVERY[plane.id], plane.id).toEqual(found[plane.id])
  })

  it('makes a module that uses a word the plane cannot read meaningless there, not failing: turns, in the disk', () => {
    expect(found.hyperbolic.turns).toEqual({ verdict: 'meaningless', unread: ['eq-turn'] })
    // Its axioms in points on a circle hold on cycles; those in turns cannot be read.
    expect(found.hyperbolic.cyclic.unread).toEqual(['eq-turn'])
  })

  it('names the axioms that fail', () => {
    expect(found.hyperbolic.parallels.failing).toContain('parallel a b e f: parallel a b c d, parallel c d e f')
  })

  it('flags a module some of whose statements have no figure: Pythagoras by turns, whose quarter turn no figure draws', () => {
    expect(found.euclidean.quadrance).toEqual({ verdict: 'holds', known: 'sampled', figures: '9/10' })
  })

  it('finds a module empty when none of its statements has a figure: rectangles, in the disk', () => {
    const rectangles = parseRules('eq-length a b c d: right a b c, right b c d, right c d a, right d a b, triangle a b c')
    const kb2 = new KnowledgeBase([...allRules, ...rectangles.map(r => ({ ...r, module: 'rectangles' }))])
    const d = discover(kb2, PLANES.hyperbolic, [{ id: 'rectangles', lemmas: [] }])
    expect(d.rectangles).toEqual({ verdict: 'empty', known: 'no figure' })
    expect(discover(kb2, PLANES.euclidean, [{ id: 'rectangles', lemmas: [] }]).rectangles.verdict).toBe('holds')
  })
})
