/**
 * Two closures of a set of modules, compared: does what the planes say of it agree with what it proves?
 *
 *   npx vite-node scripts/closures.ts [--planes=euclidean,sphere,…] [--part=1/4] [--json=file] [module …]      default: every module
 *
 * With `--planes`, the catalogue is those planes alone, and a module true in none of them is left out.
 *
 * - The logical closure of S: every module whose axioms follow from S's.
 * - The catalogue closure of S: every module that holds in all the planes where all of S holds
 *   (library/discovery.json).
 *
 * What is proved holds in every plane, so the first is inside the second. Where the second has a module M
 * the first has not, no plane shows that S leaves M open: either a plane is missing, in which S holds and
 * M fails, or a proof is. That is a gap.
 *
 * How sets are read:
 * - A set has what its modules need, as a plane's theory does, and M is asked about once S has all M needs.
 *   Without that, angles with no order beneath them would make a gap, which is no geometry's.
 * - A module that never applies in a plane (`empty`) is true there. One the plane cannot read is not.
 * - M is in S's catalogue closure only when S's words include all of M's. Otherwise the planes would only
 *   be saying that whoever reads one word also reads another.
 * - Every definition is always at hand, whatever S is: a definition assumes nothing.
 *
 * What is searched. If M does not follow from S, it follows from no part of S. So for each plane where M is
 * true, M is tried from everything else true there. Where it follows, each module its proof rests on is
 * left out in turn (with all that needs it) and it is tried again, while the catalogue still gives M. What remains are the largest
 * sets that do not prove M, and the smallest sets with that gap are worked out from those.
 *
 * Two guards, for a theory with modules taken out:
 * - A word's only clause is read as its definition (logic/definitions.ts), so a word that has lost its
 *   other axioms would seem defined. What is a definition is settled once, from the whole library.
 * - The points-apart convention makes any two points define a line, which is one of the modules asked about.
 *   Here points apart are `distinct` and nothing more. An axiom proved only so is marked `apart`.
 *
 * An axiom that does not follow outright is tried by contradiction, from the word opposite to its claim
 * (two points are the same or different; three are on a line or make a triangle), and marked so. The book
 * does not state that one of the two must hold, which is an "or".
 *
 * The prover has no "or" and no "there exists", so `open` means not proved by it, not that no proof exists.
 */
import { writeFileSync } from 'fs'
import { KnowledgeBase } from '../src/logic/inference'
import { equalityRules } from '../src/logic/equality'
import { checkLemma } from '../src/logic/checker'
import { proofModules } from '../src/logic/modules'
import { modulesOf } from '../src/logic/saturate'
import { showRule } from '../src/logic/rules'
import type { Predicate, Rule } from '../src/language/parser'
import { libraryModuleFiles } from '../src/language/libraryLemmas'
import { rulesOf, scopeOf } from '../src/language/library'
import { axiomsOf } from '../src/standing/satisfaction'
import { DISCOVERY } from '../src/standing/theory'

const all = rulesOf(libraryModuleFiles)
const library = new KnowledgeBase([...all]), defined = library.definitions()
const axioms = new Map<string, Rule[]>()
for (const r of axiomsOf(library)) axioms.set(r.module, [...(axioms.get(r.module) ?? []), r])
const modules = libraryModuleFiles.map(m => m.id).filter(m => axioms.has(m))
const axiomSet = new Set([...axioms.values()].flat())
const definitions = all.filter(r => !axiomSet.has(r))
const LOGIC = new Set(['false', 'eq-point', '__object__'])

/** The words taken as given that these unfold to. */
function wordsIn(ps: readonly Predicate[], out = new Set<string>(), seen = new Set<string>()): Set<string> {
  for (const { name } of ps) {
    if (LOGIC.has(name) || seen.has(name)) continue
    seen.add(name)
    const d = defined.get(name)
    if (d?.kind === 'definition') wordsIn(d.clause.body, out, seen)
    else out.add(name)
  }
  return out
}
/** The modules with axioms that each module needs, directly or not. */
const needs = new Map(libraryModuleFiles.map(f => [f.id, new Set([...scopeOf(f.needs ?? [], libraryModuleFiles)!].filter(x => axioms.has(x) && x !== f.id))]))
const withNeeds = (s: Iterable<string>) => new Set([...s].flatMap(x => [x, ...needs.get(x)!]))
const without = (s: Iterable<string>, m: string) => new Set([...s].filter(x => x !== m && !needs.get(x)!.has(m)))
const words = new Map(modules.map(m => [m, wordsIn(axioms.get(m)!.flatMap(r => [r.head, ...r.body]))]))

const onlyPlanes = process.argv.find(a => a.startsWith('--planes='))?.slice(9).split(',')
const unknown = onlyPlanes?.filter(p => !DISCOVERY[p])
if (unknown?.length) throw new Error(`no such plane: ${unknown.join(', ')}`)
const planes = onlyPlanes ?? Object.keys(DISCOVERY)
const isTrue = (p: string, m: string) => ['holds', 'empty'].includes(DISCOVERY[p][m].verdict)
const holdsIn = (s: Iterable<string>) => planes.filter(p => [...s].every(m => isTrue(p, m)))

// As bits, for the search over many sets: the words each module uses, and the planes it is true in.
const everyWord = [...new Set(modules.flatMap(m => [...words.get(m)!]))]
const wordBits = new Map(modules.map(m => [m, [...words.get(m)!].reduce((b, w) => b | 1 << everyWord.indexOf(w), 0)]))
const planeBits = new Map(modules.map(m => [m, planes.reduce((b, p, i) => isTrue(p, m) ? b | 1 << i : b, 0)]))
if (everyWord.length > 31 || planes.length > 31) throw new Error('too many words or planes for 32 bits')

/** Is M in the catalogue closure of S? Not where no plane has S: there everything is, and nothing is said. */
function inCatalogueClosure(m: string, s: Iterable<string>): boolean {
  let have = 0, where = (1 << planes.length) - 1
  for (const x of s) { have |= wordBits.get(x)!; where &= planeBits.get(x)! }
  return (wordBits.get(m)! & ~have) === 0 && where !== 0 && (where & ~planeBits.get(m)!) === 0
}

/** What S proves with: its axioms and every definition, each word read as the whole library reads it. */
function theory(s: ReadonlySet<string>): KnowledgeBase {
  const own = [...definitions, ...[...s].flatMap(m => axioms.get(m)!)]
  return new KnowledgeBase([...own, ...equalityRules(own)], { definitions: defined })
}

type Proved = { result: 'follows'; apart: boolean; cases: boolean; rests: Set<string> }
type NotProved = { result: 'open' | 'out-of-budget'; axiom: string }

/** Words of which one or the other holds, in every plane that reads both: an axiom may be proved by contradicting the other. */
const OPPOSITE: Record<string, string> = { 'eq-point': 'distinct', distinct: 'eq-point', collinear: 'triangle', triangle: 'collinear' }

/** Do all of M's axioms follow from S? */
function follows(m: string, s: ReadonlySet<string>): Proved | NotProved {
  const kb = theory(s), analysis = modulesOf(kb), rests = new Set<string>()
  let apart = false, cases = false
  for (const rule of axioms.get(m)!) {
    const options = { consistent: () => true, strict: true, explain: true }
    let c = checkLemma({ head: rule.head, hypotheses: [...rule.body] }, kb, undefined, options)
    // Hypotheses that contradict S: the axiom says nothing there, so it follows.
    if (c.result === 'vacuous') { for (const x of s) rests.add(x); continue }
    if (c.result === 'not-provable' && rule.head.name !== 'eq-point') {
      const names = [...new Set([rule.head, ...rule.body].flatMap(p => p.args))]
      const distinct = names.flatMap((a, i) => names.slice(i + 1).map(b => ({ name: 'distinct', args: [a, b] })))
      const again = checkLemma({ head: rule.head, hypotheses: [...rule.body, ...distinct] }, kb, undefined, options)
      if (again.result === 'verified') { c = again; apart = true }
    }
    const opposite = OPPOSITE[rule.head.name]
    if (c.result === 'not-provable' && opposite) {
      const again = checkLemma({ head: { name: 'false', args: [] }, hypotheses: [...rule.body, { name: opposite, args: rule.head.args }] }, kb, undefined, options)
      if (again.result === 'verified') { c = again; cases = true }
    }
    if (c.result !== 'verified') return { result: c.result === 'not-provable' ? 'open' : 'out-of-budget', axiom: showRule(rule) }
    if (c.proof) for (const x of proofModules(c.proof, analysis)) if (s.has(x)) rests.add(x)
  }
  return { result: 'follows', apart, cases, rests }
}

/** The fewest modules of S to add to what M needs, for the catalogue closure to have M (up to three; none is `[]`). */
function smallest(m: string, s: ReadonlySet<string>): string[][] {
  const base = needs.get(m)!, list = [...s].filter(x => !base.has(x))
  const found: string[][] = []
  const grow = (from: number, chosen: string[], size: number) => {
    if (chosen.length === size) { if (inCatalogueClosure(m, withNeeds([...base, ...chosen]))) found.push([...chosen]); return }
    for (let i = from; i < list.length; i++) grow(i + 1, [...chosen, list[i]], size)
  }
  for (let size = 0; size <= 3 && !found.length; size++) grow(0, [], size)
  // Of two that differ by one module needing the other, the one that asks less.
  return found.filter(f => !found.some(g => g !== f && [...withNeeds(g)].every(x => withNeeds(f).has(x)) && withNeeds(g).size < withNeeds(f).size))
}

const args = process.argv.slice(2)
const [part, parts] = (args.find(a => a.startsWith('--part='))?.slice(7) ?? '1/1').split('/').map(Number)
const json = args.find(a => a.startsWith('--json='))?.slice(7)
const named = args.filter(a => !a.startsWith('--'))
const chosen = (named.length ? named : modules.filter(m => holdsIn([m, ...needs.get(m)!]).length)).filter((_, i) => i % parts === part - 1)

const report: unknown[] = []
for (const m of chosen) {
  const reads = planes.filter(p => DISCOVERY[p][m].verdict !== 'meaningless')
  const fails = reads.filter(p => !isTrue(p, m))
  const open: { s: Set<string>; why: NotProved }[] = [], proofs: { rests: string[]; apart: boolean; cases: boolean }[] = []
  const done = new Set<string>()
  const settled: string[] = []
  let tries = 0
  const explore = (s: Set<string>) => {
    const key = [...s].sort().join()
    if (done.has(key) || tries > 24 || ![...needs.get(m)!].every(x => s.has(x)) || !inCatalogueClosure(m, s) || open.some(o => [...s].every(x => o.s.has(x)))) return
    done.add(key)
    tries++
    const v = follows(m, s)
    if (v.result !== 'follows') {
      open.push({ s, why: v })
      // Out of budget says nothing either way: the smallest sets with the gap may be settled.
      if (v.result === 'out-of-budget') for (const few of smallest(m, s).slice(0, 4)) {
        const w = follows(m, withNeeds([...needs.get(m)!, ...few]))
        settled.push(`${few.join(' + ') || 'its needs'}: ${w.result}`)
      }
      return
    }
    // A proof may not say all it used (one by contradiction has no goal of its own to explain), so what
    // it rests on is proved from again; failing that, S is thinned, a module at a time, while M still follows.
    if (follows(m, withNeeds(v.rests)).result !== 'follows') {
      let least = s
      for (const x of [...s].reverse()) {
        if (!least.has(x) || needs.get(m)!.has(x)) continue
        const fewer = without(least, x)
        if (follows(m, fewer).result === 'follows') least = fewer
      }
      v.rests = new Set(least)
    }
    // An alarm: what is proved must hold wherever all it is proved from does.
    const bad = holdsIn(v.rests).filter(p => fails.includes(p))
    if (bad.length) console.log(`ALARM ${m} follows from ${[...v.rests].join(', ')} but fails in ${bad.join(', ')}`)
    proofs.push({ rests: [...v.rests], apart: v.apart, cases: v.cases })
    for (const r of v.rests) explore(without(s, r))
  }
  for (const p of reads.filter(p => [m, ...needs.get(m)!].every(x => isTrue(p, x)))) explore(without(modules.filter(x => [x, ...needs.get(x)!].every(y => isTrue(p, y))), m))
  const entry = {
    module: m, fails,
    proofs: proofs.filter((x, i) => !proofs.some((y, j) => j !== i && y.rests.every(r => x.rests.includes(r)) && (y.rests.length < x.rests.length || j < i))),
    gaps: open.map(o => ({ planes: holdsIn(o.s), ...o.why, smallest: smallest(m, o.s) })),
    settled, cut: tries > 24,
  }
  report.push(entry)
  console.log(`\n${m}  (fails in: ${fails.join(', ') || 'no plane that reads it'})${entry.cut ? '  [search cut short]' : ''}`)
  for (const x of entry.proofs) console.log(`  follows from ${x.rests.join(', ') || 'definitions alone'}${x.apart ? '  [points apart]' : ''}${x.cases ? '  [by contradiction]' : ''}`)
  for (const g of entry.gaps) {
    console.log(`  GAP (${g.result}) in ${g.planes.join(', ')}: ${g.axiom.replace(/\s+/g, ' ').slice(0, 130)}`)
    console.log(`      smallest: ${g.smallest.slice(0, 6).map(x => x.join(' + ') || 'only what it needs').join('  |  ')}${g.smallest.length > 6 ? `  |  … ${g.smallest.length} in all` : ''}`)
  }
  if (settled.length) console.log(`  on their own: ${settled.join('  |  ')}`)
}
if (json) writeFileSync(json, JSON.stringify(report, null, 1))
