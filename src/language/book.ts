/**
 * The book as the app has it: the library's modules and chapters, bundled as text and read when the app
 * starts (decision register, question 3), in the order worked out from them (library.ts, `bookOf`).
 */
import { bookOf } from './library'

const moduleSources = import.meta.glob('../library/*.geo', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const chapterSources = import.meta.glob('../library/chapters/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export const book = bookOf(moduleSources, chapterSources)
/** The book's modules, in order. */
export const order: readonly string[] = book.order
