/**
 * How a finite plane is drawn: a place for every point and a path for every line, the same whatever the
 * figure. There is no distance or straightness to be true to, so what a picture can do is be regular: put
 * the points where lines come out as few shapes, each smooth, none passing near a point it does not go
 * through (tests/finite.test.ts holds them to that).
 *
 *   order 2      the usual picture of the Fano plane: a triangle, its middles and its centre, six of the
 *                lines straight and the seventh the circle in the triangle.
 *   orders 3, 5  a square grid, the numbers counted from 0 in the middle, in a round rim. The rim is the
 *                line at infinity. Lines are straight across the grid, in as many strands as it takes,
 *                and each strand runs out to the rim at the point where the lines of its direction meet:
 *                at both ends, for opposite places of the rim are one point (as in the elliptic
 *                plane's disk).
 *   order 4      a picture with five-fold symmetry, for a grid shows nothing of this arithmetic: where
 *                one and one make nothing, a line has no two sides. The numbers of the plane are those of
 *                a field of sixteen; its fifteen that are not 0 are three rings of five about 0, and the
 *                five directions are the five places of the rim. A line through 0 is a spoke; the others
 *                are three shapes of arc, each turned five ways.
 *   affine       the same without the line at infinity. The square grid's opposite edges are then joined:
 *                a line that runs off one comes on again across from there, so parallel lines are drawn
 *                parallel, and never cross. For order 2 this is a grid of four.
 *
 * Places are in a square from -1 to 1, y down, as on the canvas.
 */
import type { Point } from '../plane'
import type { Incidence, Triple } from './incidence'

export interface Layout {
  /** Where each point is: one place, or two for a point of a rim whose opposite places are one. */
  places: readonly (readonly Point[])[]
  /** Each line's strands, each a path through places on it. */
  strands: readonly (readonly (readonly Point[])[])[]
  /** What the plane lies in, where no line of its own bounds it: a square whose opposite edges are joined. */
  frame?: 'square'
}

export function layout(p: Incidence): Layout {
  return p.field.q === 4 ? five(p) : p.kind === 'affine' ? torus(p) : p.field.q === 2 ? fano(p) : rimmed(p)
}

const turn = (degrees: number, r = 1): Point => { const t = degrees * Math.PI / 180; return [r * Math.sin(t), -r * Math.cos(t)] }
const circle = (r: number, steps = 96): Point[] => Array.from({ length: steps + 1 }, (_, i) => turn(360 * i / steps, r))
const span = (line: readonly number[], places: readonly (readonly Point[])[]) => line.map(i => places[i][0])

// ── order 2 ──

function fano(p: Incidence): Layout {
  const corners = [turn(-120), turn(0), turn(120)]
  // Each point is where the corners its coordinates name are, on average.
  const places = p.points.map((t): Point[] => {
    const at = corners.filter((_, i) => t[i])
    return [[at.reduce((s, c) => s + c[0], 0) / at.length, at.reduce((s, c) => s + c[1], 0) / at.length]]
  })
  const strands = p.lines.map(line => {
    const [a, b, c] = span(line, places)
    const straight = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-9
    return [straight ? [a, b, c].sort((s, t) => s[0] - t[0] || s[1] - t[1]) : circle(0.5)]
  })
  return { places, strands }
}

// ── the square grid: orders 3 and 5, and the affine plane of order 2 ──

/** A direction of the grid as the shortest step along it: rightwards, or straight up. */
const STEPS: Record<number, readonly Point[]> = {
  2: [[1, 0], [0, 1], [1, 1]],
  3: [[1, 0], [0, 1], [1, 1], [1, -1]],
  5: [[1, 0], [0, 1], [1, 1], [1, -1], [1, 2], [1, -2]],
}
/** A number's place along an axis: 0 in the middle, the numbers past half taken as below it. */
const along = (q: number) => (n: number) => q === 2 ? n - 0.5 : n > q / 2 ? n - q : n
/** The step a line of the grid runs by, from two of its points' coordinates. */
function stepOf([a, b]: readonly Triple[], q: number): Point {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  return STEPS[q].find(([x, y]) => (((dx * y - dy * x) % q) + q) % q === 0)!
}

/** A line's points in the grid in straight strands, by how far each strand is from the middle. */
function strandsOf(line: readonly number[], p: Incidence, [dx, dy]: Point): Map<number, Point[]> {
  const at = along(p.field.q), out = new Map<number, Point[]>()
  for (const i of line) {
    const [x, y, z] = p.points[i]
    if (!z) continue
    const c: Point = [at(x), at(y)], off = dx * c[1] - dy * c[0]
    out.set(off, [...out.get(off) ?? [], c])
  }
  for (const s of out.values()) s.sort((a, b) => (a[0] - b[0]) * dx + (a[1] - b[1]) * dy)
  return new Map([...out].sort(([a], [b]) => a - b))
}

function torus(p: Incidence): Layout {
  const q = p.field.q, half = q / 2, at = along(q)
  const show = ([x, y]: Point): Point => [x / half, -y / half]
  return {
    frame: 'square',
    places: p.points.map(([x, y]) => [show([at(x), at(y)])]),
    strands: p.lines.map(line => {
      const d = stepOf(line.map(i => p.points[i]), q), offs = [...strandsOf(line, p, d).keys()]
      const out: Point[][] = []
      // Every strand of the line in the square, those between two edges with no point on them too.
      for (let off = offs[0] % q - 3 * q; off <= 3 * q; off += q) {
        const from: Point = d[0] ? [0, off / d[0]] : [-off, 0]
        const reach = [0, 1].flatMap(i => d[i] ? [[(-half - from[i]) / d[i], (half - from[i]) / d[i]].sort((a, b) => a - b)] : Math.abs(from[i]) < half ? [] : [[1, 0]])
        const lo = Math.max(...reach.map(r => r[0])), hi = Math.min(...reach.map(r => r[1]))
        if (hi - lo > 1e-9) out.push([lo, hi].map(t => show([from[0] + t * d[0], from[1] + t * d[1]])))
      }
      return out
    }),
  }
}

/** How far out the rim is, in steps of the grid. */
const RIM: Record<number, number> = { 3: 1.95, 5: 3.85 }

/**
 * How a strand eases out to the rim: how far it runs straight on, and how far from the rim and how much
 * to its side it turns in, as shares of the way there and of how far the strand is from the middle.
 */
type Ease = readonly [on: number, short: number, aside: number]
const EASE: Ease = [0.45, 0.3, 0.55]
/**
 * Order 5's steep strands (two up for one along) by how far they are from the middle: found by trial, to
 * keep them clear of the outermost points of the grid. The end that turns less is second.
 */
const STEEP: Record<number, readonly [Ease, Ease]> = {
  1: [[0.42, 0.26, 0.44], [0.4, 0.31, 0.54]],
  2: [[0.32, 0.35, 0.6], [0.13, 0.35, 0.98]],
  3: [[0.6, 0.28, 0.69], [0.79, 0.12, 0.53]],
  4: [[0.28, 0.33, 0.95], [0.46, 0.25, 0.52]],
  5: [[0.12, 0.36, 1.02], [0.39, 0.34, 0.97]],
  6: [[0.27, 0.33, 0.9], [0.39, 0.26, 0.72]],
}

function rimmed(p: Incidence): Layout {
  const q = p.field.q, R = RIM[q], at = along(q)
  const show = ([x, y]: Point): Point => [x / R, -y / R]
  const place = ([x, y, z]: Triple): Point[] => {
    if (z) return [show([at(x), at(y)])]
    const [dx, dy] = STEPS[q].find(([a, b]) => (((a * y - b * x) % q) + q) % q === 0)!, l = Math.hypot(dx, dy) / R
    return [[dx / l, dy / l], [-dx / l, -dy / l]].map(c => show(c as Point))
  }
  return {
    places: p.points.map(place),
    strands: p.lines.map(line => {
      const inside = line.filter(i => p.points[i][2])
      if (!inside.length) return [circle(1)]
      const d = stepOf(inside.map(i => p.points[i]), q), l = Math.hypot(...d), u: Point = [d[0] / l, d[1] / l], n: Point = [-u[1], u[0]]
      const out: Point[][] = []
      for (const [o, ps] of strandsOf(line, p, d)) {
        const off = o / l, [s, e] = [ps[0], ps[ps.length - 1]].map(c => c[0] * u[0] + c[1] * u[1])
        const spot = (a: number, b: number): Point => [a * u[0] + b * n[0], a * u[1] + b * n[1]]
        // Straight between its points, then easing round to its place on the rim.
        const end = (from: number, way: 1 | -1): Point[] => {
          const far = way * R, gap = Math.abs(far - from)
          const [on, short, aside] = (d[0] && Math.abs(d[1]) === 2 && STEEP[Math.abs(o)]?.[way * o < 0 ? 0 : 1]) || EASE
          return bend(spot(from, off), spot(from + way * gap * on, off), spot(far - way * gap * short, off * aside), spot(far, 0))
        }
        const straight = off === 0
        out.push((straight ? [spot(-R, 0), spot(R, 0)] : [...end(s, -1).reverse(), ...end(e, 1)]).map(show))
      }
      return out
    }),
  }
}

/** A cubic from a to d, leaving towards b and arriving from c. */
function bend(a: Point, b: Point, c: Point, d: Point, steps = 24): Point[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]
    return [0, 1].map(k => w[0] * a[k] + w[1] * b[k] + w[2] * c[k] + w[3] * d[k]) as Point
  })
}

// ── order 4 ──

/**
 * How far out each ring of five is, and whether it stands opposite the directions its spokes point in:
 * found by trying every arrangement with this symmetry, for the smoothest arcs furthest from points not
 * on them.
 */
const RINGS = [{ r: 0.477, across: false }, { r: 0.773, across: true }, { r: 0.693, across: false }]

function five(p: Incidence): Layout {
  // The sixteen numbers x + yg, g a root of g⁴ = g + 1, as sums of 1, g, g² and g³ (bits); the powers of
  // g are all but 0, and 1, g⁵ and g¹⁰ are the four's own numbers 1, 2 and 3.
  const powers = Array.from({ length: 15 }, () => 1)
  for (let i = 1; i < 15; i++) { const x = powers[i - 1] << 1; powers[i] = x & 16 ? x ^ 19 : x }
  const four = (n: number, times: number) => n ? powers[((n - 1) * 5 + times) % 15] : 0
  const log = ([x, y]: readonly number[]) => powers.indexOf(four(x, 0) ^ four(y, 1))
  // gⁱ = g³ᵃ⁺⁵ᵇ: a says which of the five spokes, b which ring.
  const polar = (i: number) => { const a = (i * 2) % 5, b = (i * 2) % 3, ring = RINGS[b]; return { at: a * 72 + (ring.across ? 180 : 0), r: ring.r } }
  const ends = (t: Triple) => ({ at: ((log(t) * 2) % 5) * 72, r: 1 })
  const spots = p.points.map(t => t[2] ? t[0] || t[1] ? polar(log(t)) : { at: 0, r: 0 } : ends(t))
  const places = spots.map(({ at, r }) => [turn(at, r)])
  const zero = p.points.findIndex(t => t[2] && !t[0] && !t[1])
  const spokes = p.lines.filter(l => l.includes(zero))
  return {
    places,
    strands: p.lines.map(line => {
      if (!line.some(i => p.points[i][2])) return [circle(1)]
      const rest = line.filter(i => i !== zero)
      if (rest.length < line.length) {
        // A spoke, from its furthest point to the furthest across the middle, or the middle.
        const [far, ...others] = rest.map(i => places[i][0]).sort((a, b) => Math.hypot(...b) - Math.hypot(...a))
        return [[far, others.find(c => c[0] * far[0] + c[1] * far[1] < -1e-9) ?? [0, 0]]]
      }
      // An arc is the same on both sides of the spoke of its direction, the one it is parallel to.
      const spoke = spokes.find(l => { const c = l.filter(i => line.includes(i)); return c.every(i => !p.points[i][2]) })!
      const direction = ((log([0, 1, 2].map(k => p.field.sub(p.points[spoke.find(i => i !== zero && p.points[i][2])!][k], p.points[zero][k]))) * 2) % 5) * 72
      return [round(rest.map(i => spots[i]), direction)]
    }),
  }
}

/**
 * The smoothest way round the middle through places given by their angle and distance: a cubic spline of
 * the one in the other, leaving open the widest gap; of gaps as wide, the one across from `towards`.
 */
function round(spots: readonly { at: number; r: number }[], towards: number): Point[] {
  const across = towards + 180
  const s = spots.map(({ at, r }) => ({ at: across + (((at - across) % 360) + 360) % 360, r })).sort((a, b) => a.at - b.at)
  const gaps = s.map((c, i) => c.at - (i ? s[i - 1].at : s[s.length - 1].at - 360)), cut = gaps.findIndex(g => g > Math.max(...gaps) - 1)
  const ps = [...s.slice(cut), ...s.slice(0, cut).map(p => ({ ...p, at: p.at + 360 }))]
  const h = ps.slice(1).map((p, i) => p.at - ps[i].at), n = ps.length
  // The spline's second derivatives, 0 at its ends.
  const c = new Array<number>(n).fill(0), l = new Array<number>(n).fill(1), z = new Array<number>(n).fill(0), m = new Array<number>(n).fill(0)
  for (let i = 1; i < n - 1; i++) {
    const a = 3 * ((ps[i + 1].r - ps[i].r) / h[i] - (ps[i].r - ps[i - 1].r) / h[i - 1])
    l[i] = 2 * (ps[i + 1].at - ps[i - 1].at) - h[i - 1] * c[i - 1]
    c[i] = h[i] / l[i]
    z[i] = (a - h[i - 1] * z[i - 1]) / l[i]
  }
  for (let i = n - 2; i >= 0; i--) m[i] = z[i] - c[i] * m[i + 1]
  const out: Point[] = []
  for (let i = 0; i < n - 1; i++) {
    const b = (ps[i + 1].r - ps[i].r) / h[i] - h[i] * (m[i + 1] + 2 * m[i]) / 3, d = (m[i + 1] - m[i]) / (3 * h[i]), steps = Math.max(2, Math.ceil(h[i] / 4))
    for (let k = i ? 1 : 0; k <= steps; k++) { const t = h[i] * k / steps; out.push(turn(ps[i].at + t, ps[i].r + b * t + m[i] * t * t + d * t * t * t)) }
  }
  return out
}
