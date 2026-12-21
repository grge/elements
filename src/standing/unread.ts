/**
 * Words taken as given that no plane can read (decision register, question 22). A word is a definition
 * when exactly one rule concludes it; every other word is taken as given, and planes read only those,
 * never definitions. So a word taken as given that no plane reads cannot be placed in any plane, nor
 * can the modules that use it.
 *
 * Nothing in the language marks a definition, so this is how a slip shows: a definition given a second
 * rule becomes a word taken as given, which no plane reads, and is listed here. A new rule for a word
 * the planes already read is a new axiom about it, and is not. A new word with axioms of its own is
 * listed too, rightly: its module has no plane until one reads the word.
 */

import type { KnowledgeBase } from '../logic/inference'
import { WORDS, meaningOf } from '../figure/words'
import type { Plane } from '../planes/plane'
import { PLANES } from '../planes'

/** Words of logic: no plane reads them, and none has to. */
const LOGIC = new Set(['false', '__object__'])

/** Does some plane read the word? */
export function someoneReads(word: string, planes: readonly Plane[] = Object.values(PLANES)): boolean {
  const w = WORDS.get(word)
  return !!w && planes.some(p => !!meaningOf(w, p.measures))
}

/** The words of `kb` taken as given that no plane reads, in the order they first appear. */
export function unreadWords(kb: KnowledgeBase, planes: readonly Plane[] = Object.values(PLANES)): string[] {
  const defined = kb.definitions()
  const words = new Set(kb.allRules().flatMap(r => [r.head, ...r.body].map(a => a.name)))
  return [...words].filter(w => !LOGIC.has(w) && defined.get(w)?.kind !== 'definition' && !someoneReads(w, planes))
}
