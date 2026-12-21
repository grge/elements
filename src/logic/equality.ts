/**
 * Equals for equals: if two names are one point, whatever is true of one is true of the other
 * (decision register, question 24). It is logic, so no module has to say it: the knowledge base
 * supplies it, in every place of every word that is not a definition. A definition needs none, since it
 * unfolds into words that have it.
 *
 * It is supplied only where the rules have an equality to substitute (`eq-point`), and never twice: a
 * rule a module already states, under any names and in either order, is not added again. The rules it
 * adds belong to no module, so they hold in every theory, and are not sampled as axioms of a plane.
 */

import type { Rule } from '../language/parser'
import { analyseDefinitions } from './definitions'

export const EQUALITY = 'eq-point'

/** Does `r` say: `word` at place `i` may be replaced by an equal point? */
function substitutes(r: Rule, word: string, i: number): boolean {
  if (r.head.name !== word || r.body.length !== 2) return false
  const same = r.body.find(b => b.name === word && b.args.length === r.head.args.length)
  const eq = r.body.find(b => b.name === EQUALITY && b.args.length === 2)
  if (!same || !eq || same === eq) return false
  const x = r.head.args[i], y = same.args[i]
  if (x === y || !((eq.args[0] === x && eq.args[1] === y) || (eq.args[0] === y && eq.args[1] === x))) return false
  return r.head.args.every((a, j) => j === i || a === same.args[j])
}

/** The rules equals for equals adds to `rules`: none if they have no equality. */
export function equalityRules(rules: readonly Rule[]): Rule[] {
  if (!rules.some(r => [r.head, ...r.body].some(a => a.name === EQUALITY))) return []
  const defined = new Set([...analyseDefinitions(rules)].filter(([, s]) => s.kind === 'definition').map(([w]) => w))
  const arity = new Map<string, number>()
  for (const r of rules) for (const a of [r.head, ...r.body]) if (!arity.has(a.name)) arity.set(a.name, a.args.length)
  const out: Rule[] = []
  for (const [word, n] of arity) {
    if (word === 'false' || word === EQUALITY || defined.has(word)) continue
    const stated = rules.filter(r => r.head.name === word)
    const v = Array.from({ length: n }, (_, i) => `a${i}`)
    for (let i = 0; i < n; i++) {
      if (stated.some(r => substitutes(r, word, i))) continue
      out.push({ head: { name: word, args: v.map((a, j) => j === i ? 'x' : a) }, body: [{ name: word, args: v }, { name: EQUALITY, args: ['x', v[i]] }] })
    }
  }
  return out
}
