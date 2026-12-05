/** The library and the test fixtures, read from disk for the test suites. */

import { readdirSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { parseLemmas, parseRules } from '../src/language/parser'
import { extraModules, libraryModules, lemmasOf, rulesOf } from '../src/language/library'
import { SATISFACTION } from '../src/standing/theory'

const read = (dir: string) => Object.fromEntries(readdirSync(dir).filter(f => f.endsWith('.geo')).map(f => [f, readFileSync(resolve(dir, f), 'utf8')]))
const libraryDir = resolve(__dirname, '../src/library')

/** The library's modules, in its order (language/library.ts), as the app loads them. */
export const library = libraryModules(read(libraryDir))
/** The modules outside the order (`library/extra/`: the stress test). */
export const extra = extraModules(read(resolve(libraryDir, 'extra')))
export const moduleFiles = library.map(m => m.file)
export const moduleSource = (file: string) => library.find(m => m.file === file)!.source
/** Every rule of the library, each marked with its module (logic/modules.ts): every plane's modules together. */
export const allRules = rulesOf(library)
/**
 * The Euclidean plane's theory: the rules of the modules that hold there, which is every module but the
 * hyperbolic plane's. What Euclid's lemmas are checked with. Read from the satisfaction written
 * (library/satisfaction.json) without working out the modules' uses, which every test file would pay
 * for: a module the Euclidean column does not list has no axioms (its definitions read Euclid's words),
 * or is new and not yet sampled, when `scripts/standing.ts --write` is run twice.
 */
export const euclidean = library.map(m => m.id).filter(m => (SATISFACTION.euclidean?.[m] ?? 'holds') === 'holds')
export const libraryRules = allRules.filter(r => !r.module || euclidean.includes(r.module))
export const libraryLemmas = lemmasOf(library)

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
