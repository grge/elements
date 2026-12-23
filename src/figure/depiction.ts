/**
 * Depiction: how a written word is drawn (docs/map.md, *The code*). What a word means is the word
 * table's (words.ts); how it is drawn is here, in figure objects, through a pen (figure.ts), and names
 * no plane. The words here are the ones the figure draws as themselves where a path from a written fact
 * first reaches them: a defined word can be among them (`circle`, drawn as a circle though the planner
 * reads its definition), and a word can be here and draw nothing of its own (`distinct`, the equalities):
 * the path stops there all the same. `eq-point` is not here: the drawing takes distinct names for
 * distinct points.
 *
 * An entry says, for one word:
 *
 *   arity     for a word the word table does not have (`circle`): how many points it takes
 *   drawsBody for a word with a definition: its definition is drawn too, a level deeper and so fainter,
 *             rather than stopping there (`right`'s square, and below it the line continued past the
 *             vertex that the definition's equal angles stand on)
 *   draw      how it is drawn (design.md, "What each relation draws"). Equalities draw nothing of their
 *             own: their marks come from the classes in marks.ts.
 *   mark      its drawing is a mark (a right angle's square): like an equality's ticks it is drawn
 *             wherever it is proven, not only where it is written.
 *   propertyOf for a mark on one block: the equivalence whose classes it is a property of, kept by
 *             their equality (`right`, of `eq-angle`: an angle equal to a right angle is right). A class
 *             of that equivalence the closure knows to have it is drawn with it; a class of another
 *             (equal areas, also of three points) is not asked.
 *   classMark for an equivalence: how a class of its blocks is marked where the figure knows it
 *             (marks.ts), and the sign between members when a chain is read out: equal segments share
 *             ticks, equal angles arcs, parallel lines arrows, equal triangles a hatching. `prefix` goes
 *             before a member's points when it is named (`∠abc`, `△abc`).
 *
 * Which words are equivalences, flips of one (`supplementary`, of `eq-angle`) or differences (`eq-turn`, whose
 * blocks are pairs of points and reverse to the opposite value) is proven by the engine from the rules
 * (logic/structure.ts), and marks.ts reads it there.
 */

import { WORDS, fits, type Word } from './words'

/** What a word draws with (figure.ts); the pen knows the fact's depth and where it came from. */
export interface Pen {
  /** The line through the points, across the page. */
  line(points: readonly string[]): void
  /** The finite straight line a–c at full strength; its line, through `through`, continues faint. */
  segment(a: string, c: string, through: readonly string[]): void
  /** The circle about `center` through the points. */
  circle(center: string, through: readonly string[]): void
  /** The circle through the points, its centre no point of the figure. */
  circleThrough(points: readonly string[]): void
  /** The ray from a through b to where it runs, at full strength; its line continues faint. */
  ray(a: string, b: string): void
  /** The horocycle about the end these rays run to, through the points they start at. */
  horocycle(...rays: [string, string][]): void
  /** The conic through the points. */
  conic(points: readonly string[]): void
  /** The angle a-b-c with its arms: Byrne's square for a right angle. */
  angle(a: string, b: string, c: string, as: 'square'): void
  /** The two arms of angle a-b-c, with no mark: what an angle is drawn with. */
  arms(a: string, b: string, c: string): void
  /** Two lengths stated equal: circles about one centre with these radii are one circle. */
  sameLength(a: string, b: string, c: string, d: string): void
}

export interface Depiction {
  name: string
  arity?: Word['arity']
  drawsBody?: boolean
  draw?(args: readonly string[], pen: Pen): void
  mark?: boolean
  propertyOf?: string
  classMark?: { as: 'ticks' | 'arcs' | 'arrows' | 'hatch' | 'turns'; sign: string; prefix?: string }
}

const TABLE: Depiction[] = [
  { name: 'collinear', draw: (args, pen) => pen.line(args) },
  { name: 'between', draw: ([a, b, c], pen) => pen.segment(a, c, [a, b, c]) },
  { name: 'eq-length', classMark: { as: 'ticks', sign: '=' }, draw: ([a, b, c, e], pen) => pen.sameLength(a, b, c, e) },
  // Defined in the library (equal radii), so the planner reads eq-length; drawn as a circle.
  { name: 'circle', arity: 3, draw: ([a, b, c], pen) => pen.circle(a, [b, c]) },
  // Drawn as its three sides.
  { name: 'triangle', draw: ([a, b, c], pen) => { pen.segment(a, b, [a, b]); pen.segment(b, c, [b, c]); pen.segment(c, a, [c, a]) } },
  // Drawn as the line and the segment p-q, which crosses it or does not.
  { name: 'same-side', draw: ([p, q, a, b], pen) => { pen.line([a, b]); pen.segment(p, q, [p, q]) } },
  { name: 'other-side', draw: ([p, q, a, b], pen) => { pen.line([a, b]); pen.segment(p, q, [p, q]) } },
  { name: 'distinct' },
  // Like distinct: its points, nothing between them.
  { name: 'defines-a-line' },
  { name: 'eq-angle', classMark: { as: 'arcs', sign: '=', prefix: '∠' } },
  // Drawn with its arms; marked as equal angles, d-e-f's arcs on its other side (marks.ts). Two side
  // by side along a straight line need no mark: the line says it.
  { name: 'supplementary', draw: ([a, b, c, d, e, f], pen) => { pen.arms(a, b, c); pen.arms(d, e, f) } },
  // Marked with turning arrows (scene.ts).
  { name: 'eq-turn', classMark: { as: 'turns', sign: '=', prefix: '↺' } },
  { name: 'eq-spread' },
  // An equality: it draws nothing of its own; where the figure knows triangles to be equal they are
  // hatched alike, as Byrne colours them.
  { name: 'eq-area', classMark: { as: 'hatch', sign: '=', prefix: '△' } },
  // Drawn as its two finite straight lines, continuing faint, as `between` draws; where the figure
  // knows lines to be parallel, they carry arrows.
  { name: 'parallel', classMark: { as: 'arrows', sign: '∥' }, draw: ([a, b, c, e], pen) => { pen.segment(a, b, [a, b]); pen.segment(c, e, [c, e]) } },
  // Drawn as Byrne draws it, a small square at the vertex, and its definition beneath.
  { name: 'right', arity: 3, drawsBody: true, draw: ([a, b, c], pen) => pen.angle(a, b, c, 'square'), mark: true, propertyOf: 'eq-angle' },
  // Drawn as the lines their points are on, unmarked.
  { name: 'eq-cross-ratio', draw: (args, pen) => { pen.line(args.slice(0, 4)); pen.line(args.slice(4)) } },
  { name: 'separate', draw: (args, pen) => pen.line(args) },
  // Drawn as its two rays, to the end they share.
  { name: 'limiting', draw: ([a, b, c, d], pen) => { pen.ray(a, b); pen.ray(c, d) } },
  // Defined in the library (rays to one end at equal angles), so the planner reads those; drawn as the curve and the rays.
  { name: 'horocycle', arity: 4, draw: ([a, b, c, d], pen) => { pen.horocycle([a, b], [c, d]); pen.ray(a, b); pen.ray(c, d) } },
  // Drawn as the curve.
  { name: 'conic', draw: (args, pen) => pen.conic(args) },
  // Draws nothing of its own (its mark is undecided).
  { name: 'eq-ratio' },
  // Drawn as the finite line between its points, unmarked: on the sphere, a quarter of its line.
  { name: 'quarter-apart', draw: ([a, b], pen) => pen.segment(a, b, [a, b]) },
  // Drawn as the circle through its points.
  { name: 'concyclic', draw: (args, pen) => pen.circleThrough(args) },
  // Drawn as the circle, or both circles, they are about, unmarked.
  { name: 'off-circle', draw: ([a, b, c], pen) => pen.circleThrough([a, b, c]) },
  { name: 'touch', draw: ([a, b, c, d, e], pen) => { pen.circleThrough([a, b, c]); pen.circleThrough([a, d, e]) } },
  { name: 'orthogonal', draw: (args, pen) => { pen.circleThrough(args.slice(0, 3)); pen.circleThrough(args.slice(3)) } },
  { name: 'inverse', draw: ([, , a, b, c], pen) => pen.circleThrough([a, b, c]) },
  // Drawn as its three segments, unmarked (how to show a quadrance is a candidate: roadmap).
  { name: 'sum-of-squares', draw: ([a, b, c, e, f, g], pen) => { for (const [x, y] of [[a, b], [c, e], [f, g]]) if (x !== y) pen.segment(x, y, [x, y]) } },
]

export const DEPICTION: ReadonlyMap<string, Depiction> = new Map(TABLE.map(d => [d.name, d]))

/** How a fact is drawn, if the figure draws its word as itself and it has the right number of points. */
export function depictionOf(f: { name: string; args: readonly string[] }): Depiction | undefined {
  const d = DEPICTION.get(f.name)
  const arity = WORDS.get(f.name)?.arity ?? d?.arity
  return d && arity !== undefined && fits(arity, f) ? d : undefined
}
