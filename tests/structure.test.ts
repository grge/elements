import { describe, it, expect } from 'vitest'
import { parseRules } from '../src/language/parser'
import { KnowledgeBase, forwardClosure, groundKey, type GroundPredicate } from '../src/logic/inference'
import { analyseStructure } from '../src/logic/structure'
import { prepare, saturate } from '../src/logic/saturate'
import { showRule } from '../src/logic/rules'
import { moduleSource, scopedKb } from './library'

const core = parseRules(['points.geo', 'lines.geo', 'between.geo', 'length.geo'].map(f => moduleSource(f).replace(/^needs .*$/m, '')).join('\n'))
const g = (s: string): GroundPredicate => { const [name, ...args] = s.split(' '); return { name, args } }

describe('structure recognised by proof in chapter 1', () => {
  const st = analyseStructure(new KnowledgeBase(core).allRules())

  it('finds eq-point as the equality, substitutable into the other primitives', () => {
    expect(st.equality).toBe('eq-point')
    for (const p of ['eq-length', 'between', 'collinear']) expect(st.congruent.get(p)!.every(Boolean)).toBe(true)
  })

  it('finds eq-length as an equivalence on unordered pairs', () => {
    const e = st.equivalences.get('eq-length')!
    expect(e.k).toBe(2)
    expect(e.blockGroup).toHaveLength(2)
  })

  it('treats distinct like any other relation: symmetric, and equals substitute into it', () => {
    expect(st.symmetries.get('distinct')).toHaveLength(2)
    expect(st.congruent.get('distinct')).toEqual([true, true])
  })

  it('finds exactly the symmetries the rules give', () => {
    expect(st.symmetries.get('between')!.map(p => p.join(''))).toEqual(expect.arrayContaining(['012', '210']))
    expect(st.symmetries.get('between')).toHaveLength(2)
    expect(st.symmetries.get('collinear')).toHaveLength(6)
  })

  it('skips only rules the structure implies', () => {
    const redundant = new Set(prepare(new KnowledgeBase(core)).redundant.map(showRule))
    expect(redundant).toContain('eq-point a c: eq-point a b, eq-point b c')
    expect(redundant).toContain('eq-length b a c d: eq-length a b c d')
    expect(redundant).toContain('between x a1 a2: between a0 a1 a2, eq-point x a0')
    // Real content is still fired as rules.
    expect(redundant).not.toContain('eq-point a b: eq-length a b c c')
    expect(redundant).not.toContain('collinear a b c: between a b c')
    expect(redundant).not.toContain('between a a b: -')
  })
})

describe('structure in a knowledge base that is not geometry', () => {
  // Colouring a map: same-colour is an equivalence; adjacent is symmetric; clash is derived.
  const rules = parseRules(`
    same x x: -
    same y x: same x y
    same x z: same x y, same y z
    adjacent y x: adjacent x y
    adjacent x2 y: adjacent x y, same x2 x
    clash x y: adjacent x y, same x y
  `)

  it('recognises the equivalence and the symmetry without knowing any names', () => {
    const st = analyseStructure(rules)
    expect(st.equality).toBe('same')
    expect(st.symmetries.get('adjacent')).toHaveLength(2)
  })

  it('computes the same closure as the reference engine', () => {
    const kb = new KnowledgeBase(rules)
    const seeds = ['adjacent a b', 'adjacent b c', 'same a c', 'same c d'].map(g)
    const ref = new Set(forwardClosure(kb, seeds, 10_000).map(groundKey))
    const sat = saturate(kb, seeds)
    for (const goal of ['clash a b', 'clash b a', 'clash d b', 'adjacent b d', 'same d a'].map(g)) {
      expect(sat.holds(goal)).toBe(ref.has(groundKey(goal)))
    }
    expect(sat.holds(g('clash a c'))).toBe(false)
  })
})

describe('symmetries read from the reorderings the rules state (decision register, question 30)', () => {
  it('composes them into a group, at any arity', () => {
    // A sum of two squares and a third, six places: each pair unordered, the two terms exchanged.
    const st = analyseStructure(parseRules(`
      sum b a c d e f: sum a b c d e f
      sum c d a b e f: sum a b c d e f
      sum a b c d f e: sum a b c d e f
    `))
    expect(st.symmetries.get('sum')).toHaveLength(16)
  })

  it('leaves a group too large to store to its rules', () => {
    // Every order of six points: 720 reorderings, more than the store indexes for (MAX_STORED_GROUP).
    const st = analyseStructure(parseRules(`
      six b a c d e f: six a b c d e f
      six b c d e f a: six a b c d e f
    `))
    expect(st.symmetries.has('six')).toBe(false)
  })
})

describe('an equivalence on a domain: symmetric and transitive, not reflexive (decision register, question 26)', () => {
  // Like an angle's size, which a degenerate angle does not have: a pair is equal to itself only once
  // something is said of it.
  const rules = parseRules(`
    eq-point x x: -
    size c d a b: size a b c d
    size a b e f: size a b c d, size c d e f
    big c d: big a b, size a b c d
    size a b a b: proper a b
  `)

  it('is recognised as an equivalence of pairs, partial', () => {
    expect(analyseStructure(rules).equivalences.get('size')).toMatchObject({ k: 2, partial: true })
  })

  it('computes the same closure as the reference engine', () => {
    const kb = new KnowledgeBase(rules)
    const seeds = ['size a b c d', 'big a b', 'proper p q'].map(g)
    const ref = new Set(forwardClosure(kb, seeds, 100_000).map(groundKey))
    const sat = saturate(kb, seeds)
    for (const goal of ['size a b a b', 'size c d a b', 'big c d', 'big d c', 'size p q p q', 'size q p q p', 'size x y x y', 'big x y'].map(g)) {
      expect(sat.holds(goal)).toBe(ref.has(groundKey(goal)))
    }
    // A pair never mentioned is equal to nothing, not even itself.
    expect(sat.holds(g('size x y x y'))).toBe(false)
    expect(sat.holds(g('size p q p q'))).toBe(true)
  })
})

describe('flips: an equivalence with one side reversed, recognised by proof (November 2026)', () => {
  // Two-colouring the edges of a graph: an edge a-b has the same colour as c-d, or the other one. Same
  // colour is an equivalence on edges (blocks of two points), other colour its flip. Nothing geometric.
  // (On single points, same colour would be the knowledge base's equality, whose classes are of points.)
  const colours = parseRules(`
same a b a b: -
same c d a b: same a b c d
same a b e f: same a b c d, same c d e f
other c d a b: other a b c d
other a b e f: other a b c d, same c d e f
same c d e f: other a b c d, other a b e f
`)
  const st = analyseStructure(colours)

  it('finds other as same with one side reversed, and its rules implied', () => {
    expect(st.flips.get('other')).toEqual({ of: 'same' })
    const redundant = prepare(new KnowledgeBase(colours)).redundant.map(showRule)
    expect(redundant).toEqual(expect.arrayContaining(['other c d a b: other a b c d', 'other a b e f: other a b c d, same c d e f', 'same c d e f: other a b c d, other a b e f']))
  })

  it('needs all three: without two others making a same, there is no flip', () => {
    const fewer = colours.filter(r => !(r.head.name === 'same' && r.body.length === 2 && r.body.every(b => b.name === 'other')))
    expect(analyseStructure(fewer).flips.has('other')).toBe(false)
  })

  it('computes the closure the rules give: signs along a path, and an odd cycle makes every two both', () => {
    const kb = new KnowledgeBase(colours)
    const path = ['other a b b c', 'other b c c d', 'same c d d a'].map(g)
    const odd = [...path, g('other d a a b')]
    const edges = ['a b', 'b c', 'c d', 'd a']
    for (const seeds of [path, odd]) {
      const sat = saturate(kb, seeds)
      const ref = new Set(forwardClosure(kb, seeds, 200_000).map(groundKey))
      for (const p of ['same', 'other']) for (const x of edges) for (const y of edges) {
        const f = g(`${p} ${x} ${y}`)
        expect(sat.holds(f), `${p} ${x} ${y}`).toBe(ref.has(groundKey(f)))
      }
    }
    expect(saturate(kb, odd).holds(g('same a b b c'))).toBe(true)
    expect(saturate(kb, path).holds(g('same a b b c'))).toBe(false)
  })

  it('finds supplements as the flip of equal angles in the book', () => {
    expect(analyseStructure(scopedKb('angle').allRules()).flips.get('supplementary')).toEqual({ of: 'eq-angle' })
  })
})
