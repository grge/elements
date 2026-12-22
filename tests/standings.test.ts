/**
 * How a library statement stands in each plane, and what its page shows of it: the marks beside it
 * (standing/standing.ts, standing/marks.ts), a word's statements (useKB), and the figure where it fails.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { bookLemmas, library } from './library'
import { order } from '../src/language/book'
import { DRAWABILITY } from '../src/standing/drawability'
import { PLANES } from '../src/planes'
import { markOf, markOfVerdict } from '../src/standing/marks'
import { recorded, statementKey, tried, type Statement } from '../src/standing/standing'
import { DISCOVERY, lemmaKey, planeTheory } from '../src/standing/theory'
import { KnowledgeBase } from '../src/logic/inference'
import { allRules } from './library'
import { useRoute } from '../src/composables/useRoute'

;(globalThis as any).Worker ??= class { postMessage() {} terminate() {} addEventListener() {} }
let KB: typeof import('../src/composables/useKB')
let ws: ReturnType<typeof import('../src/composables/useWorkspace').useWorkspace>
beforeAll(async () => {
  KB = await import('../src/composables/useKB')
  ws = (await import('../src/composables/useWorkspace')).useWorkspace()
})

const kb = new KnowledgeBase(allRules)
const statement = (module: string, start: string): Statement => {
  const s = KB.moduleStatements(module).find(s => statementKey(s.item).startsWith(start))
  if (!s) throw new Error(`no statement ${start} in ${module}`)
  return s
}
const mark = (plane: string, s: Statement) => {
  const r = recorded(s, PLANES[plane], planeTheory(PLANES[plane], kb))
  if (r === null) return null
  return markOf(r === 'ask' || r.type === 'false' ? tried(s.item, kb, PLANES[plane]) : r)
}

describe('a statement\'s mark in a plane', () => {
  it('is ✓ on record for every lemma drawn, in every plane whose theory has its module', () => {
    for (const plane of Object.values(PLANES)) {
      const theory = planeTheory(plane, kb)
      const missing = order.filter(m => !theory || theory.has(m)).flatMap(m => KB.moduleStatements(m))
        .filter(s => s.item.kind === 'lemma' && !DRAWABILITY[lemmaKey(s.item.lemma)])
        .filter(s => { const r = recorded(s, plane, theory); return r === 'ask' || r?.type !== 'verified' })
      expect(missing.map(s => `${plane.id} ${s.module}: ${statementKey(s.item)}`)).toEqual([])
    }
  })

  // A ✓ on record is a proof's in its own module's scope, said of every plane that has the modules it
  // rests on. Were one of those left out of the record, a figure would tell.
  it('is ✓ on record for nothing a figure refutes, in any plane', () => {
    for (const plane of Object.values(PLANES)) {
      const theory = planeTheory(plane, kb)
      const refuted = order.flatMap(m => KB.moduleStatements(m)).filter(s => s.item.kind === 'lemma')
        .filter(s => { const r = recorded(s, plane, theory); return r !== 'ask' && r?.type === 'verified' && tried(s.item, kb, plane).type === 'false' })
      expect(refuted.map(s => `${plane.id} ${s.module}: ${statementKey(s.item)}`)).toEqual([])
    }
  }, 120_000)

  it('is ✗ where a figure refutes it, with the figure', () => {
    const sides = statement('parallelograms', '? eq-length a b d c: parallelogram a b c d')
    expect(mark('euclidean', sides)).toMatchObject({ sign: '✓', why: 'proved' })
    const m = mark('hyperbolic', sides)!
    expect(m).toMatchObject({ sign: '✗', why: 'fails', failing: 'eq-length a b d c' })
    expect([...m.coords!.keys()].sort()).toEqual(['a', 'b', 'c', 'd'])
  })

  it('is on an axiom only where it fails, and never on a definition', () => {
    const postulate = statement('one-parallel', 'parallel a b e f: parallel a b c d, parallel c d e f')
    expect(postulate.kind).toBe('axiom')
    expect(mark('euclidean', postulate)).toBeNull()
    expect(mark('hyperbolic', postulate)?.sign).toBe('✗')
    const definition = statement('one-parallel', 'parallelogram a b c d')
    expect(definition.kind).toBe('definition')
    expect(mark('hyperbolic', definition)).toBeNull()
  })

  it('finds a figure for every axiom on record as failing', () => {
    for (const plane of ['hyperbolic', 'affine', 'projective']) {
      const failing = Object.values(DISCOVERY[plane]).flatMap(d => d.failing ?? [])
      expect(failing.length, plane).toBeGreaterThan(0)
      const found = library.flatMap(m => KB.moduleStatements(m.id)).filter(s => s.kind === 'axiom' && failing.includes(statementKey(s.item)))
      for (const s of found) expect(mark(plane, s)?.coords?.size, `${plane} ${statementKey(s.item)}`).toBeGreaterThan(0)
    }
  })

  it('is none where the plane does not read its words', () => {
    expect(mark('projective', statement('right-angles', '? right c b a: right a b c'))).toBeNull()
  })

  it('counts the figures tried for a `?`', () => {
    expect(markOf({ type: 'unproven', samples: 24 })).toEqual({ sign: '?', why: '24 figures' })
    expect(markOf({ type: 'unproven', samples: 1 })).toEqual({ sign: '?', why: 'one figure' })
    expect(markOf({ type: 'unproven', samples: 0 })).toEqual({ sign: '?', why: 'no figure' })
    // The reader's own: a contradiction has no figure; a line that is no question is not refuted.
    expect(markOfVerdict({ type: 'vacuous', message: '' }).why).toBe('no figure')
    expect(markOfVerdict({ type: 'false', wrong: true, message: '' }).sign).toBe('?')
  })
})

describe('a word\'s page', () => {
  const said = (ss: readonly Statement[]) => ss.map(s => statementKey(s.item))

  it('has its definition, what concludes it and what assumes it, from every module of the plane', () => {
    ws.openPredicate('midpoint', 'midpoints')
    const page = ws.wordPage.value!
    expect(said(page.definition)).toEqual(['midpoint m a b: between a m b, eq-length a m m b'])
    expect(page.axioms).toEqual([])
    expect(said(page.concludes)).toContain('? midpoint b a c: double a b c')
    expect(page.assumes.some(s => s.module !== 'midpoints')).toBe(true)
    for (const s of page.assumes) expect(s.kind).not.toBe('definition')
  })

  it('has axioms for a word with no definition', () => {
    ws.openPredicate('collinear', 'lines')
    expect(ws.wordPage.value!.definition).toEqual([])
    expect(said(ws.wordPage.value!.axioms)).toContain('collinear b a c: collinear a b c')
  })

  it('leaves out what is in none of the planes chosen', () => {
    const { readIn } = useRoute()
    ws.openPredicate('parallel', 'parallel-lines')
    const modules = () => new Set([...ws.wordPage.value!.axioms, ...ws.wordPage.value!.concludes, ...ws.wordPage.value!.assumes].map(s => s.module))
    expect(modules().has('one-parallel')).toBe(true)
    expect(modules().has('limiting-parallels')).toBe(false)
    try {
      readIn(['hyperbolic'])
      expect(modules().has('one-parallel')).toBe(false)
      readIn(['euclidean', 'hyperbolic'])
      expect(modules().has('one-parallel')).toBe(true)
    } finally { readIn(['euclidean']) }
  })

  it('every statement of the library is on some word\'s page', () => {
    const on = new Set(ws.predicates.value.filter(p => p.namespace !== 'user').flatMap(p => {
      const w = KB.wordStatements(p.name)
      return [...w.definition, ...w.axioms, ...w.concludes, ...w.assumes].map(s => statementKey(s.item))
    }))
    expect(bookLemmas.map(b => `? ${lemmaKey(b.lemma)}`).filter(k => !on.has(k))).toEqual([])
  })
})

describe('a statement chosen', () => {
  const facts = () => ws.runtime.value!.configuration.allFacts().map(f => `${f.name} ${f.args.join(' ')}`)

  it('is drawn by its conditions in place of the page\'s figure, and put away by reading on', () => {
    ws.openPage('parallelograms')
    const before = facts()
    const s = statement('parallelograms', '? midpoint m a c')
    ws.ask({ item: s.item, module: s.module, line: 0 })
    expect(facts()).toEqual(['parallelogram a b c d', 'meet m a c b d'])
    ws.openPage('midpoints')
    expect(ws.asked.value).toBeNull()
    expect(before).toEqual(['parallelogram a b c d'])
  })

  it('is drawn on the figure it fails on, in the plane where it fails', async () => {
    const { readIn } = useRoute()
    readIn(['hyperbolic'])
    try {
      ws.openPage('one-parallel')
      const s = statement('one-parallel', 'parallel a b e f: parallel a b c d, parallel c d e f')
      const { coords } = mark('hyperbolic', s)!
      ws.ask({ item: s.item, module: s.module, line: 0 })
      ws.setCounterexamples({ hyperbolic: coords! })
      await nextTick()
      const at = ws.drawing.value?.coords ?? ws.solution.value!.witness.coords
      for (const [p, q] of coords!) expect(Math.hypot(at.get(p)![0] - q[0], at.get(p)![1] - q[1]), p).toBeLessThan(1e-3)
    } finally { ws.setCounterexamples({}); readIn(['euclidean']) }
  })

  it('draws nothing of the book\'s in a plane that does not read it', () => {
    ws.openPredicate('right', 'right-angles')
    const { readIn } = useRoute()
    try {
      expect(ws.primary.meaningless.value).toBe(false)
      readIn(['projective'])
      expect(ws.primary.meaningless.value).toBe(true)
      expect(ws.figure.value?.points ?? []).toHaveLength(0)
    } finally { readIn(['euclidean']) }
  })
})
