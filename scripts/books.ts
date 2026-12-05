/**
 * Checking by module (foundations.md, *Checking by module*): a book's lemmas, checked with that book's
 * rules alone. A book is a list of pages (language/book.ts, `books`); the Euclidean book is all of them.
 *
 *   npx vite-node scripts/books.ts [book]          default: neutral
 *
 * Every lemma of the whole book that the book can state (all its words are owned by the book's
 * modules) is checked as its page checks it, with distinct names where the plain search falls short:
 * - on the book's own pages, each should be ✓;
 * - on other pages, a ✓ says the lemma holds without what the book leaves out (for the neutral book,
 *   without the parallel postulate and the Euclidean theories); a lemma ✓ in the whole book but not
 *   here needs them.
 * Construction pages the book leaves out (pages of definitions only) are read with it, wherever their
 * modules use only the book's and such pages: definitions assert nothing, so a parallelogram can be
 * said in the neutral book and I.34 checked there. Written proofs are checked by search too, their
 * steps set aside. Pages left out whose modules use only the book's are listed as candidates.
 */
import { KnowledgeBase } from '../src/kb/inference'
import { checkLemma } from '../src/kb/checker'
import { modulesOf, prepare } from '../src/kb/saturate'
import { unlistedUses } from '../src/kb/modules'
import { parseLemmas, type Lemma } from '../src/language/parser'
import { pagesOf, rulesOf } from '../src/language/book'
import { bookRules as all, pages } from '../tests/book'

const book = process.argv[2] ?? 'neutral'
const own = pagesOf(pages, book)
const list = own.map(p => p.id)
const a = modulesOf(new KnowledgeBase(all))
const problems = unlistedUses(a, list)
if (problems.length) {
  for (const p of problems) console.log(`${p.module} uses ${p.missing.join(', ')}, which ${book} leaves out`)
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

console.log(`book ${book}: ${list.join(', ')}`)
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
    else { neither++; lines.push(`    not proved in euclid either: ${show(l)}`) }
  }
  console.log(`${page.id.padEnd(20)} ${mine ? 'in the book ' : 'outside it  '} sayable ${String(lemmas.length).padStart(3)}  proved ${String(p).padStart(3)}`)
  for (const x of lines) console.log(x)
}
console.log(`\non its own pages: ${ownProved} of ${ownChecked} proved`)
console.log(`on other pages: ${holds} hold in ${book}, ${needs} need what it leaves out, ${neither} not proved in euclid either`)
console.log(`${((performance.now() - t) / 1000).toFixed(1)} s`)
