/**
 * Lemmas as their pages check them: the page's text (useWorkspace, from useKB's clauses) through
 * `checkPage`, which the checking worker runs. The book's tests check the page files; these check
 * what a reader sees, which once differed:
 * - a written proof's steps were dropped from its page, so the page checked the bare lemma (III.32
 *   showed ?);
 * - a page checked its lemmas with every rule of the book, and one search, so the parallelogram was
 *   proved through Ratio's similar triangles. It is still checked with every rule of its plane's theory
 *   (the Euclidean, here: every module but the hyperbolic plane's), as the book's tests check it, but in
 *   strata (logic/modules.ts): the modules its words need first.
 */

import { describe, it, expect, beforeAll, vi } from 'vitest'

// Its first check also loads the workspace and the library: past the default 5 s when the whole suite runs.
vi.setConfig({ testTimeout: 30_000 })
import { chapters } from '../src/composables/useKB'
import { bookLemmas, library, moduleFiles } from './library'
import { lemmaKey } from '../src/standing/theory'
import { scopeOf } from '../src/language/library'
import { DRAWABILITY } from '../src/standing/drawability'
import { checkPage, KeptProofs, type PageMark } from '../src/standing/pageCheck'
import { settings } from '../src/composables/useSettings'

// The workspace's marks closure runs in a worker of its own, which is not wanted here.
;(globalThis as any).Worker ??= class { postMessage() {} terminate() {} addEventListener() {} }
let ws: ReturnType<typeof import('../src/composables/useWorkspace').useWorkspace>
beforeAll(async () => { ws = (await import('../src/composables/useWorkspace')).useWorkspace() })

/** Between pages of a long test (tests/setup.ts says why). */
const answerRunner = () => new Promise(resolve => setTimeout(resolve, 0))

/** A page as the app opens it, checked as the worker checks it. */
const checked = (name: string, ns: string) => { ws.openPredicate(name, ns); return marked() }
const asWritten = (page: string) => { ws.openPage(page); return marked() }
/**
 * As the page view asks for it (PageView.vue): its module, whose scope it is proved in, and whether its
 * own rules may be assumed: not those of a module outside the plane's theory.
 */
const reading = (ns: string) => ({
  plane: settings.plane, module: ns, ownRules: ws.theory.value === null || ws.theory.value.has(ns),
  ...(ws.mode.value === 'predicate' ? { modules: ws.pageModules.value } : {}),
})
// Proofs kept from page to page and replayed, as the app keeps them: each lemma of the book is on its
// module's page and on its word's.
const kept = new KeptProofs(1000)
const marked = () => {
  const text = ws.text.value
  const rules = ws.checkingKb.value.allRules()
  const marks: PageMark[] = []
  checkPage({ text, rules, ...reading(ws.selectedNamespace.value) }, kept, m => marks.push(m))
  const lines = text.split('\n')
  const at = (line: string) => {
    const i = lines.findIndex(l => l.startsWith(line))
    expect(i, `no line ${line}`).toBeGreaterThanOrEqual(0)
    return marks.find(m => m.line === i)
  }
  return { text, lines, marks, at }
}

describe('a written proof on its page', () => {
  it('III.32 is shown with its construction step, checked on the figure of its hypotheses', () => {
    const { text, at } = asWritten('angles-in-a-circle')
    expect(text).toContain('    ? double a o e\n')
    expect(at('    ? double a o e')?.message).toMatch(/^constructs e: determined, always exis/)
    expect(at('? eq-turn a t a b c a c b:')?.type).toBe('verified')
  })
})

describe('a book lemma on its page', () => {
  it("the parallelogram is proved by the modules its words need, not through Ratio's similar triangles", () => {
    const { at } = asWritten('parallelograms')
    const m = at('? eq-length a b d c: parallelogram a b c d')!
    expect(m.type).toBe('verified')
    const modules = new Set(m.proof!.steps.flatMap(s => s.by.kind === 'rule' && s.by.rule.module ? [s.by.rule.module] : []))
    const scope = scopeOf(library.find(f => f.id === 'parallelograms')!.needs ?? [], library, 'parallelograms')!
    expect([...modules].every(x => scope.has(x)), [...modules].join(', ')).toBe(true)
    expect(scope.has('ratio')).toBe(false)
    expect(m.proof!.steps.every(s => s.fact.name !== 'eq-ratio')).toBe(true)
  })

  const book = () => chapters.filter(c => moduleFiles.includes(`${c.id}.geo`))

  it('is outside the Euclidean plane\'s theory where the module does not hold there, or has no figure yet', () => {
    // The other planes' modules; and circles at right angles, none of whose statements the planner
    // draws yet (orthogonal has no locus), with inversion, which needs it.
    expect(book().filter(c => !reading(c.id).ownRules).map(c => c.id)).toEqual([
      'curved-planes', 'poles', 'limiting-parallels', 'triangles-on-a-sphere',
      'lines-of-three-points', 'diagonals-that-never-meet', 'lines-of-two-points', 'nine-points', 'seven-points',
      'circles-at-right-angles', 'inversion', 'diagonal-line',
    ])
  })

  /**
   * Is the line in a lemma the drawability record lists (library/drawability.json)? Its construction
   * steps cannot be checked on a figure, nor its hypotheses shown consistent by one, so it is not ✓ on
   * its page until the planner draws it.
   */
  const headOf = (lines: string[], i: number) => {
    let h = i
    while (h > 0 && !lines[h].startsWith('?')) h--
    const head = lines[h].slice(2).replace(/: -$/, ': ')   // as lemmaKey writes no hypotheses
    return (k: string) => head.endsWith(':') ? k.startsWith(head) : k === head
  }
  const undrawn = (lines: string[], i: number) => Object.keys(DRAWABILITY).some(headOf(lines, i))
  /**
   * A word's page gathers its lemmas from every module (useKB), some outside the plane's theory (the
   * four-point plane's `parallelogram a b c d: -`, false in the Euclidean): those are not ✓ there.
   * Which a page shows in which plane is the interface's (question 50, step 5).
   */
  const elsewhere = (lines: string[], i: number) => {
    const is = headOf(lines, i)
    const b = bookLemmas.find(b => is(lemmaKey(b.lemma)))
    return !b || !reading(b.module).ownRules
  }

  it('on every page of the book in the Euclidean plane\'s theory, every lemma drawn is ✓', async () => {
    expect(book().length).toBe(moduleFiles.length)
    const words = ws.predicates.value.filter(p => book().some(c => c.id === p.namespace && reading(c.id).ownRules))
    expect(words.length).toBeGreaterThan(30)
    for (const p of words) {
      await answerRunner()
      const { lines, marks } = checked(p.name, p.namespace)
      for (const m of marks) if (!undrawn(lines, m.line) && !elsewhere(lines, m.line)) expect(m.type, `${p.namespace} ${p.name}, line ${m.line + 1}: ${lines[m.line]}`).toBe('verified')
    }
  })

  it('on every page as written in the Euclidean plane\'s theory, every lemma drawn is ✓', async () => {
    for (const c of book().filter(c => reading(c.id).ownRules)) {
      await answerRunner()
      const { lines, marks } = asWritten(c.id)
      expect(marks.length, c.id).toBe(lines.filter(l => l.trimStart().startsWith('?')).length)
      for (const m of marks) if (!undrawn(lines, m.line)) expect(m.type, `${c.id}, line ${m.line + 1}: ${lines[m.line]}`).toBe('verified')
    }
  })

  it('a page as written draws the clause at the reading line', () => {
    ws.openPage('parallelograms')
    const lines = ws.text.value.split('\n')
    const at = (start: string) => lines.findIndex(l => l.startsWith(start))
    const drawn = () => ws.runtime.value!.configuration.allFacts().map(f => `${f.name} ${f.args.join(' ')}`)
    // Before any clause: the first drawable one, the parallelogram's definition.
    ws.setReadingLine(0)
    expect(drawn()).toEqual(['parallelogram a b c d'])
    // A lemma: its hypotheses.
    ws.setReadingLine(at('? eq-length a b d c: parallelogram a b c d'))
    expect(ws.drawnClause.value?.kind).toBe('lemma')
    expect(drawn()).toEqual(['parallelogram a b c d'])
    // A definition further down: its own word.
    ws.setReadingLine(at('midline a b c d e:'))
    expect(drawn()).toEqual(['midline a b c d e'])
    // Section rules are reflowed to their titles.
    expect(lines.some(l => /^# ══ .*═$/.test(l))).toBe(false)
  })

  it('an axiom draws its conditions; a symmetry keeps the figure before it', () => {
    ws.openPage('parallel-lines')
    const lines = ws.text.value.split('\n')
    const at = (start: string) => lines.findIndex(l => l.startsWith(start))
    const drawn = () => ws.runtime.value!.configuration.allFacts().map(f => f.name)
    ws.setReadingLine(at('parallel a b a c: collinear a b c, distinct a b, distinct a c'))
    expect(drawn()).toEqual(['collinear', 'distinct', 'distinct'])
    // The exchange of equal points draws nothing of its own: the clause before it stays.
    ws.setReadingLine(at('parallel x b c d: parallel a b c d, eq-point x a'))
    expect(ws.drawnClause.value?.kind).toBe('rule')
    expect(drawn()).not.toContain('eq-point')
  })

  it('a page opens as written, read-only, its figure its first word\'s, and its lemmas are ✓', () => {
    ws.openPage('one-parallel')
    expect(ws.mode.value).toBe('page')
    expect(ws.readOnly.value).toBe(true)
    expect(ws.signature.value).toEqual(['a', 'b', 'c', 'd'])   // parallel's figure
    expect(ws.text.value).not.toMatch(/^# One parallel/)
    const { marks } = marked()
    expect(marks.filter(m => m.type === 'verified').length).toBe(4)
    expect(marks.every(m => m.type === 'verified'), JSON.stringify(marks.map(m => [m.line, m.type]))).toBe(true)
  })
}, 600_000)

describe('an axiom on a page as written', () => {
  it('marks its figure with its conclusion: triangles on one base between parallels, hatched alike (I.37)', async () => {
    const { settings } = await import('../src/composables/useSettings')
    ws.openPage('triangles-between-parallels')
    ws.setReadingLine(ws.text.value.split('\n').findIndex(l => l.startsWith('eq-area a b c a b d: parallel a b c d')))
    const area = () => ws.figure.value?.marks.find(m => m.name === 'eq-area')
    expect(area()?.members.map(m => m.points.join(''))).toEqual(['abc', 'abd'])
    // In the disk the shear does not hold: the axiom says nothing there, and marks nothing.
    settings.plane = 'hyperbolic'
    try { expect(area()).toBeUndefined() } finally { settings.plane = 'euclidean' }
  })
})

describe('a page read in the disk', () => {
  /** A page checked as the worker checks it in the disk: in the disk's theory, its evidence sampled there. */
  const inDisk = async (open: () => void) => {
    const { settings } = await import('../src/composables/useSettings')
    settings.plane = 'hyperbolic'
    try {
      open()
      const ns = ws.selectedNamespace.value
      const ownRules = ws.theory.value === null || ws.theory.value.has(ns)
      const marks: PageMark[] = []
      checkPage({ text: ws.text.value, rules: ws.checkingKb.value.allRules(), plane: 'hyperbolic', ownRules }, kept, m => marks.push(m))
      const lines = ws.text.value.split('\n')
      return { ownRules, at: (line: string) => marks.find(m => m.line === lines.findIndex(l => l.startsWith(line))) }
    } finally { settings.plane = 'euclidean' }
  }

  it('does not assume the parallel postulate on its own page: Playfair is not a ✓ there', async () => {
    const { ownRules, at } = await inDisk(() => ws.openPage('one-parallel'))
    expect(ownRules).toBe(false)
    expect(at('? collinear c d e: parallel a b c d, parallel a b c e')?.type).not.toBe('verified')
  })

  it('refutes I.34 with a figure in the disk: two pairs of parallel sides, opposite sides differing', async () => {
    // Not in the word: parallelogram is defined in One parallel, which the disk's theory leaves out.
    const { settings } = await import('../src/composables/useSettings')
    settings.plane = 'hyperbolic'
    try {
      const marks: PageMark[] = []
      checkPage({ text: '? eq-length a b d c: triangle a b c, parallel a b d c, parallel a d b c', rules: ws.checkingKb.value.allRules(), plane: 'hyperbolic' }, kept, m => marks.push(m))
      expect(marks[0]?.type).toBe('false')
    } finally { settings.plane = 'euclidean' }
  })
})

describe('a page in the affine plane (decision register, question 35)', () => {
  it('proves I.34 in it, and reads isosceles triangles, partly empty, in its theory, and right angles, empty, outside it', () => {
    settings.plane = 'affine'
    try {
      const { at } = asWritten('parallelograms')
      expect(reading('parallelograms').ownRules).toBe(true)
      expect(at('? eq-length a b d c: parallelogram a b c d')?.type).toBe('verified')
      expect(reading('isosceles-triangles').ownRules).toBe(true)
      expect(asWritten('isosceles-triangles').at('? eq-angle a b c a c b: eq-length a b a c')?.type).toBe('verified')
      expect(reading('right-angles').ownRules).toBe(false)
    } finally { settings.plane = 'euclidean' }
  })
})
