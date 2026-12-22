/**
 * Chapters and the book's order (language/chapters.ts; decision register, questions 8 and 9): a chapter
 * file names its modules; every module is in exactly one chapter; the order is worked out from the
 * needs, never written.
 */
import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync } from 'fs'
import { resolve } from 'path'
import { libraryModules } from '../src/language/library'
import { bookOrder, chapterProblems, chaptersOf, parseChapter } from '../src/language/chapters'
import { library } from './library'

const files = (sources: Record<string, string>) => libraryModules(
  Object.fromEntries(Object.entries(sources).map(([id, s]) => [`${id}.geo`, s])), Object.keys(sources))

// points ← lines ← {order, parallels, circles}; order ← sides; circles and order ← tangents.
const book = files({
  points: '# Points\n',
  lines: '# Lines\nneeds points\n',
  order: '# Order\nneeds lines\n',
  sides: '# Sides\nneeds order\n',
  parallels: '# Parallels\nneeds lines\n',
  circles: '# Circles\nneeds lines\n',
  tangents: '# Tangents\nneeds circles order\n',
})
const chapters = chaptersOf({
  'chapters/circles.md': '# Circles\n\nRound things.\n\ncontains tangents circles\n',
  'chapters/basics.md': '# Points and lines\n\ncontains points lines parallels\n',
  'chapters/order.md': '# Order\n\nWhat lies between.\n\ncontains sides order\n',
})

describe('a chapter file', () => {
  it('has a title, prose, and its modules', () => {
    expect(parseChapter('order', '# Order\n\nWhat lies between.\n\ncontains sides order\n\nMore prose.\n'))
      .toEqual({ id: 'order', title: 'Order', prose: 'What lies between.\n\n\nMore prose.', contains: ['sides', 'order'] })
  })

  it('must have a title and one contains line naming something', () => {
    expect(() => parseChapter('x', 'contains a\n')).toThrow(/no title/)
    expect(() => parseChapter('x', '# X\n')).toThrow(/one `contains` line/)
    expect(() => parseChapter('x', '# X\ncontains a\ncontains b\n')).toThrow(/not 2/)
    expect(() => parseChapter('x', '# X\ncontains\n')).toThrow(/names its modules/)
  })
})

describe('chapters and modules', () => {
  it('agree when every module is in exactly one chapter', () => {
    expect(chapterProblems(chapters, book)).toEqual([])
  })

  it('say which module is in none, in two, or is no module', () => {
    const wrong = chaptersOf({
      'a.md': '# A\ncontains points lines order sides ghost\n',
      'b.md': '# B\ncontains lines parallels circles\n',
    })
    expect(chapterProblems(wrong, book)).toEqual([
      'chapter a contains ghost, which no module is',
      'lines is in chapters a, b',
      'tangents is in no chapter',
      'chapters go round: a → b → a',
    ])
  })
})

describe('the order', () => {
  it('puts chapters in the order their modules need, and modules in theirs', () => {
    expect(bookOrder(chapters, book).map(o => [o.chapter.id, ...o.modules])).toEqual([
      ['basics', 'points', 'lines', 'parallels'],
      ['order', 'order', 'sides'],
      ['circles', 'circles', 'tangents'],
    ])
  })

  it('puts first, where needs leave a choice, what most rest on', () => {
    // After a, both b and c are ready: c comes first, since d rests on it and nothing on b.
    const flat = files({ a: '# A\n', b: '# B\nneeds a\n', c: '# C\nneeds a\n', d: '# D\nneeds c\n' })
    const one = chaptersOf({ 'all.md': '# All\ncontains a b c d\n' })
    expect(bookOrder(one, flat)[0].modules).toEqual(['a', 'c', 'b', 'd'])
  })

  it('gives a plane the chapters it has modules in', () => {
    const plane = new Set(['points', 'lines', 'parallels', 'circles'])
    expect(bookOrder(chapters, book, plane).map(o => [o.chapter.id, ...o.modules])).toEqual([
      ['basics', 'points', 'lines', 'parallels'],
      ['circles', 'circles'],
    ])
  })
})

describe('the library\'s chapters', () => {
  // Today's library has no chapter files (its order is library/contents.json); the new one has.
  const dir = resolve(__dirname, '../src/library/chapters')
  const sources = existsSync(dir) ? Object.fromEntries(readdirSync(dir).filter(f => f.endsWith('.md')).map(f => [f, readFileSync(resolve(dir, f), 'utf8')])) : {}

  it.runIf(Object.keys(sources).length > 0)('put every module in exactly one chapter, with no chapters going round', () => {
    expect(chapterProblems(chaptersOf(sources), library)).toEqual([])
  })
})
