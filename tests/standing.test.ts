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
import { theories } from '../src/language/library'
import { PLANES } from '../src/planes'
import { axiomsOf, satisfaction, satisfies } from '../src/standing/satisfaction'
import { libraryRules } from './library'

const kb = new KnowledgeBase(libraryRules)

describe('satisfaction in the Euclidean plane (pinned)', () => {
  const { axioms, modules } = satisfaction(kb, PLANES.euclidean)

  it('samples every axiom: every rule of a module but a definition\'s own clause', () => {
    expect(axioms).toHaveLength(axiomsOf(kb).length)
    expect(axioms.length).toBeGreaterThan(200)
  })

  it('has every module holding', () => {
    expect(Object.fromEntries(modules)).toEqual({
      'points-and-lines': 'holds', order: 'holds', pasch: 'holds', length: 'holds', angle: 'holds', direction: 'holds',
      parallels: 'holds', turns: 'holds', area: 'holds', quadrance: 'holds', cyclic: 'holds', ratio: 'holds',
    })
  })

  it('has every axiom holding but one it cannot sample: Pythagoras by turns, whose quarter turn no figure draws', () => {
    // roadmap.md, *Later*: a quarter turn as a locus.
    const other = axioms.filter(a => a.verdict.kind !== 'holds').map(a => `${a.verdict.kind} ${showRule(a.rule)}`)
    expect(other).toEqual(['unread quad-sum b a b c a c: eq-turn b a b c b c b a, triangle a b c'])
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
    const v = satisfies(rule('eq-lines a b a c: triangle a b c'), kb)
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
    const r = checkLemma(parseLemmas(`? ${text}`)[0], kb, undefined, { explain: true, distinctNames: true })
    expect(r.result).toBe('verified')
    return proofModules(r.proof!, analysis)
  }

  it('keeps I.5 within the neutral theory', () => {
    const modules = reach('eq-angle a b c a c b: eq-lines a b a c, triangle a b c')
    expect([...modules].every(m => theories.neutral.includes(m)), [...modules].join(', ')).toBe(true)
  })

  it('takes I.34 beyond it: its proof uses the parallel postulate\'s module', () => {
    expect(reach('eq-lines a b c d: parallelogram a b c d').has('parallels')).toBe(true)
  })
})
