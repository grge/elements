/**
 * The word table: the one place words meet planes (docs/map.md, *The code*). Each primitive word the
 * figure knows has one entry, saying what it means, written over a plane's measures (planes/plane.ts),
 * and what the planner reads of it. How a word is drawn is depiction's business (depiction.ts); which
 * relations are equivalences, flips or differences is the engine's, proven from the rules
 * (logic/structure.ts).
 *
 * An entry says, for one word:
 *
 *   arity     how many points it takes (a fact with the wrong number is not read: a line being typed)
 *   read      how the construction model reads it: as a collinear group, an equal length, an order,
 *             a pair kept apart, or a measure. Absent for a word the figure cannot impose
 *             (`eq-point`: the drawing takes distinct names for distinct points).
 *   loci      for a measure, the loci its facts give a point (loci.ts), as requests to the plane's
 *             ruler and compass; `order` places them among other words' (of loci that are one
 *             condition, the planner keeps the first)
 *   equation  a measure that removes one freedom (or two), counted against the figure's freedoms (an equal
 *             spread, which no locus places, is only checked)
 *   apart     for a word that rules out degenerate figures (`distinct`, `triangle`): does it hold with a
 *             margin, at a figure's size? A figure that only just scrapes through witnesses nothing
 *             (standing/evidence.ts, `isWitness`).
 *   chooses   what its checks choose as a plan is carried out: an `order` picks between meeting points
 *             and bounds a slider; `apart` rules out "the other intersection" 
 *   byNames   holds in any figure by its convention that distinct names are distinct points
 *             (`distinct`): a lemma's hypothesis of it is met by two different names.
 *   holds     whether it holds at given positions, in a plane's measures; `tol` is a length on the
 *             figure's scale. A degenerate case (an angle with an arm of no length) counts as holding:
 *             nothing to measure.
 *   residual  for the numeric solver: how far an equation is from holding, 0 when it does.
 *   uses      the measures its meaning needs beyond those every plane has (`turn`, `spread`, …): in a
 *             plane without them, the word has that meaning no longer
 *   otherwise other meanings, each with the measures it needs, for planes without the first's: the
 *             first a plane can measure is the word's meaning there (`parallel`: of one direction in
 *             the Euclidean plane, not meeting in the disk). A word with none a plane can measure has
 *             no meaning in it (`meaningOf`).
 *
 * A word defined in the library has no entry: the planner, evidence and the planes read its definition
 * (decision register, question 37). `right` is an angle equal to its own supplement, which
 * `supplementary`'s loci place (loci.ts); `circle` is equal radii. Both are only drawn (depiction.ts).
 */

import type { GroundPredicate } from '../logic/inference'
import type { Measures, OptionalMeasure, Point } from '../planes/plane'
import { DEFAULT_PLANE } from '../planes'
import {
  AFFINE, areaLoci, concyclicLoci, conicLoci, crossRatioLoci, equalAngleLoci, horocycleLoci, inverseLoci, limitingLoci, orthogonalLoci, parallelLoci, touchLoci, quadranceLoci, quarterLoci, ratioLoci, rightAngleLoci, ownSupplementLoci, supplementLoci, turnLoci,
  type LociOf,
} from './loci'

export type { Point }

/** What the construction model is built from (planner.ts, `buildModel`). */
export interface ModelReader {
  collinear(points: readonly string[]): void
  equal(a: string, b: string, c: string, d: string): void
  between(a: string, b: string, c: string): void
  /** The rays a-b and c-d run to one end. */
  together(a: string, b: string, c: string, d: string): void
  distinct(a: string, b: string): void
  /** An equality of angles or spreads, or a supplement: placed by loci where it can be, else checked. */
  measure(name: string, args: readonly string[]): void
}

export interface Word {
  name: string
  /** A number of points, or at least `min`. */
  arity: number | { min: number }
  read?(args: readonly string[], m: ModelReader): void
  loci?: { order: number; of: LociOf }[]
  equation?: boolean | 2
  chooses?: 'order' | 'apart'
  apart?(m: Measures, ps: readonly Point[], size: number): boolean
  byNames?(args: readonly string[]): boolean
  holds(m: Measures, ps: readonly Point[], tol: number): boolean
  residual?(m: Measures, ps: readonly Point[]): number
  uses?: OptionalMeasure[]
  otherwise?: Meaning[]
  /**
   * For a word whose equation the figure's structure takes (points on a line, equal lengths), or that is
   * several at once: how far each is from holding (`gapsOf`).
   */
  gaps?(m: Measures, ps: readonly Point[]): number[]
}

/** A meaning of a word: whether it holds, and for an equation how far it is from holding, over measures. */
export interface Meaning {
  uses?: OptionalMeasure[]
  holds(m: Measures, ps: readonly Point[], tol: number): boolean
  residual?(m: Measures, ps: readonly Point[]): number
  gaps?(m: Measures, ps: readonly Point[]): number[]
  /** What it gives a point, and how many equations it is on a figure with these lines, where that is not the word's own. */
  loci?: { order: number; of: LociOf }[]
  equations?(args: readonly string[], lines: readonly (readonly string[])[]): number
  /**
   * What it says of fewer of its points than all: a search that places points one at a time gives up
   * on a figure as soon as one of these fails (figure/finite.ts).
   */
  early?(args: readonly string[]): GroundPredicate[]
}

/** Two points closer than this are one point: nothing to measure. */
const same = (m: Measures, p: Point, q: Point) => m.distance(p, q) < 1e-12

/**
 * How far two points are from defining no line: from being one point, or, on the sphere, opposite ones.
 * A lemma's names are kept this apart (decision register, question 54).
 */
export const lineGap = (m: Measures, p: Point, q: Point) =>
  m.opposite ? Math.min(m.distance(p, q), m.opposite(p, q)) : m.distance(p, q)

/** An angle with an arm to its vertex's opposite point has no value, for nothing sets out that way: no equation holds of it. */
const armless = (m: Measures, a: Point, b: Point, c: Point) => !!m.opposite && (m.opposite(a, b) < 1e-9 || m.opposite(c, b) < 1e-9)

/** Distinct points this far apart, as a share of the figure's size, and triangles this much area: apart, not degenerate. */
export const MARGIN = 1e-3

/** Angles and spreads hold to this, in radians or as a spread: they do not scale with the figure. */
const MEASURE_TOL = 1e-7

/** A measure holds when its residual is small, or is undefined (a degenerate angle or line). */
const measured = (residual: (m: Measures, ps: readonly Point[]) => number): Pick<Word, 'holds' | 'residual'> => ({
  residual,
  holds: (m, ps) => { const r = residual(m, ps); return Number.isNaN(r) || r <= MEASURE_TOL },
})

function farthestPair(m: Measures, ps: readonly Point[]): [Point, Point] {
  let best: [Point, Point] = [ps[0], ps[0]], len = -1
  for (const p of ps) for (const q of ps) if (lineGap(m, p, q) > len) { len = lineGap(m, p, q); best = [p, q] }
  return best
}

/** Which side of the line a-b the point p is on: 1, -1, or 0 when on it (or a-b names no line). */
function side(m: Measures, p: Point, a: Point, b: Point, tol: number): number {
  if (m.distance(a, b) <= tol) return 0
  const c = m.offLine!(p, a, b)
  return Math.abs(c) <= tol ? 0 : Math.sign(c)
}

type H3 = [number, number, number]
const det3 = (a: H3, b: H3, c: H3) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])
const unit3 = (a: H3): H3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
const cross3 = (a: H3, b: H3): H3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/**
 * The cross-ratio (a, b; c, d) of four points on a line, as a pair [ac][bd] and [ad][bc], brackets
 * taken in the plane through the origin that holds the line (homogeneous coordinates, unit length).
 */
function crossRatio([a, b, c, d]: H3[]): [number, number] {
  const ps = [a, b, c, d]
  let n: H3 = [0, 0, 0]
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const x = cross3(ps[i], ps[j]), s = x[0] * n[0] + x[1] * n[1] + x[2] * n[2] >= 0 ? 1 : -1
    n = [n[0] + s * x[0], n[1] + s * x[1], n[2] + s * x[2]]
  }
  const w = unit3(n), br = (x: H3, y: H3) => det3(x, y, w)
  return [br(a, c) * br(b, d), br(a, d) * br(b, c)]
}

/** How far four points, and four more, are from being each on a line. */
const offTwoLines = (q: readonly H3[]) => [q.slice(0, 4), q.slice(4, 8)].flatMap(([a, b, c, d]) => [det3(a, b, c), det3(a, b, d)])

/** A square matrix's determinant, by elimination with the largest pivot. */
function determinant(rows: number[][]): number {
  const m = rows.map(r => [...r]), n = m.length
  let d = 1
  for (let i = 0; i < n; i++) {
    let k = i
    for (let j = i + 1; j < n; j++) if (Math.abs(m[j][i]) > Math.abs(m[k][i])) k = j
    if (Math.abs(m[k][i]) < 1e-300) return 0
    if (k !== i) { [m[i], m[k]] = [m[k], m[i]]; d = -d }
    d *= m[i][i]
    for (let j = i + 1; j < n; j++) { const f = m[j][i] / m[i][i]; for (let c = i; c < n; c++) m[j][c] -= f * m[i][c] }
  }
  return d
}

/** How far the segment c-d is from being carried onto a-b by a slide, or a slide and a half turn (affine equal lengths). */
function slideGap(m: Measures, a: Point, b: Point, c: Point, d: Point): number {
  const u = m.slide!(a, b), v = m.slide!(c, d)
  return Math.min(Math.hypot(u[0] - v[0], u[1] - v[1]), Math.hypot(u[0] + v[0], u[1] + v[1]))
}

/**
 * How far angle a-b-c is from being carried onto d-e-f by a slide, or a slide and a half turn: its
 * arms' directions against the other's, either way round, both the same or both opposite. NaN for an
 * arm of no length (no angle).
 */
function affineAngleGap(m: Measures, [a, b, c, d, e, f]: readonly Point[]): number {
  if (same(m, a, b) || same(m, c, b) || same(m, d, e) || same(m, f, e)) return NaN
  const dir = (p: Point, q: Point): Point => { const s = m.slide!(p, q), l = Math.hypot(s[0], s[1]); return [s[0] / l, s[1] / l] }
  const [x, y, u, v] = [dir(b, a), dir(b, c), dir(e, d), dir(e, f)]
  const gap = (p: Point, q: Point, s: number) => Math.hypot(p[0] - s * q[0], p[1] - s * q[1])
  return Math.min(...[1, -1].flatMap(s => [Math.max(gap(x, u, s), gap(y, v, s)), Math.max(gap(x, v, s), gap(y, u, s))]))
}

/** The first three of these points name a circle: kept apart. */
const circleOf = (r: ModelReader, [a, b, c]: readonly string[]) => { r.distinct(a, b); r.distinct(b, c); r.distinct(a, c) }

const TABLE: Word[] = [
  {
    name: 'collinear', arity: { min: 3 },
    uses: ['offLine'],
    read: (args, r) => r.collinear(args),
    gaps: (m, ps) => { const [p, q] = farthestPair(m, ps); return ps.filter(r => r !== p && r !== q).map(r => m.offLine!(r, p, q)) },
    holds: (m, ps, tol) => {
      const [p, q] = farthestPair(m, ps)
      return lineGap(m, p, q) <= tol || ps.every(r => Math.abs(m.offLine!(r, p, q)) <= tol)
    },
  },
  {
    name: 'between', arity: 3, chooses: 'order',
    read: ([a, b, c], r) => { r.collinear([a, b, c]); r.between(a, b, c) },
    gaps: (m, [a, b, c]) => [m.offLine!(b, a, c)],
    uses: ['offLine', 'along'],
    holds: (m, [a, b, c], tol) => {
      const ac = m.distance(a, c)
      if (ac <= tol) return m.distance(a, b) <= tol
      const t = m.along!(b, a, c)
      return Math.abs(m.offLine!(b, a, c)) <= tol && t >= -tol / ac && t <= 1 + tol / ac
    },
  },
  {
    name: 'eq-length', arity: 4,
    read: ([a, b, c, e], r) => r.equal(a, b, c, e),
    uses: ['length'],
    gaps: (m, [a, b, c, e]) => [m.length!(a, b) - m.length!(c, e)],
    holds: (m, [a, b, c, e], tol) => Math.abs(m.length!(a, b) - m.length!(c, e)) <= tol,
    // In the affine plane: a slide, or a slide and a half turn, carries a-b onto c-d (or d-c).
    otherwise: [{ uses: ['slide'], holds: (m, [a, b, c, e], tol) => slideGap(m, a, b, c, e) <= tol, residual: (m, [a, b, c, e]) => slideGap(m, a, b, c, e) }],
  },
  {
    // Three points not on one line. Read as three pairs kept apart; that they are not on one line the
    // planner cannot impose, only check.
    name: 'triangle', arity: 3,
    uses: ['offLine'],
    apart: (m, [a, b, c], size) => Math.abs(m.area ? m.area(a, b, c) : m.offLine!(c, a, b) * m.distance(a, b) / 2) >= MARGIN * size * size,
    read: ([a, b, c], r) => { r.distinct(a, b); r.distinct(b, c); r.distinct(a, c) },
    holds: (m, [a, b, c], tol) => m.distance(a, b) > tol && Math.abs(m.offLine!(c, a, b)) > tol,
  },
  {
    // p and q off the line a-b, on one side of it, or on opposite sides. Order facts like triangle: read
    // as a and b kept apart, the side only checked.
    name: 'same-side', arity: 4,
    read: ([, , a, b], r) => r.distinct(a, b),
    // A line has two sides where it has order (Hilbert defines sides by between): not in the projective plane.
    uses: ['offLine', 'along'],
    holds: (m, [p, q, a, b], tol) => {
      const s = side(m, p, a, b, tol), t = side(m, q, a, b, tol)
      return s !== 0 && s === t
    },
  },
  {
    name: 'other-side', arity: 4,
    read: ([, , a, b], r) => r.distinct(a, b),
    uses: ['offLine', 'along'],
    holds: (m, [p, q, a, b], tol) => {
      const s = side(m, p, a, b, tol), t = side(m, q, a, b, tol)
      return s !== 0 && s === -t
    },
  },
  {
    name: 'distinct', arity: 2, chooses: 'apart',
    apart: (m, [a, b], size) => m.distance(a, b) >= MARGIN * size,
    read: ([a, b], r) => r.distinct(a, b),
    byNames: ([a, b]) => a !== b,
    holds: (m, [a, b], tol) => m.distance(a, b) > tol,
  },
  {
    // Angle a-b-c (vertex b, unsigned, 0 to π) equals angle d-e-f.
    name: 'eq-angle', arity: 6, equation: true,
    loci: [{ order: 0, of: horocycleLoci }, { order: 3, of: rightAngleLoci }, { order: 4, of: equalAngleLoci }],
    read: (args, r) => r.measure('eq-angle', args),
    uses: ['angle'],
    ...measured((m, P) => {
      const degenerate = (a: Point, b: Point, c: Point) => same(m, a, b) || same(m, c, b)
      if (degenerate(P[0], P[1], P[2]) || degenerate(P[3], P[4], P[5])) return NaN
      if (armless(m, P[0], P[1], P[2]) || armless(m, P[3], P[4], P[5])) return 1
      return Math.abs(m.angle!(P[0], P[1], P[2]) - m.angle!(P[3], P[4], P[5]))
    }),
    // In the affine plane: a slide, or a slide and a half turn, carries one angle onto the other, so
    // their arms run the same ways (or both the opposite ways).
    otherwise: [{ uses: ['slide'], loci: [{ order: 4, of: AFFINE.angle.loci }], equations: AFFINE.angle.equations, ...measured((m, P) => affineAngleGap(m, P)) }],
  },
  {
    // Angles a-b-c and d-e-f together make a straight angle: a-b-c equals the angle beside d-e-f.
    name: 'supplementary', arity: 6, equation: true,
    loci: [{ order: 3, of: ownSupplementLoci }, { order: 4, of: supplementLoci }],
    read: (args, r) => r.measure('supplementary', args),
    uses: ['angle'],
    ...measured((m, P) => {
      if (same(m, P[0], P[1]) || same(m, P[2], P[1]) || same(m, P[3], P[4]) || same(m, P[5], P[4])) return NaN
      if (armless(m, P[0], P[1], P[2]) || armless(m, P[3], P[4], P[5])) return 1
      return Math.abs(m.angle!(P[0], P[1], P[2]) + m.angle!(P[3], P[4], P[5]) - Math.PI)
    }),
    // In the affine plane: a-b-c is carried onto the angle beside d-e-f, its arm e-d turned about e.
    otherwise: [{ uses: ['slide'], loci: [{ order: 4, of: AFFINE.angle.loci }], equations: AFFINE.angle.equations, ...measured((m, P) => {
      const [d, e] = [P[3], P[4]], s = m.slide!(d, e)
      return affineAngleGap(m, [P[0], P[1], P[2], [e[0] + s[0], e[1] + s[1]], e, P[5]])
    }) }],
  },
  {
    // The turn from line a-b to line c-d equals the turn from line e-f to line g-h: directed, round a
    // half turn. Placed by the planner: a line through a placed point at a known turn, or the circle on
    // which a chord is seen at one.
    name: 'eq-turn', arity: 8, equation: true,
    loci: [{ order: 5, of: turnLoci }],
    read: (args, r) => r.measure('eq-turn', args),
    uses: ['turn', 'turnGap'],
    ...measured((m, P) => m.turnGap!(m.turn!(P[0], P[1], P[2], P[3]), m.turn!(P[4], P[5], P[6], P[7]))),
    // In the affine plane, with no turns to measure, equal only as a slide and a half turn keep them:
    // each line of one pair parallel to its partner in the other, or each pair's two lines parallel.
    otherwise: [{ uses: ['slide', 'crossing'], loci: [{ order: 5, of: AFFINE.turn.loci }], equations: AFFINE.turn.equations, ...measured((m, P) => {
      if ([0, 2, 4, 6].some(i => same(m, P[i], P[i + 1]))) return NaN
      const cr = (i: number, j: number) => Math.abs(m.crossing!(P[i], P[i + 1], P[j], P[j + 1]))
      return Math.min(Math.max(cr(0, 2), cr(4, 6)), Math.max(cr(0, 4), cr(2, 6)))
    }) }],
  },
  {
    // The spread between lines a-b and c-d equals that between e-f and g-h.
    name: 'eq-spread', arity: 8,
    read: (args, r) => r.measure('eq-spread', args),
    uses: ['spread'],
    ...measured((m, P) => Math.abs(m.spread!(P[0], P[1], P[2], P[3]) - m.spread!(P[4], P[5], P[6], P[7]))),
  },
  {
    // Triangle a-b-c has the area of triangle d-e-f, unsigned. The planner places a corner on the
    // parallel to its base at the height that makes the area. Measured as the difference of the areas
    // over their sum, so it does not scale with the figure.
    name: 'eq-area', arity: 6, equation: true,
    loci: [{ order: 2, of: areaLoci }],
    read: (args, r) => r.measure('eq-area', args),
    uses: ['area'],
    ...measured((m, P) => {
      // Two corners opposite: no side joins them, so there is no triangle to have an area.
      if (m.opposite && [0, 3].some(i => [[0, 1], [1, 2], [0, 2]].some(([j, k]) => m.opposite!(P[i + j], P[i + k]) < 1e-9))) return 1
      const s = Math.abs(m.area!(P[0], P[1], P[2])), t = Math.abs(m.area!(P[3], P[4], P[5]))
      return s + t === 0 ? NaN : Math.abs(s - t) / (s + t)
    }),
  },
  {
    // Lines a-b and c-d have the same direction: parallel, or one line. The planner places a point on
    // the parallel through a placed one. Measured as the sine of the angle between the lines.
    name: 'parallel', arity: 4, equation: true,
    loci: [{ order: 1, of: parallelLoci }],
    // Two that share a point are one line.
    read: (args, r) => { const ps = [...new Set(args)]; if (ps.length === 3 && args[0] !== args[1] && args[2] !== args[3]) r.collinear(ps); else r.measure('parallel', args) },
    uses: ['crossing'],
    ...measured((m, [a, b, c, e]) => same(m, a, b) || same(m, c, e) ? NaN : m.crossing!(a, b, c, e)),
    // Where lines have no direction (the disk): the lines do not meet, or are one line. A condition,
    // like an order fact: it chooses and checks, but removes no freedom. One point names no line, and is
    // parallel only to another, so that two parallels to one line are parallel (a finite plane tries it).
    otherwise: [{
      uses: ['meet'],
      holds: (m, [a, b, c, e]) => { if (same(m, a, b) || same(m, c, e)) return same(m, a, b) && same(m, c, e); const x = m.meet!(a, b, c, e); return x === null || x === 'same' },
    }],
  },
  {
    // a-b is to c-d as e-f is to g-h: equal ratios of lengths. Measured as a difference of logarithms,
    // so the tolerance is relative; a segment of one point has no ratio (nothing to measure). Placed by
    // the planner (a fourth proportional; the circle of Apollonius).
    name: 'eq-ratio', arity: 8, equation: true,
    loci: [{ order: 6, of: ratioLoci }],
    read: (args, r) => r.measure('eq-ratio', args),
    uses: ['length'],
    ...measured((m, P) => {
      const [ab, cd, ef, gh] = [m.length!(P[0], P[1]), m.length!(P[2], P[3]), m.length!(P[4], P[5]), m.length!(P[6], P[7])]
      if ([ab, cd, ef, gh].some(x => x < 1e-12)) return NaN
      return Math.abs(Math.log(ab / cd) - Math.log(ef / gh))
    }),
    // In the affine plane, segments have a ratio only along one direction: a-b to c-d as e-f to g-h,
    // a-b parallel to c-d and e-f to g-h (or a-b to e-f and c-d to g-h), measured on the picture.
    otherwise: [{ uses: ['slide', 'crossing'], loci: [{ order: 6, of: AFFINE.ratio.loci }], equations: AFFINE.ratio.equations, ...measured((m, P) => {
      const L = [0, 2, 4, 6].map(i => m.distance(P[i], P[i + 1]))
      if (L.some(x => x < 1e-12)) return NaN
      const cr = (i: number, j: number) => Math.abs(m.crossing!(P[i], P[i + 1], P[j], P[j + 1]))
      return Math.max(Math.abs(Math.log(L[0] / L[1]) - Math.log(L[2] / L[3])), Math.min(Math.max(cr(0, 2), cr(4, 6)), Math.max(cr(0, 4), cr(2, 6))))
    }) }],
  },
  {
    // a, b, c and d lie on one circle, its centre not named. Placed by the planner on the circle through
    // three placed points. Points named twice are one point: three points are on a circle unless they
    // are on a line, and two always are.
    name: 'concyclic', arity: 4, equation: true,
    loci: [{ order: 8, of: concyclicLoci }],
    read: (args, r) => r.measure('concyclic', args),
    uses: ['offCircle'],
    holds: (m, ps, tol) => { const r = m.offCircle!(ps); return r === null || r <= tol },
    residual: (m, ps) => m.offCircle!(ps) ?? 0,
  },
  {
    // The quadrances (squared lengths) of a-b and c-d together make that of e-f. Placed by the
    // planner: a point in one segment is on a circle about its other end, in two on a circle or a
    // line (planner.ts, the quadrance locus). Compared as lengths, so the tolerance is a length:
    // the hypotenuse against the root of the legs'.
    name: 'sum-of-squares', arity: 6, equation: true,
    loci: [{ order: 7, of: quadranceLoci }],
    read: (args, r) => r.measure('sum-of-squares', args),
    uses: ['length'],
    holds: (m, [a, b, c, e, f, g], tol) => Math.abs(Math.sqrt(m.length!(a, b) ** 2 + m.length!(c, e) ** 2) - m.length!(f, g)) <= tol,
    residual: (m, [a, b, c, e, f, g]) => Math.abs(m.length!(a, b) ** 2 + m.length!(c, e) ** 2 - m.length!(f, g) ** 2),
  },
  {
    // Different points with one line only through both. In the Euclidean and hyperbolic planes every
    // two different points have one line, so it reads as `distinct` there; on the sphere opposite points
    // are different but have many lines (decision register, question 54).
    name: 'defines-a-line', arity: 2, chooses: 'apart',
    uses: ['offLine'],
    apart: (m, [a, b], size) => lineGap(m, a, b) >= MARGIN * size,
    read: ([a, b], r) => r.distinct(a, b),
    byNames: ([a, b]) => a !== b,
    holds: (m, [a, b], tol) => lineGap(m, a, b) > tol,
  },
  {
    // a and b are a quarter of a line's way round from each other: only where lines close up (the
    // sphere). Each is on the line the other is the pole of.
    name: 'quarter-apart', arity: 2, equation: true,
    loci: [{ order: 1, of: quarterLoci }],
    read: (args, r) => r.measure('quarter-apart', args),
    uses: ['quarter'],
    ...measured((m, [a, b]) => m.quarter!(a, b)),
  },
  {
    // Four points not on one circle, three of them different (with fewer, nothing to measure, and it
    // fails). Points on a line of the plane are on no circle.
    name: 'off-circle', arity: 4,
    read: ([a, b, c], r) => { r.distinct(a, b); r.distinct(b, c); r.distinct(a, c) },
    uses: ['offCircle'],
    holds: (m, ps, tol) => { const r = m.offCircle!(ps); return r !== null && r > tol },
  },
  {
    // The circle through a, b, c crosses the circle through d, e, f at right angles: the squared
    // distance of their centres is the sum of the squared radii. Measured as the cosine of the angle they
    // cross at, which no motion or inversion changes, in a picture that keeps angles (`cycle`). No circle (three points on a line): it fails.
    name: 'orthogonal', arity: 6, equation: true,
    loci: [{ order: 8, of: orthogonalLoci }],
    read: (args, r) => { circleOf(r, args); circleOf(r, args.slice(3)); r.measure('orthogonal', args) },
    uses: ['cycle'],
    ...measured((m, P) => {
      const k = m.cycle!(P[0], P[1], P[2]), l = m.cycle!(P[3], P[4], P[5])
      if (!k || !l) return 1
      const d2 = (k.c[0] - l.c[0]) ** 2 + (k.c[1] - l.c[1]) ** 2
      return Math.abs(d2 - k.r * k.r - l.r * l.r) / (2 * k.r * l.r)
    }),
    otherwise: [{ uses: ['crossed'], ...measured((m, P) => { const x = m.crossed!(P.slice(0, 3), P.slice(3)); return x ? Math.abs(x.cos) : 1 }) }],
  },
  {
    // The circles through a, b, c and through a, d, e touch at a: their centres and a are on one line.
    // Measured as the sine of the angle at a between the radii. No circle: it fails.
    name: 'touch', arity: 5, equation: true,
    loci: [{ order: 8, of: touchLoci }],
    read: (args, r) => { circleOf(r, args); circleOf(r, [args[0], args[3], args[4]]); r.measure('touch', args) },
    uses: ['cycle'],
    ...measured((m, P) => {
      const k = m.cycle!(P[0], P[1], P[2]), l = m.cycle!(P[0], P[3], P[4])
      if (!k || !l) return 1
      const u = [k.c[0] - P[0][0], k.c[1] - P[0][1]], v = [l.c[0] - P[0][0], l.c[1] - P[0][1]]
      return Math.abs(u[0] * v[1] - u[1] * v[0]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]))
    }),
    otherwise: [{ uses: ['crossed'], ...measured((m, P) => { const x = m.crossed!(P.slice(0, 3), [P[0], P[3], P[4]]); return x ? Math.abs(x.sin) : 1 }) }],
  },
  {
    // q is the inverse of p in the circle through a, b, c. Only where inversion is a map of the plane.
    name: 'inverse', arity: 5, equation: 2,
    loci: [{ order: 8, of: inverseLoci }],
    read: (args, r) => { circleOf(r, args.slice(2)); r.measure('inverse', args) },
    uses: ['invert'],
    holds: (m, [p, q, a, b, c], tol) => { const x = m.invert!(p, a, b, c); return !!x && m.distance(x, q) <= tol },
    residual: (m, [p, q, a, b, c]) => { const x = m.invert!(p, a, b, c); return x ? m.distance(x, q) : 1 },
  },
  {
    // a, b, c, d on one line, and e, f, g, h on one, with equal cross-ratios (a, b; c, d) and
    // (e, f; g, h), measured in coordinates in which the plane's lines are lines (`projective`).
    name: 'eq-cross-ratio', arity: 8, equation: true,
    loci: [{ order: 9, of: crossRatioLoci }],
    read: (args, r) => {
      for (const four of [args.slice(0, 4), args.slice(4)]) { r.collinear(four); four.forEach((p, i) => four.slice(i + 1).forEach(q => r.distinct(p, q))) }
      r.measure('eq-cross-ratio', args)
    },
    uses: ['projective'],
    ...measured((m, P) => {
      const q = P.map(p => unit3(m.projective!(p)))
      const [n1, d1] = crossRatio(q.slice(0, 4)), [n2, d2] = crossRatio(q.slice(4, 8))
      const scale = Math.hypot(n1, d1) * Math.hypot(n2, d2)
      if (scale < 1e-18) return 1
      return Math.max(Math.abs(n1 * d2 - n2 * d1) / scale, ...offTwoLines(q).map(Math.abs))
    }),
    gaps: (m, P) => {
      const q = P.map(p => unit3(m.projective!(p)))
      const [n1, d1] = crossRatio(q.slice(0, 4)), [n2, d2] = crossRatio(q.slice(4, 8))
      return [(n1 * d2 - n2 * d1) / (Math.hypot(n1, d1) * Math.hypot(n2, d2) + 1e-18), ...offTwoLines(q)]
    },
    // In a finite plane, a number of its field: of four different points on a line, twice.
    otherwise: [{
      uses: ['ratio'],
      holds: (m, [a, b, c, d, e, f, g, h]) => { const x = m.ratio!(a, b, c, d); return x !== null && x === m.ratio!(e, f, g, h) },
      early: args => [args.slice(0, 4), args.slice(4)].flatMap(([a, b, c, d]) => [
        { name: 'collinear', args: [a, b, c] }, { name: 'collinear', args: [a, b, d] },
        ...[[a, b], [a, c], [a, d], [b, c], [b, d], [c, d]].map(args => ({ name: 'distinct', args })),
      ]),
    }],
  },
  {
    // a, b, c, d on one line, a and b separating c and d: to go from c to d along the line, closed
    // up through its point at infinity, you must pass a or b. The cross-ratio (a, b; c, d) is negative.
    name: 'separate', arity: 4,
    read: (args, r) => { r.collinear(args); args.forEach((p, i) => args.slice(i + 1).forEach(q => r.distinct(p, q))); r.measure('separate', args) },
    uses: ['projective'],
    residual: (m, P) => { const [n, e] = crossRatio(P.map(p => unit3(m.projective!(p)))); return Math.max(0, n * e / (n * n + e * e + 1e-18) + 0.1) },
    holds: (m, [a, b, c, d], tol) => {
      if (Math.abs(m.offLine!(c, a, b)) > tol || Math.abs(m.offLine!(d, a, b)) > tol) return false
      const [n, e] = crossRatio([a, b, c, d].map(p => unit3(m.projective!(p))))
      return n * e < -1e-12 * (n * n + e * e)
    },
  },
  {
    // Six points on one conic, measured in coordinates in which the plane's lines are lines: the
    // determinant of their conic terms, over the product of its rows' lengths.
    name: 'conic', arity: 6, equation: true,
    loci: [{ order: 9, of: conicLoci }],
    read: (args, r) => r.measure('conic', args),
    uses: ['projective'],
    ...measured((m, P) => {
      const rows = P.map(p => { const [x, y, z] = unit3(m.projective!(p)); return [x * x, y * y, z * z, x * y, y * z, z * x] })
      return Math.abs(determinant(rows)) / rows.reduce((s, r) => s * Math.hypot(...r), 1)
    }),
    otherwise: [{ uses: ['onConic'], holds: (m, ps) => m.onConic!(ps) }],
  },
  {
    // The rays a-b and c-d run to one ideal point: only where rays have ends (the hyperbolic plane).
    name: 'limiting', arity: 4, equation: true,
    loci: [{ order: 0, of: limitingLoci }],
    read: ([a, b, c, d], r) => { r.distinct(a, b); r.distinct(c, d); r.together(a, b, c, d); r.measure('limiting', [a, b, c, d]) },
    uses: ['end'],
    ...measured((m, [a, b, c, d]) => {
      if (same(m, a, b) || same(m, c, d)) return 1
      const x = m.end!(a, b), y = m.end!(c, d)
      return Math.hypot(x[0] - y[0], x[1] - y[1])
    }),
  },
  {
    // Not read: the drawing takes distinct names for distinct points. Evaluated as a claim.
    name: 'eq-point', arity: 2,
    holds: (m, [a, b], tol) => m.distance(a, b) <= tol,
  },
]

export const WORDS: ReadonlyMap<string, Word> = new Map(TABLE.map(w => [w.name, w]))

/** Whether a fact has the number of points an arity asks for. */
export const fits = (arity: Word['arity'], f: { args: readonly string[] }) =>
  typeof arity === 'number' ? f.args.length === arity : f.args.length >= arity.min

/** The entry for a fact, if the word table knows its word and it has the right number of points. */
export function wordOf(f: { name: string; args: readonly string[] }): Word | undefined {
  const w = WORDS.get(f.name)
  return w && fits(w.arity, f) ? w : undefined
}

/** Does a plane have the measures a meaning uses? */
const canMeasure = (m: Measures, uses: readonly OptionalMeasure[] = []) => uses.every(k => m[k] !== undefined)

/** A word's meaning in a plane's measures: its first that the plane can measure, or none. */
export function meaningOf(w: Word, m: Measures): Meaning | undefined {
  if (canMeasure(m, w.uses)) return w
  return w.otherwise?.find(o => canMeasure(m, o.uses))
}

/** Does a fact hold in a configuration, in a plane's measures, up to a tolerance relative to the figure's size? */
export function holds(f: { name: string; args: readonly string[] }, coords: ReadonlyMap<string, Point>, m: Measures = DEFAULT_PLANE.measures): boolean {
  const w = wordOf(f)
  const meaning = w && meaningOf(w, m)
  const ps = f.args.map(a => coords.get(a))
  if (!meaning || ps.some(p => !p)) return true   // nothing to measure
  const size = m.size ?? Math.max(1, ...[...coords.values()].flatMap(([x, y]) => [Math.abs(x), Math.abs(y)]))
  return meaning.holds(m, ps as Point[], 1e-7 * size)
}

/** How far a fact is from holding, for each equation it is (none for a condition), in a plane where it has a meaning. */
export function gapsOf(f: { name: string; args: readonly string[] }, m: Measures, ps: readonly Point[]): number[] {
  const w = wordOf(f), meaning = w && meaningOf(w, m)
  return meaning?.gaps?.(m, ps) ?? (meaning?.residual ? [meaning.residual(m, ps)] : [])
}
