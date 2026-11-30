/** The bundled book and the test fixtures, read from disk for the test suites. */

import { readdirSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { parseLemmas, parseRules } from '../src/language/parser'
import { bookPages, lemmasOf, rulesOf } from '../src/language/book'

const bookDir = resolve(__dirname, '../src/language/book')

/** The book's pages, in the order of its contents (language/book.ts), as the app loads them. */
export const pages = bookPages(Object.fromEntries(readdirSync(bookDir).filter(f => f.endsWith('.geo')).map(f => [f, readFileSync(resolve(bookDir, f), 'utf8')])))
export const pageFiles = pages.map(p => p.file)
export const pageSource = (file: string) => pages.find(p => p.file === file)!.source
/** The book's rules, each page a module (kb/modules.ts). */
export const bookRules = rulesOf(pages)
export const bookLemmas = lemmasOf(pages)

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
