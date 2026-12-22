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
import { moduleFiles } from './library'
import { checkPage, KeptProofs, type PageMark } from '../src/standing/pageCheck'

// The workspace's marks closure runs in a worker of its own, which is not wanted here.
;(globalThis as any).Worker ??= class { postMessage() {} terminate() {} addEventListener() {} }
let ws: ReturnType<typeof import('../src/composables/useWorkspace').useWorkspace>
beforeAll(async () => { ws = (await import('../src/composables/useWorkspace')).useWorkspace() })

/** A page as the app opens it, checked as the worker checks it. */
const checked = (name: string, ns: string) => {
  ws.openPredicate(name, ns)
  const text = ws.text.value
  const rules = ws.checkingKb.value.allRules()
  const marks: PageMark[] = []
  checkPage({ text, rules }, new KeptProofs(), m => marks.push(m))
  const lines = text.split('\n')
  const at = (line: string) => {
    const i = lines.findIndex(l => l.startsWith(line))
    expect(i, `no line ${line}`).toBeGreaterThanOrEqual(0)
    return marks.find(m => m.line === i)
  }
  return { text, lines, marks, at }
}

describe('a written proof on its page', () => {
  it('III.32 is shown with its construction step, and proves', () => {
    const { text, at } = checked('tangent-chord', 'chords-and-tangents')
    expect(text).toContain('    ? double a o e            # the diameter through a, to e')
    expect(at('? eq-turn a t a b c a c b:')?.type).toBe('verified')
    expect(at('    ? double a o e')?.message).toMatch(/^constructs e/)
  })

  it("Thales' converse, written out in Beyond the book, proves on its page", () => {
    const { lines, marks } = checked('thales-converse', 'beyond')
    const step = lines.indexOf('    ? double b o d')
    expect(step).toBeGreaterThan(1)
    const head = lines.lastIndexOf('? eq-length o a o b:', step)
    expect(step - head).toBeLessThanOrEqual(3)   // its hypothesis and its tag between
    expect(marks.find(m => m.line === head)?.type).toBe('verified')
    expect(marks.find(m => m.line === step)?.message).toMatch(/^constructs d/)
  })
})

describe('a book lemma on its page', () => {
  it("the parallelogram is proved by the modules its words need, not through Ratio's similar triangles", () => {
    const { at } = checked('parallelogram', 'parallelograms')
    const m = at('? eq-length a b c d: parallelogram a b c d')!
    expect(m.type).toBe('verified')
    const modules = new Set(m.proof!.steps.flatMap(s => s.by.kind === 'rule' && s.by.rule.module ? [s.by.rule.module] : []))
    expect([...modules].every(x => moduleFiles.indexOf(`${x}.geo`) < moduleFiles.indexOf('turns.geo')), [...modules].join(', ')).toBe(true)
    expect(m.proof!.steps.every(s => s.fact.name !== 'eq-ratio')).toBe(true)
  })

  it('on every page of the book, every lemma is ✓', () => {
    const book = chapters.filter(c => moduleFiles.includes(`${c.id}.geo`))
    expect(book.length).toBe(moduleFiles.length)
    const words = ws.predicates.value.filter(p => book.some(c => c.id === p.namespace))
    expect(words.length).toBeGreaterThan(50)
    for (const p of words) {
      const { lines, marks } = checked(p.name, p.namespace)
      for (const m of marks) expect(m.type, `${p.namespace} ${p.name}, line ${m.line + 1}: ${lines[m.line]}`).toBe('verified')
    }
  })

  it('on every page as written, every lemma is ✓', () => {
    for (const c of chapters.filter(c => moduleFiles.includes(`${c.id}.geo`))) {
      ws.openPage(c.id)
      const lines = ws.text.value.split('\n')
      const marks: PageMark[] = []
      checkPage({ text: ws.text.value, rules: ws.checkingKb.value.allRules() }, new KeptProofs(), m => marks.push(m))
      expect(marks.length, c.id).toBe(lines.filter(l => l.trimStart().startsWith('?')).length)
      for (const m of marks) expect(m.type, `${c.id}, line ${m.line + 1}: ${lines[m.line]}`).toBe('verified')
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
    ws.setReadingLine(at('? eq-length a b c d: parallelogram a b c d'))
    expect(ws.drawnClause.value?.kind).toBe('lemma')
    expect(drawn()).toEqual(['parallelogram a b c d'])
    // A definition further down: its own word.
    ws.setReadingLine(at('rectangle a b c d:'))
    expect(drawn()).toEqual(['rectangle a b c d'])
    // Section rules are reflowed to their titles.
    expect(lines.some(l => /^# ══ .*═$/.test(l))).toBe(false)
  })

  it('an axiom draws its conditions; a symmetry keeps the figure before it', () => {
    ws.openPage('direction')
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

  it('a page that owns no words opens as written, and its lemmas are ✓', () => {
    ws.openPage('parallels')
    expect(ws.mode.value).toBe('page')
    expect(ws.readOnly.value).toBe(true)
    expect(ws.signature.value).toEqual(['a', 'b', 'c', 'd'])   // parallel's figure
    expect(ws.text.value).not.toMatch(/^# The parallel postulate/)
    const marks: PageMark[] = []
    checkPage({ text: ws.text.value, rules: ws.checkingKb.value.allRules() }, new KeptProofs(), m => marks.push(m))
    const lemmas = marks.filter(m => m.type === 'verified')
    expect(lemmas.length).toBe(3)
    expect(marks.every(m => m.type === 'verified'), JSON.stringify(marks.map(m => [m.line, m.type]))).toBe(true)
  })
}, 600_000)

describe('an axiom on a page as written', () => {
  it('marks its figure with its conclusion: triangles on one base between parallels, hatched alike (I.37)', async () => {
    const { settings } = await import('../src/composables/useSettings')
    ws.openPage('shear')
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
      checkPage({ text: ws.text.value, rules: ws.checkingKb.value.allRules(), plane: 'hyperbolic', ownRules }, new KeptProofs(), m => marks.push(m))
      const lines = ws.text.value.split('\n')
      return { ownRules, at: (line: string) => marks.find(m => m.line === lines.findIndex(l => l.startsWith(line))) }
    } finally { settings.plane = 'euclidean' }
  }

  it('does not assume the parallel postulate on its own page: Playfair is not a ✓ there', async () => {
    const { ownRules, at } = await inDisk(() => ws.openPage('parallels'))
    expect(ownRules).toBe(false)
    expect(at('? collinear c d e: parallel a b c d, parallel a b c e')?.type).not.toBe('verified')
  })

  it('refutes I.34 with a figure in the disk: a parallelogram whose opposite sides differ', async () => {
    const { at } = await inDisk(() => ws.openPredicate('parallelogram', 'parallelograms'))
    expect(at('? eq-length a b c d: parallelogram a b c d')?.type).toBe('false')
  })
})
