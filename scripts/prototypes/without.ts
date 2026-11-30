/**
 * Checking by module, a first look (roadmap, *Foundations*; foundations.md, *Theory modules: a first
 * split*). The book's rules in theory modules (theory-modules.ts), with some modules left out: every
 * module using a left-out module drops out with it, by the uses graph, and so does every lemma whose
 * words need a dropped module. The rest are checked as their pages check them: `checkLemma`, with
 * distinct names where the plain search falls short (goal first, strata).
 *
 *   npx vite-node scripts/prototypes/without.ts parallels [more modules]
 */
import { readdirSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { parseLemmas, parseRules } from '../../src/language/parser'
import { KnowledgeBase, type GroundPredicate } from '../../src/kb/inference'
import { checkLemma } from '../../src/kb/checker'
import { inModule } from '../../src/kb/modules'
import { modulesOf, prepare } from '../../src/kb/saturate'
import { theoryRules } from './theory-modules'

const left = new Set(process.argv.slice(2))
const dir = resolve(__dirname, '../../src/language/book')
const files = readdirSync(dir).filter(f => f.endsWith('.geo')).sort()
const all = await theoryRules(files.flatMap(f => inModule(parseRules(readFileSync(resolve(dir, f), 'utf8')), f.replace(/\.geo$/, ''))), 'extension')
const a = modulesOf(new KnowledgeBase(all))

// Dropped: the left-out modules, and every module using a dropped one (or extending its words).
const dropped = new Set(left)
for (let grew = true; grew;) {
  grew = false
  for (const m of a.modules) {
    if (dropped.has(m)) continue
    const ext = [...a.extensions.get(m) ?? []].some(w => dropped.has(a.owner.get(w)!))
    if (ext || [...a.uses.get(m)!].some(u => dropped.has(u))) { dropped.add(m); grew = true }
  }
}
console.log(`left out ${[...left].join(', ')}; dropped with them: ${[...dropped].filter(m => !left.has(m)).join(', ') || 'none'}`)
console.log(`kept ${a.modules.filter(m => !dropped.has(m)).join(', ')}`)

const kept = all.filter(r => !r.module || !dropped.has(r.module))
const kb = new KnowledgeBase(kept)
prepare(kb)
const keptWord = (w: string) => { const o = a.owner.get(w); return !o || !dropped.has(o) }

const show = (head: GroundPredicate, hyps: GroundPredicate[]) => `${head.name} ${head.args.join(' ')}: ${hyps.map(h => `${h.name} ${h.args.join(' ')}`).join(', ')}`
let checked = 0, proved = 0, skipped = 0
files.forEach(file => {
  let c = 0, p = 0, s = 0
  const lost: string[] = []
  for (const l of parseLemmas(readFileSync(resolve(dir, file), 'utf8'))) {
    if (l.steps || ![l.head, ...l.hypotheses].every(x => keptWord(x.name))) { s++; continue }
    c++
    if (checkLemma(l, kb, undefined, { distinctNames: true }).result === 'verified') p++
    else lost.push(show(l.head, l.hypotheses))
  }
  console.log(`${file.padEnd(18)} checked ${String(c).padStart(3)}  proved ${String(p).padStart(3)}  skipped ${s}`)
  for (const x of lost) console.log(`    not proved: ${x}`)
  checked += c; proved += p; skipped += s
})
console.log(`all: checked ${checked}, proved ${proved}, skipped ${skipped} (written proofs, or words of dropped modules)`)
