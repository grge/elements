/**
 * What a plane supplies (docs/map.md, *The code*). A plane is mathematics only: it names no word and
 * no rule. The word table (figure/words.ts) writes each word's meaning over these measures, so a word
 * has meaning in a plane when the plane has the measures its meaning uses.
 *
 * Phase 1.2 has the measures only, the Euclidean plane's (planes/euclidean/measure.ts). The rest of the
 * interface (domain and sampling, tools, motions, models) comes in phase 1.3.
 */

/** A point of the planning model: for now, of the Euclidean plane as itself. */
export type Point = [number, number]

/** What can be measured in a plane. */
export interface Measures {
  /** The distance from a to b. */
  distance(a: Point, b: Point): number
  /** How far p is from the line through a and b, signed by its side (NaN when a and b are one point). */
  offLine(p: Point, a: Point, b: Point): number
  /** Where the foot of p falls on a-b, as a share of a-b: 0 at a, 1 at b. */
  along(p: Point, a: Point, b: Point): number
  /** How far the points are from lying on one circle (null with fewer than three different points; infinite when the different points are on one line). */
  offCircle(ps: readonly Point[]): number | null
  /** The angle a-b-c at b, unsigned, 0 to π. */
  angle(a: Point, b: Point, c: Point): number
  /** The signed area of triangle a-b-c. */
  area(a: Point, b: Point, c: Point): number
  /** The sine of the angle between lines a-b and c-d: 0 when they have one direction. */
  crossing(a: Point, b: Point, c: Point, d: Point): number
  /** The turn from line a-b to line c-d, round a half turn: only where lines have a direction. */
  turn(a: Point, b: Point, c: Point, d: Point): number
  /** How far apart two turns are, round the half turn. */
  turnGap(s: number, t: number): number
  /** Wildberger's spread between lines a-b and c-d. */
  spread(a: Point, b: Point, c: Point, d: Point): number
}
