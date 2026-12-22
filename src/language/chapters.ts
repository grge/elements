/**
 * Chapters, and the order of the book (decision register, questions 8 and 9).
 *
 * A chapter is a text file of the book, not of the language: a title (its `# ` line), prose, and a
 * `contains` line naming its modules. Every module is in exactly one chapter. Chapters are the same in
 * every plane; a plane shows those it has modules in.
 *
 * Neither chapters nor modules are ordered by hand. The order is worked out from the modules' needs
 * (library.ts): the chapters in an order the needs between their modules allow, then each chapter's
 * modules in an order their own needs allow. Where the needs leave a choice, what most others rest on
 * comes first, then the name.
 */
import type { ModuleFile } from './library'

/** The keyword of a chapter's line naming its modules. */
export const CONTAINS = 'contains'

export interface Chapter {
  /** The file name without `.md`. */
  id: string
  title: string
  /** The text, the title and the `contains` line left out. */
  prose: string
  /** Its modules, as the `contains` line names them. */
  contains: string[]
}

/** A chapter file: `# Title`, prose, and one line `contains` with its modules (anywhere in the file). */
export function parseChapter(id: string, source: string): Chapter {
  const lines = source.split('\n')
  const titleAt = lines.findIndex(l => /^#\s+\S/.test(l))
  const containsAt = lines.flatMap((l, i) => new RegExp(`^${CONTAINS}(\\s|$)`).test(l) ? [i] : [])
  if (titleAt < 0) throw new Error(`chapter ${id} has no title (a line starting # )`)
  if (containsAt.length !== 1) throw new Error(`chapter ${id} needs one \`${CONTAINS}\` line, not ${containsAt.length}`)
  const contains = lines[containsAt[0]].split(/\s+/).slice(1).filter(Boolean)
  if (!contains.length) throw new Error(`chapter ${id}: \`${CONTAINS}\` names its modules`)
  const prose = lines.filter((_, i) => i !== titleAt && i !== containsAt[0]).join('\n').trim()
  return { id, title: lines[titleAt].replace(/^#\s+/, '').trim(), prose, contains }
}

/** The chapters of the book, from its chapter files by path. */
export const chaptersOf = (sources: Record<string, string>): Chapter[] =>
  Object.entries(sources).map(([path, source]) => parseChapter(path.split('/').pop()!.replace(/\.md$/, ''), source))

/** Where chapters and modules disagree: a module in no chapter or in two, a name no module has, chapters that go round. */
export function chapterProblems(chapters: readonly Chapter[], modules: readonly ModuleFile[]): string[] {
  const problems: string[] = []
  const ids = new Set(modules.map(m => m.id))
  const homes = new Map<string, string[]>()
  for (const c of chapters) for (const m of c.contains) {
    if (!ids.has(m)) problems.push(`chapter ${c.id} contains ${m}, which no module is`)
    homes.set(m, [...homes.get(m) ?? [], c.id])
  }
  for (const m of modules) {
    const h = homes.get(m.id) ?? []
    if (h.length === 0) problems.push(`${m.id} is in no chapter`)
    if (h.length > 1) problems.push(`${m.id} is in chapters ${h.join(', ')}`)
  }
  const circle = chapterCircle(chapters, modules)
  if (circle) problems.push(`chapters go round: ${circle.join(' → ')}`)
  return problems
}

/** Every module each module rests on, through its needs (not itself). */
function restsOn(modules: readonly ModuleFile[]): Map<string, Set<string>> {
  const byId = new Map(modules.map(m => [m.id, m]))
  const out = new Map<string, Set<string>>()
  const of = (id: string, path: Set<string> = new Set()): Set<string> => {
    const known = out.get(id)
    if (known) return known
    if (path.has(id)) return new Set()   // needs that go round: reported by needs.ts
    path.add(id)
    const all = new Set<string>()
    for (const n of byId.get(id)?.needs ?? []) { all.add(n); for (const d of of(n, path)) all.add(d) }
    path.delete(id)
    out.set(id, all)
    return all
  }
  for (const m of modules) of(m.id)
  return out
}

/** The chapters each chapter's modules need (directly), other than itself. */
function chapterNeeds(chapters: readonly Chapter[], modules: readonly ModuleFile[]): Map<string, Set<string>> {
  const home = new Map(chapters.flatMap(c => c.contains.map(m => [m, c.id] as const)))
  const out = new Map(chapters.map(c => [c.id, new Set<string>()]))
  for (const m of modules) {
    const c = home.get(m.id)
    if (!c) continue
    for (const n of m.needs ?? []) { const d = home.get(n); if (d && d !== c) out.get(c)!.add(d) }
  }
  return out
}

function chapterCircle(chapters: readonly Chapter[], modules: readonly ModuleFile[]): string[] | null {
  const needs = chapterNeeds(chapters, modules)
  const done = new Set<string>(), path: string[] = []
  const visit = (c: string): string[] | null => {
    if (done.has(c)) return null
    const at = path.indexOf(c)
    if (at >= 0) return [...path.slice(at), c]
    path.push(c)
    for (const d of needs.get(c) ?? []) { const r = visit(d); if (r) return r }
    path.pop()
    done.add(c)
    return null
  }
  for (const c of chapters) { const r = visit(c.id); if (r) return r }
  return null
}

/**
 * An order the needs allow, choosing among the ready ones (all they need placed) by `first`, then name.
 * `needs` gives each item's direct needs; needs outside the items are ignored.
 */
function topological(items: readonly string[], needs: (id: string) => Iterable<string>, first: (a: string, b: string) => number): string[] {
  const left = new Set(items), out: string[] = []
  while (left.size) {
    const ready = [...left].filter(i => [...needs(i)].every(n => !left.has(n)))
    if (!ready.length) throw new Error(`needs go round among ${[...left].join(', ')}`)
    ready.sort((a, b) => first(a, b) || (a < b ? -1 : a > b ? 1 : 0))
    out.push(ready[0])
    left.delete(ready[0])
  }
  return out
}

export interface OrderedChapter { chapter: Chapter; modules: string[] }

/**
 * The book's order (question 9): for the modules given (a plane's theory, or every module), the chapters
 * holding any of them, ordered by the needs between them, each with its modules, ordered by theirs.
 * Ties go to what most modules of the whole book rest on (`modules`), then the name.
 */
export function bookOrder(chapters: readonly Chapter[], modules: readonly ModuleFile[], include?: ReadonlySet<string>): OrderedChapter[] {
  const rests = restsOn(modules)
  const below = new Map<string, number>()
  for (const m of modules) below.set(m.id, 0)
  for (const deps of rests.values()) for (const d of deps) below.set(d, (below.get(d) ?? 0) + 1)
  const byId = new Map(modules.map(m => [m.id, m]))
  const wanted = (m: string) => byId.has(m) && (!include || include.has(m))

  const present = chapters.filter(c => c.contains.some(wanted))
  const between = chapterNeeds(present, modules)
  // A chapter's weight: how many modules rest on any of its own.
  const restsOnChapter = new Map(present.map(c => {
    const mine = new Set(c.contains)
    return [c.id, modules.filter(m => !mine.has(m.id) && [...rests.get(m.id) ?? []].some(d => mine.has(d))).length]
  }))
  const chapterById = new Map(present.map(c => [c.id, c]))
  const chapterOrder = topological(present.map(c => c.id), c => between.get(c) ?? [], (a, b) => restsOnChapter.get(b)! - restsOnChapter.get(a)!)
  return chapterOrder.map(id => {
    const chapter = chapterById.get(id)!
    const mine = chapter.contains.filter(wanted)
    return {
      chapter,
      modules: topological(mine, m => rests.get(m) ?? [], (a, b) => below.get(b)! - below.get(a)!),
    }
  })
}
