/**
 * The library: every module, in the order of `library/contents.json` (docs/map.md, *The library and
 * its order*). A module is a `.geo` file: its rules are marked with it (logic/modules.ts), and its
 * lemmas and prose are what it says about them. The order is the one a reader meets the modules in;
 * the uses between modules must agree with it (tests/modules.test.ts). A module's title is its first
 * comment line.
 *
 * Modules in `library/extra/` (the stress test, *Beyond the book*) are outside the order: read like
 * any other, never part of a theory. Theories are not listed here: they are worked out from the planes
 * (standing/theory.ts).
 *
 * Callers read the files their own way (Vite's glob in the app, the file system in Node) and pass the
 * sources here by file name, so that there is one reading of the library.
 */
import contents from '../library/contents.json'
import { parseLemmas, parseNeeds, parseRules, type Lemma, type Rule } from './parser'
import { inModule } from '../logic/modules'

export interface ModuleFile {
  /** The file name without `.geo`: the module. */
  id: string
  file: string
  title: string
  source: string
  /** The modules it says it needs directly (its `needs` line), or undefined if it has none. */
  needs?: string[]
}

/** The library's order: every module, as a reader meets them. */
export const order: readonly string[] = contents.modules

const fileOf = (path: string, source: string): ModuleFile => {
  const file = path.split('/').pop()!
  const id = file.replace(/\.geo$/, '')
  const needs = parseNeeds(source)
  return { id, file, title: source.match(/^#\s*(.+)$/m)?.[1].trim() ?? id, source, ...(needs ? { needs } : {}) }
}

/** The library's modules, in order. Every `.geo` file must be in the order, and every module in the order must have a file. */
export function libraryModules(sources: Record<string, string>, list: readonly string[] = order): ModuleFile[] {
  const byId = new Map(Object.entries(sources).map(([path, source]) => { const m = fileOf(path, source); return [m.id, m] }))
  const unlisted = [...byId.keys()].filter(id => !list.includes(id))
  if (unlisted.length) throw new Error(`modules not in contents.json: ${unlisted.join(', ')}`)
  return list.map(id => {
    const m = byId.get(id)
    if (!m) throw new Error(`contents.json lists ${id}, which has no file`)
    return m
  })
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
 * its needs bring in, directly or through theirs. A module with no `needs` line sees the whole book,
 * until the new library, which declares them all, replaces today's (question 50, step 3): then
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
