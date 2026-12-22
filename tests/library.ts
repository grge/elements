/** The library and the test fixtures, read from disk for the test suites. */

import { existsSync, readdirSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { parseLemmas, parseRules, type Lemma } from '../src/language/parser'
import { KnowledgeBase } from '../src/logic/inference'
import { firstPlane } from '../src/standing/drawability'
import type { Plane } from '../src/planes/plane'
import { bookOf, extraModules, inScope, lemmasOf, rulesOf, scopeOf } from '../src/language/library'
import { DISCOVERY } from '../src/standing/theory'

const read = (dir: string, ext = '.geo') => existsSync(dir) ? Object.fromEntries(readdirSync(dir).filter(f => f.endsWith(ext)).map(f => [f, readFileSync(resolve(dir, f), 'utf8')])) : {}
const libraryDir = resolve(__dirname, '../src/library')

/** The book: the library's modules and chapters, in the order worked out from them (language/library.ts), as the app loads them. */
export const book = bookOf(read(libraryDir), read(resolve(libraryDir, 'chapters'), '.md'))
/** The library's modules, in the book's order. */
export const library = book.modules
/** The modules outside the order (`library/extra/`, none now: the stress test left with the old library). */
export const extra = extraModules(read(resolve(libraryDir, 'extra')))
export const moduleFiles = library.map(m => m.file)
export const moduleSource = (file: string) => library.find(m => m.file === file)!.source
/** Every rule of the library, each marked with its module (logic/modules.ts): every plane's modules together. */
export const allRules = rulesOf(library)
/**
 * The Euclidean book: the rules of the modules that hold in the Euclidean plane, or say nothing a
 * figure there contradicts (empty: none of their statements has a figure yet, right angles waiting for
 * the planner); not the other planes' (the hyperbolic, the sphere, the finite planes). What tests that
 * want Euclid's whole book check with. Read from the discovery written (library/discovery.json) without
 * working out the modules' uses, which every test file would pay for: a module the Euclidean column
 * does not list is new and not yet discovered, until `scripts/standing.ts --write` is run twice.
 */
export const euclidean = library.map(m => m.id).filter(m => ['holds', 'empty'].includes(DISCOVERY.euclidean?.[m]?.verdict ?? 'holds'))
export const libraryRules = allRules.filter(r => !r.module || euclidean.includes(r.module))
export const libraryLemmas = lemmasOf(library)

/**
 * A book lemma as the page checks it (decision register, question 5): its module, the scope its needs
 * bring in, a knowledge base of every module's rules within that scope, the lemmas before it in scope
 * it may cite, and the first plane whose theory holds its module (standing/drawability.ts).
 */
export interface BookLemma { lemma: Lemma; module: string; scope: Set<string>; kb: KnowledgeBase; citable: Lemma[] }

const kbs = new Map<string, KnowledgeBase>()
export const scopedKb = (module: string): KnowledgeBase => {
  if (!kbs.has(module)) {
    const m = library.find(f => f.id === module)!
    kbs.set(module, new KnowledgeBase(inScope(allRules, scopeOf(m.needs ?? [], library, m.id)!)))
  }
  return kbs.get(module)!
}
/** The first plane each book module is drawn in: the first whose theory holds it (none: a finite plane, the sphere). */
let planes: Map<string, Plane | undefined> | undefined
export const firstPlaneOf = (module: string): Plane | undefined => {
  if (!planes) { const everything = new KnowledgeBase(allRules); planes = new Map(library.map(m => [m.id, firstPlane(m.id, everything)])) }
  return planes.get(module)
}

export const bookLemmas: BookLemma[] = (() => {
  const out: BookLemma[] = []
  let i = 0
  for (const m of library) {
    const scope = scopeOf(m.needs ?? [], library, m.id)!
    for (const _ of parseLemmas(m.source)) {
      const lemma = libraryLemmas[i++]
      const lazy = { lemma, module: m.id, scope, citable: out.filter(x => scope.has(x.module)).map(x => x.lemma) } as BookLemma
      Object.defineProperty(lazy, 'kb', { get: () => scopedKb(m.id), enumerable: true })
      out.push(lazy)
    }
  }
  if (i !== libraryLemmas.length) throw new Error('the book\'s lemmas and its modules\' disagree')
  return out
})()

const fixture = (name: string) => readFileSync(resolve(__dirname, 'fixtures', name), 'utf8')
/**
 * Book lemmas that run past the budget of work with the whole book's rules, left out of the suites
 * that check them until it is fixed, not hidden by checking with fewer rules. None since November
 * 2026: the windmill's two came back when `inside` was read as a definition again.
 */
export const overBudget = new Set<string>([])

export const regressionLemmas = parseLemmas(fixture('regression.geo'))
/** Euclid I.2 and I.3, kept as test constructions. */
export const fixtureRules = parseRules(fixture('constructions.geo'))
