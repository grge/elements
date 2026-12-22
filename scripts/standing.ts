/**
 * Standing (docs/map.md, *How they meet*, *A lemma's standing*): which axioms hold in each plane, and
 * on which modules each ✓ rests.
 *
 *   npx vite-node scripts/standing.ts [--recheck] [--write] [theory]          default theory: neutral
 *
 * 1. Discovery: every module of the library in every plane (standing/discovery.ts): its verdict, and
 *    the axioms that do not hold (with why) listed.
 * 2. Drawability: each lemma's figure in its module's first plane (standing/drawability.ts), and the
 *    lemmas with none listed.
 *    Then the drawing checklist (standing/checklist.ts): in each plane, how each word of its theory is
 *    drawn, and the modules whose words the plane's tools do not all draw.
 * 3. Reach: every lemma of the library checked from its module's scope, as the tests check it
 *    (standing/bookCheck.ts), and the modules its proof rests on (logic/modules.ts, `proofModules`).
 *    A ✓ whose reach the named theory includes (with the definitions of the construction modules it
 *    can read) holds in that theory by its own proof.
 * 4. With `--recheck`, a lemma the theory can state whose proof reaches beyond it is checked again in
 *    the theory's rules alone: a ✓ there needs only the theory; a lemma ✓ from its scope but not
 *    there needs what the theory leaves out. Each of those is then weighed in the disk: failing
 *    there, it is Euclidean, and its counterexample is found; holding in every sample, it holds in both planes, and no neutral proof
 *    of it is known yet; and some cannot be weighed there. The sort is printed at the end.
 *
 * 5. What each plane's theory proves by a proof the reaches do not show (standing/proved.ts).
 *
 * With `--write` it writes each plane's discovery, module by module, to src/library/discovery.json,
 * the lemmas not drawn yet to src/library/drawability.json, the checklist to src/library/drawing.json,
 * every lemma's reach to src/library/reach.json, and what the reaches leave out to src/library/proved.json: the page reads them to know each plane's theory and
 * the ✓ that hold in it by their proofs (standing/theory.ts), and the tests hold them to the library. The
 * theories are read from what this run has just discovered.
 */
import { KnowledgeBase } from '../src/logic/inference'
import { checkLemma } from '../src/logic/checker'
import { modulesOf, prepare } from '../src/logic/saturate'
import { proofModules, unlistedUses } from '../src/logic/modules'
import { showRule } from '../src/logic/rules'
import { parseLemmas, type Lemma } from '../src/language/parser'
import { inScope, rulesOf, scopeOf } from '../src/language/library'
import { PLANES } from '../src/planes'
import type { AxiomSatisfaction } from '../src/standing/satisfaction'
import { discover, type ModuleDiscovery } from '../src/standing/discovery'
import { firstPlane, undrawable } from '../src/standing/drawability'
import { checklist, type PlaneChecklist } from '../src/standing/checklist'
import { checkBookLemma } from '../src/standing/bookCheck'
import { provedBeyondReach } from '../src/standing/proved'
import type { Plane } from '../src/planes/plane'
import { numericEvidence } from '../src/standing/evidence'
import { PLANES as planes } from '../src/planes'
import { DISCOVERY, lemmaKey, namedTheories, planeTheory, theoryModules } from '../src/standing/theory'
import { writeFileSync } from 'fs'
import { resolve } from 'path'
import { allRules, libraryRules as all, library } from '../tests/library'

const args = process.argv.slice(2)
const recheck = args.includes('--recheck')
const write = args.includes('--write')
const columns: Record<string, Record<string, ModuleDiscovery>> = {}
const reaches: Record<string, string[]> = {}
const theory = args.find(a => !a.startsWith('--')) ?? 'neutral'
// Every module, for sampling every axiom, for the modules' uses, and for drawing in the disk, whose
// figures need definitions its theory leaves out; the Euclidean plane's theory, for proofs.
const everything = new KnowledgeBase(allRules)
const full = new KnowledgeBase(all)
const a = modulesOf(everything)
const t0 = performance.now()

// ── 1. Discovery ──
const lemmasByModule = library.map(m => ({ id: m.id, lemmas: parseLemmas(m.source) }))
for (const plane of Object.values(PLANES)) {
  const axioms: AxiomSatisfaction[] = []
  columns[plane.id] = discover(everything, plane, lemmasByModule, undefined, x => axioms.push(x))
  console.log(`discovery in the ${plane.id} plane: ${axioms.length} axioms`)
  for (const [m, d] of Object.entries(columns[plane.id]))
    console.log(`  ${m.padEnd(20)} ${d.verdict}${d.figures ? `  (figures for ${d.figures} statements)` : ''}${d.unread ? `  (unread: ${d.unread.join(', ')})` : ''}`)
  for (const x of axioms) {
    const v = x.verdict
    if (v.kind === 'fails') console.log(`  ✗ ${x.module}: ${showRule(x.rule)}  (${v.failing})`)
    if (v.kind === 'unread') console.log(`  ? ${x.module}: ${showRule(x.rule)}  (${v.why})`)
  }
}

// The theories below are of what was just found, not of the record of the run before.
Object.assign(DISCOVERY, columns)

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

const planeOfModule = new Map<string, Plane | undefined>()
// ── 2. Drawability: each lemma in its module's first plane ──
const drawable: Record<string, string> = {}
for (const m of library) {
  const lemmas = parseLemmas(m.source)
  if (!lemmas.length) continue
  const plane = firstPlane(m.id, everything)
  planeOfModule.set(m.id, plane)
  const scoped = new KnowledgeBase(inScope(allRules, scopeOf(m.needs ?? [], library, m.id)))
  for (const l of lemmas) {
    const { why } = undrawable(l, scoped, plane)
    if (why) drawable[lemmaKey(l)] ??= why
  }
}
console.log(`\ndrawability: ${Object.keys(drawable).length} lemmas not drawn yet`)
for (const [k, why] of Object.entries(drawable)) console.log(`  ${k}  (${why})`)

// Each plane's words and modules, over its theory.
const drawing: Record<string, PlaneChecklist> = {}
console.log('\ndrawing: words not drawn by the plane\'s tools')
for (const plane of Object.values(PLANES)) {
  const { words, modules } = drawing[plane.id] = checklist(plane, everything, library, planeTheory(plane, everything) ?? new Set())
  const whole = Object.values(modules).filter(x => !x.length).length
  console.log(`  ${plane.id}: ${Object.entries(words).filter(([, d]) => d !== 'tools').map(([w, d]) => `${w} (${d})`).join(', ') || 'none'}; ${whole} of ${Object.keys(modules).length} modules wholly drawn`)
}

// ── 3. Reach ──
const sayable = (l: Lemma) => [l.head, ...l.hypotheses].every(x => { const o = a.owner.get(x.name); return !o || listed.has(o) })
const show = (l: Lemma) => `${l.head.name} ${l.head.args.join(' ')}: ${l.hypotheses.map(h => `${h.name} ${h.args.join(' ')}`).join(', ')}`
const check = (l: Lemma, kb: KnowledgeBase, explain = false) => {
  const plain = { ...l, steps: undefined }
  const first = checkLemma(plain, kb, undefined, { explain })
  return first.result === 'verified' ? first : checkLemma(plain, kb, undefined, { explain, distinctNames: true })
}
const citable = new Map<Lemma, Lemma[]>()
{
  const all = lemmasByModule.flatMap(m => m.lemmas.map(l => ({ l, m: m.id })))
  all.forEach(({ l, m }, i) => {
    const scope = scopeOf(library.find(f => f.id === m)!.needs ?? [], library, m)!
    citable.set(l, all.slice(0, i).filter(x => scope.has(x.m)).map(x => x.l))
  })
}
/** A book lemma checked as the tests check it (standing/bookCheck.ts). */
const bookCheck = (l: Lemma, m: string, kb: KnowledgeBase) =>
  checkBookLemma(l, kb, { citable: citable.get(l) ?? [], plane: planeOfModule.get(m), drawn: !drawable[lemmaKey(l)] }).head
const theoryKb = recheck ? new KnowledgeBase(rulesOf([...own, ...read])) : null
if (theoryKb) prepare(theoryKb)

let proved = 0, within = 0, beyond = 0, noReach = 0, rechecked = 0, needs = 0
const sorted = { euclidean: [] as string[], both: [] as string[], unweighed: [] as string[] }
console.log('\nreach: each ✓ and the modules its proof rests on')
for (const m of library) {
  // As parsed once, above: the lemmas `citable` knows.
  const lemmas = lemmasByModule.find(x => x.id === m.id)!.lemmas
  if (!lemmas.length) continue
  console.log(`${m.id}`)
  // Each lemma is proved from its module's scope (decision register, question 5), as the tests prove
  // it; a written proof with its steps, the lemmas before it in scope citable.
  const scoped = new KnowledgeBase(inScope(allRules, scopeOf(m.needs ?? [], library, m.id)))
  for (const l of lemmas) {
    const r = bookCheck(l, m.id, scoped)
    if (r.result !== 'verified' || !r.proof) {
      // Proved, but its proof not written out (explain.ts), or its hypotheses not shown consistent
      // (the search for a contradiction ran out of budget); anything else is not proved.
      const why = r.result === 'verified' ? 'proved, its proof not explained' : r.result === 'unshown' ? 'proved, its hypotheses not shown consistent' : `not proved (${r.result})`
      noReach++; console.log(`    ${why}: ${show(l)}`); continue
    }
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
      if (!again) {
        const ev = numericEvidence({ ...l, steps: undefined }, everything, undefined, planes.hyperbolic)
        const where = `${m.id}: ${show(l)}`
        if (ev.kind === 'fails') { sorted.euclidean.push(`${where}  (fails: ${ev.failing})`); note += '; fails in the disk' }
        else if (ev.kind === 'holds') { sorted.both.push(`${where}  (${ev.samples} samples)`); note += '; holds in the disk' }
        else { sorted.unweighed.push(`${where}  (${ev.why})`); note += `; not weighed in the disk: ${ev.why}` }
      }
    }
    console.log(`    ✓ ${show(l)}  [${reach.join(', ')}]${note ? `  ${note}` : ''}`)
  }
}

console.log(`\n${proved} with a reach: ${within} by proofs within ${theory}, ${beyond} beyond it; ${noReach} with no proof to read a reach from`)
if (recheck) {
  console.log(`rechecked in ${theory}: ${rechecked}, of which ${rechecked - needs} hold there and ${needs} need more`)
  console.log(`\nof those, Euclidean (failing in the disk, with a counterexample): ${sorted.euclidean.length}`)
  for (const x of sorted.euclidean) console.log(`  ${x}`)
  console.log(`holding in both planes, with no proof in ${theory} yet: ${sorted.both.length}`)
  for (const x of sorted.both) console.log(`  ${x}`)
  console.log(`not weighed in the disk: ${sorted.unweighed.length}`)
  for (const x of sorted.unweighed) console.log(`  ${x}`)
}

// ── 5. What each plane's theory proves that the reaches do not show ──
const provedIn: Record<string, string[]> = {}
console.log('\nproved in a plane beyond the reaches on record')
for (const plane of Object.values(PLANES)) {
  provedIn[plane.id] = provedBeyondReach(plane, everything, library)
  for (const k of provedIn[plane.id]) console.log(`  ${plane.id}: ${k}`)
}
console.log(`${((performance.now() - t0) / 1000).toFixed(1)} s`)
if (write) {
  writeFileSync(resolve(__dirname, '../src/library/discovery.json'), JSON.stringify(columns, null, 1) + '\n')
  writeFileSync(resolve(__dirname, '../src/library/reach.json'), JSON.stringify(reaches, null, 1) + '\n')
  writeFileSync(resolve(__dirname, '../src/library/drawability.json'), JSON.stringify(drawable, null, 1) + '\n')
  writeFileSync(resolve(__dirname, '../src/library/drawing.json'), JSON.stringify(drawing, null, 1) + '\n')
  // From the record just written, as the page will read it: run again after a change.
  writeFileSync(resolve(__dirname, '../src/library/proved.json'), JSON.stringify(provedIn, null, 1) + '\n')
  console.log(`wrote discovery in ${Object.keys(columns).length} planes to src/library/discovery.json, and ${Object.keys(reaches).length} reaches to src/library/reach.json`)
}
