/**
 * A library statement's standing in a plane, as its page marks it (decision register, question 42):
 *
 *   verified      ✓  a lemma the plane's theory proves: by the proof on record, which rests only on
 *                    modules it has (library/reach.json), or by another (library/proved.json); or, in a
 *                    finite plane, true on every figure there is (`every`);
 *   unproven      ?  true on every figure tried (`samples`), or with no figure to try (none);
 *   false         ✗  a figure shows it failing, given in `coords`;
 *   meaningless      it uses a word the plane does not read: no mark.
 *
 * An axiom is assumed, not proved, so it has a mark only where it fails. A definition says nothing that
 * could fail, so it has none.
 *
 * A ✓ and an axiom's ✗ are on record, so they are known at once (`recorded`). For the rest figures are
 * tried (`tried`), which takes a moment: the page asks a worker (workers/standingWorker.ts).
 */
import type { TopLevel } from '../language/parser'
import type { KnowledgeBase } from '../logic/inference'
import { showRule } from '../logic/rules'
import type { Plane, Point } from '../planes/plane'
import { unreadIn } from './discovery'
import { numericEvidence, uniquenessMerged } from './evidence'
import { satisfies } from './satisfaction'
import { DISCOVERY, PROVED, REACH, lemmaKey, within } from './theory'

export interface Standing {
  type: 'verified' | 'unproven' | 'false' | 'meaningless'
  /** For a `✓`, that every figure was tried, not that it was proved. */
  every?: boolean
  /** For a `?`, the figures it held on: none, if it has no figure. */
  samples?: number
  /** For a `✗`, what fails (`eq-length a b c d`), and the figure it fails on. */
  failing?: string
  coords?: Map<string, Point>
}

/** A statement of the library: a rule or a lemma, and the module it is written in. */
export interface Statement {
  item: TopLevel & { kind: 'rule' | 'lemma' }
  module: string
  /** What it is: only an axiom or a lemma can fail. */
  kind: 'definition' | 'axiom' | 'lemma'
}

/** A statement by its text. */
export const statementKey = (item: Statement['item']): string => item.kind === 'lemma' ? `? ${lemmaKey(item.lemma)}` : showRule(item.rule)

/** What the record says of a statement in a plane; `ask` when figures must be tried; null for no mark. */
export function recorded(s: Statement, plane: Plane, theory: ReadonlySet<string> | null): Standing | 'ask' | null {
  if (s.kind === 'definition') return null
  if (s.item.kind === 'lemma') {
    const key = lemmaKey(s.item.lemma), reach = REACH[key]
    return (reach && within(reach, theory)) || PROVED[plane.id]?.includes(key) ? { type: 'verified' } : 'ask'
  }
  return DISCOVERY[plane.id]?.[s.module]?.failing?.includes(showRule(s.item.rule)) ? { type: 'false' } : null
}

/** The words a statement uses. */
const wordsOf = (item: Statement['item']) =>
  (item.kind === 'lemma' ? [item.lemma.head, ...item.lemma.hypotheses] : [item.rule.head, ...item.rule.body]).map(p => p.name)

/** A statement's standing by figures drawn in the plane. */
export function tried(item: Statement['item'], kb: KnowledgeBase, plane: Plane): Standing {
  if (unreadIn(wordsOf(item), kb, plane).length) return { type: 'meaningless' }
  const held = ({ every, samples }: { every?: boolean; samples: number }): Standing => every && samples ? { type: 'verified', every } : { type: 'unproven', samples }
  if (item.kind === 'rule') {
    const v = satisfies(item.rule, kb, plane)
    return v.kind === 'fails' ? { type: 'false', failing: v.failing, coords: v.coords } : held(v.kind === 'holds' ? v : { samples: 0 })
  }
  // A lemma that claims `false`, or that two named points are one, says that its hypotheses have no
  // figure with its points apart; a figure of them is where it fails (satisfaction.ts reads an axiom so).
  const { head, hypotheses } = item.lemma
  if (head.name === 'false' || uniquenessMerged(item.lemma)) {
    const v = satisfies({ head, body: hypotheses }, kb, plane, undefined, { apart: true })
    return v.kind === 'fails' ? { type: 'false', failing: v.failing, coords: v.coords } : held(v.kind === 'holds' ? v : { samples: 0 })
  }
  const ev = numericEvidence({ head, hypotheses }, kb, undefined, plane)
  return ev.kind === 'fails' ? { type: 'false', failing: ev.failing, coords: ev.coords } : held(ev.kind === 'holds' ? ev : { samples: 0 })
}
