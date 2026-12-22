/**
 * Written proofs (engine.md, *Writing a proof*; tools.md, *A construction step*): `?` lines in a
 * lemma's body, each checked from what is above it, constructions on the figures, then the head.
 */
import { describe, it, expect } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { checkWrittenProof, citedLemma } from '../src/logic/checker'
import { checkConstruction } from '../src/figure/constructionStep'
import { writtenVerdicts } from '../src/standing/verdict'
import { checkPage, KeptProofs, type PageMark } from '../src/standing/pageCheck'
import { parseLemmas, parseRules, parseSource } from '../src/language/parser'
import { libraryRules, scopedKb } from './library'

const kb = new KnowledgeBase(libraryRules)
const check = (text: string) => {
  const lemma = parseLemmas(text)[0]
  return checkWrittenProof(lemma, kb, {
    consistent: () => true, strict: true, distinctNames: true,
    construct: (s, above, np) => checkConstruction(kb, s, above, np),
  })
}

const THALES = `? eq-length o a o b:
    right a b c
    midpoint o a c
    ? double b o d           # continue b-o past o by its own length, to d
    ? eq-angle a o d c o b   # vertical angles
    ? eq-length a d c b       # side-angle-side
    ? eq-angle a o b c o d
    ? eq-length a b c d
    ? eq-length b d a c       # a rectangle's diagonals
`

describe('parsing a written proof', () => {
  it("reads ? lines after a lemma's hypotheses as its steps, with their lines", () => {
    const lemma = parseLemmas(THALES)[0]
    expect(lemma.hypotheses.map(h => h.name)).toEqual(['right', 'midpoint'])
    expect(lemma.steps!.map(s => [s.pred.name, s.line])).toEqual([
      ['double', 4], ['eq-angle', 5], ['eq-length', 6], ['eq-angle', 7], ['eq-length', 8], ['eq-length', 9],
    ])
  })

  it('a lemma without steps has none', () => {
    expect(parseLemmas('? eq-angle a b c a c b: eq-length a b a c')[0].steps).toBeUndefined()
  })

  it('refuses a ? line in a clause, and a hypothesis after the steps', () => {
    expect(() => parseSource('p a:\n    q a\n    ? r a\n')).toThrow(/lemma's proof/)
    expect(() => parseSource('? p a:\n    q a\n    ? r a\n    s a\n')).toThrow(/hypotheses come first/)
  })
})

describe('checking a written proof', () => {
  it("proves Thales' converse: the rectangle's fourth corner, constructed", () => {
    const r = check(THALES)
    expect(r.steps[0]).toMatchObject({ result: 'constructed', newPoints: ['d'], construction: { ok: true, apart: true, determined: true, existence: 'unconditional' } })
    expect(r.steps.slice(1).map(s => s.result)).toEqual(Array(5).fill('follows'))
    expect(r.head.result).toBe('verified')
    const v = writtenVerdicts(r, null)
    expect(v.head.type).toBe('verified')
    expect(v.steps[0]).toMatchObject({ type: 'verified', note: true, message: 'constructs d: determined, always exists' })
  }, 60_000)

  it('proves the midline without ratios, by doubling d-e', () => {
    const r = check(`? parallel d e b c:
    triangle a b c
    midpoint d a b
    midpoint e a c
    ? double d e f
    ? eq-angle a e d c e f
    ? eq-length a d c f
    ? eq-angle d a e f c e
    ? parallel a b c f
    ? eq-length d b c f
    ? parallel d f b c
`)
    expect(r.steps.every(s => s.result === 'follows' || s.result === 'constructed')).toBe(true)
    expect(r.head.result).toBe('verified')
  }, 60_000)

  it("takes the centroid's construction with a note: the point is g in every figure (register, question 29)", () => {
    const r = check(`? collinear c g f:
    triangle a b c
    midpoint d b c
    midpoint e c a
    midpoint f a b
    between a g d
    between b g e
    ? meet h c f a d
`)
    expect(r.steps[0]).toMatchObject({ result: 'constructed', construction: { ok: true, apart: false, is: { point: 'h', named: 'g' } } })
    expect(writtenVerdicts(r, null).steps[0]).toMatchObject({ type: 'verified', note: true, message: 'constructs h: it is g in every figure' })
  }, 60_000)

  it('draws what comes after such a point with it in the named point\'s place, and refuses a step no point satisfies', () => {
    const above = `? collinear c g f:
    triangle a b c
    midpoint d b c
    midpoint e c a
    midpoint f a b
    between a g d
    between b g e
    ? meet h c f a d
`
    const next = check(`${above}    ? double c h p\n`)
    expect(next.steps[1]).toMatchObject({ result: 'constructed', newPoints: ['p'], construction: { determined: true } })
    // The midline is parallel to its base: they never meet.
    const none = check(`? collinear c g f:
    triangle a b c
    midpoint d b c
    midpoint e c a
    midpoint f a b
    between a g d
    between b g e
    ? meet h b c e f
`)
    expect(none.steps[0].result).toBe('refused')
  }, 60_000)

  it('a step that does not follow is taken as given below, and the lemma is not ✓', () => {
    const r = check(`? eq-length a b a c:
    triangle a b c
    ? eq-angle a b c a c b
`)
    expect(r.steps[0].result).toBe('not-shown')
    expect(r.head.result).toBe('verified')   // from the step, taken as given
    const v = writtenVerdicts(r, null)
    expect(v.head.type).toBe('unproven')
    expect(v.head.message).toMatch(/line 3 is not shown/)
  }, 60_000)

  it('a misspelt point is a construction, and says so', () => {
    const r = check(`? eq-length a b a c:
    eq-length a b a c
    ? eq-length a x a c
`)
    expect(r.steps[0]).toMatchObject({ result: 'constructed', newPoints: ['x'] })
    expect(writtenVerdicts(r, null).steps[0].message).toMatch(/^constructs x: freely chosen/)
  }, 60_000)

  it("cites a proved lemma as one step (tools.md, option A): Thales' converse, in a-k-b", () => {
    const written = `? eq-length f k f b:
    right a k b
    midpoint f a b
    ? eq-length f a f k
`
    const lemma = parseLemmas(written)[0]
    const thalesConverse = parseLemmas('? eq-length o a o b: right a b c, midpoint o a c')[0]
    const without = checkWrittenProof(lemma, kb, { consistent: () => true, distinctNames: true })
    expect(without.steps[0].result).toBe('not-shown')
    const cited = checkWrittenProof(lemma, kb, { consistent: () => true, distinctNames: true, lemmas: [thalesConverse] })
    expect(cited.steps[0].result).toBe('follows')
    const by = cited.steps[0].proof!.steps.flatMap(st => st.by.kind === 'rule' ? [citedLemma(st.by.rule)] : [])
    expect(by).toContain(thalesConverse)
    expect(cited.head.result).toBe('verified')
  }, 60_000)

  it('cites a lemma only where its points are apart, as they were when it was proved', () => {
    // Any two points of a line name it: true of different points. Cited with c and d one point, it
    // would put any point on any line, and so prove that any three points are on one line.
    const pointsAndLines = scopedKb('lines')
    const options = { consistent: () => true, strict: true, distinctNames: true }
    const twoPoints = parseLemmas('? collinear c d e: collinear a b c, collinear a b d, collinear a b e')[0]
    const anyThree = parseLemmas('? collinear x y z:\n    triangle x y w\n    triangle y z w\n    ? triangle w x y\n')[0]
    expect(checkWrittenProof(anyThree, pointsAndLines, { ...options, lemmas: [] }).head.result).toBe('not-provable')
    expect(checkWrittenProof(anyThree, pointsAndLines, { ...options, lemmas: [twoPoints] }).head.result).not.toBe('verified')
  }, 60_000)
})

describe('the points-apart convention (decision register, questions 29 and 54)', () => {
  it('covers a lemma\'s own names, never a point its proof constructs', () => {
    // III.32 draws the diameter's far end e; with the chord a diameter, e is b. Every sampled figure
    // shows e apart, but the convention does not say so: the lemma needs the chord not a diameter.
    const tangentChord = (extra: string) => `? eq-turn a t a b c a c b:\n    circle o a b\n    circle o a c\n    right o a t\n${extra}    ? double a o e\n`
    expect(check(tangentChord('')).head.result).not.toBe('verified')
    expect(check(tangentChord('    triangle o a b\n')).head.result).toBe('verified')
  }, 60_000)

  it('says two names make a line, where the book has the word', () => {
    const book = (rules: string) => new KnowledgeBase(parseRules(rules))
    const lemma = parseLemmas('? joined a b: -')[0]
    const options = { consistent: () => true, strict: true, distinctNames: true }
    expect(checkWrittenProof(lemma, book('joined a b: defines-a-line a b'), options).head.result).toBe('verified')
    expect(checkWrittenProof(lemma, book('joined a b: distinct a b'), options).head.result).toBe('verified')
    expect(checkWrittenProof(lemma, book('joined a b: other a b'), options).head.result).not.toBe('verified')
  }, 60_000)
})

/**
 * A construction is "let d be such that…": sound only if the claim does not name d, and if the step
 * says nothing of the points above beyond where d is. Each of these once proved a false lemma, caught
 * only by numeric evidence.
 */
describe('a construction may not add to what is known of the points above', () => {
  // Double a-b to d, and on the way say that the angle at b is right.
  const kbWith = new KnowledgeBase([...libraryRules, ...parseRules(`
trap a b c d:
    right a b c
    double a b d

# Double a-b to d, and say that a-b-c is a triangle.
tri a b c d:
    triangle a b c
    double a b d
`)])
  const checkWith = (text: string) => {
    const lemma = parseLemmas(text)[0]
    return checkWrittenProof(lemma, kbWith, {
      consistent: () => true, strict: true, distinctNames: true,
      construct: (s, above, np) => checkConstruction(kbWith, s, above, np),
    })
  }

  it('refuses a step that also puts a condition on the points above', () => {
    const r = checkWith(`? right a b c:
    circle b a c
    distinct a b
    ? trap a b c d
`)
    expect(r.steps[0].result).toBe('refused')
    expect(r.steps[0].construction!.why).toMatch(/a condition on the points above/)
    expect(writtenVerdicts(r, null).head.type).not.toBe('verified')
  }, 60_000)

  it('refuses a step that says of the points above what is not shown of them', () => {
    // Its new point is placed as it should be, but it also says that a-b-c is a triangle: no equation,
    // so the figures do not see it; the logic asks for it, and it does not follow.
    const r = checkWith(`? triangle a b c:
    distinct a b
    distinct b c
    ? tri a b c d
`)
    expect(r.steps[0].result).toBe('refused')
    expect(r.steps[0].construction!.why).toBe('it says triangle a b c of the points above, which is not shown from them')
    expect(writtenVerdicts(r, null).head.type).not.toBe('verified')
  }, 60_000)

  it("refuses a step that chooses a point the claim is about (for any d, it says)", () => {
    const r = check(`? eq-length o b o d:
    midpoint o a c
    distinct b o
    ? double b o d
`)
    expect(r.steps[0].result).toBe('refused')
    expect(r.steps[0].construction!.why).toBe('d is in the claim: a construction cannot choose it')
    expect(writtenVerdicts(r, null).head.type).not.toBe('verified')
  }, 60_000)

  it('a point on a circle of computed radius exists only as the figures witness it', () => {
    // On the circle about a whose radius is the leg of a right triangle with hypotenuse e-f and leg
    // c-d: there is none when c-d is the longer.
    const r = check(`? distinct a c:
    distinct a c
    distinct c d
    distinct e f
    ? sum-of-squares p a c d e f
`)
    expect(r.steps[0]).toMatchObject({ result: 'constructed', construction: { existence: 'witnessed' } })
  }, 60_000)
})

describe('a construction the page draws', () => {
  it('witnesses the hypotheses with a point that is a named one drawn as that one', () => {
    const text = `? collinear c g f:
    triangle a b c
    midpoint d b c
    midpoint e c a
    midpoint f a b
    between a g d
    between b g e
    ? meet h c f a d
`
    const marks: PageMark[] = []
    checkPage({ text, rules: kb.allRules(), plane: 'euclidean', ownRules: true }, new KeptProofs(), m => marks.push(m))
    expect(marks.map(m => [m.line, m.type])).toEqual([[7, 'verified'], [0, 'verified']])
  }, 60_000)
})
