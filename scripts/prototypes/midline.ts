/**
 * A spike (19 December 2026), not part of the library: the midline proved with neutral rules, by
 * Saccheri's quadrilateral and Euclid's perpendicular (I.12); docs/roadmap.md, *Later*. It adds a
 * construction word the library has not got (`second-meeting`), and brings `midline`'s definition from
 * the Euclidean module that holds it. (That a right angle stays right whichever way along the line its
 * arm is taken was an axiom of the spike's own; the library has it now, in right-angles.)
 *
 * The route: drop a perpendicular from a to d-e, foot p (the circle about a through d meets the line
 * again at y, and p is the midpoint of d-y); double p through d to q and through e to r, so that q and r
 * are right angles and b-q = a-p = c-r; the midpoints of q-r and b-c give a line at right angles to both,
 * so the two are parallel (I.27).
 *
 * Not a proof any more. In December 2026 constructed points stopped being taken as apart from the others
 * (decision register, question 29), and this one needs it: 57 of its 75 steps hold in the new library (69 with ten times the work for a step,
 * which takes two minutes and fits in memory since the engine's limits of December 2026).
 * The foot p lands on d or e when the angle there is right, a case the proof never treats. Closing it
 * needs cases.
 *
 *   npx vite-node scripts/prototypes/midline.ts        about 10 s; lists the steps not shown
 */
import { KnowledgeBase } from '../../src/logic/inference'
import { checkWrittenProof } from '../../src/logic/checker'
import { checkConstruction } from '../../src/figure/constructionStep'
import { parseLemmas } from '../../src/language/parser'
import { rulesOf } from '../../src/language/library'
import { namedTheories, theoryModules } from '../../src/standing/theory'
import { library, libraryRules } from '../../tests/library'
const MIDLINE = library.find(m => m.id === 'parallelograms')!.source.match(/^midline .*\n( {4}.*\n)+/m)![0]
const n = namedTheories(new KnowledgeBase(libraryRules)).neutral
const mods = theoryModules(library, n).map(m => m.id === 'right-angles' ? { ...m, source: `${m.source}
second-meeting y a d e:
    circle a d y
    collinear d e y
    distinct d y
${MIDLINE}` } : m)
const kb = new KnowledgeBase(rulesOf(mods))
const steps = `second-meeting y a d e
midpoint p d y
eq-length a d a y
eq-angle d p a a p y
collinear p d e
double a p k
distinct p d
distinct p e
distinct p a
right a p d
right d p a
right e p a
right a p e
eq-angle a p d d p k
eq-angle a p e e p k
double p d q
double p e r
eq-angle a p d b q d
eq-length b q a p
eq-length c r a p
eq-length b q c r
distinct b q
distinct c r
distinct q r
distinct q d
distinct r e
double b q g
double c r h
right b q r
collinear r e q
eq-angle c r e e r h
eq-angle c r q q r h
right c r q
eq-length b r c q
eq-angle q b c r c b
midpoint n b c
midpoint m q r
eq-length n q n r
distinct m n
distinct m q
right q m n
right b n m
collinear p q r
collinear q d e
collinear q r d
collinear q r e
collinear q d r
collinear q e r
triangle q r a
triangle q r b
triangle q r c
other-side a b q r
other-side a c q r
other-side b a q r
same-side b c q r
same-side b n q r
other-side g b q r
other-side b g q r
other-side n g q r
other-side g n q r
eq-angle g q m n m q
other-side g n q m
parallel q g m n
parallel q b m n
same-side b q m n
other-side b r m n
eq-angle b n m r m n
parallel n b m r
collinear n b c
parallel n b q m
collinear q m r
parallel b c m r
parallel b c q r
parallel d e q r
parallel d e b c`.split('\n')
const text = '? parallel d e b c:\n    midline a b c d e\n' + steps.map(s => '    ? ' + s).join('\n') + '\n'
const [l] = parseLemmas(text)
const t0 = performance.now()
const r = checkWrittenProof(l, kb, { distinctNames: true, stepWork: 300_000, construct: (st, above, np) => checkConstruction(kb, st, above, np) })
const ok = r.steps.filter(s => s.result === 'follows' || s.result === 'constructed')
console.log(`head ${r.head.result}; ${ok.length} of ${r.steps.length} steps; ${((performance.now() - t0) / 1000).toFixed(0)} s`)
for (const s of r.steps) if (!ok.includes(s)) console.log(`  ${s.result}: ${s.step.name} ${s.step.args.join(' ')}`)
