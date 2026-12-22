/**
 * The finite planes: projective and affine, of orders 2, 3, 4 and 5 (decision register, question 17).
 * An order-q plane has q numbers for coordinates (field.ts), so it has only so many points, and what is
 * true in it is found by trying every figure, which is certain, where the other planes are sampled
 * (figure/finite.ts). It has points and lines, cross-ratios and conics, as the projective plane has; the
 * affine ones have parallels too. It has no order, lengths or angles.
 *
 * A figure's points are kept as places in the plane's picture (layout.ts), like any plane's, and its
 * measures ask which point of the plane each place is. There is one picture of each, nothing to turn or
 * bend, so a point dragged goes from place to place.
 */
import type { Domain, Energies, Finite, Measures, Pens, Plane, Point, Tools } from '../plane'
import { identity } from '../mobius'
import { ORDERS, type Order } from './field'
import { incidence, type Incidence } from './incidence'
import { layout } from './layout'

export { ORDERS, type Order }

function finite(structure: Incidence): Finite {
  const { places, strands, frame } = layout(structure)
  const known = new Map<Point, number>(places.flatMap((ps, i) => ps.map(p => [p, i] as const)))
  const indexOf = (p: Point) => {
    const at = known.get(p)
    if (at !== undefined) return at
    let best = 0, least = Infinity
    places.forEach((ps, i) => { for (const c of ps) { const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2; if (d < least) { least = d; best = i } } })
    return best
  }
  return { order: structure.field.q, structure, places, strands, frame, indexOf }
}

function measuresOf(f: Finite): Measures {
  const { structure: s, places, indexOf } = f
  const line = (a: Point, b: Point) => s.join(indexOf(a), indexOf(b))
  return {
    distance: (a, b) => indexOf(a) === indexOf(b) ? 0 : 1,
    size: 1,
    offLine: (p, a, b) => { const l = line(a, b); return l < 0 ? NaN : s.on(indexOf(p), l) ? 0 : 1 },
    ratio: (a, b, c, d) => s.ratio(indexOf(a), indexOf(b), indexOf(c), indexOf(d)),
    onConic: ps => s.conic(ps.map(indexOf)),
    // Every two lines of a projective plane meet: it has no parallels to ask about.
    ...(s.kind === 'affine' ? {
      meet: (a: Point, b: Point, c: Point, d: Point) => {
        const k = line(a, b), l = line(c, d)
        if (k < 0 || l < 0) return null
        if (k === l) return 'same' as const
        const x = s.cross(k, l)
        return x === null ? null : places[x][0]
      },
    } : {}),
  }
}

/** A finite plane's ruler: which steps a construction has. Where they put a point is looked up, not intersected (figure/finite.ts). */
const toolsOf = (f: Finite): Tools => ({ gives: new Set(f.structure.kind === 'affine' ? ['line', 'parallel'] : ['line']), curvesOf: () => [] })

const domainOf = ({ places }: Finite): Domain => {
  const sample = (random: () => number) => places[Math.floor(random() * places.length)][0]
  return { sample, start: (n, _restart, random) => Float64Array.from(Array.from({ length: n }, () => sample(random)).flat()) }
}

/** Nothing is solved for here, by energies, or drawn by a pen: every figure can be tried, and a line has its own path (`Finite.strands`). */
const energies: Energies = {
  gauge: () => 0, toGauge: coords => coords, pin: () => 0, collinear: () => 0, equalLengths: () => 0, between: () => 0, apart: () => 0, separation: () => 0,
}
const pens: Pens = { line: () => null, segment: () => null, circle: () => null, circleThrough: () => null }

const planeOf = (kind: Incidence['kind'], q: Order): Plane => {
  const f = finite(incidence(kind, q))
  return {
    id: `${kind}-${q}`, finite: f, measures: measuresOf(f), tools: toolsOf(f), domain: domainOf(f), energies, pens,
    models: [{ id: 'diagram', label: 'the plane, every point of it', map: identity }],
  }
}

export const finitePlanes: Record<string, Plane> = Object.fromEntries(
  (['projective', 'affine'] as const).flatMap(kind => ORDERS.map(q => planeOf(kind, q))).map(p => [p.id, p]))
