/**
 * The library's lemmas, for code that must not pull in the workspace (the checking worker): every `?`
 * lemma of src/library, in its order. All are ✓ (the tests require it), so a written proof may cite
 * them (tools.md, option A): those above it (standing/pageCheck.ts).
 */
import type { Lemma } from './parser'
import { libraryModules, lemmasOf } from './library'

const sources = import.meta.glob('../library/*.geo', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export const libraryLemmas: Lemma[] = lemmasOf(libraryModules(sources))
