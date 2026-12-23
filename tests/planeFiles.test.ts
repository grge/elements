/**
 * Each plane's text file (src/planes/planeFile.ts; decision register, questions 3, 40 and 53), held to
 * its code: the models the code draws, in its order, and a sentence for exactly the words it reads.
 */
import { describe, it, expect } from 'vitest'
import { PLANES } from '../src/planes'
import { PLANE_FILES } from '../src/planes/files'
import { parsePlaneFile } from '../src/planes/planeFile'
import { WORDS, meaningOf } from '../src/figure/words'
import { KnowledgeBase } from '../src/logic/inference'
import { parseSource } from '../src/language/parser'
import { extract, inPlane } from '../src/figure/extraction'
import { buildModel, plan, realise } from '../src/figure/planner'
import { drawFigure } from '../src/figure/figure'
import { planeTheory } from '../src/standing/theory'
import { book } from '../src/language/book'
import { allRules } from './library'

const kb = new KnowledgeBase(allRules), defined = kb.definitions()
/** The words a plane reads: those taken as given (not defined, not logic) it has a meaning for. */
const readBy = (id: string) => [...WORDS.values()]
  .filter(w => w.name !== 'eq-point' && defined.get(w.name)?.kind !== 'definition' && meaningOf(w, PLANES[id].measures))
  .map(w => w.name).sort()

describe('a plane file', () => {
  const text = '# The plane\n\nProse.\n\n## Figure\n\n- `collinear a b c`: a line.\n\n## Models\n\n- `flat`: drawn flat,\n  as it is.\n- `round`: an alternative.\n\n## Readings\n\n- `between a b c`: b is on a-c.\n'

  it('has a title, prose, models, and a sentence for each reading', () => {
    const f = parsePlaneFile(text)
    expect(f.title).toBe('The plane')
    expect(f.prose).toBe('Prose.')
    expect(f.figure).toEqual({ facts: 'collinear a b c', text: 'a line.' })
    expect(f.models).toEqual([{ id: 'flat', text: 'drawn flat, as it is.' }, { id: 'round', text: 'an alternative.' }])
    expect([...f.readings]).toEqual([['between', { atom: 'between a b c', text: 'b is on a-c.' }]])
  })

  it('refuses what it cannot read', () => {
    expect(() => parsePlaneFile('Prose.\n## Models\n- `a`: x\n## Readings\n')).toThrow(/no title/)
    expect(() => parsePlaneFile('# P\n## Models\n- `a`: x\n## Readings\n')).toThrow(/no Figure/)
    expect(() => parsePlaneFile('# P\n## Figure\n- `x`: y\n## Readings\n')).toThrow(/no Models/)
    expect(() => parsePlaneFile('# P\n## Figure\n- `x`: y\n## Models\n## Readings\n')).toThrow(/no model/)
    expect(() => parsePlaneFile('# P\n## Figure\n- `x`: y\n## Models\n- `a`: x\n## Readings\n- `b x`: y\n- `b z`: w\n')).toThrow(/twice/)
    expect(() => parsePlaneFile('# P\n## Figure\n- `x`: y\n## Models\n- `a`: x\n## Readings\n## Modules\n')).toThrow(/no section Modules/)
    expect(() => parsePlaneFile('# P\n## Figure\n- `x`: y\n## Models\nloose text\n## Readings\n')).toThrow(/not an item/)
  })
})

describe('each plane\'s file', () => {
  for (const id of Object.keys(PLANES)) {
    describe(id, () => {
      const file = PLANE_FILES[id]

      it('exists', () => expect(file, `src/planes/${id}/plane.md`).toBeTruthy())

      it('lists the models the code draws first, in its order', () => {
        const drawn = PLANES[id].models.map(m => m.id)
        expect(file.models.slice(0, drawn.length).map(m => m.id)).toEqual(drawn)
      })

      it('has a figure for its front page: of words the plane reads, and constructed', () => {
        const facts = parseSource(file.figure.facts.replace(/,\s*/g, '\n')).flatMap(i => i.kind === 'goal' ? [{ name: i.pred.name, args: [...i.pred.args] }] : [])
        const x = inPlane(extract(kb, facts), PLANES[id])
        expect(facts.length).toBeGreaterThan(0)
        expect(x.unread).toEqual([])
        expect(realise(plan(buildModel(x.constraints, facts.flatMap(f => f.args)), { plane: PLANES[id] })).valid).toBe(true)
        expect(drawFigure(kb, x, [])).not.toBeNull()
      })

      it('says what each word it reads means, and nothing of a word it does not', () => {
        expect([...file.readings.keys()].sort()).toEqual(readBy(id))
      })

      it('writes each reading with the word\'s arguments', () => {
        for (const [word, { atom }] of file.readings) {
          const arity = WORDS.get(word)!.arity
          const n = atom.split(/\s+/).length - 1
          expect(typeof arity === 'number' ? n === arity : n >= arity.min, atom).toBe(true)
        }
      })
    })
  }

  it('tells a reader who starts in the Euclidean plane of no other', () => {
    const { prose, figure, models } = PLANE_FILES.euclidean, theory = planeTheory(PLANES.euclidean, kb)
    const read = book.chapters.filter(c => c.modules.some(m => !theory || theory.has(m))).map(c => c.chapter.prose)
    expect(read.length).toBeGreaterThan(5)
    for (const text of [prose, figure.text, ...models.map(m => m.text), ...read])
      expect(text).not.toMatch(/hyperbolic|sphere|elliptic|projective|affine|inversive|curved|finite plane|other planes/i)
  })

  it('has no file for a plane the code does not have', () => {
    expect(Object.keys(PLANE_FILES).sort()).toEqual(Object.keys(PLANES).sort())
  })
})
