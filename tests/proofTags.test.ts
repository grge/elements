/**
 * Written proofs and their tags (src/language/proofTags.ts; decision register, question 33). Every
 * written proof is tagged; each is tried without its steps, with the whole book as its page checks it:
 * a hint must still be needed, and a proof for the reader must not be. A failure here means a tag to
 * change, not a lemma to fix: the search has improved past a hint, or now leans on a proof written
 * for the reader.
 */

import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { parseLemmas } from '../src/language/parser'
import { rulesOf } from '../src/language/library'
import { proofTag } from '../src/language/proofTags'
import { library, extra, libraryRules, scopedKb } from './library'

// A book lemma is proved from its module's scope (decision register, question 5); the stress test's,
// with the whole book.
const withExtra = new KnowledgeBase([...libraryRules, ...rulesOf(extra)])

describe('written proofs, tagged as hints or for the reader', () => {
  for (const [modules, kbOf] of [[library, scopedKb], [extra, () => withExtra]] as const) {
    for (const m of modules) {
      const kb = (kbOf as (id: string) => KnowledgeBase)(m.id)
      for (const l of parseLemmas(m.source).filter(l => l.steps?.length)) {
        const name = `${m.id}: ${l.head.name} ${l.head.args.join(' ')}: ${l.hypotheses.map(h => h.name).join(', ')}`
        it(name, () => {
          const tag = proofTag(m.source, l)
          expect(tag, 'untagged: "# proof: hint" or "# proof: for the reader" on the line before its first step').toBeDefined()
          const alone = checkLemma({ head: l.head, hypotheses: l.hypotheses }, kb, undefined, { distinctNames: true }).result
          if (tag === 'hint') expect(alone, 'a hint the search no longer needs').not.toBe('verified')
          else expect(alone, 'for the reader, but the search needs it: a hint').toBe('verified')
        }, 60_000)
      }
    }
  }
})

describe('reading a tag', () => {
  const source = '? p a:\n    q a\n    # proof: for the reader\n    ? r a\n\n? p b:\n    q b\n    ? r b\n'
  const [tagged, untagged] = parseLemmas(source)
  it('takes it from the line before the first step', () => expect(proofTag(source, tagged)).toBe('reader'))
  it('finds none where there is none', () => expect(proofTag(source, untagged)).toBeUndefined())
})
