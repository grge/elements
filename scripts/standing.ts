/**
 * Standing (docs/map.md, *How they meet*, *A lemma's standing*): which axioms hold in each plane, and
 * on which modules each ✓ rests.
 *
 *   npx vite-node scripts/standing.ts [--recheck] [--write] [theory]          default theory: neutral
 *
 * 1. Discovery: every module of the library in every plane (standing/discovery.ts): its verdict, and
 *    the axioms that do not hold (with why) listed.
 * 2. Reach: every lemma of the library checked with the whole library, as its page checks it (distinct
 *    names where the plain search falls short), and the modules its proof rests on
 *    (logic/modules.ts, `proofModules`). A ✓ whose reach the named theory includes (with the
 *    definitions of the construction modules it can read) holds in that theory by its own proof.
 * 3. With `--recheck`, a lemma the theory can state whose proof reaches beyond it is checked again in
 *    the theory's rules alone (checking by module, foundations.md): a ✓ there needs only the theory; a
 *    lemma ✓ with the whole library but not there needs what the theory leaves out. Each of those is
 *    then weighed in the disk (standing in two planes, roadmap 2.5): failing there, it is Euclidean, and
 *    its counterexample is found; holding in every sample, it holds in both planes, and no neutral proof
 *    of it is known yet; and some cannot be weighed there. The sort is printed at the end.
 *
 * With `--write` it writes each plane's discovery, module by module, to src/library/discovery.json
 * and every lemma's reach to src/library/reach.json: the page reads them to know each plane's theory and
 * the ✓ that hold in it by their proofs (standing/theory.ts), and a test holds both to the library. The
 * named theory is read from the discovery already written: after a change, write, then run again.
 *
 * It replaces scripts/theories.ts (phase 1.5).
 */
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { modulesOf, prepare } from '../src/logic/saturate'
import { proofModules, unlistedUses } from '../src/logic/modules'
import { showRule } from '../src/logic/rules'
import { parseLemmas, type Lemma } from '../src/language/parser'
import { rulesOf } from '../src/language/library'
import { PLANES } from '../src/planes'
import { satisfaction } from '../src/standing/satisfaction'
import { discover, type ModuleDiscovery } from '../src/standing/discovery'
import { numericEvidence } from '../src/standing/evidence'
import { PLANES as planes } from '../src/planes'
import { lemmaKey, namedTheories, theoryModules } from '../src/standing/theory'
import { writeFileSync } from 'fs'
import { resolve } from 'path'
import { allRules, libraryRules as all, library } from '../tests/library'
import { theoryOf } from '../src/standing/theory'

const args = process.argv.slice(2)
const recheck = args.includes('--recheck')
const write = args.includes('--write')
const columns: Record<string, Record<string, ModuleDiscovery>> = {}
const reaches: Record<string, string[]> = {}
const theory = args.find(a => !a.startsWith('--')) ?? 'neutral'
// Every module, for sampling every axiom and for the modules' uses; the Euclidean plane's theory, for
// proofs, with the disk's for what that theory cannot prove (its own module's consequences).
const everything = new KnowledgeBase(allRules)
const full = new KnowledgeBase(all)
const a = modulesOf(everything)
const diskTheory = theoryOf('hyperbolic', everything)
const disk = diskTheory ? new KnowledgeBase(allRules.filter(r => !r.module || diskTheory.includes(r.module))) : null
const t0 = performance.now()

// ── 1. Discovery ──
const lemmasByModule = library.map(m => ({ id: m.id, lemmas: parseLemmas(m.source) }))
for (const plane of Object.values(PLANES)) {
  columns[plane.id] = discover(everything, plane, lemmasByModule)
  const { axioms } = satisfaction(everything, plane)
  console.log(`discovery in the ${plane.id} plane: ${axioms.length} axioms`)
  for (const [m, d] of Object.entries(columns[plane.id]))
    console.log(`  ${m.padEnd(20)} ${d.verdict}${d.figures ? `  (figures for ${d.figures} statements)` : ''}${d.unread ? `  (unread: ${d.unread.join(', ')})` : ''}`)
  for (const x of axioms) {
    const v = x.verdict
    if (v.kind === 'fails') console.log(`  ✗ ${x.module}: ${showRule(x.rule)}  (${v.failing})`)
    if (v.kind === 'unread') console.log(`  ? ${x.module}: ${showRule(x.rule)}  (${v.why})`)
  }
}

// ── The theory, and the construction modules it can read ──
const named = namedTheories(everything)[theory]
if (!named) { console.log(`no theory ${theory}`); process.exit(1) }
const own = theoryModules(library, named)
const list = own.map(m => m.id)
const problems = unlistedUses(a, list)
if (problems.length) {
  for (const p of problems) console.log(`${p.module} uses ${p.missing.join(', ')}, which ${theory} leaves out`)
  process.exit(1)
}
const defined = prepare(full).defined
const listed = new Set(list)
for (let grew = true; grew;) {
  grew = false
  for (const m of library) {
    if (listed.has(m.id)) continue
    const rules = all.filter(r => r.module === m.id)
    if (rules.every(r => defined.has(r.head.name)) && [...a.uses.get(m.id) ?? []].every(u => listed.has(u))) { listed.add(m.id); grew = true }
  }
}
const read = library.filter(m => listed.has(m.id) && !list.includes(m.id))
console.log(`\ntheory ${theory}: ${list.join(', ')}`)
console.log(`with the definitions of: ${read.map(m => m.id).join(', ') || 'none'}`)

// ── 2. Reach ──
const sayable = (l: Lemma) => [l.head, ...l.hypotheses].every(x => { const o = a.owner.get(x.name); return !o || listed.has(o) })
const show = (l: Lemma) => `${l.head.name} ${l.head.args.join(' ')}: ${l.hypotheses.map(h => `${h.name} ${h.args.join(' ')}`).join(', ')}`
const check = (l: Lemma, kb: KnowledgeBase, explain = false) => {
  const plain = { ...l, steps: undefined }
  const first = checkLemma(plain, kb, undefined, { explain })
  return first.result === 'verified' ? first : checkLemma(plain, kb, undefined, { explain, distinctNames: true })
}
const theoryKb = recheck ? new KnowledgeBase(rulesOf([...own, ...read])) : null
if (theoryKb) prepare(theoryKb)

let proved = 0, within = 0, beyond = 0, notProved = 0, rechecked = 0, needs = 0
const sorted = { euclidean: [] as string[], both: [] as string[], unweighed: [] as string[] }
console.log('\nreach: each ✓ and the modules its proof rests on')
for (const m of library) {
  const lemmas = parseLemmas(m.source)
  if (!lemmas.length) continue
  console.log(`${m.id}`)
  for (const l of lemmas) {
    let r = check(l, full, true)
    if ((r.result !== 'verified' || !r.proof) && disk) r = check(l, disk, true)
    if (r.result !== 'verified' || !r.proof) { notProved++; console.log(`    not proved (${r.result}): ${show(l)}`); continue }
    proved++
    const reach = [...proofModules(r.proof, a)].sort((x, y) => a.modules.indexOf(x) - a.modules.indexOf(y))
    reaches[lemmaKey(l)] ??= reach
    const inTheory = reach.every(x => listed.has(x))
    if (inTheory) within++; else beyond++
    let note = inTheory ? `in ${theory}` : ''
    if (!inTheory && theoryKb && sayable(l)) {
      rechecked++
      const again = check(l, theoryKb).result === 'verified'
      if (!again) needs++
      note = again ? `in ${theory} by another proof` : `needs more than ${theory}`
      if (!again && disk) {
        const ev = numericEvidence({ ...l, steps: undefined }, disk, undefined, planes.hyperbolic)
        const where = `${m.id}: ${show(l)}`
        if (ev.kind === 'fails') { sorted.euclidean.push(`${where}  (fails: ${ev.failing})`); note += '; fails in the disk' }
        else if (ev.kind === 'holds') { sorted.both.push(`${where}  (${ev.samples} samples)`); note += '; holds in the disk' }
        else { sorted.unweighed.push(`${where}  (${ev.why})`); note += `; not weighed in the disk: ${ev.why}` }
      }
    }
    console.log(`    ✓ ${show(l)}  [${reach.join(', ')}]${note ? `  ${note}` : ''}`)
  }
}
console.log(`\n${proved} proved: ${within} by proofs within ${theory}, ${beyond} beyond it; ${notProved} not proved with the whole library`)
if (recheck) {
  console.log(`rechecked in ${theory}: ${rechecked}, of which ${rechecked - needs} hold there and ${needs} need more`)
  console.log(`\nof those, Euclidean (failing in the disk, with a counterexample): ${sorted.euclidean.length}`)
  for (const x of sorted.euclidean) console.log(`  ${x}`)
  console.log(`holding in both planes, with no proof in ${theory} yet: ${sorted.both.length}`)
  for (const x of sorted.both) console.log(`  ${x}`)
  console.log(`not weighed in the disk: ${sorted.unweighed.length}`)
  for (const x of sorted.unweighed) console.log(`  ${x}`)
}
console.log(`${((performance.now() - t0) / 1000).toFixed(1)} s`)
if (write) {
  writeFileSync(resolve(__dirname, '../src/library/discovery.json'), JSON.stringify(columns, null, 1) + '\n')
  writeFileSync(resolve(__dirname, '../src/library/reach.json'), JSON.stringify(reaches, null, 1) + '\n')
  console.log(`wrote discovery in ${Object.keys(columns).length} planes to src/library/discovery.json, and ${Object.keys(reaches).length} reaches to src/library/reach.json`)
}
