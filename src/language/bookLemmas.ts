/**
 * The book's lemmas, for code that must not pull in the workspace (the checking worker): every `?`
 * lemma of src/language/book, in the order of its contents. All are ✓ (the tests require it), so a written proof
 * may cite them (tools.md, option A): those above it (geometry/pageCheck.ts).
 */
import type { Lemma } from './parser'
import { bookPages, lemmasOf } from './book'

const sources = import.meta.glob('./book/*.geo', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export const bookLemmas: Lemma[] = lemmasOf(bookPages(sources))
