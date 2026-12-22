/**
 * The library's lemmas, for code that must not pull in the workspace (the checking worker): every `?`
 * lemma of src/library, in its order. All are ✓ (the tests require it), so a written proof may cite
 * them (tools.md, option A): those above it (standing/pageCheck.ts).
 */
import { parseLemmas, type Lemma } from './parser'
import { libraryModules, type ModuleFile } from './library'

const sources = import.meta.glob('../library/*.geo', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

/** The library's modules, with their needs (a page's scope follows them: library.ts, `scopeOf`). */
export const libraryModuleFiles: ModuleFile[] = libraryModules(sources)

const placed = libraryModuleFiles.flatMap(m => parseLemmas(m.source).map(lemma => ({ lemma, module: m.id })))
export const libraryLemmas: Lemma[] = placed.map(p => p.lemma)
/** The module of each of `libraryLemmas`, by place. */
export const libraryLemmaModules: string[] = placed.map(p => p.module)
