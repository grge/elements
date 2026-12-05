/** The library and the test fixtures, read from disk for the test suites. */

import { readdirSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { parseLemmas, parseRules } from '../src/language/parser'
import { extraModules, libraryModules, lemmasOf, rulesOf } from '../src/language/library'

const read = (dir: string) => Object.fromEntries(readdirSync(dir).filter(f => f.endsWith('.geo')).map(f => [f, readFileSync(resolve(dir, f), 'utf8')]))
const libraryDir = resolve(__dirname, '../src/library')

/** The library's modules, in its order (language/library.ts), as the app loads them. */
export const library = libraryModules(read(libraryDir))
/** The modules outside the order (`library/extra/`: the stress test). */
export const extra = extraModules(read(resolve(libraryDir, 'extra')))
export const moduleFiles = library.map(m => m.file)
export const moduleSource = (file: string) => library.find(m => m.file === file)!.source
/** The library's rules, each marked with its module (logic/modules.ts). */
export const libraryRules = rulesOf(library)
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
