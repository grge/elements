import { ref, computed, shallowRef, watch } from 'vue'
import { settings } from './useSettings'
import { say } from '../text'
import { ParseError, parseSource, type Lemma, type TopLevel } from '../language/parser'
import { buildRuntimeState, type RuntimeState } from '../logic/runtime'
import { KnowledgeBase, type GroundPredicate } from '../logic/inference'
import { showRule } from '../logic/rules'
import { extract, inPlane } from '../figure/extraction'
import { DEFAULT_PLANE, PLANES } from '../planes'
import { drawFigure, type Figure } from '../figure/figure'
import { marksNow, mergedMarks } from './useClosure'
import { buildModel, execute, plan as planConstruction, realise, unconstructed, type ConstructionModel, type ConstructionPlan, type Point } from '../figure/planner'
import { solve, type WitnessModel } from '../figure/solver'
import { meaningOf, wordOf } from '../figure/words'
import { factKey, type DrawableFact } from '../figure/extraction'
import { useKB, libraryLemmas, modulePage, type Namespace } from './useKB'
import { lemmasIn, planeTheory, theoryKb } from '../standing/theory'

/** The current construction of the figure: the planned program and its parameters. */
export interface ConstructionState {
  model: ConstructionModel
  plan: ConstructionPlan
  params: number[]
  /** False when no configuration satisfying every fact was found: not constructible this way. */
  valid: boolean
  /**
   * Where it was last drawn. Each intersection keeps the branch it took there; without this a redraw
   * would take branches from wherever the points last were, on another page or before an edit, and a
   * point could land on the other intersection, where the construction cannot go on (STUCK).
   */
  coords?: Map<string, Point>
}

/**
 * How far from holding a fact may be in a solved figure and still count as met: a thousandth (of a
 * radian, about 0.06°, or of the figure's scale), far below what a figure shows, and above where the
 * solver stops (an energy of 1e-4 leaves residuals near 3e-4). One it fails to meet is off by far more.
 */
const SOLVED_TOL = 1e-3

/** A figure drawn by the solver: its positions, and the facts the construction leaves to it. */
export interface Solution {
  witness: WitnessModel
  /** Each fact the plan does not construct, the point said to be solved for it, and whether it holds. */
  facts: { fact: DrawableFact; point: string; holds: boolean }[]
  /** The solved points. */
  points: ReadonlySet<string>
}

const DEFAULT_SCRATCH = `circle a b c
equilateral a b c

? eq-length a b b c: equilateral a b c
? eq-length a b b c: circle a b c`

/** Clauses one per paragraph, except that a lemma without a comment of its own joins the lemmas before it. */
function joinClauses(items: { source: string }[]): string {
  const isLemma = (src: string) => src.split('\n').find(line => !line.startsWith('#'))?.trimStart().startsWith('?') ?? false
  const together = (prev: string, cur: string) => isLemma(prev) && isLemma(cur) && !cur.startsWith('#')
  return items.map((item, i) => (i > 0 ? (together(items[i - 1].source, item.source) ? '\n' : '\n\n') : '') + item.source).join('')
}

/**
 * The current "page": either the scratchpad or one predicate from the knowledge base,
 * plus the runtime / geometry / plan derived from its text.
 */
export function useWorkspace() {
  const kbApi = useKB()
  const { kb, predicates, userClauses, clausesForPredicate, chapters } = kbApi

  /** The scratchpad, a word's page, or a page of the book as written (`openPage`). */
  const mode = ref<'scratchpad' | 'predicate' | 'page'>('scratchpad')
  const selectedPred = ref('')
  const selectedNamespace = ref<Namespace | ''>('')
  /** On a word's page, the modules its clauses are written in (useKB `ClauseItem.module`). */
  const pageModules = ref<string[]>([])
  const scratch = ref(DEFAULT_SCRATCH)
  const clause = ref('')

  const readOnly = computed(() =>
    mode.value === 'page' || (mode.value === 'predicate' && selectedNamespace.value !== 'user'))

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
   * A page of the book as it is written, read-only: for a page that owns no words, whose rules and
   * lemmas no word page is its own (the parallel postulate). Its figure is the word it is about.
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
   * editor as scrolling settles) picks the last clause at or above it that is worth drawing.
   *   a definition   its word, as the word's page draws it;
   *   a lemma        its hypotheses, its claim marked once it checks;
   *   an axiom       its conditions, its conclusion marked by the axiom itself.
   * Clauses with nothing to draw (no conditions, a symmetry, the exchange of equal points) keep the
   * figure before them. Before the first drawable clause, the first one after.
   */
  const readingLine = ref(0)
  function setReadingLine(line: number) { readingLine.value = line }
  const drawable = (item: TopLevel): GroundPredicate[] | null => {
    const eq = (p: { name: string }) => p.name === 'eq-point'
    if (item.kind === 'lemma') {
      return item.lemma.hypotheses.length ? item.lemma.hypotheses.map(h => ({ name: h.name, args: [...h.args] })) : null
    }
    if (item.kind !== 'rule') return null
    const r = item.rule
    const status = kb.value.definitions().get(r.head.name)
    if (status?.kind === 'definition' && showRule(status.clause) === showRule(r)) return [{ name: r.head.name, args: [...r.head.args] }]
    if (!r.body.length || r.body.some(eq) || r.body.every(b => b.name === r.head.name)) return null
    return r.body.map(b => ({ name: b.name, args: [...b.args] }))
  }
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

  const pageKey = () => `${mode.value}:${selectedNamespace.value}:${selectedPred.value}:${drawnIndex.value}`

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

  /** The plane the page is read in (the settings' plane switch). */
  const plane = computed(() => PLANES[settings.plane] ?? DEFAULT_PLANE)
  /** Its theory: the modules that hold in it (null: every one), standing/theory.ts. */
  const theory = computed(() => planeTheory(plane.value, kb.value))
  /**
   * The page's knowledge base as the plane has it: its own rules (the user's) and those of the modules
   * that hold there. The figure's marks are merged by it, so the disk never draws an equality only the
   * parallel postulate proves.
   */
  const planeKb = computed(() => runtime.value ? theoryKb(runtime.value.kb, theory.value) : null)
  /** The library and the user's rules as the plane has them: what the page's `?` lines are checked with. */
  const checkingKb = computed(() => theoryKb(kb.value, theory.value))
  /** As the Euclidean plane has them: what the contents' thumbnails, drawn in it, are drawn with. */
  const euclideanKb = computed(() => theoryKb(kb.value, planeTheory(DEFAULT_PLANE, kb.value)))

  /** The page's facts unfolded: what the planner builds from, what is drawn, what cannot be read (in the plane). */
  const extraction = computed(() => {
    if (!runtime.value) return { constraints: [], depicted: [], unread: [], outline: [] }
    try { return inPlane(extract(runtime.value.kb, runtime.value.configuration.allFacts()), plane.value) }
    catch (e) { console.warn('Geometry extraction error:', e); return { constraints: [], depicted: [], unread: [], outline: [] } }
  })
  /** The constraints the planner builds the figure from. */
  const facts = computed(() => extraction.value.constraints)

  /** Lines (0-based) of the page's `?` lines that check (✓), set by the page as verdicts arrive. */
  const verifiedLines = shallowRef<ReadonlySet<number>>(new Set())
  function setVerified(lines: Iterable<number>) {
    const next = new Set(lines)
    const same = next.size === verifiedLines.value.size && [...next].every(l => verifiedLines.value.has(l))
    if (!same) verifiedLines.value = next
  }
  /** Lemmas whose marks the figure takes: the book's, and the page's own that check. */
  /**
   * On a page as written, the axiom being read, as a lemma: its conclusion from its conditions. It marks
   * the figure of its conditions as a ✓ lemma would (triangles between parallels hatched alike), in a
   * plane whose theory has its module: in one that does not, it says nothing true there.
   */
  const axiomRead = computed<Lemma | null>(() => {
    const item = drawnClause.value
    if (mode.value !== 'page' || item?.kind !== 'rule' || item.rule.head.name === 'false') return null
    const status = kb.value.definitions().get(item.rule.head.name)
    if (status?.kind === 'definition' && showRule(status.clause) === showRule(item.rule)) return null
    const th = theory.value
    if (th !== null && !th.has(selectedNamespace.value)) return null
    return { head: item.rule.head, hypotheses: item.rule.body }
  })
  const provenLemmas = computed<Lemma[]>(() => {
    const own = 'items' in parsed.value
      ? parsed.value.items.flatMap(i => i.kind === 'lemma' && verifiedLines.value.has((i.sourceRef?.startLine ?? 1) - 1) ? [i.lemma] : [])
      : []
    // In a plane other than the Euclidean, only the library's lemmas whose proofs rest within its theory.
    return [...lemmasIn(libraryLemmas, theory.value), ...own, ...(axiomRead.value ? [axiomRead.value] : [])]
  })

  /** The page's own `?` lines, checked or not: what it says, so which relations are in play. */
  const statement = computed<Lemma[]>(() => [
    ...('items' in parsed.value ? parsed.value.items.flatMap(i => i.kind === 'lemma' ? [i.lemma] : []) : []),
    ...(axiomRead.value ? [axiomRead.value] : []),
  ])

  // What the figure draws. Never throw from here: the page renders from this, and a render error
  // tears down the whole page in production, editor included, which loses focus mid-typing.
  const drawn = computed(() => {
    if (!runtime.value) return null
    try { return drawFigure(planeKb.value ?? runtime.value.kb, extraction.value, provenLemmas.value, statement.value, settings.marksAside) }
    catch (e) { console.warn('Figure error:', e); return null }
  })
  // Its marks merged by the forward closure (useClosure.ts): at once if the answer is remembered,
  // otherwise when the worker answers; until then only the marks that cannot change are drawn.
  const merged = shallowRef<{ from: Figure; figure: Figure } | null>(null)
  watch(drawn, f => {
    const k = planeKb.value
    if (!f || !k || marksNow(k, extraction.value, f).settled) return
    mergedMarks(k, extraction.value, f)
      .then(m => { if (drawn.value === f) merged.value = { from: f, figure: m } })
      .catch(e => console.warn('Closure error:', e))
  }, { immediate: true })
  const figure = computed(() => {
    const f = drawn.value, k = planeKb.value
    if (!f || !k) return f
    if (merged.value?.from === f) return merged.value.figure
    return marksNow(k, extraction.value, f).figure
  })

  // Positions from the last drawing: re-planning after an edit keeps points where they were. Only on
  // the same page: another page's points are another figure's, and a page opens on its own figure
  // (the one its thumbnail shows), not one shaped by the page read before it.
  let lastCoords: Map<string, Point> | undefined
  let coordsPage = '', coordsPlane = ''
  const construction = shallowRef<ConstructionState | null>(null)
  watch(facts, fs => {
    // Points are kept only on the same page in the same plane: a Euclidean figure's points are no start for the disk's.
    if (pageKey() !== coordsPage || plane.value.id !== coordsPlane) { lastCoords = undefined; coordsPage = pageKey(); coordsPlane = plane.value.id }
    if (fs.length === 0) { construction.value = null; return }
    try {
      const model = buildModel(fs, runtime.value?.configuration.allFacts().flatMap(f => f.args) ?? [])
      const cp = planConstruction(model, { plane: plane.value })
      const r = realise(cp, { previous: lastCoords })
      const coords = r.valid ? r.drawing.coords : undefined
      if (coords) lastCoords = coords
      construction.value = { model, plan: cp, params: r.params, valid: r.valid, coords }
    } catch (e) {
      console.warn('Construction planning error:', e)
      construction.value = null
    }
  }, { immediate: true })

  /** The construction carried out with its current parameters (failure and violations included). */
  const drawing = computed(() => {
    const c = construction.value
    if (!c) return null
    try {
      const d = execute(c.plan, c.params, { previous: c.coords ?? lastCoords })
      if (!d.failure) lastCoords = d.coords
      return d
    } catch (e) { console.warn('Construction execution error:', e); return null }
  })

  /**
   * A figure the construction cannot carry out is solved numerically, and says so: which facts the
   * plan does not construct, the point each is said to place, and whether the solved figure meets
   * it. Solved once per construction model, here, so the page and the figure agree.
   */
  const solution = computed<Solution | null>(() => {
    const c = construction.value
    if (!c || c.valid) return null
    try {
      // From the construction's own attempt: it places every point it can, on the right side of
      // every order, and misses only what it does not construct; random starts can settle where an
      // angle condition holds vacuously (an extension point on the vertex, or beyond the wrong one).
      const tried = execute(c.plan, c.params).coords
      const witness = solve(c.model, undefined, tried.size === c.model.points.length ? tried : undefined, undefined, c.plan.plane)
      const scale = Math.max(1, ...[...witness.coords.values()].map(p => Math.hypot(...p)))
      const written = new Map(extraction.value.constraints.map(f => [factKey(f), f]))
      const facts = unconstructed(c.plan).map(u => {
        const at = u.fact.args.map(p => witness.coords.get(p))
        // Met as closely as a solver can meet it, not exactly (SOLVED_TOL).
        const r = meaningOf(wordOf(u.fact)!, c.plan.plane.measures)
        const ps = at as Point[]
        const holds = at.every(Boolean) && !!r && (r.residual ? !(r.residual(c.plan.plane.measures, ps) > SOLVED_TOL) : r.holds(c.plan.plane.measures, ps, SOLVED_TOL * scale))
        return { fact: written.get(factKey(u.fact)) ?? { ...u.fact, depth: 0 }, point: u.point, holds }
      })
      return { witness, facts, points: new Set(facts.map(f => f.point)) }
    } catch (e) { console.warn('Solver error:', e); return null }
  })

  function setConstruction(c: ConstructionState) {
    construction.value = c
  }

  return {
    kb, predicates, userClauses, chapters,
    mode, selectedPred, selectedNamespace, pageModules, readOnly, text, signature,
    parseError, items, runtime, plane, theory, checkingKb, euclideanKb, extraction, facts, figure, construction, drawing, solution, setConstruction, setVerified,
    openScratchpad, openPredicate, openPage, newUserPredicate, deleteSelected,
    readingLine, setReadingLine, drawnClause,
  }
}
