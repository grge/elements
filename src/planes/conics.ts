/**
 * The tools of a plane that has cross-ratios (planes/plane.ts, `Locus`: `cross-ratio`, `through-five`), for every
 * such plane alike. They are taken in the coordinates in which its lines are straight (`Measures.projective`),
 * where a point is a direction of space, a line a plane through the origin, and a conic a cone; and
 * carried back to the canvas by the plane's way back from them (`Measures.placed`).
 */

import type { Locus, Measures, Pens, Point, Tools } from './plane'
import type { Curve } from './substrate'
import { add, cross, dot, len, sub, times, unit, type V } from './sphere/space'

type Coordinates = Pick<Required<Measures>, 'projective' | 'placed'>
type Cone = readonly [V, V, V]

const of = (m: Cone, v: V): V => [dot(m[0], v), dot(m[1], v), dot(m[2], v)]

/** The cone through five directions, no four of them in one plane; its size 1. */
function coneThrough(ps: readonly V[]): Cone | null {
  const [a, b, c, d, e] = ps
  // Of the cones through a, b, c and d, two are pairs of planes: the one through e is so much of each.
  const pair = (u: V, v: V): Cone => [0, 1, 2].map(i => [0, 1, 2].map(j => u[i] * v[j] + v[i] * u[j]) as V) as unknown as Cone
  const one = pair(cross(a, b), cross(c, d)), two = pair(cross(a, c), cross(b, d))
  const [p, q] = [dot(e, of(one, e)), dot(e, of(two, e))]
  const m = one.map((row, i) => sub(times(row, q), times(two[i], p))), size = Math.hypot(...m.map(len))
  return size < 1e-14 ? null : m.map(row => times(row, 1 / size)) as unknown as Cone
}

/** A cone's three axes, and how it opens along each: a symmetric matrix's own directions and values (Jacobi's turns). */
function axesOf(m: Cone): { value: number; axis: V }[] {
  const a = m.map(r => [...r]), v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  for (let sweep = 0; sweep < 12; sweep++) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
    if (Math.abs(a[p][q]) < 1e-300) continue
    const θ = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (Math.sign(θ) || 1) / (Math.abs(θ) + Math.hypot(θ, 1)), c = 1 / Math.hypot(t, 1), s = t * c
    for (let k = 0; k < 3; k++) { const [x, y] = [a[k][p], a[k][q]]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y }
    for (let k = 0; k < 3; k++) { const [x, y] = [a[p][k], a[q][k]]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y }
    for (let k = 0; k < 3; k++) { const [x, y] = [v[k][p], v[k][q]]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y }
  }
  return [0, 1, 2].map(i => ({ value: a[i][i], axis: [v[0][i], v[1][i], v[2][i]] as V }))
}

/** Of a cone's three ways of opening, the least, below which it is two planes: two lines, not one curve. */
const FLAT = 1e-7

/**
 * The conic through points of a plane, as curves of its canvas: one, or, where a direction is two points
 * (the sphere), two. None if five of the points do not fix one, or it is two lines.
 */
function conicThrough(points: readonly Point[], { projective, placed }: Coordinates): Curve[] {
  const ps: V[] = []
  for (const v of points.map(p => unit(projective(p)))) if (!ps.some(q => len(cross(q, v)) < 1e-9)) ps.push(v)
  const cone = ps.length < 5 ? null : coneThrough(ps)
  if (!cone) return []
  const axes = axesOf(cone), alone = axes.findIndex((x, i) => axes.every((y, j) => i === j || x.value * y.value < 0))
  if (alone < 0 || axes.some(x => Math.abs(x.value) < FLAT)) return []
  const [x, y, z] = [axes[(alone + 1) % 3], axes[(alone + 2) % 3], axes[alone]].map(({ value, axis }) => times(axis, 1 / Math.sqrt(Math.abs(value))))
  const round = (t: number): V => add(z, add(times(x, Math.cos(t)), times(y, Math.sin(t))))
  const side = (p: Point) => { const v = unit(projective(p)); return dot(v, of(cone, v)) }
  const ways = Math.max(1, ...[0, 1, 2, 3].map(t => placed(round(t)).length))
  return Array.from({ length: ways }, (_, i): Curve => ({ kind: 'path', at: t => placed(round(t))[i] ?? [NaN, NaN], side }))
}

/** The direction p on the line of a, b and c with (a, b; c, p) the ratio n : d of the cross-ratio's two products (figure/words.ts). */
function fourth([a, b, c]: readonly V[], [n, d]: readonly [number, number]): V | null {
  const w = cross(a, b), l = len(w)
  if (l < 1e-9) return null
  const share = (x: V, y: V) => dot(cross(x, y), w) / (l * l)
  // c is α of a and β of b; p is γ of a and δ of b, with n : d = βγ : αδ.
  const α = share(c, b), β = share(a, c), p = add(times(a, n * α), times(b, d * β))
  return len(p) < 1e-12 * Math.hypot(n, d) ? null : unit(p)
}

/** The cross-ratio (a, b; c, d) of four directions of one plane, as the two products it is the ratio of. */
function ratioOf([a, b, c, d]: readonly V[]): [number, number] {
  const w = cross(a, b), on = (x: V, y: V) => dot(cross(x, y), w)
  return [on(a, c) * on(b, d), on(a, d) * on(b, c)]
}

/**
 * The curve that meets the line of `on` where the fourth point of a cross-ratio is: the plane's line through
 * it and a point just off that line, as a midpoint is a line across a segment (`halfway`).
 */
function across(on: readonly V[], ratio: readonly [number, number], { placed }: Coordinates, pens: Pens): Curve[] {
  const x = fourth(on, ratio), here = x && placed(x)[0]
  if (!here) return []
  const off = unit(cross(on[0], on[1]))
  for (const step of [0.5, 0.1, 0.01, 1e-3]) {
    const there = placed(add(x, times(off, step * Math.abs(x[2]) || step)))[0], line = there && pens.line(here, there)
    if (line) return [line]
  }
  return []
}

/** A plane's tools and pens with these too: what a cross-ratio and a conic give, and a conic drawn. */
export function withCrossRatios({ measures, tools, pens }: { measures: Measures; tools: Tools; pens: Pens }): { tools: Tools; pens: Pens } {
  const m = measures as Required<Measures>
  return {
    pens: { ...pens, conic: points => conicThrough(points, m) },
    tools: {
      ...tools,
      gives: new Set([...tools.gives, 'cross-ratio', 'through-five']),
      curvesOf(locus: Locus, at: ReadonlyMap<string, Point>): Curve[] {
        const g = (q: string) => unit(m.projective(at.get(q)!))
        if (locus.kind === 'through-five') return conicThrough(locus.points.map(q => at.get(q)!), m)
        if (locus.kind === 'cross-ratio') return across(locus.on.map(g), locus.like ? ratioOf(locus.like.map(g)) : [-1, 1], m, pens)
        return tools.curvesOf(locus, at)
      },
    },
  }
}
