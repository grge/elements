/**
 * Checking by module (foundations.md, *Checking by module*): a named theory's lemmas, checked with that
 * theory's rules alone. A theory is a list of modules (language/library.ts, `theories`). Replaced in
 * phase 1.5 by scripts/standing.ts, which reports every lemma's standing in each plane (docs/map.md).
 *
 *   npx vite-node scripts/theories.ts [theory]          default: neutral
 *
 * Every lemma of the library that the theory can state (all its words are owned by the theory's
 * modules) is checked as its page checks it, with distinct names where the plain search falls short:
 * - in the theory's own modules, each should be ✓;
 * - in other modules, a ✓ says the lemma holds without what the theory leaves out (for the neutral
 *   theory, without the parallel postulate and the Euclidean theories); a lemma ✓ with the whole
 *   library but not here needs them.
 * Construction modules the theory leaves out (definitions only) are read with it, wherever they use
 * only the theory's modules and such modules: definitions assert nothing, so a parallelogram can be
 * said in the neutral theory and I.34 checked there. Written proofs are checked by search too, their
 * steps set aside. Modules left out that use only the theory's are listed as candidates.
 */
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { modulesOf, prepare } from '../src/logic/saturate'
import { unlistedUses } from '../src/logic/modules'
import { parseLemmas, type Lemma } from '../src/language/parser'
import { theoryModules, rulesOf } from '../src/language/library'
import { libraryRules as all, library as pages } from '../tests/library'

const theory = process.argv[2] ?? 'neutral'
const own = theoryModules(pages, theory)
const list = own.map(p => p.id)
const a = modulesOf(new KnowledgeBase(all))
const problems = unlistedUses(a, list)
if (problems.length) {
  for (const p of problems) console.log(`${p.module} uses ${p.missing.join(', ')}, which ${theory} leaves out`)
  process.exit(1)
}
const defined = prepare(new KnowledgeBase(all)).defined
const listed = new Set(list)
// Construction pages it can read: definitions only, using only what it has.
for (let grew = true; grew;) {
  grew = false
  for (const p of pages) {
    if (listed.has(p.id)) continue
    const rules = all.filter(r => r.module === p.id)
    if (rules.every(r => defined.has(r.head.name)) && [...a.uses.get(p.id) ?? []].every(u => listed.has(u))) {
      listed.add(p.id); grew = true
    }
  }
}
const read = pages.filter(p => listed.has(p.id) && !list.includes(p.id))
const kb = new KnowledgeBase(rulesOf([...own, ...read])), full = new KnowledgeBase(all)
prepare(kb)
const sayable = (l: Lemma) => [l.head, ...l.hypotheses].every(x => { const o = a.owner.get(x.name); return !o || listed.has(o) })
const proves = (l: Lemma, k: KnowledgeBase) => {
  const plain = { ...l, steps: undefined }
  return checkLemma(plain, k, undefined, { distinctNames: true }).result === 'verified'
}
const show = (l: Lemma) => `${l.head.name} ${l.head.args.join(' ')}: ${l.hypotheses.map(h => `${h.name} ${h.args.join(' ')}`).join(', ')}`

console.log(`theory ${theory}: ${list.join(', ')}`)
console.log(`with the definitions of: ${read.map(p => p.id).join(', ') || 'none'}`)
const candidates = pages.filter(p => !listed.has(p.id) && [...a.uses.get(p.id) ?? []].every(u => listed.has(u)))
console.log(`pages it could include (their modules use only its own): ${candidates.map(p => p.id).join(', ') || 'none'}\n`)

let ownChecked = 0, ownProved = 0, holds = 0, needs = 0, neither = 0
const t = performance.now()
for (const page of pages) {
  const lemmas = parseLemmas(page.source).filter(sayable)
  if (!lemmas.length) continue
  const mine = list.includes(page.id)
  const lines: string[] = []
  let p = 0
  for (const l of lemmas) {
    const ok = proves(l, kb)
    if (ok) p++
    if (mine) { ownChecked++; if (ok) ownProved++; else lines.push(`    ✗ ${show(l)}`) }
    else if (ok) { holds++; lines.push(`    ✓ ${show(l)}`) }
    else if (proves(l, full)) { needs++; lines.push(`    needs more: ${show(l)}`) }
    else { neither++; lines.push(`    not proved with the whole library either: ${show(l)}`) }
  }
  console.log(`${page.id.padEnd(20)} ${mine ? 'in it       ' : 'outside it  '} sayable ${String(lemmas.length).padStart(3)}  proved ${String(p).padStart(3)}`)
  for (const x of lines) console.log(x)
}
console.log(`\nin its own modules: ${ownProved} of ${ownChecked} proved`)
console.log(`in other modules: ${holds} hold in ${theory}, ${needs} need what it leaves out, ${neither} not proved with the whole library either`)
console.log(`${((performance.now() - t) / 1000).toFixed(1)} s`)
