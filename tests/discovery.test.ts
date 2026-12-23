/**
 * The records the page reads of what each plane holds and draws: discovery (library/discovery.json;
 * decision register, questions 1 and 32), each module's verdict in each plane, and the drawing checklist
 * (library/drawing.json; question 38), how each plane draws each word. The checklist is worked out again
 * on every run, which is quick; discovery only with FULL set (`npm run test:full`).
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { parseLemmas } from '../src/language/parser'
import { DISCOVERY, planeTheory } from '../src/standing/theory'
import { discover } from '../src/standing/discovery'
import { checklist, type PlaneChecklist } from '../src/standing/checklist'
import { PLANES } from '../src/planes'
import drawing from '../src/library/drawing.json'
import { allRules, library } from './library'

describe('discovery: each module\'s verdict in each plane', () => {
  // Slow, every statement sampled in every plane: on demand and before a release (question 32).
  const full = !!process.env.FULL
  for (const plane of Object.values(PLANES)) {
    it.runIf(full)(`is found again as the record has it, in the ${plane.id} plane (regenerate with scripts/standing.ts --write)`, () => {
      const lemmas = library.map(m => ({ id: m.id, lemmas: parseLemmas(m.source) }))
      expect(discover(new KnowledgeBase(allRules), plane, lemmas)).toEqual(DISCOVERY[plane.id])
    }, 120_000)
  }

  it('has a verdict for every module of the library in every plane, and no other', () => {
    expect(Object.keys(DISCOVERY)).toEqual(Object.keys(PLANES))
    for (const plane of Object.values(PLANES)) expect(Object.keys(DISCOVERY[plane.id]), plane.id).toEqual(library.map(m => m.id))
  })

  it('makes a module that uses a word the plane cannot read meaningless there, not failing: turns, in the disk', () => {
    expect(DISCOVERY.hyperbolic.turns).toEqual({ verdict: 'meaningless', unread: ['eq-turn'] })
    expect(DISCOVERY.hyperbolic['angles-in-a-circle']).toEqual({ verdict: 'meaningless', unread: ['eq-turn'] })
  })

  it('names the axioms that fail', () => {
    expect(DISCOVERY.hyperbolic['one-parallel'].failing).toEqual(['parallel a b e f: parallel a b c d, parallel c d e f'])
  })

  it('flags a module some of whose statements have no figure: limiting parallels, in the disk', () => {
    expect(DISCOVERY.hyperbolic['limiting-parallels']).toEqual({ verdict: 'holds', known: 'sampled', figures: '17/18' })
    expect(DISCOVERY.euclidean['cross-ratio']).toEqual({ verdict: 'holds', known: 'sampled' })
    expect(DISCOVERY.euclidean['right-angles']).toEqual({ verdict: 'holds', known: 'sampled' })
  })

  it('finds a module empty when none of its statements has a figure: right angles in the affine plane', () => {
    expect(DISCOVERY.affine['right-angles']).toEqual({ verdict: 'empty', known: 'no figure' })
  })

  it('has circles at right angles hold wherever the circle tools draw them', () => {
    for (const p of ['euclidean', 'hyperbolic', 'sphere', 'inversive']) expect(DISCOVERY[p]['circles-at-right-angles']).toEqual({ verdict: 'holds', known: 'sampled' })
  })
})

describe('the drawing checklist: how each plane draws each word of its theory', () => {
  const kb = new KnowledgeBase(allRules)
  const record = drawing as Record<string, PlaneChecklist>

  for (const plane of Object.values(PLANES)) {
    it(`is the record, in the ${plane.id} plane (regenerate with scripts/standing.ts --write)`, () => {
      expect(checklist(plane, kb, library, planeTheory(plane, kb)!)).toEqual(record[plane.id])
    }, 20_000)
  }

  it('has the affine plane place equal segments, angles, turns and ratios with its own tools, none left for the solver', () => {
    const { words } = record.affine
    expect([words['eq-length'], words.midpoint, words.parallelogram]).toEqual(['tools', 'tools', 'tools'])
    expect(Object.keys(words).filter(w => words[w] === 'solver')).toEqual([])
  })
})
