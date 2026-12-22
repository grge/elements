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
 *             (`eq-point`: the drawing takes distinct names for distinct points; `right`: the planner
 *             reads its definition).
 *   loci      for a measure, the loci its facts give a point (loci.ts), as requests to the plane's
 *             ruler and compass; `order` places them among other words' (of loci that are one
 *             condition, the planner keeps the first)
 *   equation  a measure that removes one freedom, counted against the figure's freedoms (an equal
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
 * `right` is defined in the library, and the planner reads its definition, but it keeps a meaning here:
 * numeric evidence measures a right angle directly, since its definition brings in a point of its own
 * (evidence.ts). `circle`, defined too, has none: its definition is equal radii, read and measured as
 * such, and it is only drawn (depiction.ts).
 */

import type { Measures, OptionalMeasure, Point } from '../planes/plane'
import { DEFAULT_PLANE } from '../planes'
import {
  areaLoci, concyclicLoci, equalAngleLoci, parallelLoci, quadranceLoci, ratioLoci, rightAngleLoci, supplementLoci, turnLoci,
  type LociOf,
} from './loci'

export type { Point }

/** What the construction model is built from (planner.ts, `buildModel`). */
export interface ModelReader {
  collinear(points: readonly string[]): void
  equal(a: string, b: string, c: string, d: string): void
  between(a: string, b: string, c: string): void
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
  equation?: boolean
  chooses?: 'order' | 'apart'
  apart?(m: Measures, ps: readonly Point[], size: number): boolean
  byNames?(args: readonly string[]): boolean
  holds(m: Measures, ps: readonly Point[], tol: number): boolean
  residual?(m: Measures, ps: readonly Point[]): number
  uses?: OptionalMeasure[]
  otherwise?: Meaning[]
}

/** A meaning of a word: whether it holds, and for an equation how far it is from holding, over measures. */
export interface Meaning {
  uses?: OptionalMeasure[]
  holds(m: Measures, ps: readonly Point[], tol: number): boolean
  residual?(m: Measures, ps: readonly Point[]): number
}

/** Two points closer than this are one point: nothing to measure. */
const same = (m: Measures, p: Point, q: Point) => m.distance(p, q) < 1e-12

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
  for (const p of ps) for (const q of ps) if (m.distance(p, q) > len) { len = m.distance(p, q); best = [p, q] }
  return best
}

/** Which side of the line a-b the point p is on: 1, -1, or 0 when on it (or a-b names no line). */
function side(m: Measures, p: Point, a: Point, b: Point, tol: number): number {
  if (m.distance(a, b) <= tol) return 0
  const c = m.offLine(p, a, b)
  return Math.abs(c) <= tol ? 0 : Math.sign(c)
}

const TABLE: Word[] = [
  {
    name: 'collinear', arity: { min: 3 },
    read: (args, r) => r.collinear(args),
    holds: (m, ps, tol) => {
      const [p, q] = farthestPair(m, ps)
      return m.distance(p, q) <= tol || ps.every(r => Math.abs(m.offLine(r, p, q)) <= tol)
    },
  },
  {
    name: 'between', arity: 3, chooses: 'order',
    read: ([a, b, c], r) => { r.collinear([a, b, c]); r.between(a, b, c) },
    holds: (m, [a, b, c], tol) => {
      const ac = m.distance(a, c)
      if (ac <= tol) return m.distance(a, b) <= tol
      const t = m.along(b, a, c)
      return Math.abs(m.offLine(b, a, c)) <= tol && t >= -tol / ac && t <= 1 + tol / ac
    },
  },
  {
    name: 'eq-length', arity: 4,
    read: ([a, b, c, e], r) => r.equal(a, b, c, e),
    holds: (m, [a, b, c, e], tol) => Math.abs(m.distance(a, b) - m.distance(c, e)) <= tol,
  },
  {
    // Three points not on one line. Read as three pairs kept apart; that they are not on one line the
    // planner cannot impose, only check.
    name: 'triangle', arity: 3,
    apart: (m, [a, b, c], size) => Math.abs(m.area(a, b, c)) >= MARGIN * size * size,
    read: ([a, b, c], r) => { r.distinct(a, b); r.distinct(b, c); r.distinct(a, c) },
    holds: (m, [a, b, c], tol) => m.distance(a, b) > tol && Math.abs(m.offLine(c, a, b)) > tol,
  },
  {
    // p and q off the line a-b, on one side of it, or on opposite sides. Order facts like triangle: read
    // as a and b kept apart, the side only checked.
    name: 'same-side', arity: 4,
    read: ([, , a, b], r) => r.distinct(a, b),
    holds: (m, [p, q, a, b], tol) => {
      const s = side(m, p, a, b, tol), t = side(m, q, a, b, tol)
      return s !== 0 && s === t
    },
  },
  {
    name: 'other-side', arity: 4,
    read: ([, , a, b], r) => r.distinct(a, b),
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
    loci: [{ order: 3, of: rightAngleLoci }, { order: 4, of: equalAngleLoci }],
    read: (args, r) => r.measure('eq-angle', args),
    ...measured((m, P) => {
      const degenerate = (a: Point, b: Point, c: Point) => same(m, a, b) || same(m, c, b)
      if (degenerate(P[0], P[1], P[2]) || degenerate(P[3], P[4], P[5])) return NaN
      return Math.abs(m.angle(P[0], P[1], P[2]) - m.angle(P[3], P[4], P[5]))
    }),
  },
  {
    // Angles a-b-c and d-e-f together make a straight angle: a-b-c equals the angle beside d-e-f.
    name: 'supplementary', arity: 6, equation: true,
    loci: [{ order: 4, of: supplementLoci }],
    read: (args, r) => r.measure('supplementary', args),
    ...measured((m, P) => {
      if (same(m, P[0], P[1]) || same(m, P[2], P[1]) || same(m, P[3], P[4]) || same(m, P[5], P[4])) return NaN
      return Math.abs(m.angle(P[0], P[1], P[2]) + m.angle(P[3], P[4], P[5]) - Math.PI)
    }),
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
    ...measured((m, P) => {
      const s = Math.abs(m.area(P[0], P[1], P[2])), t = Math.abs(m.area(P[3], P[4], P[5]))
      return s + t === 0 ? NaN : Math.abs(s - t) / (s + t)
    }),
  },
  {
    // Lines a-b and c-d have the same direction: parallel, or one line. The planner places a point on
    // the parallel through a placed one. Measured as the sine of the angle between the lines.
    name: 'parallel', arity: 4, equation: true,
    loci: [{ order: 1, of: parallelLoci }],
    read: (args, r) => r.measure('parallel', args),
    uses: ['crossing'],
    ...measured((m, [a, b, c, e]) => same(m, a, b) || same(m, c, e) ? NaN : m.crossing!(a, b, c, e)),
    // Where lines have no direction (the disk): the lines do not meet, or are one line. A condition,
    // like an order fact: it chooses and checks, but removes no freedom.
    otherwise: [{
      uses: ['meet'],
      holds: (m, [a, b, c, e]) => { if (same(m, a, b) || same(m, c, e)) return true; const x = m.meet!(a, b, c, e); return x === null || x === 'same' },
    }],
  },
  {
    // Defined in the library (an angle equal to its own supplement), so the planner reads its
    // definition; measured directly for evidence (above).
    name: 'right', arity: 3,
    ...measured((m, [a, b, c]) => same(m, a, b) || same(m, c, b) ? NaN : Math.abs(m.angle(a, b, c) - Math.PI / 2)),
  },
  {
    // a-b is to c-d as e-f is to g-h: equal ratios of lengths. Measured as a difference of logarithms,
    // so the tolerance is relative; a segment of one point has no ratio (nothing to measure). Placed by
    // the planner (a fourth proportional; the circle of Apollonius).
    name: 'eq-ratio', arity: 8, equation: true,
    loci: [{ order: 6, of: ratioLoci }],
    read: (args, r) => r.measure('eq-ratio', args),
    ...measured((m, P) => {
      const [ab, cd, ef, gh] = [m.distance(P[0], P[1]), m.distance(P[2], P[3]), m.distance(P[4], P[5]), m.distance(P[6], P[7])]
      if ([ab, cd, ef, gh].some(x => x < 1e-12)) return NaN
      return Math.abs(Math.log(ab / cd) - Math.log(ef / gh))
    }),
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
    holds: (m, [a, b, c, e, f, g], tol) => Math.abs(Math.sqrt(m.distance(a, b) ** 2 + m.distance(c, e) ** 2) - m.distance(f, g)) <= tol,
    residual: (m, [a, b, c, e, f, g]) => Math.abs(m.distance(a, b) ** 2 + m.distance(c, e) ** 2 - m.distance(f, g) ** 2),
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
  const size = Math.max(1, ...[...coords.values()].flatMap(([x, y]) => [Math.abs(x), Math.abs(y)]))
  return meaning.holds(m, ps as Point[], 1e-7 * size)
}
