import { ref, computed, shallowRef, watch, type Ref } from 'vue'
import { useRoute } from './useRoute'
import { say } from '../text'
import { ParseError, parseSource, type Lemma, type Predicate, type TopLevel } from '../language/parser'
import { buildRuntimeState, type RuntimeState } from '../logic/runtime'
import { KnowledgeBase } from '../logic/inference'
import { DEFAULT_PLANE, PLANES } from '../planes'
import type { Plane, Point } from '../planes/plane'
import { useKB, modulePage, wordStatements, type Namespace, type WordStatements } from './useKB'
import { usePlaneFigure, type FigurePage } from './usePlaneFigure'
import { axiomClaim, chosenFacts, clauseFacts } from './clauseFigure'
import { book } from '../language/book'
import { scopeOf } from '../language/library'
import { needsIn, withNeeds } from '../language/needs'
import { putAway } from './useTools'
import type { ToolId } from '../figure/tools'
import { bookOrder } from '../language/chapters'
import { planeTheory, theoryKb } from '../standing/theory'
import { statementKey, type Statement } from '../standing/standing'

export type { ConstructionState, Solution } from './usePlaneFigure'

const DEFAULT_SCRATCH = `circle a b c
equilateral a b c

? eq-length a b b c: equilateral a b c
? eq-length a b b c: circle a b c`

/** A statement singled out on a page, and where to draw it. */
export interface Asked {
  item: Statement['item']
  /** The module it is written in; none for one of the reader's own. */
  module?: string
  /** Its line (0-based), on a page that is text. */
  line?: number
}

/** Clauses one per paragraph, except that a lemma without a comment of its own joins the lemmas before it. */
function joinClauses(items: { source: string }[]): string {
  const isLemma = (src: string) => src.split('\n').find(line => !line.startsWith('#'))?.trimStart().startsWith('?') ?? false
  const together = (prev: string, cur: string) => isLemma(prev) && isLemma(cur) && !cur.startsWith('#')
  return items.map((item, i) => (i > 0 ? (together(items[i - 1].source, item.source) ? '\n' : '\n\n') : '') + item.source).join('')
}

/**
 * What is open: the book's contents, the scratchpad, a word's page or a module's; and the runtime,
 * geometry and plan derived from its text.
 */
export function useWorkspace() {
  const kbApi = useKB()
  const { kb, predicates, userClauses, clausesForPredicate } = kbApi

  /** The book's contents, the scratchpad, a word's page, or a module as written (`openPage`). */
  const mode = ref<'contents' | 'scratchpad' | 'predicate' | 'page'>('contents')
  const selectedPred = ref('')
  const selectedNamespace = ref<Namespace | ''>('')
  /** On a word's page, the modules its clauses are written in (useKB `ClauseItem.module`). */
  const pageModules = ref<string[]>([])
  const scratch = ref(DEFAULT_SCRATCH)
  const clause = ref('')

  const readOnly = computed(() =>
    mode.value === 'contents' || mode.value === 'page' || (mode.value === 'predicate' && selectedNamespace.value !== 'user'))

  /** The text shown in (and edited by) the editor. */
  const text = computed({
    get: () => mode.value === 'scratchpad' ? scratch.value : clause.value,
    set: (v: string) => {
      if (mode.value === 'scratchpad') { scratch.value = v; return }
      clause.value = v
      if (selectedNamespace.value === 'user') {
        const uc = kbApi.userClauseFor(selectedPred.value)
        if (uc) kbApi.updateUserClause(uc.id, v)
      }
    },
  })

  /** The contents: nothing to edit or draw. */
  function openContents() {
    mode.value = 'contents'
    selectedPred.value = ''
    selectedNamespace.value = ''
    clause.value = ''
  }

  function openScratchpad() {
    mode.value = 'scratchpad'
    selectedPred.value = ''
    selectedNamespace.value = ''
  }

  function openPredicate(name: string, ns: Namespace) {
    mode.value = 'predicate'
    selectedPred.value = name
    selectedNamespace.value = ns
    const clauses = clausesForPredicate(name, ns)
    clause.value = joinClauses(clauses)
    pageModules.value = [...new Set(clauses.flatMap(c => c.module ? [c.module] : []))]
  }

  /**
   * A module as it is written, read-only: its figure is the clause being read.
   */
  function openPage(id: Namespace) {
    const p = modulePage(id)
    if (!p) return
    mode.value = 'page'
    readingLine.value = 0
    selectedPred.value = p.about ?? ''
    selectedNamespace.value = id
    clause.value = p.source
  }

  function newUserPredicate(name: string): boolean {
    if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(name)) return false
    // A clause that parses and draws, to be rewritten: an empty body is a syntax error now.
    kbApi.addUserClause(`# ${say('contents.new-comment', { word: name })}\n${name} a b c:\n    circle a b c`)
    openPredicate(name, 'user')
    return true
  }

  function deleteSelected() {
    if (mode.value !== 'predicate' || selectedNamespace.value !== 'user') return
    const uc = kbApi.userClauseFor(selectedPred.value)
    if (uc) kbApi.deleteUserClause(uc.id)
    openScratchpad()
  }

  /**
   * A predicate's signature: its definition's argument names, or plain letters (what the contents
   * show). Its page draws this, not the head of its first clause, which may be an axiom such as
   * `eq-length a b b a` and draw nothing worth seeing.
   */
  const signature = computed(() => {
    if (mode.value === 'page') return predicates.value.find(p => p.name === selectedPred.value)?.args ?? null
    if (mode.value !== 'predicate') return null
    return predicates.value.find(p => p.name === selectedPred.value && p.namespace === selectedNamespace.value)?.args ?? null
  })

  /** The page's text, parsed; or where it fails to parse, and why. */
  const parsed = computed<{ items: TopLevel[] } | { error: { line: number; message: string } }>(() => {
    try { return { items: parseSource(text.value) } }
    catch (e) {
      return { error: { line: e instanceof ParseError ? e.line : 1, message: e instanceof Error ? e.message : String(e) } }
    }
  })
  const parseError = computed(() => 'error' in parsed.value ? parsed.value.error : null)
  /** The page's items, as last parsed (none while it does not parse). */
  const items = computed<TopLevel[]>(() => 'items' in parsed.value ? parsed.value.items : [])

  /**
   * A page as written draws the clause being read, not one word: the reading line (0-based, set by the
   * editor as scrolling settles) picks the last clause at or above it that is worth drawing
   * (clauseFigure.ts). Clauses with nothing to draw keep the figure before them. Before the first
   * drawable clause, the first one after.
   */
  const readingLine = ref(0)
  function setReadingLine(line: number) { readingLine.value = line }
  const drawable = (item: TopLevel) => clauseFacts(item, kb.value)
  /** The index, among the page's items, of the clause drawn: a number, so the figure changes only with it. */
  const drawnIndex = computed<number>(() => {
    if (mode.value !== 'page') return -1
    const list = items.value
    const at = readingLine.value + 1
    let found = -1, first = -1
    list.forEach((item, i) => {
      if (!drawable(item)) return
      if (first < 0) first = i
      if ((item.sourceRef?.startLine ?? Infinity) <= at) found = i
    })
    return found >= 0 ? found : first
  })
  /** The clause a page as written is drawing, if any. */
  const drawnClause = computed(() => drawnIndex.value >= 0 ? items.value[drawnIndex.value] : null)

  /**
   * A statement singled out: one of a word's, chosen in its list, or a line chosen on a page of text. It
   * is drawn in place of the page's figure, and, in a plane where it fails, on a figure where it does.
   */
  const asked = shallowRef<Asked | null>(null)
  function ask(a: Asked | null) { asked.value = a }
  /** The figures it fails on, by plane, as its marks have them (set by the page). */
  const counterexamples = shallowRef<Readonly<Record<string, Map<string, Point>>>>({})
  function setCounterexamples(by: Readonly<Record<string, Map<string, Point>>>) { counterexamples.value = by }
  // Reading on, or opening something else, puts it away.
  watch([mode, selectedPred, selectedNamespace, drawnIndex, text], () => { asked.value = null }, { flush: 'sync' })

  const pageKey = () => `${mode.value}:${selectedNamespace.value}:${selectedPred.value}:${drawnIndex.value}:${asked.value ? statementKey(asked.value.item) : ''}`

  // While the text does not parse (a line half typed), the page keeps its last figure.
  let lastGood: { page: string; runtime: RuntimeState | null } | null = null

  const runtime = computed<RuntimeState | null>(() => {
    if (!kb.value) return null
    const page = pageKey()
    if ('error' in parsed.value) return lastGood?.page === page ? lastGood.runtime : null
    const rt = buildRuntime(parsed.value.items)
    lastGood = { page, runtime: rt }
    return rt
  })

  function buildRuntime(parsed: TopLevel[]): RuntimeState | null {
    try {
      if (asked.value) {
        // One of the reader's own, about a word of theirs, is read with the page's rules.
        const rt = buildRuntimeState(kb.value, asked.value.module ? [] : parsed.filter(i => i.kind === 'rule'))
        rt.configuration.addFacts(chosenFacts(asked.value.item, rt.kb))
        return rt
      }
      if (mode.value === 'scratchpad') return buildRuntimeState(kb.value, parsed)
      if (!clause.value.trim()) return null
      if (mode.value === 'page') {
        const rt = buildRuntimeState(kb.value, parsed.filter(i => i.kind !== 'rule'))
        const item = drawnClause.value
        if (item) rt.configuration.addFacts(drawable(item) ?? [])
        return rt
      }
      const isUser = selectedNamespace.value === 'user'
      const base = isUser
        ? new KnowledgeBase(kb.value.allRules().filter(r => r.head.name !== selectedPred.value))
        : kb.value
      const rt = buildRuntimeState(base, isUser ? parsed : parsed.filter(i => i.kind !== 'rule'))
      const firstRule = parsed.find((i): i is Extract<typeof i, { kind: 'rule' }> => i.kind === 'rule')
      const args = signature.value ?? firstRule?.rule.head.args
      if (args) rt.configuration.addFact({ name: selectedPred.value, args: [...args] })
      return rt
    } catch (e) {
      console.warn('Runtime construction error:', e)
      return null
    }
  }

  /** The plane the page is read in: the first of those chosen in the bar (useRoute.ts). */
  const plane = computed(() => PLANES[useRoute().planes.value[0]] ?? DEFAULT_PLANE)
  /** Its theory: the modules that hold in it (null: every one), standing/theory.ts. */
  const theory = computed(() => planeTheory(plane.value, kb.value))
  /** The library and the user's rules as the plane has them: what the page's `?` lines are checked with. */
  const checkingKb = computed(() => theoryKb(kb.value, theory.value))

  /** The planes the page is read in, the first of them `plane`, and the theory of each. */
  const planes = computed(() => useRoute().planes.value.map(id => PLANES[id]))
  const theories = computed(() => planes.value.map(p => planeTheory(p, kb.value)))
  /** Is a module in the theory of any of the planes? */
  const inReach = (module: string) => theories.value.some(th => th === null || th.has(module))
  /** The book's contents as the planes have them: the chapters they have modules in, with those modules, in order. */
  const contents = computed(() => bookOrder(book.chapters.map(c => c.chapter), book.modules, new Set(book.modules.map(m => m.id).filter(inReach))))

  /**
   * On a word's page, what the library says of the word, in the modules the planes have; its definition
   * always. Null on any other page.
   */
  const wordPage = computed<WordStatements | null>(() => {
    if (mode.value !== 'predicate' || selectedNamespace.value === 'user') return null
    const all = wordStatements(selectedPred.value), here = (ss: Statement[]) => ss.filter(s => inReach(s.module))
    return { definition: all.definition, axioms: here(all.axioms), concludes: here(all.concludes), assumes: here(all.assumes) }
  })

  /** The facts the page states, for a question about its own figure. */
  const stated = (): Predicate[] => items.value.flatMap(i => i.kind === 'goal' ? [{ name: i.pred.name, args: [...i.pred.args] }] : [])

  // ── what the scratchpad is proved from, and drawn with: chosen in the bar ──

  /** The modules its `needs` line names (none: the whole book). */
  const needs = computed(() => mode.value === 'scratchpad' ? needsIn(scratch.value) ?? [] : [])
  function setNeeds(modules: readonly string[]) { scratch.value = withNeeds(scratch.value, modules) }
  /** Those, and what they need in turn; null for the whole book. */
  const scope = computed<ReadonlySet<string> | null>(() => needs.value.length ? scopeOf(needs.value, book.modules)! : null)
  /** The tools put away; the book's own figures are drawn with all of them. */
  const away = computed<ReadonlySet<ToolId>>(() => mode.value === 'scratchpad' ? putAway.value : new Set())

  // ── what is drawn, whatever the plane (usePlaneFigure.ts) ──

  /** The page's own `?` lines, checked or not: what it says, so which relations are in play. */
  const statement = computed<Lemma[]>(() => {
    const only = asked.value?.item
    if (only) return only.kind === 'lemma' ? [only.lemma] : []
    return items.value.flatMap(i => i.kind === 'lemma' ? [i.lemma] : [])
  })
  /** The axiom being read, as a lemma: its conclusion from its conditions. */
  const claim = computed(() => {
    const item = asked.value ? asked.value.item : mode.value === 'page' ? drawnClause.value : null
    const module = asked.value ? asked.value.module : selectedNamespace.value
    const lemma = item && module ? axiomClaim(item, kb.value) : null
    return lemma ? { lemma, module: module! } : null
  })
  const page: FigurePage = { kb, runtime, key: () => pageKey(), statement, claim, shown: counterexamples, written: computed(() => readOnly.value), scope, away }

  /** Lines (0-based) of the page's `?` lines that check (✓) in each plane, set by the page as verdicts arrive. */
  const verifiedLines = shallowRef<Readonly<Record<string, ReadonlySet<number>>>>({})
  function setVerified(planeId: string, lines: Iterable<number>) {
    const next = new Set(lines), now = verifiedLines.value[planeId]
    const same = now ? next.size === now.size && [...next].every(l => now.has(l)) : next.size === 0
    if (!same) verifiedLines.value = { ...verifiedLines.value, [planeId]: next }
  }
  /** The page's figure in a plane, with the marks of the page's own lemmas that check there. */
  function figureIn(at: Readonly<Ref<Plane>>) {
    return usePlaneFigure(at, page, computed(() => {
      const lines = verifiedLines.value[at.value.id]
      return lines?.size ? items.value.flatMap(i => i.kind === 'lemma' && lines.has((i.sourceRef?.startLine ?? 1) - 1) ? [i.lemma] : []) : []
    }))
  }
  /** The figure in the first plane. */
  const primary = figureIn(plane)
  const { extraction, facts, figure, construction, drawing, solution, setConstruction } = primary

  return {
    kb, predicates, userClauses, contents,
    mode, selectedPred, selectedNamespace, pageModules, readOnly, text, signature,
    parseError, items, runtime, plane, planes, theory, theories, checkingKb, extraction, facts, figure, construction, drawing, solution, setConstruction, setVerified,
    openContents, openScratchpad, openPredicate, openPage, newUserPredicate, deleteSelected,
    needs, setNeeds, scope,
    readingLine, setReadingLine, drawnClause, stated, asked, ask, setCounterexamples, wordPage, primary, figureIn,
  }
}
