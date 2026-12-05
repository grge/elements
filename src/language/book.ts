/**
 * The book: its pages, in the order of `book/contents.json`. A page is a `.geo` file, and a module
 * (kb/modules.ts): its rules are marked with it. The contents are the book's list of modules and the
 * order a reader meets them in; the uses between modules must agree with it (tests/modules.test.ts).
 * A page's title is its first comment line.
 *
 * Callers read the files their own way (Vite's glob in the app, the file system in Node) and pass the
 * sources here by file name, so that there is one reading of the book.
 */
import contents from './book/contents.json'
import { parseLemmas, parseRules, type Lemma, type Rule } from './parser'
import { inModule } from '../kb/modules'

export interface BookPage {
  /** The file name without `.geo`: the page's module. */
  id: string
  file: string
  title: string
  source: string
}

/** The pages listed in the contents, in order. Every `.geo` file must be listed, and every listed page must exist. */
export function bookPages(sources: Record<string, string>, list: readonly string[] = contents.pages): BookPage[] {
  const byFile = new Map(Object.entries(sources).map(([path, source]) => [path.split('/').pop()!, source]))
  const unlisted = [...byFile.keys()].filter(f => !list.includes(f.replace(/\.geo$/, '')))
  if (unlisted.length) throw new Error(`book pages not in contents.json: ${unlisted.join(', ')}`)
  return list.map(id => {
    const file = `${id}.geo`, source = byFile.get(file)
    if (source === undefined) throw new Error(`contents.json lists ${id}, which has no file`)
    return { id, file, title: source.match(/^#\s*(.+)$/m)?.[1].trim() ?? id, source }
  })
}

/**
 * The books: each a list of the pages (modules) it includes. The Euclidean book is every page; the
 * others are listed in the contents' `books`. The neutral book is what holds without the parallel
 * postulate, shared with the hyperbolic plane (foundations.md, *Checking by module*). A listed module
 * that uses an unlisted one is an error (`unlistedUses`, kb/modules.ts), not dropped quietly.
 */
export const books: Record<string, readonly string[]> = { euclid: contents.pages, ...contents.books }

/** A book's pages, in the contents' order. */
export function pagesOf(pages: readonly BookPage[], book: string): BookPage[] {
  const list = books[book]
  if (!list) throw new Error(`no book ${book}`)
  const missing = list.filter(id => !pages.some(p => p.id === id))
  if (missing.length) throw new Error(`book ${book} lists ${missing.join(', ')}, which has no page`)
  return pages.filter(p => list.includes(p.id))
}

/** The book's rules, each marked with its page's module. */
export const rulesOf = (pages: readonly BookPage[]): Rule[] => pages.flatMap(p => inModule(parseRules(p.source), p.id))

/** The book's lemmas, in the book's order. */
export const lemmasOf = (pages: readonly BookPage[]): Lemma[] => pages.flatMap(p => parseLemmas(p.source))
