/**
 * Written proofs and their tags (decision register, question 33). A written proof is either a hint,
 * which the search leans on while the engine improves, or a proof for the reader, there to be read.
 * The tag is a structured comment on the line before the proof's first step:
 *
 *     # proof: hint
 *     # proof: for the reader
 *
 * The language and the engine ignore it, as any comment; only the tests read it, to flag a hint the
 * search no longer needs (tests/proofTags.test.ts). As the book is polished, hints may go, and the
 * tags with them.
 */

import type { Lemma } from './parser'

export type ProofTag = 'hint' | 'reader'

const TAGS: Record<string, ProofTag> = { 'hint': 'hint', 'for the reader': 'reader' }

/** The tag of a lemma's written proof in `source`, its file; undefined if it has none, or no proof. */
export function proofTag(source: string, lemma: Lemma): ProofTag | undefined {
  const first = lemma.steps?.[0]
  if (!first) return undefined
  const above = source.split('\n')[first.line - 2] ?? ''
  const m = above.match(/^\s*#\s*proof:\s*(.+?)\s*$/)
  return m ? TAGS[m[1]] : undefined
}
