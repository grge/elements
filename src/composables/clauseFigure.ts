/**
 * What a clause of a module draws, read on its own: the figure a module's page shows as it is scrolled
 * (useWorkspace.ts), and, for the first clause worth drawing, the module's figure in the contents.
 *
 *   a definition   its word, as the word's page draws it;
 *   a lemma        its hypotheses, its claim marked once it checks;
 *   an axiom       its conditions, its conclusion marked by the axiom itself.
 */
import { showRule } from '../logic/rules'
import type { GroundPredicate, KnowledgeBase } from '../logic/inference'
import type { Lemma, TopLevel } from '../language/parser'

const isDefinition = (item: TopLevel & { kind: 'rule' }, kb: KnowledgeBase): boolean => {
  const status = kb.definitions().get(item.rule.head.name)
  return status?.kind === 'definition' && showRule(status.clause) === showRule(item.rule)
}

/** The facts a clause draws; null for one with nothing to draw (no conditions, a symmetry, the exchange of equal points). */
export function clauseFacts(item: TopLevel, kb: KnowledgeBase): GroundPredicate[] | null {
  if (item.kind === 'lemma') {
    return item.lemma.hypotheses.length ? item.lemma.hypotheses.map(h => ({ name: h.name, args: [...h.args] })) : null
  }
  if (item.kind !== 'rule') return null
  const r = item.rule
  if (isDefinition(item, kb)) return [{ name: r.head.name, args: [...r.head.args] }]
  if (!r.body.length || r.body.some(b => b.name === 'eq-point') || r.body.every(b => b.name === r.head.name)) return null
  return r.body.map(b => ({ name: b.name, args: [...b.args] }))
}

/** An axiom as a lemma, its conclusion from its conditions, which marks the figure as a ✓ lemma would; null for any other clause. */
export function axiomClaim(item: TopLevel, kb: KnowledgeBase): Lemma | null {
  if (item.kind !== 'rule' || item.rule.head.name === 'false' || isDefinition(item, kb)) return null
  return { head: item.rule.head, hypotheses: item.rule.body }
}
