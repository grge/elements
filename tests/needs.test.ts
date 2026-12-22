/**
 * A module's `needs` line (decision register, questions 4 to 6): read by the parser, it limits what the
 * module's lemmas are proved from to the module and what its needs bring in (language/library.ts,
 * `scopeOf`), and is checked against what the module rests on (language/needs.ts). A module with no
 * `needs` line sees the whole book until the new library replaces today's (question 50, step 3).
 */
import { describe, it, expect } from 'vitest'
import { parseSource, parseNeeds, parseLemmas } from '../src/language/parser'
import { inScope, libraryModules, rulesOf, scopeOf } from '../src/language/library'
import { missingNeeds, needsProblems, unusedNeeds } from '../src/language/needs'
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { proofModules } from '../src/logic/modules'
import { modulesOf } from '../src/logic/saturate'
import { checkPage, KeptProofs, type PageMark } from '../src/standing/pageCheck'
import { allRules } from './library'

const files = (sources: Record<string, string>) => libraryModules(
  Object.fromEntries(Object.entries(sources).map(([id, s]) => [`${id}.geo`, s])), Object.keys(sources))

// base ← mid ← top; `short` says it needs base only, but its lemma rests on mid; `spare` needs base and
// uses nothing of it.
const book = files({
  base: '# Base\np a b: q a b\n',
  mid: '# Mid\nneeds base\nr a b: p a b\n',
  top: '# Top\nneeds mid\n? r a b: q a b\n',
  short: '# Short\nneeds base\n? r a b: q a b\n',
  spare: '# Spare\nneeds base\ns a: t a\n? s a: t a\n',
  old: '# Old\n? r a b: q a b\n',
})
const rules = rulesOf(book)
const lemmaOf = (id: string) => parseLemmas(book.find(m => m.id === id)!.source)[0]
const proveIn = (id: string) => {
  const m = book.find(f => f.id === id)!
  return checkLemma(lemmaOf(id), new KnowledgeBase(inScope(rules, scopeOf(m.needs, book, id)))).result
}
/** What a module rests on: its rules' uses, and its lemmas' reach as proved from the whole book. */
const required = (id: string) => {
  const kb = new KnowledgeBase(rules), analysis = modulesOf(kb)
  const out = new Set(analysis.uses.get(id) ?? [])
  for (const lemma of parseLemmas(book.find(m => m.id === id)!.source)) {
    const proof = checkLemma(lemma, kb, undefined, { explain: true }).proof
    if (proof) for (const m of proofModules(proof, analysis)) out.add(m)
  }
  out.delete(id)
  return out
}

describe('the needs line', () => {
  it('names the modules a module needs, on its first line', () => {
    expect(parseNeeds('# Mid\n#\nneeds base other\nr a b: p a b\n')).toEqual(['base', 'other'])
    expect(parseNeeds('# Old\nr a b: p a b\n')).toBeUndefined()
    expect(parseSource('needs base\n')[0]).toMatchObject({ kind: 'needs', modules: ['base'] })
  })

  it('comes first, once, and names something', () => {
    expect(() => parseSource('r a b: p a b\nneeds base\n')).toThrow(/comes first/)
    expect(() => parseSource('needs base\nneeds mid\n')).toThrow(/comes first/)
    expect(() => parseSource('needs\n')).toThrow(/names the modules/)
    // So no word may be called `needs`.
    expect(() => parseSource('needs a: b a\n')).toThrow()
  })
})

describe('a module\'s scope', () => {
  it('is the module and what its needs bring in, through theirs', () => {
    expect([...scopeOf(['mid'], book, 'top')!].sort()).toEqual(['base', 'mid', 'top'])
  })

  it('is the whole book for a module with no needs line, for now', () => {
    expect(scopeOf(undefined, book, 'old')).toBeUndefined()
    expect(inScope(rules, undefined)).toHaveLength(rules.length)
  })

  it('limits what a lemma is proved from', () => {
    expect(proveIn('top')).toBe('verified')
    expect(proveIn('short')).not.toBe('verified')
    expect(proveIn('old')).toBe('verified')
  })
})

describe('needs, checked against what a module rests on', () => {
  it('finds a need not declared', () => {
    const short = book.find(m => m.id === 'short')!
    expect(missingNeeds(short, book, required('short'))).toEqual(['mid'])
    expect(missingNeeds(book.find(m => m.id === 'top')!, book, required('top'))).toEqual([])
  })

  it('finds a need nothing uses', () => {
    expect(unusedNeeds(book.find(m => m.id === 'spare')!, book, required('spare'))).toEqual(['base'])
    expect(unusedNeeds(book.find(m => m.id === 'top')!, book, required('top'))).toEqual([])
  })

  it('finds needs naming no module, and needs that go round', () => {
    const round = files({ a: '# A\nneeds b\n', b: '# B\nneeds c\n', c: '# C\nneeds a ghost\n' })
    const problems = needsProblems(round)
    expect(problems.filter(p => p.kind === 'unknown')).toEqual([{ module: 'c', kind: 'unknown', modules: ['ghost'] }])
    expect(problems.filter(p => p.kind === 'cycle').map(p => p.modules.sort())).toEqual([['a', 'b', 'c']])
    expect(needsProblems(book)).toEqual([])
  })
})

describe('a page with a needs line', () => {
  const marks = (text: string) => {
    const out: PageMark[] = []
    checkPage({ text, rules: allRules }, new KeptProofs(), m => out.push(m))
    return out.map(m => m.type)
  }
  const lemma = '? eq-length o p o q: circle o a p, circle o a q\n'

  it('is checked from its scope', () => {
    expect(marks(lemma)).toEqual(['verified'])
    // Today's modules have no needs lines, so a page names each module it uses.
    expect(marks(`needs circles length\n${lemma}`)).toEqual(['verified'])
    expect(marks(`needs circles\n${lemma}`)).not.toEqual(['verified'])
  })
})
