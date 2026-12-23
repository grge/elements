/**
 * A figure in screen coordinates: what both the interactive diagram and the contents thumbnails draw.
 * Every element keeps the facts that made it (figure.ts), so the source can bring forward what a
 * fact draws, and the figure can say where an element came from.
 *
 * What a line, a finite line, a circle or an angle's arm is, through its points, the plane's pens say
 * (planes/plane.ts, `Pens`), as curves and arcs of the substrate; this renders them. The Euclidean
 * plane's are straight lines and the canvas's circles, a line running across the viewport. In a plane
 * with a rim (the disk) a line runs from rim to rim, and a line or finite line that is an arc carries
 * its bulge: how far its middle stands off its chord, to the left of its direction (`arcPath`).
 */

import { circleAt, type Figure } from './figure'
import { segmentKey } from './classes'
import { factKey } from './extraction'
import { DEPICTION } from './depiction'
import type { MarkSource } from './marks'
import { finiteScene } from './finiteScene'
import { LABEL_OFFSET, type RenderTransform } from './view'
import type { GroundPredicate } from '../logic/inference'
import type { Plane } from '../planes/plane'
import { DEFAULT_PLANE } from '../planes'
import { atInfinity, circumcircle, clipToRim, pointAt, startDirection, type Arc, type Circline, type Path } from '../planes/substrate'
import { apply, derivative, image, isIdentity, mul } from '../planes/mobius'
import type { Model } from '../planes/plane'
import { cross, dot, times, unit, up, type V } from '../planes/sphere/space'
import { apart, ball, facing, from, heading, round, way, type Seen, type Turn } from './globe'

type Point = [number, number]

/**
 * What is drawn as a path whatever its kind, on a globe or in a finite plane's diagram: a line, circle or
 * segment, a tick or a mark; and, anywhere, a conic, and a circle that a model makes something else of.
 * On a globe it is in two parts (globe.ts); elsewhere all of it is `near`.
 */
export interface Stroke extends Seen { kind: 'lines' | 'circles' | 'conics' | 'segments' | 'ticks' | 'arcs'; i: number; level: number; mark?: Scene['arcs'][number]['kind'] }

/** A finite plane, whole, behind its figure (finiteScene.ts). */
export interface Diagram {
  /** Every point of it; `on` a line of the figure. */
  dots: { x: number; y: number; on: boolean }[]
  /** Every line of it, as SVG path data. */
  lines: string
  order: number
  /** The square it lies in, and the arrows that join its opposite edges. */
  frame?: string
  joins?: string
}

/**
 * Every element ends with its level: 0 for the shallowest in the figure, one more for each
 * definition nested deeper (see DrawableFact). The diagram draws deeper levels fainter and thinner.
 */
export interface Scene {
  /** Lines through their points, extended across the viewport (or from rim to rim): [x1, y1, x2, y2, level, bulge?]. */
  lines: number[][]
  /** The rim of a plane that has one, as its model shows it, a circle (the disk): [cx, cy, r]. */
  rim?: number[]
  /** On a rim whose opposite points are one, two arrows across from each other, the way each half is joined to the other: SVG path data. */
  joins?: string
  /** Where infinity is a point: where it is shown, off to a side of the flat canvas, or at the top of a ball (`far`: behind it). */
  infinity?: { x: number; y: number; far?: boolean }
  /**
   * The rim as a model shows it when it is a line (the half-plane): the line across the viewport, and
   * the viewport's part on the plane's side of it, as SVG path data, for its wash.
   */
  edge?: { line: number[]; side: string }
  /** On a globe, the ball as seen. */
  ball?: { c: Point; r: number }
  /** In a finite plane, all of it. */
  diagram?: Diagram
  /**
   * On either, everything drawn but points and hatchings: `lines`, `circles`, `segments`, `ticks` and
   * `arcs` are then empty. Elsewhere, only what is none of those. A stroke's `kind` and `i` are where its
   * `meta` is.
   */
  strokes?: Stroke[]
  /** Circles: [cx, cy, r, level]. */
  circles: number[][]
  /** Finite lines: stated (`between`), an angle's arms, segments marked equal: [x1, y1, x2, y2, level, bulge?]. */
  segments: number[][]
  /** Tick marks across segments marked equal, one per stroke; equal segments share a number of ticks. */
  ticks: number[][]
  /** Points, each with where its label goes: in the widest gap between what is drawn at it. */
  points: { name: string; x: number; y: number; lx: number; ly: number; far?: boolean; /** The second place of a point shown at two. */ twin?: boolean }[]
  /**
   * Marks drawn as paths: arcs at angles' vertices marking equal angles, as Byrne marks them (equal
   * angles share a number of concentric arcs), arcs of angles drawn as themselves (`supplementary`), Byrne's
   * square for a right angle, and the arrows along parallel lines (parallels share a number of
   * arrows, all pointing one way). SVG path data, with the level.
   */
  arcs: { d: string; level: number; kind: 'arc' | 'square' | 'arrow' }[]
  /**
   * Triangles marked equal in area, hatched as Byrne colours them: triangles of one area share a
   * hatching (`n`: the first class one way, the second the other, then across and along), so where
   * two areas overlap the hatchings cross. SVG path data, with the level.
   */
  fills: { d: string; n: number; level: number; far?: string }[]
  /** The loci that placed the touched point, if any (see Helper), in screen coordinates. */
  route: ({ kind: 'line'; x1: number; y1: number; x2: number; y2: number } | { kind: 'circle'; cx: number; cy: number; r: number } | ({ kind: 'seen' } & Seen))[]
  /** Parallel to the arrays above: what made each element, as fact keys (extraction.ts `factKey`). */
  meta: {
    lines: string[][]
    circles: string[][]
    conics: string[][]
    segments: { ends: [string, string]; facts: string[]; mark: { mark: number; member: number } | null }[]
    arcs: { facts: string[]; mark: { mark: number; member: number } | null }[]
    fills: { facts: string[]; mark: { mark: number; member: number } }[]
    /** The segment each tick is on. */
    ticks: number[]
    /**
     * A name for each line, circle and segment from the points it is drawn through: the same element
     * keeps its name as points move and marks arrive, so a renderer can tell what is new (the pen,
     * GeometryDiagram.vue).
     */
    keys: { lines: string[]; circles: string[]; conics: string[]; segments: string[] }
  }
}

/**
 * A locus the construction used to place `point` (in world coordinates): the compass carrying a
 * length, a bisector, a ray at a copied angle (`ray`: only the half from p along d).
 */
export type Helper =
  | { point: string; kind: 'line'; p: Point; d: Point; ray?: boolean }
  | { point: string; kind: 'circle'; c: Point; r: number }
  | { point: string; kind: 'path'; path: Path }

/** The facts behind a known equality: the stated fact, or the facts a lemma matched. */
const factsOf = (s: MarkSource): string[] => s.kind === 'stated' ? [factKey(s.fact)] : s.kind === 'proven' ? s.facts.map(factKey) : []

export function buildScene(
  figure: Figure,
  coords: Map<string, Point>,
  t: RenderTransform,
  width: number,
  height: number,
  tick = 7,
  helpers: readonly Helper[] = [],
  plane: Plane = DEFAULT_PLANE,
  /** The model the plane is shown in (its first, the planning model, if none): coordinates are mapped into it. */
  model: Model = plane.models[0],
  /** How a globe is turned; if not given, to show the figure's points. */
  turn?: Turn,
): Scene {
  if (plane.finite) return finiteScene(figure, coords, t, tick, plane.finite)
  const tx = (x: number) => t.offsetX + (x - t.minX) * t.scale
  const ty = (y: number) => t.offsetY + (y - t.minY) * t.scale
  // The model's map from the planning model: points through it; curves through three of their points,
  // which a Möbius map keeps on one generalised circle; directions turned by its derivative.
  const { straight } = model, mapped = !isIdentity(model.map)
  const M = (p: Point): Point => straight ? straight.to(p) : mapped ? apply(model.map, p) : p
  const turnAt = (z: Point, d: Point): Point => mapped ? mul(derivative(model.map, z), d) : d
  // Infinity has no place on the flat canvas: it is a corner of the picture, and points there stand beside it.
  const spot = plane.domain.infinity && !model.globe ? { x: width - 34, y: 38 } : null
  const beyond = spot ? [...coords].filter(([, c]) => atInfinity(c)).map(([p]) => p) : []
  const placeOf = (p: string, c: Point): Point => {
    const i = beyond.indexOf(p)
    if (i >= 0) return [spot!.x - 30 * (i + 1), spot!.y]
    const m = M(c)
    return [tx(m[0]), ty(m[1])]
  }
  const circleShown = (c: { c: Point; r: number }): { c: Point; r: number } | null => {
    if (!mapped) return c
    const found = image(model.map, { kind: 'circle', c: c.c, r: c.r })
    return found?.kind === 'circle' ? found : null
  }
  // On a globe: the ball, each point's place on it, and the places along each circle and segment drawn.
  const globe = model.globe ? ball(turn ?? facing(coords.values()), t) : null
  const lifted = new Map<string, V>()
  const on = (p: string): V => { let v = lifted.get(p); if (!v) lifted.set(p, v = up(coords.get(p)!)); return v }
  const places = { circles: [] as V[][], conics: [] as V[][], segments: [] as V[][] }
  const strokes: Stroke[] = []
  // Points on screen only: the far end of an arm continued past its vertex, for marking the angle
  // beside an angle (a flipped member of a class of angles, marks.ts).
  const virtual = new Map<string, Point>()
  /** The arm each of them continues. */
  const continued = new Map<string, string>()
  const at = (p: string): Point | null => { const v = virtual.get(p); if (v) return v; const c = coords.get(p); if (!c) return null; if (globe) return globe.see(on(p)).at; return placeOf(p, c) }
  const reach = width + height

  // Depths: the shallowest element is level 0.
  const top = Math.min(
    ...[...figure.lines, ...figure.circles, ...figure.conics, ...figure.strokes, ...figure.angles].map(e => e.depth),
    ...figure.marks.flatMap(m => m.members.map(x => x.depth)), Infinity)
  const base = Number.isFinite(top) ? top : 0
  const level = (d: number) => Math.max(0, d - base)
  /** How much fainter a line drawn only as the continuation of finite straight lines is. */
  const FAINT = 2

  const meta: Scene['meta'] = { lines: [], circles: [], conics: [], segments: [], arcs: [], fills: [], ticks: [], keys: { lines: [], circles: [], conics: [], segments: [] } }
  const lines: number[][] = []
  const circles: number[][] = []
  const rim = plane.domain.rim
  /** Is the rim out of sight, at infinity? */
  const boundless = !!straight && rim !== undefined && !(Math.hypot(...M([rim, 0])) < 1e6)
  /** The places on screen along a curve, where the model makes something else of it than a line or a circle. */
  const trace = (curve: Circline): Point[] => {
    const inside = rim === undefined ? { curve, bounds: null } : clipToRim(curve, rim)
    if (!inside) return []
    let [lo, hi] = inside.bounds ?? [0, 2 * Math.PI]
    if (boundless && inside.bounds) [lo, hi] = [lo + 0.005 * (hi - lo), hi - 0.005 * (hi - lo)]
    return Array.from({ length: TRACED + 1 }, (_, i): Point => { const p = M(pointAt(inside.curve, lo + (hi - lo) * i / TRACED)); return [tx(p[0]), ty(p[1])] })
  }
  /** A path's places on screen, in pieces: broken where it leaves the canvas, or goes out through a rim to come in across from there. */
  const pieces = (path: Path): Point[][] => {
    const place = (t: number): Point | null => {
      const [x, y] = M(path.at(t))
      return Math.hypot(x, y) < 1e6 ? [tx(x), ty(y)] : null
    }
    const near = (p: Point | null) => !!p && p[0] > -width && p[0] < 2 * width && p[1] > -height && p[1] < 2 * height
    const out: Point[][] = [[]]
    const go = (s: number, p: Point | null, t: number, q: Point | null, more: number): void => {
      if (p && q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 5) { out[out.length - 1].push(q); return }
      if (more && (near(p) || near(q) || more > 8)) {
        const m = (s + t) / 2, r = place(m)
        go(s, p, m, r, more - 1); go(m, r, t, q, more - 1)
      } else out.push(q ? [q] : [])
    }
    for (let i = 0; i < TRACED; i++) { const [s, t] = [i, i + 1].map(k => 2 * Math.PI * k / TRACED), p = place(s); if (!i && p) out[0].push(p); go(s, p, t, place(t), 12) }
    return out.filter(ps => ps.length > 1)
  }
  const pathOnBall = (path: Path): V[] => Array.from({ length: 2 * TRACED + 1 }, (_, i) => up(path.at(Math.PI * i / TRACED)))
  const drawnPath = (path: Path): Seen => {
    if (globe) return globe.path(pathOnBall(path))
    const ps = pieces(path).map(drawn)
    return { near: ps.map(p => p.near).join(' '), far: '', nearLength: Math.max(0, ...ps.map(p => p.nearLength)), farLength: 0 }
  }
  /** What is drawn through sampled places, for the labels to keep clear of. */
  const traced: Point[][] = []
  for (const line of figure.lines) {
    const pts = line.points.map(p => coords.get(p)).filter((p): p is Point => !!p)
    if (pts.length < 2) continue
    const curve = plane.pens.line(pts[0], pts[1])
    if (!curve) continue
    if (globe) {
      circles.push([0, 0, 0, level(line.depth) + (line.faint ? FAINT : 0)])
      places.circles.push(round(curve))
      meta.circles.push(line.facts)
      meta.keys.circles.push(`line ${line.points.join(' ')}`)
      continue
    }
    if (rim !== undefined) {
      // From rim to rim: a chord, or an arc with its bulge.
      const inside = clipToRim(curve, rim)
      if (!inside?.bounds) continue
      // Ends on the rim, as the model shows it; an end the model sends to infinity (the rim's point the
      // half-plane has at infinity) is drawn from a little short of it.
      const [lo, hi] = inside.bounds
      if (boundless) {
        const [p, q] = [1 / 3, 2 / 3].map(k => M(pointAt(inside.curve, lo + k * (hi - lo)))), far = reach / Math.hypot(q[0] - p[0], q[1] - p[1])
        const [x, y, ux, uy] = [tx(p[0]), ty(p[1]), (q[0] - p[0]) * far, (q[1] - p[1]) * far]
        lines.push([x - ux, y - uy, x + ux, y + uy, level(line.depth) + (line.faint ? FAINT : 0)])
        meta.lines.push(line.facts)
        meta.keys.lines.push(`line ${line.points.join(' ')}`)
        continue
      }
      const end = (u: number, inward: number): Point => {
        for (let k = 0; k < 8; k++) {
          const w = M(pointAt(inside.curve, u + inward * (k ? 10 ** (k - 7) : 0) * (hi - lo)))
          if (Number.isFinite(w[0]) && Number.isFinite(w[1]) && Math.hypot(...w) < 1e6) return w
        }
        return M(pointAt(inside.curve, u + inward * 0.1 * (hi - lo)))
      }
      const [p, q, mid] = [end(lo, 1), end(hi, -1), M(pointAt(inside.curve, (lo + hi) / 2))]
      const b = straight ? 0 : mapped ? bulgeThrough(p, q, mid) * t.scale : inside.curve.kind === 'circle' ? bulge(p, q, mid) * t.scale : 0
      lines.push([tx(p[0]), ty(p[1]), tx(q[0]), ty(q[1]), level(line.depth) + (line.faint ? FAINT : 0), ...(b ? [b] : [])])
      meta.lines.push(line.facts)
      meta.keys.lines.push(`line ${line.points.join(' ')}`)
      continue
    }
    if (curve.kind !== 'line') {
      // A line that closes up (the sphere's): a whole circle of the canvas.
      const shown = circleShown(curve)
      if (!shown) continue
      circles.push([tx(shown.c[0]), ty(shown.c[1]), shown.r * t.scale, level(line.depth) + (line.faint ? FAINT : 0)])
      meta.circles.push(line.facts)
      meta.keys.circles.push(`line ${line.points.join(' ')}`)
      continue
    }
    const [ax, ay] = [tx(curve.p[0]), ty(curve.p[1])], [dx, dy] = [curve.d[0] * t.scale, curve.d[1] * t.scale]
    const len = Math.hypot(dx, dy)
    if (len < 1e-9) continue
    const [ux, uy] = [dx / len, dy / len]
    lines.push([ax - ux * reach, ay - uy * reach, ax + ux * reach, ay + uy * reach, level(line.depth) + (line.faint ? FAINT : 0)])
    meta.lines.push(line.facts)
    meta.keys.lines.push(`line ${line.points.join(' ')}`)
  }

  for (const circle of figure.circles) {
    const planned = circleAt(circle, coords, plane)
    if (planned?.kind === 'line' && !globe) {
      // Through infinity: straight across the page.
      const [ux, uy] = [planned.d[0], planned.d[1]].map(x => x / Math.hypot(...planned.d) * reach), [x, y] = [tx(planned.p[0]), ty(planned.p[1])]
      const back = ((x - width / 2) * ux + (y - height / 2) * uy) / (reach * reach)   // from its place nearest the page's middle
      lines.push([x - (1 + back) * ux, y - (1 + back) * uy, x + (1 - back) * ux, y + (1 - back) * uy, level(circle.depth)])
      meta.lines.push(circle.facts)
      meta.keys.lines.push(`circle ${circle.center ?? '-'} ${circle.points.join(' ')}`)
      continue
    }
    if (planned?.kind === 'line') {
      circles.push([0, 0, 0, level(circle.depth)])
      places.circles.push(round(planned))
      meta.circles.push(circle.facts)
      meta.keys.circles.push(`circle ${circle.center ?? '-'} ${circle.points.join(' ')}`)
      continue
    }
    if (planned && straight) {
      const ps = trace(planned)
      if (!ps.length) continue
      traced.push(ps)
      strokes.push({ kind: 'circles', i: meta.circles.length, level: level(circle.depth), ...drawn(ps) })
      meta.circles.push(circle.facts)
      meta.keys.circles.push(`circle ${circle.center ?? '-'} ${circle.points.join(' ')}`)
      continue
    }
    const at = planned && circleShown(planned)
    if (!at) continue
    const [c, r] = [at.c, at.r]
    circles.push([tx(c[0]), ty(c[1]), r * t.scale, level(circle.depth)])
    if (globe) places.circles.push(round({ kind: 'circle', c, r }))
    meta.circles.push(circle.facts)
    meta.keys.circles.push(`circle ${circle.center ?? '-'} ${circle.points.join(' ')}`)
  }

  for (const conic of figure.conics) {
    const at = conic.points.map(p => coords.get(p)).filter((p): p is Point => !!p)
    for (const path of plane.pens.conic?.(at) ?? []) {
      if (path.kind !== 'path') continue
      strokes.push({ kind: 'conics', i: meta.conics.length, level: level(conic.depth), ...drawnPath(path) })
      if (globe) places.conics.push(pathOnBall(path)); else traced.push(...pieces(path))
      meta.conics.push(conic.facts)
      meta.keys.conics.push(`conic ${conic.points.join(' ')}`)
    }
  }

  // The route: loci the construction used to place the touched point. Not part of the figure; drawn
  // apart, only while a point is touched (design.md, "The planner's route: shown on touch").
  const route: Scene['route'] = []
  for (const planned of helpers) {
    if (planned.kind === 'path') { route.push({ kind: 'seen', ...drawnPath(planned.path) }); continue }
    if (globe) {
      route.push({ kind: 'seen', ...globe.path(round(planned.kind === 'circle' ? { kind: 'circle', c: planned.c, r: planned.r } : { kind: 'line', p: planned.p, d: planned.d })) })
      continue
    }
    if (straight) {
      route.push({ kind: 'seen', ...drawn(trace(planned.kind === 'circle' ? { kind: 'circle', c: planned.c, r: planned.r } : { kind: 'line', p: planned.p, d: planned.d })) })
      continue
    }
    const h = mapped ? shownHelper(planned) : planned
    if (!h) continue
    if (h.kind === 'circle') {
      const r = h.r * t.scale
      if (r >= 1) route.push({ kind: 'circle', cx: tx(h.c[0]), cy: ty(h.c[1]), r })
      continue
    }
    const len = Math.hypot(h.d[0], h.d[1])
    if (len < 1e-12) continue
    const [ax, ay] = [tx(h.p[0]), ty(h.p[1])]
    const [ux, uy] = [h.d[0] / len, h.d[1] / len]
    route.push({ kind: 'line', x1: h.ray ? ax : ax - ux * reach, y1: h.ray ? ay : ay - uy * reach, x2: ax + ux * reach, y2: ay + uy * reach })
  }

  /** How far the plane's finite line between two places stands off the straight one between them, on screen; null if there is no one line. */
  const bend = (a: Point | undefined, b: Point | undefined): number | null => { const arc = a && b ? plane.pens.segment(a, b) : null; return arc && bendOf(arc) }
  const bendOf = (arc: Arc): number => {
    if (straight || (!mapped && arc.curve.kind === 'line')) return 0
    const middle = arc.curve.kind === 'circle' ? arcMiddle(arc) : [(arc.from[0] + arc.to[0]) / 2, (arc.from[1] + arc.to[1]) / 2] as Point
    return (mapped ? bulgeThrough(M(arc.from), M(arc.to), M(middle)) : bulge(arc.from, arc.to, middle)) * t.scale
  }
  // Finite straight lines, one per pair of points however many things draw it; the shallowest wins.
  const segments: number[][] = []
  const segmentAt = new Map<string, number>()
  const addSegment = (a: string, b: string, lv: number, facts: readonly string[]): number | null => {
    const k = segmentKey(a, b)
    const seen = segmentAt.get(k)
    if (seen !== undefined) {
      segments[seen][4] = Math.min(segments[seen][4], lv)
      for (const f of facts) if (!meta.segments[seen].facts.includes(f)) meta.segments[seen].facts.push(f)
      return seen
    }
    const [p, q] = [at(a), at(b)]
    if (!p || !q || Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6) return null
    // The plane's finite line between them: straight, or an arc with its bulge.
    const off = bend(coords.get(a), coords.get(b))
    if (off === null && plane.domain.twin) return null   // opposite points: no one line between them
    if (globe) places.segments.push(way(on(a), on(b)))
    segments.push([p[0], p[1], q[0], q[1], lv, ...(off ? [off] : [])])
    meta.segments.push({ ends: [a, b], facts: [...facts], mark: null })
    meta.keys.segments.push(`segment ${k}`)
    segmentAt.set(k, segments.length - 1)
    return segments.length - 1
  }
  /** A ray, from its first point to its end on the rim. */
  const addRay = ([a, b]: readonly [string, string], lv: number, facts: readonly string[]) => {
    const [p, q] = [coords.get(a), coords.get(b)], arc = p && q ? plane.pens.ray?.(p, q) : null
    if (!arc) return
    const [x, y] = M(arc.to), off = bendOf(arc), [x0, y0] = at(a)!
    segments.push([x0, y0, tx(x), ty(y), lv, ...(off ? [off] : [])])
    meta.segments.push({ ends: [a, b], facts: [...facts], mark: null })
    meta.keys.segments.push(`ray ${a} ${b}`)
  }
  for (const s of figure.strokes) if (s.ray) addRay(s.ends, level(s.depth), s.facts); else addSegment(s.ends[0], s.ends[1], level(s.depth), s.facts)

  const arcs: Scene['arcs'] = []
  /**
   * The direction (on screen) an angle's arm sets out in from its vertex: along the plane's finite line
   * from the vertex to the arm's point, or straight to it on screen for an arm continued past the
   * vertex on screen only.
   */
  const armDirection = (vertex: string, end: string, e: Point, v: Point): number => {
    const of = continued.get(end)
    if (of) return armDirection(vertex, of, at(of)!, v) + Math.PI
    const [wv, we] = [coords.get(vertex), coords.get(end)]
    const arm = wv && we && !virtual.has(end) && !straight ? plane.pens.segment(wv, we) : null
    if (!arm) return Math.atan2(e[1] - v[1], e[0] - v[0])
    const [dx, dy] = turnAt(wv!, startDirection(arm))
    return Math.atan2(dy * t.scale, dx * t.scale)
  }
  /** Arcs at b in angle a-b-c, n concentric ones; or a right angle's square. */
  // Directions (screen angles) taken at each point by what is drawn there, for placing its label.
  const taken = new Map<string, number[]>()
  const claim = (p: string, dir: number) => { let t = taken.get(p); if (!t) taken.set(p, t = []); t.push(dir) }
  const angleAt = (na: string, nb: string, nc: string, n: number, kind: Scene['arcs'][number]['kind'], lv: number, facts: string[], mark: { mark: number; member: number } | null) => {
    const [a, b, c] = [at(na), at(nb), at(nc)]
    if (!a || !b || !c) return
    if (globe) return angleOnBall(na, nb, nc, n, kind, lv, facts, mark)
    // An arm continued past the vertex only on screen is drawn after the arcs, just far enough to meet them.
    if (!virtual.has(na)) addSegment(nb, na, lv, facts)
    if (!virtual.has(nc)) addSegment(nb, nc, lv, facts)
    const [ua, uc] = [armDirection(nb, na, a, b), armDirection(nb, nc, c, b)]
    const reachA = Math.hypot(a[0] - b[0], a[1] - b[1]), reachC = Math.hypot(c[0] - b[0], c[1] - b[1])
    // A mark in the angle claims the direction it points into: a label there would cover it.
    let half = uc - ua
    while (half <= -Math.PI) half += 2 * Math.PI
    while (half > Math.PI) half -= 2 * Math.PI
    claim(nb, ua + half / 2)
    if (kind === 'square') {
      const s = Math.min(tick * 1.6, 0.4 * Math.min(reachA, reachC))
      if (s < 2) return
      const [ex, ey, fx, fy] = [Math.cos(ua) * s, Math.sin(ua) * s, Math.cos(uc) * s, Math.sin(uc) * s]
      arcs.push({ d: `M ${b[0] + ex} ${b[1] + ey} L ${b[0] + ex + fx} ${b[1] + ey + fy} L ${b[0] + fx} ${b[1] + fy}`, level: lv, kind })
      meta.arcs.push({ facts, mark })
      return
    }
    let sweep = uc - ua
    while (sweep <= -Math.PI) sweep += 2 * Math.PI
    while (sweep > Math.PI) sweep -= 2 * Math.PI
    let outer = 0
    for (let i = 0; i < n; i++) {
      const r = Math.min(tick * 2.2 + i * tick * 0.75, 0.45 * Math.min(reachA, reachC))
      if (r < 2) continue
      const p0 = [b[0] + r * Math.cos(ua), b[1] + r * Math.sin(ua)]
      const p1 = [b[0] + r * Math.cos(ua + sweep), b[1] + r * Math.sin(ua + sweep)]
      arcs.push({ d: `M ${p0[0]} ${p0[1]} A ${r} ${r} 0 0 ${sweep > 0 ? 1 : 0} ${p1[0]} ${p1[1]}`, level: lv, kind })
      meta.arcs.push({ facts, mark })
      outer = r
    }
    // The continued arm, in full ink, from the vertex exactly to the outermost arc.
    for (const [name, u] of [[na, ua], [nc, uc]] as const) {
      if (!virtual.has(name) || outer < 2) continue
      segments.push([b[0], b[1], b[0] + outer * Math.cos(u), b[1] + outer * Math.sin(u), lv])
      meta.segments.push({ ends: [nb, name], facts: [...facts], mark: null })
      meta.keys.segments.push(`arm ${nb} ${name}`)
    }
  }
  /** As `angleAt`, on a globe: arcs of circles about the vertex, or a square of short ways along the arms. */
  const headingAt = (vertex: string, end: string): V => { const of = continued.get(end); return of ? times(heading(on(vertex), on(of)), -1) : heading(on(vertex), on(end)) }
  const angleOnBall = (na: string, nb: string, nc: string, n: number, kind: Scene['arcs'][number]['kind'], lv: number, facts: string[], mark: { mark: number; member: number } | null) => {
    if (!globe) return
    if (!virtual.has(na)) addSegment(nb, na, lv, facts)
    if (!virtual.has(nc)) addSegment(nb, nc, lv, facts)
    const v = on(nb), [ua, uc] = [headingAt(nb, na), headingAt(nb, nc)]
    const θ = Math.atan2(dot(v, cross(ua, uc)), dot(ua, uc)), w = times(cross(v, ua), Math.sign(θ) || 1)
    const towards = (k: number): V => { const [c, s] = [Math.cos(k), Math.sin(k)]; return [ua[0] * c + w[0] * s, ua[1] * c + w[1] * s, ua[2] * c + w[2] * s] }
    const most = 0.45 * Math.min(...[na, nc].map(p => apart(v, on(continued.get(p) ?? p))))
    const put = (ps: V[]) => { strokes.push({ kind: 'arcs', i: meta.arcs.length, level: lv, mark: kind, ...globe.path(ps) }); meta.arcs.push({ facts, mark }) }
    const [x, y] = globe.see(v).at, m = globe.see(from(v, towards(Math.abs(θ) / 2), globe.angle(tick * 2))).at
    claim(nb, Math.atan2(m[1] - y, m[0] - x))
    if (kind === 'square') {
      const s = Math.min(globe.angle(tick * 1.6), most)
      put([from(v, ua, s), from(v, towards(Math.abs(θ) / 2), s * Math.SQRT2), from(v, uc, s)])
      return
    }
    let outer = 0
    for (let i = 0; i < n; i++) {
      outer = Math.min(globe.angle(tick * 2.2 + i * tick * 0.75), most)
      const steps = Math.max(2, Math.ceil(Math.abs(θ) / 0.1))
      put(Array.from({ length: steps + 1 }, (_, k) => from(v, towards(Math.abs(θ) * k / steps), outer)))
    }
    for (const [name, u] of [[na, ua], [nc, uc]] as const) {
      if (!virtual.has(name)) continue
      segments.push([0, 0, 0, 0, lv])
      places.segments.push([v, from(v, u, outer / 2), from(v, u, outer)])
      meta.segments.push({ ends: [nb, name], facts: [...facts], mark: null })
      meta.keys.segments.push(`arm ${nb} ${name}`)
    }
  }
  // Angles drawn as themselves: a right angle's square.
  for (const a of figure.angles) angleAt(...a.points, 1, a.as, level(a.depth), a.facts, null)

  /**
   * An angle a-b-c as drawn: itself, or (flipped) the angle beside it, between one arm and the other
   * continued past b. Continued along a named point of the figure where there is one (the line is
   * likely drawn there), else past b on screen only, drawn just as far as its arcs. Either arm
   * may be continued: the two angles beside a-b-c are vertical angles, equal.
   */
  const asDrawn = (points: string[], flipped: boolean): [string, string, string] | null => {
    const [na, nb, nc] = points
    if (!flipped) return [na, nb, nc]
    const [a, b, c] = [coords.get(na), coords.get(nb), coords.get(nc)]
    if (!a || !b || !c) return null
    const beyond = (arm: Point): string | null => {
      if (globe) {
        const u = heading(on(nb), up(arm))
        for (const name of coords.keys()) if (name !== nb && dot(u, heading(on(nb), on(name))) < -1 + 1e-9) return name
        return null
      }
      const u = [arm[0] - b[0], arm[1] - b[1]], len = Math.hypot(u[0], u[1])
      if (len < 1e-12) return null
      for (const [name, p] of coords) {
        if (name === nb) continue
        const v = [p[0] - b[0], p[1] - b[1]], along = (v[0] * u[0] + v[1] * u[1]) / len
        if (along < -1e-6 * len && Math.abs(v[0] * u[1] - v[1] * u[0]) / len < 1e-6 * len) return name
      }
      return null
    }
    const pc = beyond(c)
    if (pc) return [na, nb, pc]
    const pa = beyond(a)
    if (pa) return [pa, nb, nc]
    const far = `\u0002${nc}@${nb}`
    const [sb, sc] = [at(nb)!, at(nc)!]
    continued.set(far, nc)
    virtual.set(far, globe ? globe.see(from(on(nb), headingAt(nb, far), 0.1)).at : [2 * sb[0] - sc[0], 2 * sb[1] - sc[1]])
    return [na, nb, far]
  }
  /** An angle on screen up to its arms' order: the same arcs would be drawn twice. */
  const angleKey = ([na, nb, nc]: [string, string, string]) => {
    const [a, b, c] = [at(na)!, at(nb)!, at(nc)!]
    if (globe) return `${nb}|${[na, nc].map(p => headingAt(nb, p).map(x => Math.round(x * 1000) + 0).join(' ')).sort().join(',')}`
    const dir = (p: Point) => Math.round(Math.atan2(p[1] - b[1], p[0] - b[0]) * 1000)
    return `${nb}|${[dir(a), dir(c)].sort((x, y) => x - y).join(',')}`
  }

  // Marks (marks.ts): each class of equal blocks with at least two members on screen (a mark must have
  // something to be equal to), marked as its word says (depiction.ts `classMark`). Classes of
  // equal segments get ticks, one more stroke for each class; classes of equal angles concentric
  // arcs, one more for each class, with their arms drawn as Byrne draws them; classes of parallel
  // lines arrows along their segments, one more for each class; classes of triangles of one area a
  // hatching, a different one for each class, with their sides drawn. Each is as deep as the fact
  // that made it known.
  const visible = (m: { points: string[] }) => m.points.every(p => coords.has(p))
  const ticked: { segment: number; n: number; lv: number }[] = []
  const arrowed: { segment: number; n: number; lv: number; facts: string[]; mark: { mark: number; member: number }; along: Point }[] = []
  const fills: Scene['fills'] = []
  const counts = { ticks: 0, arcs: 0, arrows: 0, hatch: 0, turns: 0 }
  figure.marks.forEach((cls, ci) => {
    const shown = cls.members.map((_, i) => i).filter(i => visible(cls.members[i]))
    // A class the closure knows to be right angles is drawn as squares (its relation's drawing), and
    // then even one member on screen is worth marking.
    const as = cls.as ? DEPICTION.get(cls.as) : undefined
    if (as?.draw) {
      for (const mi of shown) {
        const member = cls.members[mi]
        const facts = [...new Set(cls.edges.filter(e => e.from === mi || e.to === mi).flatMap(e => factsOf(e.source)))]
        as.draw(member.points, {
          angle: (a, b, c, kind) => angleAt(a, b, c, 1, kind, level(member.depth), facts, { mark: ci, member: mi }),
          line: () => {}, segment: () => {}, circle: () => {}, circleThrough: () => {}, conic: () => {}, ray: () => {}, horocycle: () => {}, arms: () => {}, sameLength: () => {},
        })
      }
      return
    }
    const kind = DEPICTION.get(cls.name)?.classMark?.as
    if (kind === 'arcs' && cls.k === 3) {
      // Each angle as drawn (a flipped one beside itself), each place once: a class needs two places
      // to be worth marking. Supplements side by side along a line are one place, and need no mark.
      const places = new Map<string, { mi: number; points: [string, string, string] }>()
      for (const mi of shown) {
        const drawn = asDrawn(cls.members[mi].points, !!cls.members[mi].flipped)
        if (!drawn) continue
        const key = angleKey(drawn)
        if (!places.has(key)) places.set(key, { mi, points: drawn })
      }
      if (places.size < 2) return
      const n = ++counts.arcs
      for (const { mi, points } of places.values()) {
        const member = cls.members[mi]
        const facts = [...new Set(cls.edges.filter(e => e.from === mi || e.to === mi).flatMap(e => factsOf(e.source)))]
        angleAt(points[0], points[1], points[2], n, 'arc', level(member.depth), facts, { mark: ci, member: mi })
      }
      return
    }
    if (kind === 'turns' && cls.k === 4) {
      // Equal turns: at the meeting of each member's two lines, arcs turning from the first line to the
      // second, the outermost ending in an arrowhead: which way it turns is what a turn says. Lines
      // that do not meet (no turn) or meet off the page have no place; a class needs two.
      const places = new Map<string, { mi: number; x: Point; from: number; sweep: number }>()
      // A flipped member is the turn back: from its second line to its first.
      const turnOf = (mi: number) => { const ps = cls.members[mi].points; return cls.members[mi].flipped ? [ps[2], ps[3], ps[0], ps[1]] : ps }
      for (const mi of shown) {
        const [a, b, c, d] = turnOf(mi).map(at) as Point[]
        const u: Point = [b[0] - a[0], b[1] - a[1]], v: Point = [d[0] - c[0], d[1] - c[1]]
        const den = u[0] * v[1] - u[1] * v[0], nu = Math.hypot(...u), nv = Math.hypot(...v)
        if (nu < 1e-9 || nv < 1e-9 || Math.abs(den) < 1e-6 * nu * nv) continue
        const k = ((c[0] - a[0]) * v[1] - (c[1] - a[1]) * v[0]) / den
        const x: Point = [a[0] + k * u[0], a[1] + k * u[1]]
        if (x[0] < -width * 0.05 || x[0] > width * 1.05 || x[1] < -height * 0.05 || x[1] > height * 1.05) continue
        let sweep = Math.atan2(den, u[0] * v[0] + u[1] * v[1])
        sweep = ((sweep % Math.PI) + Math.PI) % Math.PI
        // Start along the first line on the side its segment lies, if the end then runs along the
        // second's; else whichever of the two starts does better.
        const toward = (p: Point, q: Point, dir: number) => {
          const m: Point = [(p[0] + q[0]) / 2 - x[0], (p[1] + q[1]) / 2 - x[1]]
          return Math.cos(dir) * m[0] + Math.sin(dir) * m[1]
        }
        const ua = Math.atan2(u[1], u[0])
        const score = (from: number) => Math.sign(toward(a, b, from)) + Math.sign(toward(c, d, from + sweep))
        const from = score(ua) >= score(ua + Math.PI) ? ua : ua + Math.PI
        const key = `${Math.round(x[0])},${Math.round(x[1])}|${Math.round(sweep * 1000)}`
        if (!places.has(key)) places.set(key, { mi, x, from, sweep })
      }
      if (places.size < 2) return
      const n = ++counts.turns
      for (const { mi, x, from, sweep } of places.values()) {
        const member = cls.members[mi]
        const lv = level(member.depth)
        const facts = [...new Set(cls.edges.filter(e => e.from === mi || e.to === mi).flatMap(e => factsOf(e.source)))]
        const mark = { mark: ci, member: mi }
        const [pa, pb, pc, pd] = turnOf(mi)
        addSegment(pa, pb, lv, facts); addSegment(pc, pd, lv, facts)
        let outer = 0
        for (let i = 0; i < n; i++) {
          const r = tick * 2.4 + i * tick * 0.8
          const p0 = [x[0] + r * Math.cos(from), x[1] + r * Math.sin(from)]
          const p1 = [x[0] + r * Math.cos(from + sweep), x[1] + r * Math.sin(from + sweep)]
          arcs.push({ d: `M ${p0[0]} ${p0[1]} A ${r} ${r} 0 0 1 ${p1[0]} ${p1[1]}`, level: lv, kind: 'arc' })
          meta.arcs.push({ facts, mark })
          outer = r
        }
        // The arrowhead, at the end of the outermost arc, pointing on round.
        const end = from + sweep, tip: Point = [x[0] + outer * Math.cos(end), x[1] + outer * Math.sin(end)]
        const along: Point = [-Math.sin(end), Math.cos(end)], size = tick * 0.75
        const back: Point = [tip[0] - along[0] * size, tip[1] - along[1] * size], side: Point = [-along[1] * size * 0.6, along[0] * size * 0.6]
        arcs.push({ d: `M ${back[0] + side[0]} ${back[1] + side[1]} L ${tip[0]} ${tip[1]} L ${back[0] - side[0]} ${back[1] - side[1]}`, level: lv, kind: 'arrow' })
        meta.arcs.push({ facts, mark })
        // Both lines reach the meeting point, at least as far as the arcs (as an angle's arms do).
        for (const dir of [from, end]) {
          segments.push([x[0], x[1], x[0] + outer * 1.15 * Math.cos(dir), x[1] + outer * 1.15 * Math.sin(dir), lv])
          meta.segments.push({ ends: [pa, pc], facts: [...facts], mark: null })
          meta.keys.segments.push(`arm ${pa} ${pc}`)
        }
      }
      return
    }
    if (shown.length < 2 || !kind) return
    if (cls.k !== (kind === 'arcs' || kind === 'hatch' ? 3 : 2)) return
    const n = ++counts[kind]
    // Parallels point one way: the first member's direction on screen, which the others follow.
    let along: Point | null = null
    let pole: V | null = null
    for (const mi of shown) {
      const member = cls.members[mi]
      const lv = level(member.depth)
      const facts = [...new Set(cls.edges.filter(e => e.from === mi || e.to === mi).flatMap(e => factsOf(e.source)))]
      const mark = { mark: ci, member: mi }
      if (kind === 'arcs') { angleAt(member.points[0], member.points[1], member.points[2], n, 'arc', lv, facts, mark); continue }
      if (kind === 'hatch') {
        const [a, b, c] = member.points
        const ps = [at(a), at(b), at(c)]
        if (ps.some(p => !p)) continue
        addSegment(a, b, lv, facts); addSegment(b, c, lv, facts); addSegment(c, a, lv, facts)
        const [[x1, y1], [x2, y2], [x3, y3]] = ps as Point[]
        if (globe) { const f = globe.inside(on(a), on(b), on(c)); fills.push({ d: f.near, far: f.far, n, level: lv }) }
        else {
          // Along the plane's finite lines, straight or not.
          const [oa, ob, oc] = [[a, b], [b, c], [c, a]].map(([p, q]) => bend(coords.get(p), coords.get(q)) ?? 0)
          fills.push({ d: `M ${x1} ${y1} ${arcTo([x1, y1, x2, y2, lv, oa])} ${arcTo([x2, y2, x3, y3, lv, ob])} ${arcTo([x3, y3, x1, y1, lv, oc])} Z`, n, level: lv })
        }
        meta.fills.push({ facts, mark })
        continue
      }
      const si = addSegment(member.points[0], member.points[1], lv, facts)
      if (si === null) continue
      // A segment says which equal lengths it is one of; its arrows carry their parallels themselves.
      if (kind === 'ticks') { meta.segments[si].mark = mark; ticked.push({ segment: si, n, lv }); continue }
      meta.segments[si].mark ??= mark
      if (globe) {
        // Along the ball, the class's way round its line.
        const [a, b] = member.points.map(on), way1 = unit(cross(a, b)), back = !!pole && dot(pole, way1) < 0
        pole ??= way1
        const θ = apart(a, b), u = heading(a, b), s = back ? -1 : 1, px = (p: number) => globe.angle(p)
        const span = px(tick * 0.7 + (n - 1) * tick * 0.65)
        if (θ < span + px(tick * 3)) continue
        const shift = Math.min(px(tick * 1.4) + span / 2, θ / 2 - span / 2 - px(tick * 0.5))
        for (let i = 0; i < n; i++) {
          const tip = θ / 2 + s * (shift + (i - (n - 1) / 2) * px(tick * 0.65) + px(tick * 0.35)), heel = from(a, u, tip - s * px(tick * 0.7))
          strokes.push({ kind: 'arcs', i: meta.arcs.length, level: lv, mark: 'arrow', ...globe.path([from(heel, way1, px(tick * 0.53)), from(a, u, tip), from(heel, way1, -px(tick * 0.53))]) })
          meta.arcs.push({ facts, mark })
        }
        continue
      }
      const [x1, y1, x2, y2] = segments[si]
      const len = Math.hypot(x2 - x1, y2 - y1)
      let u: Point = [(x2 - x1) / len, (y2 - y1) / len]
      if (!along) along = u
      else if (u[0] * along[0] + u[1] * along[1] < 0) u = [-u[0], -u[1]]
      arrowed.push({ segment: si, n, lv, facts, mark, along: u })
    }
  })
  const ticks: number[][] = []
  for (const { segment: si, n, lv } of ticked) {
    if (globe) {
      const ps = places.segments[si], [a, b] = [ps[0], ps[ps.length - 1]], u = heading(a, b), θ = apart(a, b), side = unit(cross(a, b))
      for (let i = 0; i < n; i++) {
        const m = from(a, u, θ / 2 + (i - (n - 1) / 2) * globe.angle(tick * 0.6)), h = globe.angle(tick / 2)
        strokes.push({ kind: 'ticks', i: meta.ticks.length, level: lv, ...globe.path([from(m, side, h), m, from(m, side, -h)]) })
        meta.ticks.push(si)
      }
      continue
    }
    const [x1, y1, x2, y2, , b = 0] = segments[si]
    const len = Math.hypot(x2 - x1, y2 - y1)
    const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len]
    // At the middle of the arc, where its tangent is along the chord.
    const [mx, my] = [(x1 + x2) / 2 - uy * b, (y1 + y2) / 2 + ux * b]
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * tick * 0.6
      const [cx, cy] = [mx + ux * off, my + uy * off]
      ticks.push([cx - uy * tick / 2, cy + ux * tick / 2, cx + uy * tick / 2, cy - ux * tick / 2, lv])
      meta.ticks.push(si)
    }
  }

  // Arrows: n chevrons along a segment, pointing the class's way, set off its middle (where ticks go)
  // towards where they point, so a side both equal and parallel to another carries both marks clear.
  for (const { segment: si, n, lv, facts, mark, along: [ux, uy] } of arrowed) {
    const [x1, y1, x2, y2, , b = 0] = segments[si]
    const len = Math.hypot(x2 - x1, y2 - y1)
    const size = tick * 0.7, gap = tick * 0.65
    const span = size + (n - 1) * gap
    if (len < span + tick * 3) continue   // too short to carry arrows clear of its ends and ticks
    const shift = Math.min(tick * 1.4 + span / 2, len / 2 - span / 2 - tick * 0.5)
    const [nx0, ny0] = [-(y2 - y1) / len, (x2 - x1) / len]
    const [mx, my] = [(x1 + x2) / 2 + ux * shift + nx0 * b, (y1 + y2) / 2 + uy * shift + ny0 * b]
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * gap + size / 2
      const [tx2, ty2] = [mx + ux * off, my + uy * off]                     // the tip
      const [bx, by] = [tx2 - ux * size, ty2 - uy * size]                     // back along the line
      const [nx, ny] = [-uy * size * 0.75, ux * size * 0.75]
      arcs.push({ d: `M ${bx + nx} ${by + ny} L ${tx2} ${ty2} L ${bx - nx} ${by - ny}`, level: lv, kind: 'arrow' })
      meta.arcs.push({ facts, mark })
    }
  }

  // Points the figure mentions. A point only the planner's route uses (an auxiliary point inside a
  // definition drawn as itself, such as right's) is not drawn: like the route, it is how, not what.
  const mentioned = new Set([...figure.points, ...figure.marks.flatMap(m => m.members.flatMap(x => x.points))])
  const placed = [...coords].filter(([name]) => mentioned.has(name))
    .map(([name, c]): { name: string; x: number; y: number; far?: boolean } => { if (globe) { const { at: [x, y], far } = globe.see(on(name)); return { name, x, y, far } } const [x, y] = placeOf(name, c); return { name, x, y } })
  // What passes through each point: segments and lines along it (both ways where it lies partway
  // along), circles along their tangent.
  if (globe) {
    const around = [
      ...places.circles.map((ps, i): Stroke => ({ kind: 'circles', i, level: circles[i][3], ...globe.path(ps) })),
      ...places.segments.map((ps, i): Stroke => ({ kind: 'segments', i, level: segments[i][4], ...globe.path(ps) })),
    ]
    strokes.unshift(...around)
    // Which ways what is drawn leaves each point: the places along it a little way off, on its side of the ball.
    for (const ps of [...places.circles, ...places.conics, ...places.segments]) {
      const seen = ps.map(globe.see)
      for (const p of placed) for (const { at: [x, y], far } of seen) {
        const d = Math.hypot(x - p.x, y - p.y)
        if (far === p.far && d > LABEL_OFFSET / 2 && d < LABEL_OFFSET * 1.3 && ps.some(v => apart(v, on(p.name)) < 0.03)) claim(p.name, Math.atan2(y - p.y, x - p.x))
      }
    }
  } else for (const p of placed) {
    const along = (x1: number, y1: number, x2: number, y2: number, bounded: boolean) => {
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy)
      if (L < 1e-9) return
      const t = ((p.x - x1) * dx + (p.y - y1) * dy) / (L * L)
      if (Math.abs((p.x - x1) * dy - (p.y - y1) * dx) / L > 1.5) return
      if (bounded && (t < -0.01 || t > 1.01)) return
      const u = Math.atan2(dy, dx)
      if (!bounded || t > 0.01) claim(p.name, u + Math.PI)
      if (!bounded || t < 0.99) claim(p.name, u)
    }
    for (const sg of segments) along(sg[0], sg[1], sg[2], sg[3], true)
    for (const ln of lines) along(ln[0], ln[1], ln[2], ln[3], false)
    for (const [cx, cy, r] of circles) {
      if (Math.abs(Math.hypot(p.x - cx, p.y - cy) - r) > 1.5) continue
      const n = Math.atan2(p.y - cy, p.x - cx)
      claim(p.name, n + Math.PI / 2); claim(p.name, n - Math.PI / 2)
    }
    for (const ps of traced) for (let i = 1; i < ps.length; i++) along(...ps[i - 1], ...ps[i], true)
  }
  const points = placed.map(p => {
    const [ux, uy] = labelDirection(taken.get(p.name) ?? [])
    return { ...p, lx: p.x + LABEL_OFFSET * ux, ly: p.y + LABEL_OFFSET * uy }
  })
  if (globe) {
    // What is behind first, for what is in front to be over it.
    points.sort((a, b) => Number(b.far) - Number(a.far))
    return { lines: [], circles: [], segments: [], ticks: [], arcs: [], points, fills, route, meta, ball: { c: [t.offsetX, t.offsetY], r: t.scale }, strokes, ...(plane.domain.infinity ? { infinity: topSeen() } : {}) }
  }
  return { lines, circles, segments, ticks, points, arcs, fills, route, meta, ...(strokes.length ? { strokes } : {}), ...rimShown(), ...(spot ? { infinity: spot } : {}) }

  function topSeen() { const { at: [x, y], far } = globe!.see([0, 0, 1]); return { x, y, far } }

  /** The rim as the model shows it: a circle, or a line with the plane's side of the viewport. */
  function rimShown(): Pick<Scene, 'rim' | 'joins' | 'edge'> {
    if (rim === undefined || boundless) return {}
    const shown = straight ? { kind: 'circle' as const, c: [0, 0] as Point, r: Math.hypot(...M([rim, 0])) } : mapped ? image(model.map, { kind: 'circle', c: [0, 0], r: rim }) : { kind: 'circle' as const, c: [0, 0] as Point, r: rim }
    if (!shown) return {}
    if (shown.kind === 'circle') {
      const [x, y, r] = [tx(shown.c[0]), ty(shown.c[1]), shown.r * t.scale], s = tick * 0.6
      const arrow = (way: 1 | -1) => `M ${x + way * (r - s)} ${y - way * s} L ${x + way * r} ${y + way * s * 0.4} L ${x + way * (r + s)} ${y - way * s}`
      return { rim: [x, y, r], ...(plane.domain.home ? { joins: `${arrow(1)} ${arrow(-1)}` } : {}) }
    }
    const [ax, ay] = [tx(shown.p[0]), ty(shown.p[1])], len = Math.hypot(...shown.d)
    const [ux, uy] = [shown.d[0] / len, shown.d[1] / len]
    const inner = M([0, 0]), [ix, iy] = [tx(inner[0]), ty(inner[1])]
    // The viewport cut by the line, keeping the part on the side of the centre's image.
    const sideOf = (x: number, y: number) => (x - ax) * uy - (y - ay) * ux
    const keep = Math.sign(sideOf(ix, iy))
    const corners: Point[] = [[0, 0], [width, 0], [width, height], [0, height]]
    const poly: Point[] = []
    corners.forEach((c, i) => {
      const d = corners[(i + 1) % 4], sc = sideOf(...c) * keep, sd = sideOf(...d) * keep
      if (sc >= 0) poly.push(c)
      if ((sc >= 0) !== (sd >= 0)) { const k = sc / (sc - sd); poly.push([c[0] + k * (d[0] - c[0]), c[1] + k * (d[1] - c[1])]) }
    })
    return {
      edge: {
        line: [ax - ux * reach, ay - uy * reach, ax + ux * reach, ay + uy * reach],
        side: poly.length ? `M ${poly.map(([x, y]) => `${x} ${y}`).join(' L ')} Z` : '',
      },
    }
  }

  /** A route's curve, planned in the planning model, as the model shows it. */
  function shownHelper(h: Exclude<Helper, { kind: 'path' }>): Exclude<Helper, { kind: 'path' }> | null {
    const curve: Circline = h.kind === 'circle' ? { kind: 'circle', c: h.c, r: h.r } : { kind: 'line', p: h.p, d: h.d }
    const shown = image(model.map, curve)
    if (!shown) return null
    return shown.kind === 'circle' ? { point: h.point, kind: 'circle', c: shown.c, r: shown.r } : { point: h.point, kind: 'line', p: shown.p, d: shown.d }
  }
}

/** How far the middle of an arc from p to q stands off its chord, to the left of p→q. */
function bulge(p: Point, q: Point, middle: Point): number {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy)
  if (len < 1e-12) return 0
  return ((middle[0] - (p[0] + q[0]) / 2) * -dy + (middle[1] - (p[1] + q[1]) / 2) * dx) / len
}

/**
 * The bulge of the arc from p to q through m, any point of it: a map's image of an arc's middle is no
 * longer its middle, so the bulge is taken at the middle of the arc through the three.
 */
function bulgeThrough(p: Point, q: Point, m: Point): number {
  const circle = circumcircle(p, q, m)
  if (!circle) return 0
  const angle = (z: Point) => Math.atan2(z[1] - circle.c[1], z[0] - circle.c[0])
  const tau = 2 * Math.PI, round = (x: number) => ((x % tau) + tau) % tau
  const [ap, aq, am] = [angle(p), angle(q), angle(m)]
  // Anticlockwise from p, is m reached before q? Then the arc runs that way.
  const way = round(am - ap) < round(aq - ap) ? round(aq - ap) : -round(ap - aq)
  const middle: Point = [circle.c[0] + circle.r * Math.cos(ap + way / 2), circle.c[1] + circle.r * Math.sin(ap + way / 2)]
  return bulge(p, q, middle)
}

/** The middle of an arc on a circle, the way it runs. */
function arcMiddle(arc: Arc): Point {
  const curve = arc.curve as Extract<Circline, { kind: 'circle' }>
  const ta = Math.atan2(arc.from[1] - curve.c[1], arc.from[0] - curve.c[0]), tb = Math.atan2(arc.to[1] - curve.c[1], arc.to[0] - curve.c[0])
  const way = ((tb - ta) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI)
  const mid = arc.clockwise ? ta - (2 * Math.PI - way) / 2 : ta + way / 2
  return [curve.c[0] + curve.r * Math.cos(mid), curve.c[1] + curve.r * Math.sin(mid)]
}

/**
 * SVG path data for a scene's line or finite line that is an arc: [x1, y1, x2, y2, level, bulge]. Its
 * radius follows from the chord and the bulge; a bulge to the left of the chord's direction (positive)
 * is drawn with SVG's sweep flag 0 (y runs down the screen).
 */
export const arcPath = (l: readonly number[]): string => `M ${l[0]} ${l[1]} ${arcTo(l)}`

/** The same from where the pen is, straight or not. */
function arcTo([x1, y1, x2, y2, , b]: readonly number[]): string {
  if (!b) return `L ${x2} ${y2}`
  const c = Math.hypot(x2 - x1, y2 - y1), r = (c * c / 4 + b * b) / (2 * Math.abs(b))
  return `A ${r} ${r} 0 ${Math.abs(b) > r ? 1 : 0} ${b > 0 ? 0 : 1} ${x2} ${y2}`
}

/** How many pieces a curve drawn through sampled places is in. */
const TRACED = 120
/** Places on screen joined up, as a stroke. */
function drawn(ps: readonly Point[]): Seen {
  return {
    near: ps.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(2)} ${y.toFixed(2)}`).join(' '), far: '',
    nearLength: ps.reduce((s, p, i) => i ? s + Math.hypot(p[0] - ps[i - 1][0], p[1] - ps[i - 1][1]) : 0, 0), farLength: 0,
  }
}

/** The length on screen of a scene's line or finite line, straight or an arc. */
export function strokeLength([x1, y1, x2, y2, , b]: readonly number[]): number {
  const c = Math.hypot(x2 - x1, y2 - y1)
  if (!b) return c
  const r = (c * c / 4 + b * b) / (2 * Math.abs(b)), half = Math.asin(Math.min(1, c / (2 * r)))
  return r * (Math.abs(b) > r ? 2 * Math.PI - 2 * half : 2 * half)
}

/**
 * The direction (a unit vector on screen) for a label: the middle of the widest gap between the
 * directions taken at its point; up and to the right when nothing is drawn there.
 */
function labelDirection(dirs: readonly number[]): [number, number] {
  if (!dirs.length) return [Math.SQRT1_2, -Math.SQRT1_2]
  const norm = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  const sorted = dirs.map(norm).sort((a, b) => a - b)
  let best = 0, bestGap = -1
  for (let i = 0; i < sorted.length; i++) {
    const next = i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + 2 * Math.PI
    const gap = next - sorted[i]
    if (gap > bestGap + 1e-9) { bestGap = gap; best = sorted[i] + gap / 2 }
  }
  return [Math.cos(best), Math.sin(best)]
}

export interface Emphasis { lines: Set<number>; circles: Set<number>; conics: Set<number>; segments: Set<number>; arcs: Set<number>; fills: Set<number>; points: Set<string> }

/**
 * What a focus brings forward: elements made by these facts, and marks of these members (keys
 * `class:member`, marks.ts indices: a lemma's marks).
 */
export function emphasise(scene: Scene, facts: readonly GroundPredicate[], points: Iterable<string>, marks: ReadonlySet<string> = new Set()): Emphasis {
  const keys = new Set(facts.map(factKey))
  const hit = (fs: readonly string[]) => fs.some(k => keys.has(k))
  const which = (xs: readonly string[][]) => new Set(xs.flatMap((fs, i) => hit(fs) ? [i] : []))
  const marked = (m: { mark: number; member: number } | null) => !!m && marks.has(`${m.mark}:${m.member}`)
  const either = (xs: readonly { facts: string[]; mark: { mark: number; member: number } | null }[]) =>
    new Set(xs.flatMap((x, i) => hit(x.facts) || marked(x.mark) ? [i] : []))
  return {
    lines: which(scene.meta.lines),
    circles: which(scene.meta.circles),
    conics: which(scene.meta.conics),
    segments: either(scene.meta.segments),
    arcs: either(scene.meta.arcs),
    fills: either(scene.meta.fills),
    points: new Set([...points, ...facts.flatMap(f => f.args)]),
  }
}
