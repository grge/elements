/**
 * The library: every module, in the order of `library/contents.json` (docs/map.md, *The library and
 * its order*). A module is a `.geo` file: its rules are marked with it (logic/modules.ts), and its
 * lemmas and prose are what it says about them. The order is the one a reader meets the modules in;
 * the uses between modules must agree with it (tests/modules.test.ts). A module's title is its first
 * comment line.
 *
 * Modules in `library/extra/` (the stress test, *Beyond the book*) are outside the order: read like
 * any other, never part of a theory.
 *
 * Callers read the files their own way (Vite's glob in the app, the file system in Node) and pass the
 * sources here by file name, so that there is one reading of the library.
 */
import contents from '../library/contents.json'
import { parseLemmas, parseRules, type Lemma, type Rule } from './parser'
import { inModule } from '../logic/modules'

export interface ModuleFile {
  /** The file name without `.geo`: the module. */
  id: string
  file: string
  title: string
  source: string
}

/** The library's order: every module, as a reader meets them. */
export const order: readonly string[] = contents.modules

const fileOf = (path: string, source: string): ModuleFile => {
  const file = path.split('/').pop()!
  const id = file.replace(/\.geo$/, '')
  return { id, file, title: source.match(/^#\s*(.+)$/m)?.[1].trim() ?? id, source }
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

/**
 * Named theories, each a list of modules closed under uses. Only the neutral theory, for now: a stand-in
 * for the theory common to the Euclidean and hyperbolic planes, which phase 2 works out from the planes
 * and tests equal to this list (docs/map.md; roadmap.md, *Next*). A listed module that uses an unlisted
 * one is an error (`unlistedUses`, logic/modules.ts), not dropped quietly.
 */
export const theories: Record<string, readonly string[]> = contents.theories

/** A named theory's modules, in the library's order. */
export function theoryModules(modules: readonly ModuleFile[], theory: string): ModuleFile[] {
  const list = theories[theory]
  if (!list) throw new Error(`no theory ${theory}`)
  const missing = list.filter(id => !modules.some(m => m.id === id))
  if (missing.length) throw new Error(`theory ${theory} lists ${missing.join(', ')}, which has no file`)
  return modules.filter(m => list.includes(m.id))
}

/** The modules' rules, each marked with its module. */
export const rulesOf = (modules: readonly ModuleFile[]): Rule[] => modules.flatMap(m => inModule(parseRules(m.source), m.id))

/** The modules' lemmas, in order. */
export const lemmasOf = (modules: readonly ModuleFile[]): Lemma[] => modules.flatMap(m => parseLemmas(m.source))
