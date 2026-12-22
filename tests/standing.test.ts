/**
 * Standing (docs/map.md, *How they meet*): satisfaction, every axiom sampled in each plane, pinned here
 * so that a module that starts or stops holding somewhere fails the suite until someone looks at it;
 * the modules a ✓ rests on; each plane's theory; and the discovery record the page reads. Each book
 * lemma's reach is held to library/reach.json by lemmas.test.ts, as it proves the lemma.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { modulesOf } from '../src/logic/saturate'
import { proofModules } from '../src/logic/modules'
import { showRule } from '../src/logic/rules'
import { parseLemmas, parseRules } from '../src/language/parser'
import { lemmasOf } from '../src/language/library'
import { DISCOVERY, lemmaKey, lemmasIn, namedTheories, planeTheory } from '../src/standing/theory'
import { discover } from '../src/standing/discovery'
import { extract, inPlane } from '../src/figure/extraction'
import { PLANES } from '../src/planes'
import { axiomsOf, satisfaction, satisfies } from '../src/standing/satisfaction'
import { allRules, library, libraryRules } from './library'

// Every module, as satisfaction samples them; Euclid's book, as its lemmas are proved in.
const kb = new KnowledgeBase(allRules)
const euclid = new KnowledgeBase(libraryRules)
const neutral = namedTheories(kb).neutral

describe('satisfaction in the Euclidean plane (pinned)', () => {
  const { axioms, modules } = satisfaction(kb, PLANES.euclidean)

  it('samples every axiom: every rule of a module but a definition\'s own clause', () => {
    expect(axioms).toHaveLength(axiomsOf(kb).length)
    expect(axioms.length).toBeGreaterThan(200)
  })

  it('has every module holding but the other planes\', and those whose words it cannot draw yet', () => {
    // unread: no figure of an axiom's body (the sphere's and the disk's words; the inversive and
    // projective words, which the planes read but the planner does not place); mixed: some fail.
    expect(Object.fromEntries([...modules].filter(([, v]) => v !== 'holds'))).toEqual({
      'curved-planes': 'fails',
      'poles': 'unread',
      'limiting-parallels': 'unread',
      'triangles-on-a-sphere': 'unread',
      'lines-of-three-points': 'fails',
      'diagonals-that-never-meet': 'fails',
      'lines-of-two-points': 'mixed',
      'nine-points': 'fails',
      'circles-at-right-angles': 'unread',
      'harmonic-points': 'unread',
      'diagonal-line': 'fails',
      'separation': 'unread',
    })
  })

  it('fails the other planes\' axioms alone: the curved planes\' and the finite planes\'', () => {
    expect(axioms.filter(a => a.verdict.kind === 'fails').map(a => `${a.module}: ${showRule(a.rule)}`)).toEqual([
      'curved-planes: eq-length a b d e: eq-angle b a c e d f, eq-angle a b c d e f, eq-angle b c a e f d, triangle a b c',
      'curved-planes: false: triangle a b c, between d a e, eq-angle d a b a b c, eq-angle e a c a c b, other-side d c a b, other-side e b a c, distinct a d, distinct a e',
      'curved-planes: false: right d a b, right a b c, right b c d, right c d a',
      'lines-of-three-points: eq-point d e: collinear a b d, collinear a b e, distinct a b, distinct a d, distinct b d, distinct a e, distinct b e',
      'diagonals-that-never-meet: parallel a c b d: parallelogram a b c d',
      'lines-of-two-points: parallel a b c d: distinct a b, distinct a c, distinct a d, distinct b c, distinct b d, distinct c d',
      'nine-points: parallel a d b e: triangle a b c, collinear b c d, collinear a c e, distinct b d, distinct c d, distinct a e, distinct c e',
      'nine-points: parallel d e a b: triangle a b c, collinear b c d, collinear a c e, distinct b d, distinct c d, distinct a e, distinct c e',
      'diagonal-line: collinear p q r: quadrangle a b c d p q r',
    ])
  })

  it('reads equality\'s laws as logic, and a rule that two points are one as saying its body cannot be drawn', () => {
    const verdict = (text: string) => axioms.find(a => showRule(a.rule) === text)!.verdict
    expect(verdict('eq-point b a: eq-point a b')).toMatchObject({ kind: 'holds', logic: true })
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

  it('takes I.34 beyond it: its proof uses the parallel postulate, as alternate angles (I.29)', () => {
    const modules = reach('eq-length a b d c: parallelogram a b c d')
    expect(modules.has('parallels-and-angles')).toBe(true)
    expect(neutral.includes('parallels-and-angles')).toBe(false)
  })
})

describe('a plane\'s theory, for now', () => {
  it('is the modules that hold in it and whose needs do: in the disk, the neutral ones and its own', () => {
    const euclidean = planeTheory(PLANES.euclidean, kb)!
    expect(euclidean.has('one-parallel')).toBe(true)
    expect(euclidean.has('limiting-parallels')).toBe(false)
    expect(euclidean.size).toBe(51)
    const disk = planeTheory(PLANES.hyperbolic, kb)!
    expect([...disk].filter(m => !neutral.includes(m))).toEqual(['curved-planes', 'limiting-parallels'])
    for (const m of neutral) expect(disk.has(m)).toBe(true)
    expect(disk.has('one-parallel')).toBe(false)
    expect(disk.has('parallelograms')).toBe(false)
    expect(disk.has('turns')).toBe(false)
  })

  it('keeps the lemmas whose proofs rest within it: I.5 marks a figure in the disk, I.34 does not', () => {
    const disk = planeTheory(PLANES.hyperbolic, kb)
    const kept = lemmasIn(lemmasOf(library), disk).map(lemmaKey)
    expect(kept).toContain('eq-length a c b c: equilateral a b c')
    expect(kept).not.toContain('eq-length a b d c: parallelogram a b c d')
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

  it('has the neutral modules and its own holding, the parallel postulate and what rests on it failing, and turns unread', () => {
    expect(Object.fromEntries([...modules].filter(([, v]) => v !== 'holds'))).toEqual({
      'one-parallel': 'fails',
      'parallels-and-angles': 'fails',
      'turns': 'unread',
      'similar-triangles': 'mixed',
      'parallels-and-proportion': 'mixed',
      'triangles-between-parallels': 'mixed',
      'poles': 'unread',
      'triangles-on-a-sphere': 'unread',
      'right-angles-as-turns': 'unread',
      'angles-in-a-circle': 'fails',
      'sums-of-squares': 'mixed',
      'lines-of-three-points': 'fails',
      'diagonals-that-never-meet': 'fails',
      'lines-of-two-points': 'mixed',
      'nine-points': 'fails',
      'circles-at-right-angles': 'unread',
      'inversion': 'unread',
      'harmonic-points': 'unread',
      'desargues-among-parallels': 'fails',
      'diagonal-line': 'fails',
      'pappus-among-parallels': 'fails',
      'separation': 'unread',
    })
  })

  it('finds Playfair\'s counterexample: two lines through one point, both parallel to a third', () => {
    const playfair = axioms.find(a => showRule(a.rule) === 'parallel a b e f: parallel a b c d, parallel c d e f')!
    expect(playfair.verdict.kind).toBe('fails')
    if (playfair.verdict.kind === 'fails') for (const p of playfair.verdict.coords.values()) expect(Math.hypot(...p)).toBeLessThan(1)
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
    expect(found.hyperbolic['angles-in-a-circle']).toEqual({ verdict: 'meaningless', unread: ['eq-turn'] })
  })

  it('names the axioms that fail', () => {
    expect(found.hyperbolic['one-parallel'].failing).toEqual(['parallel a b e f: parallel a b c d, parallel c d e f'])
  })

  it('flags a module some of whose statements have no figure: points on a circle, off-circle having no locus', () => {
    expect(found.euclidean['points-on-a-circle']).toEqual({ verdict: 'holds', known: 'sampled', figures: '5/10' })
    expect(found.euclidean['right-angles']).toEqual({ verdict: 'holds', known: 'sampled' })
  })

  it('finds a module empty when none of its statements has a figure: circles at right angles, orthogonal having no locus', () => {
    expect(found.euclidean['circles-at-right-angles']).toEqual({ verdict: 'empty', known: 'no figure' })
  })
})
