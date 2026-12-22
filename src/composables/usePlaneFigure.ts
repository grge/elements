/**
 * A page's figure in a plane: its facts unfolded, what is drawn of them, its construction and, when that
 * cannot be carried out, its solution. The page has one for the plane it is read in, and, when several
 * planes are side by side, one for each (PlaneFigure.vue).
 */
import { computed, shallowRef, watch, type Ref } from 'vue'
import { settings } from './useSettings'
import { marksNow, mergedMarks } from './useClosure'
import { libraryLemmas } from './useKB'
import type { Lemma } from '../language/parser'
import type { RuntimeState } from '../logic/runtime'
import { KnowledgeBase } from '../logic/inference'
import { extract, factKey, inPlane, type DrawableFact } from '../figure/extraction'
import { drawFigure, type Figure } from '../figure/figure'
import { buildModel, execute, plan as planConstruction, realise, unconstructed, type ConstructionModel, type ConstructionPlan, type Point } from '../figure/planner'
import { solve, type WitnessModel } from '../figure/solver'
import { toolsOf, without, type ToolId } from '../figure/tools'
import { meaningOf, wordOf } from '../figure/words'
import type { Plane } from '../planes/plane'
import { unreadIn } from '../standing/discovery'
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
  /** A figure to show as it is, which the construction does not give (a counterexample the solver found). */
  found?: Map<string, Point>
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
  /** Shown as it was found, a statement's counterexample: nothing to say of how it was solved. */
  found?: boolean
}

/** What a page says, whatever the plane: what each plane's figure is drawn from. */
export interface FigurePage {
  /** The library and the reader's rules. */
  kb: Readonly<Ref<KnowledgeBase>>
  /** The page's facts and rules (null while there are none). */
  runtime: Readonly<Ref<RuntimeState | null>>
  /** What is drawn, as a key: while it is the same, points stay where they are. */
  key: () => string
  /** What the page says, checked or not: which relations are in play. */
  statement: Readonly<Ref<readonly Lemma[]>>
  /** The axiom being read, as a lemma, and its module: it marks the figure where the module holds. */
  claim: Readonly<Ref<{ lemma: Lemma; module: string } | null>>
  /** The page is the book's: a plane that does not read all its words draws none of it, where a page being written draws what it can. */
  written: Readonly<Ref<boolean>>
  /** The modules the page is proved from, when it names some: the figure's marks rest on no others. */
  scope: Readonly<Ref<ReadonlySet<string> | null>>
  /** The tools put away: the figure is planned with the plane's others. */
  away: Readonly<Ref<ReadonlySet<ToolId>>>
  /** Figures to show as they are, by plane: where the statement being asked about fails. */
  shown: Readonly<Ref<Readonly<Record<string, Map<string, Point>>>>>
}

/** How far a figure's points may be from those asked for and still be them. */
const SAME = 1e-3

/** `own`: the page's own lemmas that check in the plane. */
export function usePlaneFigure(plane: Readonly<Ref<Plane>>, page: FigurePage, own: Readonly<Ref<readonly Lemma[]>>) {
  const { runtime } = page
  /** The plane's theory: the modules that hold in it (null: every one), standing/theory.ts; of those, the ones the page is proved from. */
  const theory = computed(() => {
    const theory = planeTheory(plane.value, page.kb.value), scope = page.scope.value
    return scope && theory ? new Set([...scope].filter(m => theory.has(m))) : scope ?? theory
  })
  /** The plane with the tools in hand: what the figure is planned with. */
  const inHand = computed(() => without(plane.value, page.away.value))
  /**
   * The page's knowledge base as the plane has it: its own rules (the user's) and those of the modules
   * that hold there. The figure's marks are merged by it, so the disk never draws an equality only the
   * parallel postulate proves.
   */
  const planeKb = computed(() => runtime.value ? theoryKb(runtime.value.kb, theory.value) : null)

  /** Does the page say something this plane does not read (a right angle, in the projective plane)? */
  const meaningless = computed(() => {
    const rt = runtime.value
    return !!rt && page.written.value && unreadIn(rt.configuration.allFacts().map(f => f.name), page.kb.value, plane.value).length > 0
  })
  /** The page's facts unfolded: what the planner builds from, what is drawn, what cannot be read (in the plane). */
  const extraction = computed(() => {
    if (!runtime.value || meaningless.value) return { constraints: [], depicted: [], unread: [], outline: [] }
    try { return inPlane(extract(runtime.value.kb, runtime.value.configuration.allFacts()), plane.value) }
    catch (e) { console.warn('Geometry extraction error:', e); return { constraints: [], depicted: [], unread: [], outline: [] } }
  })
  /** The constraints the planner builds the figure from. */
  const facts = computed(() => extraction.value.constraints)

  /**
   * The axiom being read marks the figure of its conditions as a ✓ lemma would (triangles between
   * parallels hatched alike), in a plane whose theory has its module: in one that does not, it says
   * nothing true there.
   */
  const claim = computed(() => {
    const c = page.claim.value, th = theory.value
    return c && (th === null || th.has(c.module)) ? [c.lemma] : []
  })
  /**
   * Lemmas whose marks the figure takes: the book's whose proofs rest within the plane's theory, the
   * page's own that check, and the axiom being read.
   */
  const provenLemmas = computed<Lemma[]>(() => [...lemmasIn(libraryLemmas, theory.value), ...own.value, ...claim.value])
  const statement = computed<Lemma[]>(() => [...page.statement.value, ...claim.value])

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
  const shown = computed(() => page.shown.value[plane.value.id])
  watch([facts, shown, inHand], ([fs, asked]) => {
    // Points are kept only on the same page in the same plane: a Euclidean figure's points are no start for the disk's.
    if (page.key() !== coordsPage || plane.value.id !== coordsPlane) { lastCoords = undefined; coordsPage = page.key(); coordsPlane = plane.value.id }
    if (fs.length === 0) { construction.value = null; return }
    try {
      const model = buildModel(fs, runtime.value?.configuration.allFacts().flatMap(f => f.args) ?? [])
      const cp = planConstruction(model, { plane: inHand.value })
      const r = realise(cp, { previous: asked ?? lastCoords })
      // A figure asked for that the construction does not carry out (the solver's) is shown as found.
      const there = !asked || [...asked].every(([p, at]) => { const q = r.drawing.coords.get(p); return !q || Math.hypot(q[0] - at[0], q[1] - at[1]) < SAME })
      if (!there) { construction.value = { model, plan: cp, params: r.params, valid: false, found: asked }; return }
      // With tools put away, points left where the others had put them still meet every fact, by no
      // construction: what the tools in hand do not give, they do not draw.
      const valid = r.valid && (inHand.value === plane.value || !unconstructed(cp).length)
      const coords = valid ? r.drawing.coords : undefined
      if (coords) lastCoords = coords
      construction.value = { model, plan: cp, params: r.params, valid, coords }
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
    if (!c || c.valid || impossible.value) return null
    if (c.found) return { witness: { coords: c.found, energy: 0 }, facts: [], points: new Set(), found: true }
    try {
      // From the construction's own attempt: it places every point it can, on the right side of
      // every order, and misses only what it does not construct; random starts can settle where an
      // angle condition holds vacuously (an extension point on the vertex, or beyond the wrong one).
      // Where the attempt already meets every fact (a tool was put away), the points stay.
      const attempt = execute(c.plan, c.params), tried = attempt.coords, whole = tried.size === c.model.points.length
      const witness = whole && !attempt.failure && !attempt.violations.length ? { coords: tried, energy: 0 }
        : solve(c.model, undefined, whole ? tried : undefined, undefined, c.plan.plane)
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

  /** In a finite plane, where every figure is tried: is there none? Then nothing is drawn, on any page. */
  const impossible = computed(() => !!plane.value.finite && !!construction.value && !construction.value.valid && !construction.value.found)

  /** When the figure cannot be constructed with the tools in hand but could be with all of them: those it lacks. */
  const lacking = computed<ReadonlySet<ToolId>>(() => {
    const c = construction.value
    if (!c || c.valid || inHand.value === plane.value) return new Set()
    try {
      const whole = planConstruction(c.model, { plane: plane.value })
      return realise(whole).valid ? new Set([...toolsOf(whole)].filter(t => page.away.value.has(t))) : new Set()
    } catch { return new Set() }
  })

  function setConstruction(c: ConstructionState) {
    construction.value = c
  }

  return { plane, theory, meaningless, impossible, extraction, facts, figure, construction, drawing, solution, shown, lacking, setConstruction }
}
export type PlaneFigureState = ReturnType<typeof usePlaneFigure>
