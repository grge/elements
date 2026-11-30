/**
 * The theory-modules spike (foundations.md, *Theory modules: a first split*): the book's rules given to
 * theory modules at about Hilbert's grain, without moving a line of the book. Each rule that is not a
 * definition goes to the highest theory whose word it mentions; definitions stay with their chapter,
 * which becomes a file of constructions and pages; the equality's own rules belong to no module.
 *
 *   incidence   collinear distinct triangle
 *   order       between same-side opposite         (along a line, and a line's two sides: Hilbert II)
 *   length      eq-lines                           (Hilbert III 1-3)
 *   angle       eq-angle supp, and the triangle criteria (Hilbert III 4-5)
 *   direction   parallel, and I.27                 (neutral: true in the hyperbolic plane)
 *   parallels   Playfair (I.30) and I.29           (Euclid's postulate: extends parallel)
 *   turns       eq-turn
 *   area        eq-area
 *   quadrance   quad-sum
 *   circle      cyclic
 *   ratio       eq-ratio
 *
 * `variant` 'deferred' keeps Playfair in direction, so that parallels owns nothing and extends nothing:
 * a module of crossings only, as Pasch's pieces would be, that goal-first strata always defer.
 */
import type { Rule } from '../../src/language/parser'

const RANK: [string, string[]][] = [
  ['incidence', ['collinear', 'distinct', 'triangle']],
  ['order', ['between', 'same-side', 'opposite']],
  ['length', ['eq-lines']],
  ['angle', ['eq-angle', 'supp']],
  ['direction', ['parallel']],
  ['turns', ['eq-turn']],
  ['area', ['eq-area']],
  ['quadrance', ['quad-sum']],
  ['circle', ['cyclic']],
  ['ratio', ['eq-ratio']],
]
const rankOf = new Map(RANK.flatMap(([m, ws], i) => ws.map(w => [w, { m, i }] as const)))

/** Playfair as the transitivity of parallel. */
const isPlayfair = (r: Rule) => r.head.name === 'parallel' && r.body.length === 2 && r.body.every(b => b.name === 'parallel')
/** I.29: parallels make equal alternate angles. */
const isI29 = (r: Rule) => r.head.name === 'eq-angle' && r.body.some(b => b.name === 'parallel')

export type Variant = 'extension' | 'deferred'

export function theoryModule(r: Rule, chapter: string, defined: ReadonlySet<string>, equality: string, variant: Variant = 'extension'): string | undefined {
  if (defined.has(r.head.name) && r.head.name !== 'false') return chapter
  const words = [r.head.name, ...r.body.map(b => b.name)]
  if (words.every(w => w === equality)) return undefined
  if (isI29(r) || (variant === 'extension' && isPlayfair(r))) return 'parallels'
  let best: { m: string; i: number } | undefined
  for (const w of words) {
    const k = rankOf.get(w)
    if (k && (!best || k.i > best.i)) best = k
  }
  if (!best) throw new Error(`no theory for ${r.head.name}`)
  return best.m
}

export function inTheoryModules(rules: readonly Rule[], defined: ReadonlySet<string>, equality: string, variant: Variant = 'extension'): Rule[] {
  return rules.map(r => ({ ...r, module: theoryModule(r, r.module!, defined, equality, variant) }))
}

/** The book's rules in theory modules, as `--theory` and `--theory=deferred` give them to the scripts. */
export async function theoryRules(rules: readonly Rule[], variant: Variant): Promise<Rule[]> {
  const { KnowledgeBase } = await import('../../src/kb/inference')
  const kb = new KnowledgeBase([...rules])
  const defined = new Set([...kb.definitions()].filter(([, s]) => s.kind === 'definition').map(([n]) => n))
  return inTheoryModules(rules, defined, 'eq-point', variant)
}

/** `--theory` or `--theory=deferred` among a script's arguments, if given. */
export function theoryFlag(args: readonly string[]): Variant | undefined {
  const a = args.find(x => x === '--theory' || x.startsWith('--theory='))
  return a ? (a === '--theory=deferred' ? 'deferred' : 'extension') : undefined
}
