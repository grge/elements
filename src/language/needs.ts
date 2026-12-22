/**
 * A module's `needs` line, checked (decision register, questions 4 to 6). The needs are written by
 * hand; these say where they disagree with the modules:
 *
 * - `needsProblems`: a need naming no module, and needs that go round in a circle (the order of the
 *   book is worked out from them, so they must have none).
 * - `missingNeeds`: modules a module's rules or lemmas rest on that its needs do not bring in. The
 *   tests fail these: a lemma is proved from its scope (library.ts, `scopeOf`), so what is missing is
 *   what its proof would need.
 * - `unusedNeeds`: a direct need nothing the module rests on comes through. The tests warn about these.
 *
 * What a module rests on (`required`) is worked out by the caller: the modules its own rules use
 * (logic/modules.ts, `uses`), and the reach of each of its lemmas' proofs (`proofModules`).
 */
import { scopeOf, type ModuleFile } from './library'

export interface NeedsProblem {
  module: string
  kind: 'unknown' | 'cycle'
  modules: string[]
}

/** Needs naming no module, and circles among needs. */
export function needsProblems(modules: readonly ModuleFile[]): NeedsProblem[] {
  const byId = new Map(modules.map(m => [m.id, m]))
  const problems: NeedsProblem[] = []
  for (const m of modules) {
    const unknown = (m.needs ?? []).filter(n => !byId.has(n))
    if (unknown.length) problems.push({ module: m.id, kind: 'unknown', modules: unknown })
  }
  // Depth first, the path so far on a stack: a need already on it closes a circle.
  const done = new Set<string>(), path: string[] = []
  const visit = (id: string) => {
    if (done.has(id)) return
    const at = path.indexOf(id)
    if (at >= 0) {
      const circle = path.slice(at)
      if (!problems.some(p => p.kind === 'cycle' && p.modules.length === circle.length && circle.every(c => p.modules.includes(c))))
        problems.push({ module: id, kind: 'cycle', modules: circle })
      return
    }
    path.push(id)
    for (const n of byId.get(id)?.needs ?? []) if (byId.has(n)) visit(n)
    path.pop()
    done.add(id)
  }
  for (const m of modules) visit(m.id)
  return problems
}

/** The modules `module` rests on that its needs do not bring in (a module with no `needs` line needs nothing). */
export function missingNeeds(module: ModuleFile, modules: readonly ModuleFile[], required: Iterable<string>): string[] {
  const scope = scopeOf(module.needs ?? [], modules, module.id)!
  return [...new Set(required)].filter(r => !scope.has(r)).sort()
}

/**
 * The direct needs of `module` that nothing it rests on comes through: neither the need nor anything
 * it brings in is used. (A need also brought in by another need, but used, is not one: writing it is
 * saying the module uses it directly.)
 */
export function unusedNeeds(module: ModuleFile, modules: readonly ModuleFile[], required: Iterable<string>): string[] {
  const want = new Set(required)
  want.delete(module.id)
  return (module.needs ?? []).filter(n => ![...scopeOf([n], modules)!].some(m => want.has(m)))
}

/** A text's `needs` line: the keyword, the names, and a comment after them. */
const LINE = /^needs(?=[ \t]|$)([^#\n]*)(#.*)?$/m

/** The modules a page's text says it needs, read from the line alone, so also while the rest does not parse; undefined without one. */
export const needsIn = (text: string): string[] | undefined => LINE.exec(text)?.[1].split(/\s+/).filter(Boolean)

/** A page's text with its `needs` line naming these modules; without the line, for none. */
export function withNeeds(text: string, modules: readonly string[]): string {
  const line = `needs ${modules.join(' ')}`
  if (LINE.test(text)) return modules.length ? text.replace(LINE, (_, __, comment) => comment ? `${line} ${comment}` : line) : text.replace(/^needs(?=[ \t]|$).*\n?\n?/m, '')
  return modules.length ? `${line}\n\n${text}` : text
}

/** A problem, as a line for a report or a test. */
export const showNeedsProblem = (p: NeedsProblem) =>
  p.kind === 'unknown' ? `${p.module} needs ${p.modules.join(', ')}, which no module is` : `needs go round: ${p.modules.join(' → ')} → ${p.module}`
