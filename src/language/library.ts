/**
 * The library: every module, and its chapters (docs/map.md, *The library and its order*). A module is a
 * `.geo` file: its rules are marked with it (logic/modules.ts), and its lemmas and prose are what it
 * says about them. Its title is its first comment line, and its `needs` line says what it rests on.
 * A chapter is a text file naming its modules (chapters.ts). The order a reader meets them in is worked
 * out from the needs (decision register, question 9), never written.
 *
 * Modules in `library/extra/` are outside the order: read like any other, never part of a theory.
 * None now: the stress test (*Beyond the book*) was written in the old library's words, and left with
 * it (scripts/stress.ts). Theories are not listed here: they are worked out from the planes
 * (standing/theory.ts).
 *
 * Callers read the files their own way (Vite's glob in the app, book.ts; the file system in Node) and
 * pass the sources here by file name, so that there is one reading of the library.
 */
import { parseLemmas, parseNeeds, parseRules, type Lemma, type Rule } from './parser'
import { inModule } from '../logic/modules'
import { bookOrder, chapterProblems, chaptersOf, type OrderedChapter } from './chapters'

export interface ModuleFile {
  /** The file name without `.geo`: the module. */
  id: string
  file: string
  title: string
  source: string
  /** The modules it says it needs directly (its `needs` line), or undefined if it has none. */
  needs?: string[]
}

const fileOf = (path: string, source: string): ModuleFile => {
  const file = path.split('/').pop()!
  const id = file.replace(/\.geo$/, '')
  const needs = parseNeeds(source)
  return { id, file, title: source.match(/^#\s*(.+)$/m)?.[1].trim() ?? id, source, ...(needs ? { needs } : {}) }
}

/** Modules in a given order. Every `.geo` file must be in the list, and every module in the list must have a file. */
export function libraryModules(sources: Record<string, string>, list: readonly string[]): ModuleFile[] {
  const byId = new Map(Object.entries(sources).map(([path, source]) => { const m = fileOf(path, source); return [m.id, m] }))
  const unlisted = [...byId.keys()].filter(id => !list.includes(id))
  if (unlisted.length) throw new Error(`modules not in the order: ${unlisted.join(', ')}`)
  return list.map(id => {
    const m = byId.get(id)
    if (!m) throw new Error(`the order lists ${id}, which has no file`)
    return m
  })
}

export interface Book {
  /** Every module, in the book's order. */
  modules: ModuleFile[]
  /** The chapters, in order, each with its modules in order. */
  chapters: OrderedChapter[]
  /** The modules' ids, in order. */
  order: string[]
}

/**
 * The book from its files: the modules (`.geo`, by path) and the chapters (`.md`, by path), in the
 * order worked out from the needs (chapters.ts, `bookOrder`). Chapters that disagree with the modules
 * (a module in none, or in two; chapters that go round) are an error.
 */
export function bookOf(moduleSources: Record<string, string>, chapterSources: Record<string, string>): Book {
  const files = Object.entries(moduleSources).map(([path, source]) => fileOf(path, source))
  const chapters = chaptersOf(chapterSources)
  const problems = chapterProblems(chapters, files)
  if (problems.length) throw new Error(`the book's chapters: ${problems.join('; ')}`)
  const ordered = bookOrder(chapters, files)
  const order = ordered.flatMap(c => c.modules)
  return { modules: libraryModules(moduleSources, order), chapters: ordered, order }
}

/** The modules in `extra/`, outside the order, by file name. */
export const extraModules = (sources: Record<string, string>): ModuleFile[] =>
  Object.entries(sources).sort(([a], [b]) => a.localeCompare(b)).map(([path, source]) => fileOf(path, source))

/** The modules' rules, each marked with its module. */
export const rulesOf = (modules: readonly ModuleFile[]): Rule[] => modules.flatMap(m => inModule(parseRules(m.source), m.id))

/** The modules' lemmas, in order. */
export const lemmasOf = (modules: readonly ModuleFile[]): Lemma[] => modules.flatMap(m => parseLemmas(m.source))

/**
 * What a lemma of a module may use (decision register, question 5): its own module, and every module
 * its needs bring in, directly or through theirs. A library module with no `needs` line needs nothing
 * (pass `m.needs ?? []`). `undefined` needs, a reader's page without a needs line, see the whole book:
 * `undefined` is returned, meaning no limit.
 */
export function scopeOf(needs: readonly string[] | undefined, modules: readonly ModuleFile[], own?: string): Set<string> | undefined {
  if (!needs) return undefined
  const byId = new Map(modules.map(m => [m.id, m]))
  const scope = new Set<string>()
  const visit = (id: string) => {
    if (scope.has(id)) return
    scope.add(id)
    for (const n of byId.get(id)?.needs ?? []) visit(n)
  }
  for (const n of needs) visit(n)
  if (own) scope.add(own)
  return scope
}

/** The rules a scope allows: those of its modules, and those of no module (logic, and a reader's own). */
export const inScope = <R extends { module?: string }>(rules: readonly R[], scope: ReadonlySet<string> | undefined): R[] =>
  scope ? rules.filter(r => !r.module || scope.has(r.module)) : [...rules]
