/**
 * Ruler-and-compass construction planning, execution and dragging, in a plane (planes/plane.ts). The
 * planner names no word and computes no geometry of its own: which loci a fact gives is the word
 * table's (words.ts, `loci`), what they are as curves the plane's tools (`Tools`), where curves meet
 * and how a point sits on one the substrate's (planes/substrate.ts), and whether a fact holds the
 * plane's measures (words.ts, `holds`).
 *
 * A figure is given by facts the construction model reads (words.ts). The planner turns them
 * into a straight-line program: each point is either free (2 parameters), on one locus (1 parameter),
 * or where two loci meet (no parameters, a choice of intersection). Loci are built from points
 * already placed:
 *
 *   line      through two placed points of a collinear group
 *   circle    about a placed centre, with the radius of any placed segment of equal length
 *             (the compass carries a length: Euclid I.2 shows this is no stronger than the collapsing compass)
 *   bisector  perpendicular bisector of two placed points the new point is equidistant from
 *
 * in a plane where equal segments are slides (the affine plane), instead of circles, a segment's other
 * end where it slides to, or the point halfway between two;
 *
 * and from angles, parallels and areas (architecture.md, *From facts to a figure*), among them a right
 * angle's: the perpendicular at its vertex, and the circle on its arms (Thales).
 *
 * Every fact the figure states is a CHECK, evaluated on every frame by the word table's `holds`. One
 * used to place a point holds by construction; one not used that keeps holding is a dependency (a
 * theorem), and one that fails is reported.
 * Order facts (words whose checks choose an `order`: between) are not equations: they choose which intersection to take, and restrict where
 * a point may slide on a line (the parameter is measured within the allowed interval).
 *
 * The order of construction is chosen by an exact search (dynamic programming over the set of placed
 * points) that maximises the number of equations used, then prefers named points over auxiliary ones as
 * free inputs, and earlier-mentioned points as inputs. Initial parameters are sampled (seeded, so the
 * figure is stable), the valid sample that reads best (`legibility`) is kept and then improved by a
 * short local search; no numerical solver is involved.
 *
 * In a finite plane (planes/finite/) the steps say how a figure can be thought of as built, but where its
 * points are is found by trying places (finite.ts): a figure's parameters are then every point's place, in
 * the order of the steps, and any point can be dragged.
 *
 * Background: constructive constraint solving by loci intersection (e.g. Gao & Chou, "Solving geometric
 * constraint systems I/II", 1998); detecting dependencies on witness configurations (Michelucci &
 * Foufou, 2006); the same "each point defined by at most two loci" diagrams as AlphaGeometry (2024).
 */

import type { GroundPredicate } from '../logic/inference'
import { displayName, isAuxiliary } from '../logic/names'
import { WORDS, meaningOf, wordOf, type ModelReader } from './words'
import { depictionOf } from './depiction'
import type { LociContext } from './loci'
import { clearest, everyFigure, nearest, type Sought } from './finite'
import type { Locus, Plane, Point } from '../planes/plane'
import { DEFAULT_PLANE } from '../planes'
import { angleBetween, atInfinity, circumcircle, clipToRim, insideRim, pullInside, distance as dist, intersect, offCurve, onRay, paramOf, pointAt, toLine, toSegment, type Curve } from '../planes/substrate'
import { UnionFind, mergeLines, segmentKey, segmentEnds } from './classes'
import { listed, say } from '../text'

export type { Locus, Point, Curve }

// ───────────────────────────── model ─────────────────────────────

export interface ConstructionModel {
  /** Points in order of first mention. */
  points: string[]
  /** Collinear groups with at least three points (two points carry no equation). */
  lines: string[][]
  /** Classes of segments of equal length, each with at least two segments. */
  lengths: [string, string][][]
  between: [string, string, string][]
  /** Rays a-b and c-d that run to one end. */
  together: [string, string, string, string][]
  /** Pairs of points that must not coincide. */
  distinct: [string, string][]
  /** Measure facts (equal angles, turns, areas, ratios, …): some place a point by a locus (words.ts, `loci`); all are checked. */
  measures: { name: string; args: string[] }[]
  /** The facts read, each held to by the drawing (words.ts `holds`). */
  facts: GroundPredicate[]
}

/**
 * The construction model of some facts. `written`, the points of the facts as the page writes them
 * (`parallel-through a b p q`), come first, in that order: the planner gives freedom to earlier points,
 * so a construction's inputs stay its inputs, rather than whichever points its definition happens to
 * mention first (`copy-angle a b p p b q` mentions p and b before a).
 */
export function buildModel(facts: readonly GroundPredicate[], written: readonly string[] = []): ConstructionModel {
  const points: string[] = []
  const see = (p: string) => { if (!points.includes(p)) points.push(p) }
  const mentioned = new Set(facts.flatMap(f => wordOf(f) ? f.args : []))
  written.filter(p => mentioned.has(p)).forEach(see)
  const groups: { points: Set<string>; depth: number }[] = []
  const segments = new UnionFind()
  const between: [string, string, string][] = []
  const together: ConstructionModel['together'] = []
  const distinct: [string, string][] = []
  const measures: { name: string; args: string[] }[] = []

  const equal = (a: string, b: string, c: string, d: string) => {
    if (a !== b && c !== d) segments.union(segmentKey(a, b), segmentKey(c, d))
  }
  const read: GroundPredicate[] = []
  const reader: ModelReader = {
    collinear: pts => { const set = new Set(pts); if (set.size >= 3) groups.push({ points: set, depth: 0 }) },
    equal,
    between: (a, b, c) => { if (new Set([a, b, c]).size === 3) between.push([a, b, c]) },
    together: (a, b, c, d) => { together.push([a, b, c, d]) },
    distinct: (a, b) => { if (a !== b) distinct.push([a, b]) },
    measure: (name, args) => measures.push({ name, args: [...args] }),
  }

  for (const f of facts) {
    // One with no `read` is a finite plane's (extraction.ts, `inPlane`): only checked.
    const relation = wordOf(f)
    if (!relation) continue
    f.args.forEach(see)
    relation.read?.(f.args, reader)
    read.push({ name: f.name, args: [...f.args] })
  }


  // Named points first, then auxiliary ones, each in order of mention.
  points.sort((x, y) => Number(isAuxiliary(x)) - Number(isAuxiliary(y)))
  const order = (pts: Iterable<string>) => [...pts].sort((x, y) => points.indexOf(x) - points.indexOf(y))
  return {
    points,
    lines: mergeLines(groups).map(g => order(g.points)),
    lengths: segments.classes().filter(c => c.length >= 2).map(c => c.map(segmentEnds)),
    between,
    together,
    distinct,
    measures,
    facts: read,
  }
}

// ───────────────────────────── loci and plans ─────────────────────────────

export type Step =
  | { kind: 'free'; point: string }
  | { kind: 'on'; point: string; locus: Locus }
  | { kind: 'meet'; point: string; loci: [Locus, Locus] }

/** A fact the drawing is held to, at the step that places its last point. */
export interface Check { step: number; fact: GroundPredicate }

export interface ConstructionPlan {
  steps: Step[]
  /**
   * Every fact the model read, checked at the step that places its last point; one the construction
   * itself guarantees passes. Two kinds also choose: `between` picks the intersection and bounds a
   * slider, `distinct` rules out "the other intersection".
   */
  checks: Check[]
  dof: number
  /** Number of equations the figure states, and how many the plan uses to place points. */
  equations: number
  used: number
  /** The plane it is planned in: its tools gave the loci, and its measures check the facts. */
  plane: Plane
}

/** The words whose facts give loci, by the order their loci come in (words.ts, `loci`). */
const LOCI_ORDERS = [...new Set([...WORDS.values()].flatMap(w => [w, ...(w.otherwise ?? [])].flatMap(m => m.loci?.map(l => l.order) ?? [])))].sort((x, y) => x - y)

/** The loci a word's facts give in a plane: those of its meaning there, if that has its own. */
const lociOf = (name: string, plane: Plane) => { const w = WORDS.get(name); return (w && meaningOf(w, plane.measures)?.loci) ?? w?.loci ?? [] }

/** Loci available to point p once the points in `placed` (in this order) are placed, among those the plane's tools give. */
function lociFor(model: ConstructionModel, p: string, placed: readonly string[], plane: Plane, banned?: ReadonlySet<string>, euclid = false): Locus[] {
  const isPlaced = new Set(placed)
  const rank = (q: string) => placed.indexOf(q)
  const out: Locus[] = []
  // Where equal segments are slides, one places its end outright: both its loci come first, so that a
  // line through the same point does not take the parallel's place unless it says the same.
  if (plane.tools.gives.has('slid')) out.push(...slides(model, p, isPlaced, rank))
  for (const line of model.lines) {
    if (!line.includes(p)) continue
    const on = line.filter(q => q !== p && isPlaced.has(q)).sort((x, y) => rank(x) - rank(y))
    if (on.length >= 2) out.push({ kind: 'line', through: [on[0], on[1]] })
  }
  // What each measure fact gives p, by the word table, in its words' order.
  const ctx: LociContext = { p, placed: q => isPlaced.has(q), rank, lines: model.lines, between: model.between, together: model.together }
  for (const order of LOCI_ORDERS) {
    for (const m of model.measures) {
      for (const l of lociOf(m.name, plane)) if (l.order === order) out.push(...l.of(m.args, ctx))
    }
  }
  for (const cls of model.lengths) {
    const complete = cls.filter(([a, b]) => isPlaced.has(a) && isPlaced.has(b))
    const others = cls
      .filter(([a, b]) => (a === p) !== (b === p))
      .map(([a, b]) => a === p ? b : a)
      .filter(q => isPlaced.has(q))
      .sort((x, y) => rank(x) - rank(y))
    if (complete.length > 0) {
      // With Euclid's moves only, the compass opens from the centre itself (the collapsing compass).
      for (const c of others) out.push({ kind: 'circle', center: c, radius: (euclid && complete.find(s => s.includes(c))) || complete[0] })
    } else {
      for (let i = 1; i < others.length; i++) out.push({ kind: 'bisector', of: [others[0], others[i]] })
    }
  }
  // Two straight loci through the same placed point meet only there: the rays of two copied angles
  // at one vertex, a line and a ray from a point on it. They are not two conditions on p but one
  // condition between the angles, which another point must take up; so of such loci only the first
  // counts.
  // The same locus twice (a perpendicular bisector from equal lengths and from equal base angles)
  // is one condition too.
  // Two parallels to one line, through two placed points, never meet (or are one line): they are one
  // condition between the points, not two on p (Playfair). So are a line and a parallel to it, and the
  // heights two equal areas give over one base.
  // Likewise two circles about one placed centre never meet (or are one circle): one condition
  // between their radii.
  // And two circles through the same two placed points meet nowhere else, nor two that touch each
  // other at one: one condition again.
  const kept: Locus[] = []
  for (const l of out) {
    if (banned?.has(lociKey(p, l)) || !plane.tools.gives.has(l.kind)) continue
    if (euclid && !(l.kind === 'line' || (l.kind === 'circle' && l.radius.includes(l.center)))) continue
    const through = pivots(l)
    if (through.length && kept.some(k => pivots(k).some(q => through.includes(q)))) continue
    const hub = centre(l)
    if (hub && kept.some(k => centre(k) === hub)) continue
    if (kept.some(k => crossed(k, l))) continue
    const round = onCircle(l)
    if (round.length && kept.some(k => onCircle(k).filter(q => round.includes(q)).length >= 2 || tangent(k, l))) continue
    if (kept.some(k => sameLocus(k, l))) continue
    const way = direction(l)
    if (way && kept.some(k => { const d = direction(k); return d && one([...d, ...way], model.lines) })) continue
    kept.push(l)
  }
  return kept
}

/**
 * What equal segments give p where they are slides or half turns: the end of a placed segment carried to
 * a placed point (the parallel through it, and how far along), or the point halfway between two.
 */
function slides(model: ConstructionModel, p: string, isPlaced: ReadonlySet<string>, rank: (q: string) => number): Locus[] {
  const out: Locus[] = []
  for (const cls of model.lengths) {
    const complete = cls.find(([a, b]) => isPlaced.has(a) && isPlaced.has(b))
    const others = cls.filter(([a, b]) => (a === p) !== (b === p)).map(([a, b]) => a === p ? b : a)
      .filter(q => isPlaced.has(q)).sort((x, y) => rank(x) - rank(y))
    if (complete) for (const from of others) out.push({ kind: 'parallel', through: from, to: complete }, { kind: 'slid', from, by: complete })
    else if (others.length > 1) out.push({ kind: 'line', through: [others[0], others[1]] }, { kind: 'halfway', of: [others[0], others[1]] })
  }
  return out
}

const lociKey = (p: string, l: Locus) => `${p} ${JSON.stringify(l)}`

function sameLocus(a: Locus, b: Locus): boolean {
  if (a.kind === 'bisector' && b.kind === 'bisector') return new Set([...a.of, ...b.of]).size === 2
  return JSON.stringify(a) === JSON.stringify(b)
}

/** The placed points a straight locus always passes through (none for a circle or a perpendicular bisector). */
export function pivots(l: Locus): string[] {
  switch (l.kind) {
    case 'line': return [...l.through]
    case 'parallel': return [l.through]
    case 'angle': case 'angle-bisector': return [l.vertex]
    case 'perpendicular': return [l.at]
    case 'drop': case 'limiting': return [l.from]
    case 'turned': return [l.through]
    default: return []
  }
}

/** The placed line a straight locus runs along: itself, or the one it is parallel to. */
function direction(l: Locus): readonly [string, string] | null {
  return l.kind === 'line' ? l.through : l.kind === 'parallel' ? l.to : l.kind === 'area' ? l.base : null
}
/** Are these points of one line of the figure? */
const one = (ps: readonly string[], lines: readonly (readonly string[])[]) => new Set(ps).size === 2 || lines.some(l => ps.every(p => l.includes(p)))

/** The placed points a circle not about a point always passes through (none for any other locus). */
function onCircle(l: Locus): readonly string[] {
  return l.kind === 'through' ? l.points : l.kind === 'across' ? l.through : l.kind === 'touching' ? [l.circle[0], l.through] : []
}

/** Two circles that touch each other where they pass through one placed point: both touch one circle there, or both cross one at right angles there. */
function tangent(k: Locus, l: Locus): boolean {
  const same = (x: readonly string[], y: readonly string[]) => x.every(q => y.includes(q))
  if (k.kind === 'touching' && l.kind === 'touching') return k.circle[0] === l.circle[0] && same(k.circle, l.circle)
  return k.kind === 'across' && l.kind === 'across' && same(k.circle, l.circle) && k.through.some(q => l.through.includes(q) && l.circle.includes(q))
}

/** A conic, and a line through two of its points or a conic through four of them: they meet nowhere else. */
function crossed(k: Locus, l: Locus): boolean {
  if (k.kind !== 'through-five') return l.kind === 'through-five' && crossed(l, k)
  return pivots(l).filter(q => (k.points as readonly string[]).includes(q)).length === 2 || (l.kind === 'through-five' && l.points.filter(q => k.points.includes(q)).length >= 4)
}

/** The placed point a circular locus is about, when it is about one (null otherwise). */
export function centre(l: Locus): string | null {
  switch (l.kind) {
    case 'circle': case 'proportional': return l.center
    case 'quadrance': {
      const to = new Set(l.terms.map(t => t.to))
      return to.size === 1 && l.terms.reduce((s, t) => s + t.sign, 0) !== 0 ? [...to][0] : null
    }
    default: return null
  }
}

/**
 * Does the locus exist whatever the placed points are (short of their coinciding)? A line through a
 * point, or a circle about a placed point whose radius is a length of the figure, always does. A
 * circle whose radius is computed may have none (a quadrance leg longer than its hypotenuse), and a
 * circle through three points none when they are on a line: those exist only as figures witness them.
 * Every kind must answer, so that a new kind is classified when it is added.
 */
export function locusAlwaysExists(l: Locus): boolean {
  switch (l.kind) {
    case 'line': case 'parallel': case 'perpendicular': case 'bisector': case 'angle': case 'angle-bisector':
    case 'drop': case 'turned': case 'area': case 'slid': case 'scaled': case 'halfway': case 'quarter': return true
    case 'circle': case 'thales': case 'proportional': case 'apollonius': case 'seen': return true
    // A difference of quadrances: a line. Otherwise a circle whose radius squared may be negative.
    case 'quadrance': return l.terms.reduce((s, t) => s + t.sign, 0) === 0
    case 'touching': case 'across': case 'limiting': case 'horocycle': return true
    // The point of a cross-ratio can be at infinity, and five points can be on two lines.
    case 'through': case 'cross-ratio': case 'through-five': return false
    default: { const unknown: never = l; return unknown }
  }
}

function countEquations(model: ConstructionModel, plane: Plane): number {
  // An equal segment is one equation, a length; where it is a slide, two, a direction and how far, or
  // one when a line of the figure already gives the direction.
  const slid = plane.tools.gives.has('slid')
  const equal = (first: [string, string], s: [string, string]) =>
    !slid || model.lines.some(l => [...first, ...s].every(q => l.includes(q))) ? 1 : 2
  return model.lines.reduce((s, l) => s + l.length - 2, 0)
    + model.lengths.reduce((s, c) => s + c.slice(1).reduce((n, seg) => n + equal(c[0], seg), 0), 0)
    + model.measures.reduce((s, m) => { const w = WORDS.get(m.name); return s + ((w && meaningOf(w, plane.measures)?.equations?.(m.args, model.lines)) ?? Number(w?.equation ?? 0)) }, 0)
}

const DP_LIMIT = 18

/** Where a slider on a ray starts, as a fraction of the arm it was copied along: just off the vertex. */
const RAY_START = 0.02

export interface PlanOptions {
  /** Points that must be free inputs (placed before anything constrains them). */
  free?: string[]
  /**
   * Euclid's moves only: a line through two placed points, a circle about a placed point through
   * another (the collapsing compass), and where they meet, or any point on one. A figure that still
   * draws is a ruler-and-compass construction by its own clauses; one that does not is drawn with
   * the planner's help (carried lengths, copied angles, perpendiculars, parallels, areas).
   */
  euclid?: boolean
  /**
   * Steps already taken, kept exactly as they are: their points come first, placed as these steps place
   * them, and the plan places the rest after them. A written proof's construction is planned so, after
   * the figure of what is above it, so that it can only place its new points (constructionStep.ts).
   */
  after?: readonly Step[]
  /** The plane to plan in (the default plane, the Euclidean, if none). */
  plane?: Plane
}

/**
 * Choose the order of construction. Cost, compared lexicographically and summed over steps:
 *   1. degrees of freedom (= equations not used; every equation used removes one)
 *   2. degrees of freedom given to auxiliary points (inputs should be named points)
 *   3. text position of points given freedom (earlier-mentioned points are the natural inputs)
 * A point with two loci available is placed at once: delaying it can never use more equations.
 */
export function plan(model: ConstructionModel, options: PlanOptions = {}): ConstructionPlan {
  if (options.plane?.finite) return planOnce(model, options, new Set())
  // Two loci can be one curve because of a theorem the planner cannot see from the facts' shapes: a
  // point on a circle about the midpoint of a-c, and the right angle it makes at a and c (Thales).
  // Then they are one condition, not two. Found by carrying the plan out; that locus is set aside for
  // that point and the order chosen again.
  const banned = new Set<string>()
  for (let i = 0; i <= model.points.length; i++) {
    const cp = planOnce(model, options, banned)
    const same = coincidentLocus(cp)
    if (!same || banned.has(same)) return cp
    banned.add(same)
  }
  return planOnce(model, options, banned)
}

/** Samples a plan is tried on for loci that coincide. */
const COINCIDENCE_SAMPLES = 3

/**
 * The key of the second locus of a meet whose two loci are one curve in every sample that reaches it
 * (they always are, so a theorem makes them one), or null.
 */
function coincidentLocus(cp: ConstructionPlan): string | null {
  if (!cp.steps.some(s => s.kind === 'meet')) return null
  const sample = sampler(cp, 11)
  let found: string | null = null
  for (let i = 0; i < COINCIDENCE_SAMPLES; i++) {
    const f = execute(cp, sample()).failure
    if (!f?.coincident) return null
    const step = cp.steps[f.step]
    if (step.kind !== 'meet') return null
    const key = lociKey(step.point, step.loci[1])
    if (found && found !== key) return null
    found = key
  }
  return found
}

function planOnce(model: ConstructionModel, options: PlanOptions, banned: ReadonlySet<string>): ConstructionPlan {
  const plane = options.plane ?? DEFAULT_PLANE
  const pts = model.points
  const n = pts.length
  const prefix = new Map((options.after ?? []).filter(s => pts.includes(s.point)).map(s => [s.point, s] as const))
  const forced = [...prefix.keys(), ...(options.free ?? []).filter(p => pts.includes(p) && !prefix.has(p))]
  const index = new Map(pts.map((p, i) => [p, i]))

  type Cost = [number, number, number]
  const add = (a: Cost, b: Cost): Cost => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
  const less = (a: Cost, b: Cost) => a[0] !== b[0] ? a[0] < b[0] : a[1] !== b[1] ? a[1] < b[1] : a[2] < b[2]
  const stepCost = (p: string, placed: string[]): Cost => {
    const dof = 2 - Math.min(2, lociFor(model, p, placed, plane, banned, options.euclid).length)
    return [dof, isAuxiliary(p) ? dof : 0, dof > 0 ? index.get(p)! : 0]
  }

  const order: string[] = [...forced]
  const rest = pts.filter(p => !forced.includes(p))

  if (n <= DP_LIMIT) {
    const memo = new Map<number, { cost: Cost; next: string | null }>()
    const maskOf = (placed: string[]) => placed.reduce((m, p) => m | (1 << index.get(p)!), 0)
    const best = (placed: string[]): { cost: Cost; next: string | null } => {
      const remaining = rest.filter(p => !placed.includes(p))
      if (remaining.length === 0) return { cost: [0, 0, 0], next: null }
      const mask = maskOf(placed)
      const hit = memo.get(mask)
      if (hit) return hit
      const determined = remaining.find(p => lociFor(model, p, placed, plane, banned, options.euclid).length >= 2)
      const candidates = determined ? [determined] : remaining
      let result = { cost: [Infinity, Infinity, Infinity] as Cost, next: null as string | null }
      for (const p of candidates) {
        const c = add(stepCost(p, placed), best([...placed, p]).cost)
        if (less(c, result.cost)) result = { cost: c, next: p }
      }
      memo.set(mask, result)
      return result
    }
    for (let next = best(order).next; next; next = best(order).next) order.push(next)
  } else {
    // Large figures: greedy with the same preferences.
    while (order.length < n) {
      const remaining = rest.filter(p => !order.includes(p))
      remaining.sort((x, y) => {
        const cx = stepCost(x, order), cy = stepCost(y, order)
        return less(cx, cy) ? -1 : less(cy, cx) ? 1 : 0
      })
      order.push(remaining[0])
    }
  }

  // Build the steps with concrete loci. Loci beyond the two that place a point need no checks of
  // their own: they come from the facts, and every fact is checked.
  const steps: Step[] = []
  order.forEach((p, k) => {
    const given = prefix.get(p)
    if (given) { steps.push(given); return }
    const loci = lociFor(model, p, order.slice(0, k), plane, banned, options.euclid)
    if (loci.length === 0) steps.push({ kind: 'free', point: p })
    else if (loci.length === 1) steps.push({ kind: 'on', point: p, locus: loci[0] })
    else steps.push({ kind: 'meet', point: p, loci: [loci[0], loci[1]] })
  })
  const stepOf = (p: string) => order.indexOf(p)
  const checks = model.facts.map(fact => ({ step: Math.max(...fact.args.map(stepOf)), fact }))
  const dof = steps.reduce((s, st) => s + (st.kind === 'free' ? 2 : st.kind === 'on' ? 1 : 0), 0)
  const equations = countEquations(model, plane)
  return { steps, checks, dof, equations, used: 2 * n - dof, plane }
}

/** Parameters each step takes. */
export function paramCount(step: Step): number {
  return step.kind === 'free' ? 2 : step.kind === 'on' ? 1 : 0
}

// ───────────────────────────── curves ─────────────────────────────

/** The curve of a locus that `point` is on (or nearest), in a plane: of an angle's two rays, the one it took. */
export function curveNear(locus: Locus, at: Map<string, Point>, point: Point, plane: Plane = DEFAULT_PLANE): Curve | null {
  const cs = plane.tools.curvesOf(locus, at)
  return cs.length ? cs.reduce((best, c) => offCurve(point, c) < offCurve(point, best) ? c : best) : null
}

/**
 * Where on a line (as a parameter t, point = p + t d) the order facts allow point `x` to be. Returns the
 * interval and the order facts it accounts for (those whose other two points lie on the line).
 */
function lineDomain(x: string, curve: Curve, orders: Check[], at: Map<string, Point>, tol: number): { domain: [number, number]; applied: Set<Check> } {
  let lo = -Infinity, hi = Infinity
  const applied = new Set<Check>()
  const tOf = (q: Point) => paramOf(curve, q)
  for (const order of orders) {
    const [a, b, c] = order.fact.args
    const others = [a, b, c].filter(q => q !== x)
    if (others.length !== 2 || others.some(q => !at.has(q))) continue
    if (others.some(q => offCurve(at.get(q)!, curve) > tol)) continue  // not on this line: a check instead
    const [tA, tB, tC] = [a, b, c].map(q => q === x ? NaN : tOf(at.get(q)!))
    let range: [number, number]
    if (x === b) range = [Math.min(tA, tC), Math.max(tA, tC)]
    else if (x === a) range = tC >= tB ? [-Infinity, tB] : [tB, Infinity]   // a beyond b, away from c
    else range = tA <= tB ? [tB, Infinity] : [-Infinity, tB]                // c beyond b, away from a
    lo = Math.max(lo, range[0]); hi = Math.min(hi, range[1])
    applied.add(order)
  }
  return { domain: [lo, hi], applied }
}

/** Map a slider parameter s to a position t within [lo, hi] (s in [0,1] if bounded, s >= 0 if a ray). */
/** A slider's position on its line. Only a line unbounded both ways reads the sign of s. */
/**
 * Where a slider's value puts its point along its line. An order bounds the slider at a point, which
 * it must stay off (`between` is strict: the book's orders come with `distinct`): it stops a little
 * short (ORDER_MARGIN), as a point on a ray stops off its vertex, so a drag past the bound leaves the
 * point beside it, not on it.
 */
function tFromS(s: number, [lo, hi]: [number, number]): number {
  const m = ORDER_MARGIN
  if (isFinite(lo) && isFinite(hi)) return lo + Math.min(1 - m, Math.max(m, Math.abs(s))) * (hi - lo)
  if (isFinite(lo)) return lo + Math.max(m, Math.abs(s))
  if (isFinite(hi)) return hi - Math.max(m, Math.abs(s))
  return s
}

/** Where lines close up, a slider's value is a way round, 0 to 2π, whatever its line's part: as a share of the whole. */
const share = (turn: number) => ((turn / (2 * Math.PI)) % 1 + 1) % 1

/** How far short of a bounding point a slider stops: of the interval, or of the line's defining length. */
const ORDER_MARGIN = 0.02

function sFromT(t: number, [lo, hi]: [number, number]): number {
  if (isFinite(lo) && isFinite(hi)) return hi > lo ? Math.min(1, Math.max(0, (t - lo) / (hi - lo))) : 0
  if (isFinite(lo)) return Math.max(0, t - lo)
  if (isFinite(hi)) return Math.max(0, hi - t)
  return t
}

// ───────────────────────────── execution ─────────────────────────────

export interface Drawing {
  coords: Map<string, Point>
  /** The construction cannot be carried out from here on (e.g. two circles do not meet). */
  /** Where it stopped, and why; `coincident` when the two loci of a meet were one curve. */
  failure?: { step: number; point: string; reason: string; coincident?: boolean }
  /** Facts that do not hold in this drawing. */
  violations: { step: number; what: string }[]
  /**
   * The choices nothing decided (no previous or desired position): at each, the step, how many ways
   * there were and which was taken. A search backtracks over them (`search`).
   */
  decisions: { step: number; ways: number; took: number }[]
}

/** A locus in words, with points as they are shown (`d₁`). */
export function describeLocus(l: Locus): string {
  const n = (ps: readonly string[]) => ps.map(displayName).join('')
  switch (l.kind) {
    case 'line': return say('locus.line', { line: n(l.through) })
    case 'circle': return say('locus.circle', { centre: displayName(l.center), radius: n(l.radius) })
    case 'bisector': return say('locus.bisector', { segment: n(l.of) })
    case 'parallel': return say('locus.parallel', { line: n(l.to), point: n([l.through]) })
    case 'angle': {
      const v = { vertex: displayName(l.vertex), angle: n(l.angle), arm: n([l.vertex, l.from]) }
      return l.supplement ? say('locus.arm-supplement', v) : say('locus.arm', v)
    }
    case 'angle-bisector': {
      const v = { angle: n([l.arms[0], l.vertex, l.arms[1]]) }
      return l.outer ? say('locus.outer-bisector', v) : say('locus.angle-bisector', v)
    }
    case 'area': return say('locus.area', { base: n(l.base), area: n(l.area) })
    case 'thales': return say('locus.thales', { diameter: n(l.ends) })
    case 'drop': return say('locus.drop', { point: n([l.from]), line: n(l.onto) })
    case 'perpendicular': return say('locus.perpendicular', { line: n([l.at, l.to]), point: n([l.at]) })
    case 'through': return say('locus.through', { points: n(l.points) })
    case 'touching': return say('locus.touching', { point: n([l.through]), circle: n(l.circle), at: n([l.circle[0]]) })
    case 'across': return say('locus.across', { points: n(l.through), circle: n(l.circle) })
    case 'limiting': return l.away ? say('locus.limiting-back', { point: n([l.from]), ray: n(l.like) }) : say('locus.limiting', { point: n([l.from]), ray: n(l.like) })
    case 'horocycle': return say('locus.horocycle', { point: n([l.through]), ray: n(l.about) })
    case 'cross-ratio': return l.like ? say('locus.cross-ratio', { three: n(l.on), four: n(l.like) }) : say('locus.harmonic', { three: n(l.on) })
    case 'through-five': return say('locus.conic', { points: n(l.points) })
    case 'proportional': return say('locus.proportional', { centre: n([l.center]), first: n(l.over), second: n(l.times[0]), third: n(l.times[1]) })
    case 'apollonius': return say('locus.apollonius', { from: n([l.from]), to: n([l.to]), first: n(l.ratio[0]), second: n(l.ratio[1]) })
    case 'quadrance': {
      // Read with the point's side positive: Σ s·Q(p, t) = known.
      const flip = l.terms.reduce((a, t) => a + t.sign, 0) < 0 || (l.terms.length === 2 && l.terms[0].sign < 0)
      const terms = l.terms.map(t => ({ to: t.to, sign: flip ? -t.sign : t.sign }))
      const [plus, minus] = flip ? [l.minus, l.plus] : [l.plus, l.minus]
      const known = [...plus.map((s, i) => `${i ? ' + ' : ''}Q(${n(s)})`), ...minus.map((s, i) => `${i || plus.length ? ' − ' : '−'}Q(${n(s)})`)].join('') || '0'
      const [t, u] = terms
      if (terms.length === 1) return say('locus.quadrance', { centre: n([t.to]), quadrance: known })
      if (t.sign === u.sign) return say('locus.quadrance-sum', { from: n([t.to]), to: n([u.to]), quadrance: known, segment: n([t.to, u.to]) })
      return say('locus.quadrance-difference', { from: n([t.to]), to: n([u.to]), quadrance: known, segment: n([t.to, u.to]) })
    }
    case 'scaled': return say('locus.scaled', { segment: n(l.by), point: n([l.from]), first: n(l.times[0]), second: n(l.times[1]) })
    case 'slid': return say('locus.slid', { segment: n(l.by), point: n([l.from]) })
    case 'halfway': return say('locus.halfway', { segment: n(l.of) })
    case 'quarter': return say('locus.quarter', { point: n([l.from]) })
    case 'turned': {
      const v = { point: n([l.through]), line: n(l.base), first: n(l.turn.slice(0, 2)), second: n(l.turn.slice(2)) }
      return l.sign > 0 ? say('locus.turned', v) : say('locus.turned-back', v)
    }
    case 'seen': return say('locus.seen', { segment: n(l.ends), first: n(l.turn.slice(0, 2)), second: n(l.turn.slice(2)) })
  }
}

/** A fact as it is shown: `eq-length a d₁ b c`. */
export function describeFact(f: GroundPredicate): string {
  return `${f.name} ${f.args.map(displayName).join(' ')}`
}

export interface ExecuteOptions {
  /** Previous positions: where the order facts leave a choice of intersection, take the nearest. */
  previous?: Map<string, Point>
  /**
   * Where nothing says which branch to take (no previous or desired position), which way to take at
   * each such choice in turn: of two intersections, of a locus's two curves, or which way a slider runs
   * along a line unbounded both ways. Missing entries take the first way.
   */
  branches?: readonly number[]
  /**
   * Where the ways at each such choice start, in turn, as fractions of a turn: way k of `branches` is
   * way k + ⌊start·ways⌋ of the choice, counted round. Without it every drawing prefers the first way,
   * and sampled figures all take the same crossing (`configurations`).
   */
  starts?: (choice: number) => number
  /** Desired positions: choose parameters that put each point as near as possible to these. */
  targets?: Map<string, Point>
  /** Called with the parameters actually used (useful together with `targets`). */
  onParams?: (params: number[]) => void
}

export function execute(cp: ConstructionPlan, params: readonly number[], options: ExecuteOptions = {}): Drawing {
  if (cp.plane?.finite) return laidOut(cp, params, options)
  const at = new Map<string, Point>()
  const violations: Drawing['violations'] = []
  const decisions: Drawing['decisions'] = []
  /** A choice nothing decided: record it, and take the way `branches` says (the first by default), counted from `starts`. */
  const decide = (step: number, ways: number): number => {
    const took = Math.min(options.branches?.[decisions.length] ?? 0, ways - 1)
    const start = options.starts ? Math.floor(options.starts(decisions.length) * ways) : 0
    decisions.push({ step, ways, took })
    return (took + start) % ways
  }
  const plane = cp.plane ?? DEFAULT_PLANE
  const used: number[] = []
  let pi = 0
  let scale = 1e-9
  const tol = () => 1e-7 * Math.max(1, scale)

  for (let k = 0; k < cp.steps.length; k++) {
    const step = cp.steps[k]
    const x = step.point
    const here = cp.checks.filter(c => c.step === k)
    const orders = here.filter(c => wordOf(c.fact)?.chooses === 'order' && new Set(c.fact.args).size === 3)
    const target = options.targets?.get(x)
    let pos: Point | null = null
    let decided = new Set<Check>()   // order facts the construction itself guarantees
    const fail = (reason: string, coincident?: boolean): Drawing => {
      options.onParams?.(used)
      return { coords: at, failure: { step: k, point: x, reason, ...(coincident ? { coincident } : {}) }, violations, decisions }
    }

    if (step.kind === 'free') {
      pos = target ? [...target] : [params[pi], params[pi + 1]]
      // In a plane with a rim, a free point is inside it: one dragged out stays just within; parameters
      // that put it outside make no figure.
      const rim = plane.domain.rim
      if (rim !== undefined && !insideRim(pos, rim)) {
        if (!target) return fail(say('stuck.outside', { point: displayName(x) }))
        pos = pullInside(pos, rim)
      }
      used.push(pos[0], pos[1]); pi += 2
    } else if (step.kind === 'on') {
      // A locus of two rays (an angle) takes the one nearest where the point is wanted or was; a fresh
      // figure takes the first.
      const curves = plane.tools.curvesOf(step.locus, at)
      if (!curves.length) return fail(say('stuck.degenerate', { locus: describeLocus(step.locus) }))
      const near = target ?? options.previous?.get(x)
      let chosen = curves.length === 1 ? curves[0]
        : near ? curves.reduce((best, c) => offCurve(near, c) < offCurve(near, best) ? c : best)
        : curves[decide(k, curves.length)]
      // In a plane with a rim (the disk), the part of the curve inside it, between its parameters there.
      // Where lines close up (the sphere), an order says which part of the line the point is on.
      const closed = plane.tools.part
      if (closed && chosen.kind === 'circle' && !chosen.arc) {
        for (const { fact } of orders) {
          const others = fact.args.filter(q => q !== x)
          if (!others.every(q => at.has(q) && offCurve(at.get(q)!, chosen) <= tol())) continue
          const [a, b, c] = fact.args.map(q => q === x ? null : at.get(q)!)
          const stretch = closed(a, b, c)
          if (stretch) { chosen = stretch; break }
        }
      }
      const whole: [number, number] | null = chosen.kind === 'circle' && chosen.arc ? [0, Math.abs(chosen.arc.sweep)] : null
      const clipped = plane.domain.rim === undefined ? { curve: chosen, bounds: whole } : clipToRim(chosen, plane.domain.rim)
      if (!clipped) return fail(say('stuck.locus-outside', { locus: describeLocus(step.locus) }))
      const { curve, bounds } = clipped
      if (curve.kind === 'line' || bounds) {
        const found = lineDomain(x, curve, orders, at, tol())
        // A ray's point stays off its vertex: there it would make an angle with an arm of no length. So
        // does a point on an arc, off its ends.
        const ray = (curve.kind === 'line' && curve.ray) || (curve.kind === 'circle' && !!curve.arc)
        let domain: [number, number] = ray ? [Math.max(RAY_START, found.domain[0]), found.domain[1]] : found.domain
        if (bounds) domain = [Math.max(domain[0], bounds[0]), Math.min(domain[1], bounds[1])]
        const applied = found.applied
        if (domain[0] > domain[1] + 1e-12) return fail(say('stuck.order', { locus: describeLocus(step.locus) }))
        decided = applied
        // On a line unbounded both ways, a slider may run either way from its defining point; which
        // is a choice like a branch, unless a position decides it.
        const either = !isFinite(domain[0]) && !isFinite(domain[1]) && !target && !options.previous?.get(x)
        const s = target ? sFromT(paramOf(curve, target), domain)
          : either && decide(k, 2) === 1 ? -params[pi] : closed ? share(params[pi]) : params[pi]
        const t = tFromS(s, domain)
        pos = pointAt(curve, t)
        used.push(closed ? s * 2 * Math.PI : s)
      } else {
        const theta = target ? paramOf(curve, target) : params[pi]
        pos = pointAt(curve, theta)
        // A conic can run out of the plane, or off its canvas.
        if (Number.isNaN(pos[0]) || (curve.kind === 'path' && !insideRim(pos, plane.domain.rim ?? Infinity))) return fail(say('stuck.locus-outside', { locus: describeLocus(step.locus) }))
        used.push(theta)
      }
      pi += 1
    } else {
      const [us, vs] = step.loci.map(l => plane.tools.curvesOf(l, at))
      const loci = () => listed(step.loci.map(describeLocus))
      const rim = plane.domain.rim
      if (!us.length || !vs.length) return fail(say('stuck.point-degenerate', { point: displayName(x) }))
      // Every pair of curves (an angle's locus is two rays); a point on a ray must be on its half.
      const found: Point[] = []
      let same = 0
      for (const u of us) for (const v of vs) {
        const f = intersect(u, v)
        if (f === 'same') { same++; continue }
        // Where infinity is a point, straight circles meet there too.
        if (plane.domain.infinity && u.kind === 'line' && v.kind === 'line') f.push(plane.domain.infinity)
        found.push(...f.filter(c => onRay(c, u, tol()) && onRay(c, v, tol()) && (rim === undefined || insideRim(c, rim))))
      }
      if (same === us.length * vs.length) return fail(say('stuck.coincide', { loci: loci() }), true)
      if (found.length === 0) return fail(say('stuck.no-meeting', { loci: loci() }))
      const ok = found.filter(c => {
        at.set(x, c)
        const good = orders.every(({ fact }) => holdsAt(fact, at, plane, tol()))
        at.delete(x)
        return good
      })
      if (ok.length === 0) return fail(say('stuck.meeting-order', { loci: loci(), facts: orders.map(o => describeFact(o.fact)).join(', ') }))
      decided = new Set(orders)
      // "The other intersection": a meeting point on a point x must differ from is ruled out.
      // Or, on the sphere, opposite it: such points define no line, and names are kept apart as points that do.
      const coincides = (c: Point, q: string) => dist(c, at.get(q)!) <= tol() || (plane.measures.opposite?.(c, at.get(q)!) ?? 1) <= 1e-7
      const apart = here.filter(c => wordOf(c.fact)?.chooses === 'apart' && c.fact.args.includes(x))
        .map(({ fact: { args: [p, q] } }) => p === x ? q : p).filter(q => q !== x)
      const allowed = ok.filter(c => apart.every(q => !coincides(c, q)))
      if (allowed.length === 0) return fail(say('stuck.meeting-apart', { loci: loci(), points: apart.map(displayName).join(', '), point: displayName(x) }))
      // The drawing takes distinct names for distinct points: a meeting point already used is not one.
      const choices = allowed.filter(c => ![...at.keys()].some(q => coincides(c, q)))
      if (choices.length === 0) {
        const taken = [...at.keys()].filter(q => allowed.some(c => coincides(c, q)))
        return fail(say('stuck.meeting-taken', { loci: loci(), points: taken.map(displayName).join(', '), point: displayName(x) }))
      }
      const near = target ?? options.previous?.get(x)
      pos = near ? choices.reduce((best, c) => dist(c, near) < dist(best, near) ? c : best)
        : choices.length > 1 ? choices[decide(k, choices.length)] : choices[0]
    }

    at.set(x, pos)
    if (!plane.domain.infinity || !atInfinity(pos)) scale = Math.max(scale, Math.abs(pos[0]), Math.abs(pos[1]))

    // Every fact whose last point is now placed, except the orders the construction decided.
    for (const c of here) {
      if (decided.has(c)) continue
      if (!holdsAt(c.fact, at, plane, tol())) violations.push({ step: k, what: describeFact(c.fact) })
    }
  }
  options.onParams?.(used)
  return { coords: at, violations, decisions }
}

// ───────────────────────────── finite planes ─────────────────────────────

/** A plan's figure as one to be found by trying places (finite.ts). */
const sought = (cp: ConstructionPlan): Sought => ({ plane: cp.plane, facts: cp.checks.map(c => c.fact), names: cp.steps.map(s => s.point) })
const placesOf = (cp: ConstructionPlan, figure: ReadonlyMap<string, Point>): number[] => cp.steps.flatMap(s => figure.get(s.point)!)

/** A figure of a finite plane from its points' places: each the point of the plane there, and which facts do not hold. */
function laidOut(cp: ConstructionPlan, params: readonly number[], options: ExecuteOptions): Drawing {
  const { places, indexOf } = cp.plane.finite!
  const coords = new Map(cp.steps.map(({ point }, k): [string, Point] =>
    [point, places[indexOf(options.targets?.get(point) ?? [params[2 * k] ?? 0, params[2 * k + 1] ?? 0])][0]]))
  options.onParams?.(placesOf(cp, coords))
  return { coords, decisions: [], violations: cp.checks.filter(c => !holdsAt(c.fact, coords, cp.plane, 1e-7)).map(c => ({ step: c.step, what: describeFact(c.fact) })) }
}

/** Does a fact read by the model hold at these positions, to a tolerance, in a plane? One with no meaning there is not held to. */
function holdsAt(fact: GroundPredicate, at: ReadonlyMap<string, Point>, plane: Plane, tol: number): boolean {
  const meaning = meaningOf(wordOf(fact)!, plane.measures)
  return !meaning || meaning.holds(plane.measures, fact.args.map(p => at.get(p)!), tol)
}

/** How far a drawing got: a failure at a later step, or fewer violations, is nearer to a figure. */
const miss = (d: Drawing) => (d.failure ? 1e6 - d.failure.step * 1e3 : 0) + d.violations.length

/** Most branch assignments tried for one set of parameters. */
const MAX_TRIES = 64

/**
 * Carry out a plan, choosing branches by backtracking: take the first way at every choice nothing
 * decides; if a later step fails or a later fact does not hold, go back to the latest choice made at or
 * before that step that has a way left, take the next way, and carry on. A choice can be decided only
 * by facts that mention points placed after it (that the squares of a windmill stand outside the
 * triangle shows only where their lines cross), so the first way is a preference, not a commitment.
 * Deterministic: the same parameters (and `starts`) give the same figure. With `starts`, each choice
 * begins from the way it says rather than the first (ExecuteOptions). Returns the parameters as used (a
 * slider that ran the other way has its sign flipped) with the drawing, the first that satisfies every
 * fact, or else the one that got furthest.
 */
export function search(cp: ConstructionPlan, params: readonly number[], starts?: (choice: number) => number): { drawing: Drawing; params: number[] } {
  let branches: number[] = []
  let best: { drawing: Drawing; params: number[] } | null = null
  for (let tries = 0; tries < MAX_TRIES; tries++) {
    let used: number[] = []
    const drawing = execute(cp, params, { branches, starts, onParams: p => { used = p } })
    if (!best || miss(drawing) < miss(best.drawing)) best = { drawing, params: used }
    if (good(drawing)) return best
    const failed = drawing.failure?.step ?? Math.min(...drawing.violations.map(v => v.step))
    const ds = drawing.decisions
    let i = ds.length - 1
    while (i >= 0 && (ds[i].step > failed || ds[i].took + 1 >= ds[i].ways)) i--
    if (i < 0) break
    branches = [...ds.slice(0, i).map(d => d.took), ds[i].took + 1]
  }
  return best!
}

// ───────────────────────────── initial parameters ─────────────────────────────

function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6D2B79F5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** A finite plane's figure to be drawn: with the points there were where they were, if it can be; else the one that reads best. */
function settle(cp: ConstructionPlan, previous?: ReadonlyMap<string, Point>): Realisation {
  const figure = (previous?.size ? clearest(sought(cp), previous) : null) ?? clearest(sought(cp))
  const params = figure ? placesOf(cp, figure) : cp.steps.flatMap((_, k) => cp.plane.finite!.places[k % cp.plane.finite!.places.length][0])
  return { params, drawing: laidOut(cp, params, {}), valid: !!figure }
}

/** Below this spread, distinct points look like one. */
const MIN_SPREAD = 0.02

/** How well spread a drawing is: smallest distance between points relative to its size. */
function spread(coords: Map<string, Point>, plane: Plane = DEFAULT_PLANE): number {
  const ps = [...coords.values()].filter(p => !plane.domain.infinity || !atInfinity(p))
  if (ps.length < 2) return 1
  const { opposite } = plane.measures
  if (opposite && ps.some((p, i) => ps.some((q, j) => j > i && opposite(p, q) < MIN_SPREAD))) return 0
  let min = Infinity, diam = 0
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const d = dist(ps[i], ps[j]); min = Math.min(min, d); diam = Math.max(diam, d)
  }
  return diam > 0 ? min / diam : 0
}

/** What a figure draws through its points, from depiction's `draw` (figure.ts draws the same). */
interface Drawn { segments: [string, string][]; lines: string[][]; circles: { center: string | null; through: string[] }[]; conics: string[][] }

function drawnBy(cp: ConstructionPlan): Drawn {
  const out: Drawn = { segments: [], lines: [], circles: [], conics: [] }
  for (const { fact } of cp.checks) depictionOf(fact)?.draw?.(fact.args, {
    line: ps => { out.lines.push([...ps]) },
    segment: (a, c) => { out.segments.push([a, c]) },
    circle: (o, ps) => { out.circles.push({ center: o, through: [...ps] }) },
    circleThrough: ps => { out.circles.push({ center: null, through: [...ps] }) },
    ray: (a, b) => { out.lines.push([a, b]) },
    horocycle: () => {},
    conic: ps => { out.conics.push([...ps]) },
    angle: (a, b, c) => { out.segments.push([b, a], [b, c]) },
    arms: (a, b, c) => { out.segments.push([b, a], [b, c]) },
    sameLength: () => {},
  })
  return out
}

/**
 * How well a drawing reads: its worst near-miss. Relative to its size (the distance across its named
 * points), the nearest that two named points come, or that a named point comes to a segment, line or
 * circle drawn through others without being on it: a figure scores low when points crowd, a triangle
 * is a sliver (a corner close to the opposite side), or a point looks as if it lay on a line or circle
 * it is not on (one that is on it, to rounding, is not near it). And how nearly two drawn lines are
 * equal, parallel or perpendicular without being so: a figure scores low when it looks special, which
 * suggests a relation that is not there. An auxiliary point counts only if something drawn passes
 * through it. A line runs across the page, so a point near it reads less as on it than one near a
 * segment; it counts at half weight. A conic bends as gently as it can, and closes up on the page if it can.
 */
/** Closer than this (relative to the figure's size), a point is on what it is near. */
const ON = 1e-9
/** How a near-equality (a ratio's logarithm, an angle in radians) trades against crowding. */
const GENERIC = 2
/** Places along a conic where its bend is taken, and what a figure is worth when one runs off the page. */
const BENDS = 48, OPEN = 0.5

export function legibility(cp: ConstructionPlan, figure: Map<string, Point>, why?: (what: string, score: number) => void): number {
  // As it will be looked at: a figure on the sphere, from in front of it.
  const seen = cp.plane?.domain.viewed?.([...figure.values()])
  const coords = seen ? new Map([...figure.keys()].map((p, i) => [p, seen.points[i]] as [string, Point])) : figure
  // The points the figure shows: named ones, and auxiliary ones a drawn line or circle passes through
  // (a right angle's extension point).
  const drawn = drawnBy(cp)
  const onDrawn = new Set([...drawn.segments.flat(), ...drawn.lines.flat(), ...drawn.conics.flat(), ...drawn.circles.flatMap(c => [...(c.center ? [c.center] : []), ...c.through])])
  const named = [...coords.keys()].filter(p => !isAuxiliary(p) || onDrawn.has(p))
  if (named.length < 2) return 1
  const pairs: [string, number][] = []
  for (let i = 0; i < named.length; i++) for (let j = i + 1; j < named.length; j++)
    pairs.push([`${named[i]} near ${named[j]}`, dist(coords.get(named[i])!, coords.get(named[j])!)])
  const diam = Math.max(...pairs.map(([, d]) => d))
  if (diam === 0) return 0
  let worst = Infinity
  const visible = new Set(named)
  const shown = (ps: readonly string[]) => ps.every(p => visible.has(p))
  const at = (p: string) => coords.get(p)!
  // Distances count relative to the figure's size; ratios and angles count as they are, at a weight
  // (GENERIC) that trades them against crowding.
  const near = (d: number, what = '') => { if (d > ON * diam) { worst = Math.min(worst, d / diam); why?.(what, d / diam) } }
  const apart = (x: number, what = '') => { if (x > ON) { worst = Math.min(worst, GENERIC * x); why?.(what, GENERIC * x) } }
  for (const [what, d] of pairs) near(d, what)
  for (const p of named) {
    const q = at(p)
    for (const [a, b] of drawn.segments) {
      if (p === a || p === b || !shown([a, b])) continue
      near(toSegment(q, at(a), at(b)), `${p} near ${a}${b}`)
    }
    for (const line of drawn.lines) {
      if (line.includes(p) || !shown(line)) continue
      near(2 * toLine(q, at(line[0]), at(line[line.length - 1])), `${p} near line ${line.join('')}`)
    }
    for (const { center, through } of drawn.circles) {
      if (p === center || through.includes(p) || !shown([...(center ? [center] : []), ...through])) continue
      if (center) { near(Math.abs(dist(q, at(center)) - dist(at(through[0]), at(center))), `${p} near circle ${center}`); continue }
      const cc = through.length >= 3 ? circumcircle(at(through[0]), at(through[1]), at(through[2])) : null
      if (cc) near(Math.abs(dist(q, cc.c) - cc.r), `${p} near circle ${through.join('')}`)
    }
  }
  // A figure should look like any figure of its facts, not a special one: two finite straight lines
  // nearly but not exactly equal, or nearly but not exactly parallel or perpendicular, suggest a
  // relation that is not there (Euclid's triangle should not look isosceles or right-angled).
  // A line's length is the page's business, so only finite straight lines compare in length. Where a
  // plane has neither angles nor directions there is no such relation to suggest.
  const m = (cp.plane ?? DEFAULT_PLANE).measures, pieces = !m.angle && !m.crossing ? [] : [
    ...drawn.segments.map(([a, b]) => ({ a, b, finite: true })),
    ...drawn.lines.map(l => ({ a: l[0], b: l[l.length - 1], finite: false })),
  ].filter(({ a, b }) => shown([a, b]))
  for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) {
    const s = pieces[i], t = pieces[j]
    const lu = dist(at(s.a), at(s.b)), lv = dist(at(t.a), at(t.b))
    if (lu === 0 || lv === 0) continue
    const turn = angleBetween(at(s.a), at(s.b), at(t.a), at(t.b))   // 0 to π/2
    const pair = `${s.a}${s.b} and ${t.a}${t.b}`
    if (s.finite && t.finite) apart(Math.abs(Math.log(lu / lv)), `${pair} nearly equal`)
    apart(turn, `${pair} nearly parallel`)
    apart(Math.PI / 2 - turn, `${pair} nearly perpendicular`)
  }
  let open = false
  for (const through of drawn.conics) for (const path of cp.plane?.pens.conic?.(through.map(p => figure.get(p)!)) ?? []) {
    const ps = Array.from({ length: BENDS + 2 }, (_, i) => pointAt(path, 2 * Math.PI * i / BENDS))
    for (let i = 1; i <= BENDS; i++) {
      const [p, q, r] = [ps[i - 1], ps[i], ps[i + 1]], bend = circumcircle(p, q, r)
      if (!(dist(p, q) < diam)) open = true
      else if (bend && dist(q, r) < diam) near(bend.r, `${through.join('')} bends sharply`)
    }
    for (const p of named) if (!through.includes(p)) near(offCurve(at(p), path), `${p} near conic ${through.join('')}`)
  }
  return worst * (seen?.share ?? 1) * (open ? OPEN : 1)
}

export interface Realisation {
  params: number[]
  drawing: Drawing
  /** False if no sample satisfied every fact: the figure may not be constructible this way. */
  valid: boolean
}

/**
 * Find parameters for a plan: first try to keep `previous` positions (so edits do not scramble the
 * figure), otherwise sample (seeded by the plan, so the result is stable) and keep the best-spread
 * sample that satisfies every fact.
 */
/** Parameters at random, seeded by the plan: for a figure to be drawn, or for any. Which way a slider runs is a branch (`search`). */
function sampler(cp: ConstructionPlan, seed = 0, toDraw = false): () => number[] {
  const random = rng(hash(JSON.stringify(cp.steps)) + seed)
  const plane = cp.plane ?? DEFAULT_PLANE
  return () => {
    const out: number[] = []
    for (const step of cp.steps) {
      if (step.kind === 'free') {
        out.push(...(toDraw && plane.domain.sampleToDraw ? plane.domain.sampleToDraw(random) : plane.domain.sample(random)))
      } else if (step.kind === 'on') {
        // Slider values: inside an interval, a little way along a ray, or near the defining points. A
        // perpendicular is measured in the length of the arm it stands on, from half to three times it.
        const k = step.locus.kind
        out.push(plane.tools.part || k === 'circle' || k === 'thales' || k === 'touching' || k === 'across' || k === 'horocycle' || k === 'through-five' || (plane.domain.infinity && k === 'through') ? 2 * Math.PI * random() : k === 'perpendicular' ? 0.5 + 2.5 * random() : 0.2 + 0.6 * random())
      }
    }
    return out
  }
}

const good = (d: Drawing) => !d.failure && d.violations.length === 0

/** A fact the plan does not construct, and the point the solver is said to place for it. */
export interface Unconstructed { fact: GroundPredicate; step: number; point: string }

/**
 * The facts a plan does not construct: those that fail in every drawing it completes, over a
 * handful of sampled parameters. A fact the construction guarantees never fails; one it only
 * checks fails almost always (it holds only on a thinner set of parameters than the sampler
 * lands on). Each is said to place the point of its own that the plan places last, preferring a
 * named point to an auxiliary one: `c` in an equiangular triangle, not the auxiliary point of the
 * angle copied at `c`.
 */
export function unconstructed(cp: ConstructionPlan, samples = 12): Unconstructed[] {
  if (cp.plane.finite) return []
  const sample = sampler(cp, 7)
  let failing: Set<string> | undefined
  for (let i = 0, seen = 0; i < samples * 4 && seen < samples; i++) {
    const d = search(cp, sample()).drawing
    if (d.failure) continue
    seen++
    const now = new Set(d.violations.map(v => v.what))
    failing = failing ? new Set([...failing].filter(w => now.has(w))) : now
  }
  if (!failing?.size) return []
  const stepOf = new Map(cp.steps.map((s, k) => [s.point, k]))
  return cp.checks.filter(c => failing!.has(describeFact(c.fact))).map(c => {
    const named = c.fact.args.filter(p => !isAuxiliary(p))
    const pool = named.length ? named : c.fact.args
    const point = pool.reduce((a, b) => (stepOf.get(b) ?? -1) > (stepOf.get(a) ?? -1) ? b : a)
    return { fact: c.fact, step: stepOf.get(point) ?? c.step, point }
  })
}

/**
 * Up to `n` different configurations of a plan that satisfy every fact and are well spread (no two
 * points nearly coincide): the figures on which a claim is tested numerically. Each starts its choices
 * of crossing at random (`search`'s `starts`), so a claim false only at the other crossing of two
 * circles is caught; seeded by the plan, so the same plan gives the same figures.
 */
export function configurations(cp: ConstructionPlan, n: number, attempts = 40 * n): Map<string, Point>[] {
  if (cp.plane.finite) {
    const found: Map<string, Point>[] = [], { plane, facts, names } = sought(cp)
    everyFigure(plane, facts, names, f => found.push(f) >= n)
    return found
  }
  const sample = sampler(cp, 1)
  const random = rng(hash(JSON.stringify(cp.steps)) + 2)
  const out: Map<string, Point>[] = []
  for (let i = 0; i < attempts && out.length < n; i++) {
    const starts: number[] = []
    const { drawing } = search(cp, sample(), k => { while (starts.length <= k) starts.push(random()); return starts[k] })
    if (good(drawing) && spread(drawing.coords, cp.plane) >= MIN_SPREAD) out.push(drawing.coords)
  }
  return out
}

export function realise(cp: ConstructionPlan, options: { previous?: Map<string, Point>; attempts?: number } = {}): Realisation {
  const counts = cp.steps.map(paramCount)
  const total = counts.reduce((a, b) => a + b, 0)
  if (cp.plane.finite) return settle(cp, options.previous)
  const sample = sampler(cp, 0, true)

  if (options.previous && options.previous.size > 0) {
    let params: number[] = []
    const fill = sample()
    const d = execute(cp, fill, { targets: options.previous, onParams: p => { params = p } })
    // Old positions can make new points coincide (e.g. an old point where a new auxiliary point lands).
    if (good(d) && params.length === total && spread(d.coords, cp.plane) >= MIN_SPREAD) return { params, drawing: d, valid: true }
  }

  // Where figures are drawn near a middle (the sphere's front), a point sliding on a line starts at the
  // line's nearest to a place there: a line runs all the way round.
  const plane = cp.plane ?? DEFAULT_PLANE, { sampleToDraw } = plane.domain
  const aim = rng(hash(JSON.stringify(cp.steps)) + 4), sliding = cp.steps.filter(s => s.kind === 'on').map(s => s.point)
  const start = (): number[] => {
    const params = sample()
    if (!sampleToDraw || !sliding.length) return params
    let aimed = params
    const d = execute(cp, params, { targets: new Map(sliding.map(p => [p, sampleToDraw(aim)])), onParams: p => { aimed = p } })
    return !d.failure && aimed.length === total ? aimed : params
  }

  let best: Realisation | null = null
  let bestScore = -Infinity, found = 0
  // Few conics at random close up on the page.
  const enough = plane.pens.conic && drawnBy(cp).conics.length ? 150 : 30
  // Of drawings that fail, the best is one carried out to the end that misses the fewest facts: the
  // solver starts from it (useWorkspace's solution), so it should place every point it can.
  for (let i = 0; i < (options.attempts ?? 400) && found < enough; i++) {
    const { drawing, params } = search(cp, start())
    if (!good(drawing)) {
      if (!best || (!best.valid && miss(drawing) < miss(best.drawing))) best = { params, drawing, valid: false }
      continue
    }
    found++
    const score = legibility(cp, drawing.coords)
    if (score > bestScore) { bestScore = score; best = { params, drawing, valid: true } }
  }
  if (best?.valid) return polish(cp, best, bestScore)
  if (best) return best
  const params = sample()
  return { params, drawing: execute(cp, params), valid: false }
}

/** Steps of `polish`, and how far its first steps move a parameter. */
const POLISH_STEPS = 120
const POLISH_REACH = 0.25

/**
 * Improve a valid figure by local search: move every parameter a little at random, keep the move
 * if the figure still satisfies every fact and reads better (`legibility`), and take smaller
 * steps as it goes. Seeded, so the figure is stable. Sampling finds a good region; this finds the
 * good figure in it, where more samples would only find a slightly better region.
 */
function polish(cp: ConstructionPlan, start: Realisation, score: number): Realisation {
  const random = rng(hash(JSON.stringify(cp.steps)) + 3)
  let best = start
  for (let i = 0; i < POLISH_STEPS; i++) {
    const reach = POLISH_REACH * (1 - i / POLISH_STEPS) + 0.01
    const tried = best.params.map(x => x + reach * (random() + random() + random() - 1.5))
    const { drawing, params } = search(cp, tried)
    if (!good(drawing)) continue
    const s = legibility(cp, drawing.coords)
    if (s > score) { score = s; best = { params, drawing, valid: true } }
  }
  return best
}

// ───────────────────────────── dragging ─────────────────────────────

export function draggable(cp: ConstructionPlan, point: string): boolean {
  if (cp.plane.finite) return true
  const step = cp.steps.find(s => s.point === point)
  return !!step && step.kind !== 'meet'
}

/**
 * New parameters after dragging `point` towards `world` (other parameters unchanged). `previous`, the
 * positions as drawn, decides the branches of the points before it: the parameters do not say which
 * of two meeting points was taken, and taking the other would fit the dragged point to the wrong
 * figure (a square re-planned from c has b where two loci meet; its mirror image across c-a puts a-b
 * elsewhere, and d₁, fitted to that line, lands beside b).
 */
export function drag(cp: ConstructionPlan, params: readonly number[], point: string, world: Point, previous?: Map<string, Point>): number[] {
  const k = cp.steps.findIndex(s => s.point === point)
  if (k >= 0 && cp.plane.finite) return placesOf(cp, nearest(sought(cp), laidOut(cp, params, {}).coords, point, world))
  if (k < 0 || cp.steps[k].kind === 'meet') return [...params]
  // Re-run the construction with the dragged point aimed at `world`; everything placed before it is
  // unchanged, so its parameter is the projection of `world` onto its locus within its allowed range.
  let next: number[] = []
  const { home, infinity } = (cp.plane ?? DEFAULT_PLANE).domain
  const targets = new Map<string, Point>([[point, home ? home(world) : world]])
  // Where a circle can be straightened, how far round it a point is says nothing of where, nor does how
  // far round a conic: the others sliding on one stay by where they were.
  const loose = (s: Step) => s.kind === 'on' && s.point !== point && (!!infinity || s.locus.kind === 'through-five') && !!previous?.has(s.point)
  for (const s of cp.steps) if (loose(s)) targets.set(s.point, previous!.get(s.point)!)
  execute(cp, params, { targets, previous, onParams: p => { next = p } })
  const out = [...params]
  if (infinity && next.length === out.length) return next
  let offset = 0
  cp.steps.forEach((s, j) => {
    for (let i = offset; i < offset + paramCount(s); i++) if ((j === k || loose(s)) && next[i] !== undefined) out[i] = next[i]
    offset += paramCount(s)
  })
  return out
}
