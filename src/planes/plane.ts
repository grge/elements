/**
 * What a plane supplies (docs/map.md, *The code*). A plane is mathematics only: it names no word and
 * no rule. The word table (figure/words.ts) writes each word's meaning over these measures, so a word
 * has meaning in a plane when the plane has the measures its meaning uses.
 *
 * A plane supplies:
 *   measures  what can be measured in it, which gives words their meaning (words.ts);
 *   tools     the loci its ruler and compass give, as curves of the substrate (substrate.ts), in the
 *             planning model: a plane without a tool gives no such locus, and the planner looks for
 *             another way to place the point;
 *   domain    where points can be, and how to sample them;
 *   energies  for the numeric solver, the structures of a figure (points on a line, equal lengths,
 *             orders, points kept apart) as energies over the planning model's coordinates;
 *   pens      what the figure draws through its points, as curves and arcs of the substrate: the line
 *             through two points, the finite line between them, a circle about a centre, the circle
 *             through three points;
 *   models    ways onto the canvas; the first one plans, and the others are reached by a Möbius map:
 *             the hyperbolic plane's disk and half-plane.
 *   finite    for a plane with only so many points, its points and lines themselves, and how they are
 *             drawn: its figures are found by trying every place (figure/finite.ts), not by curves.
 * Motions (a plane's group, to move a figure without changing it) are the disk's so far (mobius.ts).
 */

import type { Arc, Circline, Curve } from './substrate'
import type { Mobius } from './mobius'
import type { Incidence } from './finite/incidence'
import type { Layout } from './finite/layout'


/** A point of the planning model: for now, of the Euclidean plane as itself. */
export type Point = [number, number]

/**
 * What can be measured in a plane. Every plane elements knows tells points apart. The rest only some
 * have: lines all but the inversive plane, lengths and angles only where there are distances (not the affine or the
 * projective plane), order only where a line has two sides (not the projective plane), and lines have a
 * direction, so turns and spreads, only in the Euclidean plane. A word has meaning in a plane when the
 * plane has every measure its meaning uses (figure/words.ts).
 */
export interface Measures {
  /**
   * How far apart a and b are: the plane's own distance where it has one, else the picture's. Every
   * plane uses it to tell points apart and to scale its tolerances; only `length` says two segments
   * are equal.
   */
  distance(a: Point, b: Point): number
  /** How far p is from the line through a and b, signed by its side where lines have sides (NaN when a and b are one point). */
  offLine?(p: Point, a: Point, b: Point): number
  /**
   * How far a and b are from being opposite, where two different points can fail to define a line (the
   * sphere's two ends of a diameter: every line through one passes through the other).
   */
  opposite?(a: Point, b: Point): number
  /** How far a and b are from being a quarter of a line's way round from each other: only where lines close up. */
  quarter?(a: Point, b: Point): number
  /**
   * The plane's own size, for tolerances, where it has one. The planning model draws the sphere's far
   * side as far out as you like, so there the figure's extent on the canvas says nothing of its size.
   */
  size?: number
  /** The length of a-b, where the plane has lengths: its distance. */
  length?(a: Point, b: Point): number
  /** Where the foot of p falls on a-b, as a share of a-b: 0 at a, 1 at b. Only where lines have order. */
  along?(p: Point, a: Point, b: Point): number
  /** The angle a-b-c at b, unsigned, 0 to π. */
  angle?(a: Point, b: Point, c: Point): number
  /** The signed area of triangle a-b-c (positive anticlockwise). */
  area?(a: Point, b: Point, c: Point): number
  /**
   * The slide from a to b, as a step on the canvas: the affine plane's motions are slides and half
   * turns, so two segments are equal there when one slide, or a slide and a half turn, carries one
   * onto the other.
   */
  slide?(a: Point, b: Point): Point
  /** How far the points are from lying on one circle (null with fewer than three different points; infinite when the different points are on one line). */
  offCircle?(ps: readonly Point[]): number | null
  /** The sine of the angle between lines a-b and c-d: 0 when they have one direction. */
  crossing?(a: Point, b: Point, c: Point, d: Point): number
  /** Where lines a-b and c-d meet: the point, 'same' when they are one line, null when they do not meet. */
  meet?(a: Point, b: Point, c: Point, d: Point): Point | 'same' | null
  /** The turn from line a-b to line c-d, round a half turn: only where lines have a direction. */
  turn?(a: Point, b: Point, c: Point, d: Point): number
  /** How far apart two turns are, round the half turn. */
  turnGap?(s: number, t: number): number
  /** Wildberger's spread between lines a-b and c-d. */
  spread?(a: Point, b: Point, c: Point, d: Point): number
  /**
   * Homogeneous coordinates in which the plane's lines are straight lines: cross-ratios and conics
   * are measured in them (the plane itself, for Euclid's; the Klein model, for the hyperbolic).
   */
  projective?(p: Point): [number, number, number]
  /** The points with these coordinates: none, one, or on the sphere two, opposite each other. */
  placed?(v: [number, number, number]): Point[]
  /**
   * The circle through a, b and c in a picture of the plane that keeps angles (the plane itself; the
   * disk), on the canvas: null when they are on one line of the plane, or two are one point.
   */
  cycle?(a: Point, b: Point, c: Point): { c: Point; r: number } | null
  /**
   * How two circles cross, each through three points, where circles have no centres (the inversive plane):
   * the cosine of the angle they cross at, and its sine at the first point of `k`, if that is on both.
   */
  crossed?(k: readonly Point[], l: readonly Point[]): { cos: number; sin: number } | null
  /** The inverse of p in the circle through a, b and c (null where there is none): only where inversion is a map of the plane. */
  invert?(p: Point, a: Point, b: Point, c: Point): Point | null
  /**
   * The cross-ratio (a, b; c, d) where it is a number of a finite field (null of any but four different
   * points of a line): elsewhere it is measured in `projective` coordinates.
   */
  ratio?(a: Point, b: Point, c: Point, d: Point): number | null
  /** Are the points on one conic, where that is a yes or no (a finite plane)? */
  onConic?(ps: readonly Point[]): boolean
  /** The ideal end of the ray from a through b, on the canvas: only where rays have ends (the hyperbolic plane's rim). */
  end?(a: Point, b: Point): Point
}

/** The measures only some planes have. */
export type OptionalMeasure = 'offLine' | 'opposite' | 'quarter' | 'length' | 'along' | 'angle' | 'area' | 'slide' | 'offCircle' | 'crossing' | 'meet' | 'turn' | 'turnGap' | 'spread' | 'projective' | 'cycle' | 'crossed' | 'invert' | 'ratio' | 'onConic' | 'end'

/**
 * What the planner can ask a plane's ruler and compass for: a locus for a point, given points already
 * placed. Words say which loci their facts give (words.ts, `loci`); a plane's tools say which it can
 * draw, and how (`Tools`).
 */
export type Locus =
  | { kind: 'line'; through: [string, string] }
  | { kind: 'circle'; center: string; radius: [string, string] }
  | { kind: 'bisector'; of: [string, string] }
  /** The two rays from `vertex` making the angle `angle` (or its supplement) with the ray to `from`. */
  | { kind: 'angle'; vertex: string; from: string; angle: [string, string, string]; supplement: boolean }
  /** The line through `vertex` bisecting the angle between its arms (or the outer bisector). */
  | { kind: 'angle-bisector'; vertex: string; arms: [string, string]; outer: boolean }
  /** The line through `through` parallel to the line `to`. */
  | { kind: 'parallel'; through: string; to: [string, string] }
  /**
   * The two lines parallel to `base`, one either side, at the height that gives a triangle on it the
   * area of the triangle `area` (Euclid I.44 applies a given area to a given line).
   */
  | { kind: 'area'; base: [string, string]; area: [string, string, string] }
  /** The circle on `ends` as diameter: where a right angle's vertex is, its arms through the ends (Thales). */
  | { kind: 'thales'; ends: [string, string] }
  /** The perpendicular dropped from \x60from\x60 to the line of \x60onto\x60: where it meets that line is the foot. */
  | { kind: 'drop'; from: string; onto: [string, string] }
  /** The line through `at` perpendicular to the line from `at` to `to`. */
  | { kind: 'perpendicular'; at: string; to: string }
  /** The circle through three placed points (cyclic: a fourth point on their circle). */
  | { kind: 'through'; points: [string, string, string] }
  /**
   * The circle about `center` whose radius is the fourth proportional |times[0]|·|times[1]| / |over|
   * (eq-ratio, one length unknown: Euclid VI.12).
   */
  | { kind: 'proportional'; center: string; times: [[string, string], [string, string]]; over: [string, string] }
  /**
   * The points whose distances to `from` and `to` are as |ratio[0]| to |ratio[1]|: the circle of
   * Apollonius, or the perpendicular bisector when the ratio is one (eq-ratio, two lengths from p).
   */
  | { kind: 'apollonius'; from: string; to: string; ratio: [[string, string], [string, string]] }
  /**
   * The points whose quadrances to `terms`, each taken with its sign, sum to the quadrances of `plus`
   * less those of `minus` (sum-of-squares). One term: a circle about it whose radius is a right triangle's
   * leg or hypotenuse. Two of one sign: a circle about their midpoint (Apollonius' median law). Two of
   * opposite signs: a line perpendicular to the segment between them.
   */
  | { kind: 'quadrance'; terms: { to: string; sign: 1 | -1 }[]; plus: [string, string][]; minus: [string, string][] }
  /**
   * The line through `through` turned from the line `base` by the turn from line `turn[0..1]` to line
   * `turn[2..3]` (`sign` 1), or back by it (`sign` -1): a turn copied onto a line.
   */
  | { kind: 'turned'; through: string; base: [string, string]; turn: [string, string, string, string]; sign: 1 | -1 }
  /**
   * The circle through `ends` on which the turn from the line to one end to the line to the other is
   * the turn `turn` (from line turn[0..1] to turn[2..3]): directed, it is the whole circle (III.21).
   */
  | { kind: 'seen'; ends: [string, string]; turn: [string, string, string, string] }
  /**
   * Where equal segments are slides or half turns (the affine plane), one fixes its other end: `from`
   * and the segment `by` on, either way. That takes two loci: the parallel to `by` through `from` (or a
   * line it is already on), and this, how far along: the two lines across `by`, one each way.
   */
  | { kind: 'slid'; from: string; by: [string, string] }
  /** As `slid`, the segment taken as many times as `times[0]` is of `times[1]`. */
  | { kind: 'scaled'; from: string; by: [string, string]; times: [[string, string], [string, string]] }
  /** There too, the point equally far from two placed ones is halfway: a line across `of`, met by the line `of`. */
  | { kind: 'halfway'; of: [string, string] }
  /** The points a quarter of a line's way round from `from`: the line it is the pole of (the sphere). */
  | { kind: 'quarter'; from: string }
  /** The circle through `through` that touches the circle through `circle` at the first of its points. */
  | { kind: 'touching'; circle: [string, string, string]; through: string }
  /** The circle through both of `through` that crosses the circle through `circle` at right angles. */
  | { kind: 'across'; through: [string, string]; circle: [string, string, string] }
  /**
   * The point p of the line of `on` with the cross-ratio (on[0], on[1]; on[2], p) that of the four points
   * `like`, or without them the harmonic one: a line across that line, met by it.
   */
  | { kind: 'cross-ratio'; on: [string, string, string]; like?: [string, string, string, string] }
  /** The ray from a point that runs to the end of the ray `like`, or away from it (the hyperbolic plane). */
  | { kind: 'limiting'; from: string; like: [string, string]; away?: boolean }
  /** The horocycle through a point about the end of the ray `about`: a circle whose centre is there. */
  | { kind: 'horocycle'; through: string; about: [string, string] }
  /** The conic through five points. */
  | { kind: 'through-five'; points: [string, string, string, string, string] }

/** A plane's ruler and compass: which loci it gives, as curves (two rays for an angle, one curve otherwise; none if degenerate). */
export interface Tools {
  gives: ReadonlySet<Locus['kind']>
  curvesOf(locus: Locus, at: ReadonlyMap<string, Point>): Curve[]
  /**
   * Where lines close up, the part of its line one of three points can be on, the second between the
   * other two: the one not given (null). Such a plane's lines have no ends for an order to count from.
   */
  part?(a: Point | null, b: Point | null, c: Point | null): Curve | null
}

/** Where points can be, and how to sample them. */
export interface Domain {
  /** A plane whose points lie within a circle about the origin of its planning model (the disk): its radius. */
  rim?: number
  /**
   * Where opposite points of the rim are one (the elliptic plane): the point a place outside it shows,
   * inside. A point dragged out through the rim comes in across from there.
   */
  home?(p: Point): Point
  /**
   * Where infinity is a point of the plane (the inversive plane): the place that stands for it, so far off
   * that a circle through it is straight. `atInfinity` (substrate.ts) knows one.
   */
  infinity?: Point
  /** The other point that defines no line with p, where there is one (the sphere's opposite point). */
  twin?(p: Point): Point
  /** A free point at random, from a seeded generator: where a sampled figure starts. */
  sample(random: () => number): Point
  /**
   * Where a free point starts in a figure to be drawn, if not just anywhere: on the sphere, near enough to
   * the others to be seen with them. What is true is still tried on figures from everywhere (`sample`).
   */
  sampleToDraw?(random: () => number): Point
  /** A figure's points as they will be looked at, and how much of its legibility is left by where they are, from 0 to 1. */
  viewed?(points: readonly Point[]): { points: Point[]; share: number }
  /**
   * Starting positions for the solver's restart `restart` of `n` points, flat (x at 2i, y at 2i+1).
   * While dragging, `near` gives the positions a restart should stay near.
   */
  start(n: number, restart: number, random: () => number, near?: (i: number) => Point | undefined): Float64Array
}

/** Flat coordinates (x at 2i, y at 2i+1) and their gradient, which each energy adds to. */
export type Coords = Float64Array

/**
 * The solver's energies for a figure's structures, over points by index. Each returns its energy and
 * adds its gradient to `g`.
 */
export interface Energies {
  /** Hold the first two points at (0,0) and (1,0): the figure up to the plane's motions (and a scaling). */
  gauge(x: Coords, g: Coords, first: number, second: number): number
  /** Positions moved by a motion (and a scaling) into the gauge's frame. */
  toGauge(coords: Map<string, Point>, first: string, second: string): Map<string, Point>
  /** Hold points under the pointer while dragging. */
  pin(x: Coords, g: Coords, at: readonly (readonly [number, Point])[]): number
  /** Points on one line, each line's points in a fixed order (the first two anchor it). */
  collinear(x: Coords, g: Coords, lines: readonly (readonly number[])[]): number
  /** Classes of segments of one length, by their ends. */
  equalLengths(x: Coords, g: Coords, classes: readonly (readonly (readonly [number, number])[])[]): number
  /** Orders: b between a and c, for each [a, b, c]. */
  between(x: Coords, g: Coords, triples: readonly (readonly [number, number, number])[]): number
  /** Points that must differ, held at least `minSep` apart. */
  apart(x: Coords, g: Coords, pairs: readonly (readonly [number, number])[], minSep: number): number
  /** A weak push apart, within `minSep`, for every two of the n points nothing ties together (`tied` holds "i,j", i < j). */
  separation(x: Coords, g: Coords, tied: ReadonlySet<string>, minSep: number): number
  /** For a plane with a rim: every point kept inside it. */
  confine?(x: Coords, g: Coords): number
}

/**
 * What the figure draws through its points (figure.ts, scene.ts), in the planning model: each null
 * when the points make none (two points one, three on one line).
 */
export interface Pens {
  /** The whole line through a and b. */
  line(a: Point, b: Point): Circline | null
  /** The finite line from a to b. */
  segment(a: Point, b: Point): Arc | null
  /** The circle about a centre through points meant to be on it: as far out as they are on average. */
  circle(center: Point, through: readonly Point[]): Extract<Circline, { kind: 'circle' }> | null
  /** The circle through points, its centre none of them: through the first three that make one. Straight, through infinity, where that is a point. */
  circleThrough(points: readonly Point[]): Circline | null
  /** The ray from a through b, to its end, in a plane where rays have ends; and the horocycle through p about that end. */
  ray?(a: Point, b: Point): Arc | null
  horocycle?(p: Point, a: Point, b: Point): Circline | null
  /** The conic through points, where the plane has them (conics.ts): none if they fix none, or it is two lines. */
  conic?(points: readonly Point[]): Curve[]
}

/**
 * A way onto the canvas from the planning model (the first model). Most are Möbius maps, which keep
 * generalised circles generalised circles and angles as they are; some straighten every line of the plane
 * instead, and there circles are not circles. The planner works in the planning model; a model is how its
 * figures are shown, and a point dragged in it is mapped back.
 */
export interface Model {
  id: string
  /** What the reader calls it. */
  label: string
  map: Mobius
  /** The map that straightens the plane's lines, and its inverse, where that is what the model does (`map` is then the identity). */
  straight?: { to(p: Point): Point; back(p: Point): Point }
  /** The one the plane is first shown in, when that is not its planning model. */
  first?: boolean
  /** Seen instead as a ball from outside, which can be turned (figure/globe.ts). */
  globe?: boolean
}

/** A finite plane's points and lines, and their picture: a point of a figure is one of the places. */
export interface Finite extends Layout {
  /** How many numbers its coordinates are made of; a line has one point more in a projective plane, as many in an affine one. */
  order: number
  structure: Incidence
  /** Which point of the plane a place is: itself, or the point drawn nearest it. */
  indexOf(p: Point): number
}

export interface Plane {
  id: string
  finite?: Finite
  measures: Measures
  tools: Tools
  domain: Domain
  energies: Energies
  pens: Pens
  models: Model[]
}
