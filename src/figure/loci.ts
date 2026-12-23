/**
 * The loci a fact gives a point (docs/map.md, *The code*): given the points already placed, where the
 * fact says the point can be, as requests to a plane's ruler and compass (planes/plane.ts, `Locus`).
 * Each function reads one shape of fact; the word table (words.ts, `loci`) says which word's facts have
 * which shape, so nothing here names a word. Lines from collinear points and circles from equal lengths
 * are the planner's own (planner.ts), read from the figure's structure rather than from a fact.
 */

import type { Locus } from '../planes/plane'

/** What a locus function knows of the plan so far. */
export interface LociContext {
  /** The point to place. */
  p: string
  placed(q: string): boolean
  /** When a placed point was placed: earlier ones first. */
  rank(q: string): number
  /** The figure's lines: three or more points read as on one line. */
  lines: readonly (readonly string[])[]
  /** The figure's orders: b between a and c. */
  between: readonly (readonly [string, string, string])[]
  /** The figure's rays a-b and c-d that run to one end. */
  together: readonly (readonly [string, string, string, string])[]
}

export type LociOf = (args: readonly string[], ctx: LociContext) => Locus[]

/**
 * Lines a-b and c-d of one direction. p's line is known once the other line and one point of p's line
 * are placed: its other point, or any placed point collinear with both (h-k-f, with h-f parallel to a-b:
 * once k is placed, h and f are each on the parallel to a-b through k).
 */
export const parallelLoci: LociOf = (args, { p, placed, rank, lines }) => {
  const out: Locus[] = []
  const pairs: [string, string][] = [[args[0], args[1]], [args[2], args[3]]]
  for (const [mine, other] of [[pairs[0], pairs[1]], [pairs[1], pairs[0]]]) {
    if (!mine.includes(p)) continue
    const partner = mine[0] === p ? mine[1] : mine[0]
    if (other.includes(p)) {
      // Two lines of one direction from p are one line.
      const beyond = other[0] === p ? other[1] : other[0]
      if (beyond !== partner && beyond !== p && partner !== p && placed(partner) && placed(beyond)) out.push({ kind: 'line', through: [partner, beyond] })
      continue
    }
    const group = lines.find(l => l.includes(mine[0]) && l.includes(mine[1]))
    const through = placed(partner) ? partner
      : group?.filter(q => q !== p && placed(q)).sort((x, y) => rank(x) - rank(y))[0] ?? partner
    if (through === p || !placed(through) || !other.every(q => placed(q)) || other[0] === other[1]) continue
    // Through a point of the other line, the parallel is that line.
    if (other.includes(through) || lines.some(l => l.includes(through) && other.every(q => l.includes(q)))) { out.push({ kind: 'line', through: [other[0], other[1]] }); continue }
    out.push({ kind: 'parallel', through, to: [other[0], other[1]] })
  }
  return out
}

type Pair = readonly [string, string]
type Pairs = readonly (readonly [Pair, Pair])[]

/**
 * In the affine plane an equality of angles, turns or ratios says that lines are parallel, two and two, in
 * one of two ways. The way it is constructed in: the first in which the fewest pairs have one point in
 * common without being one line of the figure, for those would be made one.
 */
function pairedUp([one, two]: readonly [Pairs, Pairs], lines: LociContext['lines']): Pairs {
  const folds = (pairs: Pairs) => pairs.filter(([s, t]) => new Set([...s, ...t]).size === 3 && !lines.some(l => [...s, ...t].every(q => l.includes(q)))).length
  return folds(two) < folds(one) ? two : one
}
const pair = (args: readonly string[], i: number, j = i + 1): Pair => [args[i], args[j]]
/** Angles a-b-c and d-e-f (or the angle beside it): b-a along e-d and b-c along e-f, or the other way over. */
const angleArms = (args: readonly string[], lines: LociContext['lines']) => pairedUp([
  [[pair(args, 1, 0), pair(args, 4, 3)], [pair(args, 1, 2), pair(args, 4, 5)]],
  [[pair(args, 1, 0), pair(args, 4, 5)], [pair(args, 1, 2), pair(args, 4, 3)]],
], lines)
/** Turns: each line along its partner; or each turn none. */
const turnLines = (args: readonly string[], lines: LociContext['lines']) => pairedUp([
  [[pair(args, 0), pair(args, 4)], [pair(args, 2), pair(args, 6)]],
  [[pair(args, 0), pair(args, 2)], [pair(args, 4), pair(args, 6)]],
], lines)
/** Ratios: a-b along c-d and e-f along g-h, or the middle two changed over. */
const ratioLines = (args: readonly string[], lines: LociContext['lines']) => pairedUp([
  [[pair(args, 0), pair(args, 2)], [pair(args, 4), pair(args, 6)]],
  [[pair(args, 0), pair(args, 4)], [pair(args, 2), pair(args, 6)]],
], lines)

/** How many conditions pairs of parallels are: none for a pair on one line of the figure. */
const conditions = (pairs: Pairs, lines: LociContext['lines']) =>
  pairs.filter(([s, t]) => new Set([...s, ...t]).size > 2 && !lines.some(l => [...s, ...t].every(q => l.includes(q)))).length
const parallels = (pairs: Pairs, ctx: LociContext) => pairs.flatMap(([s, t]) => parallelLoci([...s, ...t], ctx))

/** Equal angles, turns and ratios where only parallels compare them (the affine plane): what they give a point, and how many conditions each is. */
export const AFFINE = {
  angle: { loci: (args, ctx) => parallels(angleArms(args, ctx.lines), ctx), equations: (args, lines) => conditions(angleArms(args, lines), lines) },
  turn: { loci: (args, ctx) => parallels(turnLines(args, ctx.lines), ctx), equations: (args, lines) => conditions(turnLines(args, lines), lines) },
  ratio: {
    loci: (args, ctx) => {
      const { p, placed } = ctx, out = parallels(ratioLines(args, ctx.lines), ctx), L = [0, 2, 4, 6].map(i => pair(args, i))
      if (args.filter(q => q === p).length !== 1 || !args.every(q => q === p || placed(q)) || L.some(s => s[0] === s[1])) return out
      // p's segment is as many times the one along it as the other two are of each other.
      const i = L.findIndex(s => s.includes(p)), from = L[i][0] === p ? L[i][1] : L[i][0]
      const mine = ratioLines(args, ctx.lines).find(([s, t]) => s.includes(p) || t.includes(p))!, by = mine[0].includes(p) ? mine[1] : mine[0]
      // With a-b : c-d = e-f : g-h, a segment's partner along it is beside it or two on; the others stand the same way round.
      const j = L.findIndex(s => s !== L[i] && s[0] === by[0] && s[1] === by[1]), [k, l] = [0, 1, 2, 3].filter(x => x !== i && x !== j)
      const [over, under] = (i < j) === (k < l) ? [k, l] : [l, k]
      return [...out, { kind: 'scaled', from, by: [by[0], by[1]], times: [[...L[over]], [...L[under]]] }]
    },
    equations: (args, lines) => 1 + conditions(ratioLines(args, lines), lines),
  },
} satisfies Record<string, { loci: LociOf; equations(args: readonly string[], lines: LociContext['lines']): number }>

/** Two points a quarter of a line's way round apart: p on the line the other is the pole of. */
export const quarterLoci: LociOf = ([a, b], { p, placed }) =>
  [[a, b], [b, a]].flatMap(([mine, from]) => mine === p && from !== p && placed(from) ? [{ kind: 'quarter' as const, from }] : [])

/** Two triangles of one area: p a corner of one, the rest placed; it is on a parallel to the side opposite it, at the height that makes the area. */
export const areaLoci: LociOf = (args, { p, placed }) => {
  if (!args.every(q => q === p || placed(q)) || args.filter(q => q === p).length !== 1) return []
  const t1 = args.slice(0, 3), t2 = args.slice(3)
  const [mine, other] = t1.includes(p) ? [t1, t2] : [t2, t1]
  const base = mine.filter(q => q !== p)
  if (base[0] === base[1]) return []
  return [{ kind: 'area', base: [base[0], base[1]], area: [other[0], other[1], other[2]] }]
}

/**
 * A right angle at a vertex, one arm's point and the other's (or others': the points on either side
 * of the vertex along one straight line). The vertex is on the circle on an arm's point and another's
 * (Thales), once both are placed; an arm's point on the perpendicular at the vertex, once the vertex
 * and another arm's point are.
 */
function rightAt(r: { vertex: string; arm: string; outer: string[] }, { p, placed, rank, lines }: LociContext): Locus[] {
  const outer = r.outer.filter(q => placed(q)).sort((x, y) => rank(x) - rank(y))[0]
  if (p === r.vertex && placed(r.arm) && outer) {
    // With p on a line through two placed points, one of them an end of that circle's diameter, p is
    // also the foot of the perpendicular from the other end: what a plane with no Thales circle draws.
    const drop = [[r.arm, outer], [outer, r.arm]].flatMap(([end, from]): Locus[] => {
      const line = lines.find(l => l.includes(p) && l.includes(end))
      const other = line?.filter(q => q !== p && q !== end && placed(q)).sort((x, y) => rank(x) - rank(y))[0]
      return other ? [{ kind: 'drop', from, onto: [end, other] }] : []
    })
    return [{ kind: 'thales', ends: [r.arm, outer] }, ...drop]
  }
  if (p === r.arm && placed(r.vertex) && outer) return [{ kind: 'perpendicular', at: r.vertex, to: outer }]
  if (r.outer.includes(p) && placed(r.vertex) && placed(r.arm)) return [{ kind: 'perpendicular', at: r.vertex, to: r.arm }]
  return []
}

/**
 * Two equal angles at one vertex v sharing an arm v-s, whose other arms run either way along one
 * straight line (v between their points): together they make a straight angle, so each is right.
 * (The equal angles give a bisector too, once the straight line is placed, which is the same
 * perpendicular.)
 */
export const rightAngleLoci: LociOf = (args, ctx) => {
  const [t1, t2] = [args.slice(0, 3), args.slice(3)]
  const v = t1[1]
  if (t2[1] !== v) return []
  const ends1 = [t1[0], t1[2]], ends2 = [t2[0], t2[2]]
  const shared = ends1.filter(q => ends2.includes(q))
  if (shared.length !== 1 || shared[0] === v) return []
  const s = shared[0]
  const a = ends1.find(q => q !== s)!, b = ends2.find(q => q !== s)!
  const straight = ctx.between.some(([x, y, z]) => y === v && ((x === a && z === b) || (x === b && z === a)))
  if (a === b || a === v || b === v || !straight) return []
  return rightAt({ vertex: v, arm: s, outer: [a, b] }, ctx)
}

/**
 * An angle that is its own supplement, a-v-b with a-v-b (or b-v-a): it is right (decision register,
 * question 37). This is the pattern `right` unfolds to, so the right angle is drawn from what the word
 * means, never from its name.
 */
export const ownSupplementLoci: LociOf = (args, ctx) => {
  const [t1, t2] = [args.slice(0, 3), args.slice(3)]
  const v = t1[1]
  const same = t2[1] === v && ((t2[0] === t1[0] && t2[2] === t1[2]) || (t2[0] === t1[2] && t2[2] === t1[0]))
  const [a, b] = [t1[0], t1[2]]
  if (!same || a === b || a === v || b === v) return []
  return rightAt({ vertex: v, arm: a, outer: [b] }, ctx)
}

/**
 * Two angles equal (or, `supplement`, together a straight angle): a ray at a known angle from a placed
 * vertex, or a bisector; for equal angles, also equal base angles' perpendicular bisector.
 */
const angleLoci = (supplement: boolean): LociOf => (args, { p, placed, lines }) => {
  if (!args.every(q => q === p || placed(q))) return []
  const t1 = args.slice(0, 3), t2 = args.slice(3)
  const occurrences = args.filter(q => q === p).length
  if (occurrences === 1) {
    const [mine, other] = t1.includes(p) ? [t1, t2] : [t2, t1]
    if (mine[1] === p) return []   // a vertex to be found is not on a ray
    const from = mine[0] === p ? mine[2] : mine[0]
    if (from === mine[1] || other[0] === other[1] || other[2] === other[1]) return []
    // On a line through the vertex the angle is fixed already: the rays would meet that line only
    // at the vertex.
    if (lines.some(l => l.includes(p) && l.includes(mine[1]))) return []
    return [{ kind: 'angle', vertex: mine[1], from, angle: [other[0], other[1], other[2]], supplement }]
  } else if (occurrences === 2 && t1.includes(p) && t2.includes(p) && t1[1] === t2[1] && t1[1] !== p) {
    const a = t1[0] === p ? t1[2] : t1[0], b = t2[0] === p ? t2[2] : t2[0]
    if (a !== b && a !== t1[1] && b !== t1[1]) return [{ kind: 'angle-bisector', vertex: t1[1], arms: [a, b], outer: supplement }]
  } else if (occurrences === 2 && !supplement && t1[1] !== p && t2[1] !== p && t1[1] !== t2[1]) {
    // Equal base angles: p's angle at u towards v equals its angle at v towards u. Then p is as far
    // from u as from v (I.6): it is on the perpendicular bisector of u-v.
    const [u, v] = [t1[1], t2[1]]
    const other = (t: string[]) => t[0] === p ? t[2] : t[0]
    if (other(t1) === v && other(t2) === u) return [{ kind: 'bisector', of: [u, v] }]
  }
  return []
}
export const equalAngleLoci = angleLoci(false)
export const supplementLoci = angleLoci(true)

/** Equal turns: p's line from a placed point is at a known turn from a placed line; or p sees a placed chord at a known turn, and is on its circle. */
export const turnLoci: LociOf = (args, { p, placed, lines }) => {
  if (!args.every(q => q === p || placed(q))) return []
  const out: Locus[] = []
  const L = [0, 1, 2, 3].map(i => [args[2 * i], args[2 * i + 1]] as [string, string])
  const has = L.map(l => l.includes(p))
  const count = args.filter(q => q === p).length
  // The turn the equation gives p's line(s): the other block's.
  const known = (i: number): [string, string, string, string] => i < 2 ? [...L[2], ...L[3]] : [...L[0], ...L[1]]
  if (count === 1) {
    const i = has.indexOf(true)
    const partner = L[i][0] === p ? L[i][1] : L[i][0]
    const base = L[i % 2 === 0 ? i + 1 : i - 1]
    if (base[0] === base[1] || known(i)[0] === known(i)[1] || known(i)[2] === known(i)[3]) return out
    // On a line through the partner the direction is fixed already.
    if (lines.some(l => l.includes(p) && l.includes(partner))) return out
    out.push({ kind: 'turned', through: partner, base, turn: known(i), sign: i % 2 === 0 ? -1 : 1 })
  } else if (count === 2) {
    // p at the meeting of the two lines of one block: lines p-u and p-v.
    for (const i of [0, 2]) {
      if (!has[i] || !has[i + 1]) continue
      const u = L[i][0] === p ? L[i][1] : L[i][0], v = L[i + 1][0] === p ? L[i + 1][1] : L[i + 1][0]
      if (u === v || u === p || v === p) continue
      out.push({ kind: 'seen', ends: [u, v], turn: known(i) })
    }
  }
  return out
}

/**
 * Equal ratios: a-b : c-d = e-f : g-h, as lengths L1·L4 = L2·L3. With p in one segment and the rest
 * placed, p's segment has a known length (a circle about its other end); with p in two segments whose
 * lengths stand as a ratio, the ratio of p's distances to their other ends is known (Apollonius).
 */
export const ratioLoci: LociOf = (args, { p, placed }) => {
  if (!args.every(q => q === p || placed(q))) return []
  const L = [0, 1, 2, 3].map(i => [args[2 * i], args[2 * i + 1]] as [string, string])
  const mine = L.map((seg, i) => seg.includes(p) ? i : -1).filter(i => i >= 0)
  const other = (seg: [string, string]) => seg[0] === p ? seg[1] : seg[0]
  if (mine.some(i => L[i][0] === L[i][1] || (L[i][0] === p && L[i][1] === p))) return []
  if (mine.length === 1) {
    const i = mine[0]
    // L1 = L2·L3/L4, L2 = L1·L4/L3, L3 = L1·L4/L2, L4 = L2·L3/L1.
    const [t1, t2, o] = i === 0 ? [L[1], L[2], L[3]] : i === 1 ? [L[0], L[3], L[2]] : i === 2 ? [L[0], L[3], L[1]] : [L[1], L[2], L[0]]
    if ([t1, t2, o].some(seg => seg[0] === seg[1])) return []
    return [{ kind: 'proportional', center: other(L[i]), times: [t1, t2], over: o }]
  } else if (mine.length === 2) {
    // Lengths standing as a ratio: L1/L2 = L3/L4 and L1/L3 = L2/L4 (and their mirrors).
    const [i, j] = mine
    const pairs: Record<string, [number, number]> = { '0,1': [2, 3], '2,3': [0, 1], '0,2': [1, 3], '1,3': [0, 2] }
    const rest = pairs[`${i},${j}`]
    if (!rest) return []
    const [u, v] = [other(L[i]), other(L[j])]
    if (u === v || u === p || v === p) return []
    return [{ kind: 'apollonius', from: u, to: v, ratio: [L[rest[0]], L[rest[1]]] }]
  }
  return []
}

/**
 * Quadrances: Q(a-b) + Q(c-d) = Q(e-f). Each segment with p at one end puts a term Q(p, other end) on
 * p's side, with its sign (plus for the parts, minus for the whole); the rest are known.
 */
export const quadranceLoci: LociOf = (args, { p, placed }) => {
  if (!args.includes(p) || !args.every(q => q === p || placed(q))) return []
  const L = [0, 1, 2].map(i => [args[2 * i], args[2 * i + 1]] as [string, string])
  const terms: { to: string; sign: 1 | -1 }[] = [], plus: [string, string][] = [], minus: [string, string][] = []
  L.forEach((seg, i) => {
    const part = i < 2
    if (seg[0] === p && seg[1] === p) return                        // nothing
    if (seg.includes(p)) terms.push({ to: seg[0] === p ? seg[1] : seg[0], sign: part ? 1 : -1 })
    else if (seg[0] !== seg[1]) (part ? minus : plus).push(seg)    // known: moved to the other side
  })
  return terms.length ? [{ kind: 'quadrance', terms, plus, minus }] : []
}

/** Four points on one circle: three placed, the fourth on their circle. */
export const concyclicLoci: LociOf = (args, { p, placed }) => {
  if (args.filter(q => q === p).length !== 1) return []
  const others = [...new Set(args.filter(q => q !== p))]
  if (others.length !== 3 || !others.every(q => placed(q))) return []
  return [{ kind: 'through', points: [others[0], others[1], others[2]] }]
}

/** The three points are different, and all placed: they name a circle. */
const named = (ps: readonly string[], placed: (q: string) => boolean) => new Set(ps).size === 3 && ps.every(q => placed(q))

/** Circles a-b-c and a-d-e touching at a: the last of the four others to be placed is on the circle through its partner that touches the other there. */
export const touchLoci: LociOf = ([a, b, c, d, e], { p, placed }) => {
  if (p === a) return []
  return ([[b, [c], [d, e]], [c, [b], [d, e]], [d, [e], [b, c]], [e, [d], [b, c]]] as const).flatMap(([mine, [partner], [x, y]]) =>
    mine === p && partner !== a && partner !== p && placed(partner) && named([a, x, y], placed)
      ? [{ kind: 'touching' as const, circle: [a, x, y] as [string, string, string], through: partner }] : [])
}

/** Two circles at right angles: one of the points that name one, the rest placed. */
export const orthogonalLoci: LociOf = (args, { p, placed }) => {
  if (args.filter(q => q === p).length !== 1) return []
  const [mine, other] = args.indexOf(p) < 3 ? [args.slice(0, 3), args.slice(3)] : [args.slice(3), args.slice(0, 3)]
  const [x, y] = mine.filter(q => q !== p)
  return x !== y && placed(x) && placed(y) && named(other, placed)
    ? [{ kind: 'across', through: [x, y], circle: [other[0], other[1], other[2]] }] : []
}

/**
 * Images of each other in the circle a-b-c: every circle through both crosses it at right angles. So the
 * image is where two of those through the point meet again, and a third point of the mirror is on a circle
 * across one of them.
 */
export const inverseLoci: LociOf = ([q, r, a, b, c], { p, placed }) => {
  if ([q, r, a, b, c].filter(x => x === p).length !== 1) return []
  if (p === q || p === r) {
    const from = p === q ? r : q
    if (!placed(from) || !named([a, b, c], placed)) return []
    return [a, b, c].filter(x => x !== from).slice(0, 2).map(x => ({ kind: 'across' as const, through: [from, x] as [string, string], circle: [a, b, c] as [string, string, string] }))
  }
  const [x, y] = [a, b, c].filter(z => z !== p)
  return x !== y && placed(x) && placed(y) && named([q, r, x], placed) ? [{ kind: 'across', through: [x, y], circle: [q, r, x] }] : []
}

/** Four points of a line and four of another (or the same) with one cross-ratio: the seven others placed, or harmonic points, the three. */
export const crossRatioLoci: LociOf = (args, { p, placed }) => {
  if (!args.every(q => q === p || placed(q))) return []
  const [one, two] = [args.slice(0, 4), args.slice(4)], times = args.filter(q => q === p).length
  // The cross-ratio is the same with two pairs of its points changed over: so that p comes last.
  const last = (f: readonly string[]) => { const i = f.indexOf(p); return [[3, 2, 1, 0], [2, 3, 0, 1], [1, 0, 3, 2], [0, 1, 2, 3]][i].map(k => f[k]) }
  const three = (f: readonly string[]) => new Set(f).size === 4 ? [f[0], f[1], f[2]] as [string, string, string] : null
  if (times === 1) {
    const [mine, other] = one.includes(p) ? [one, two] : [two, one], on = three(last(mine))
    return on && new Set(other).size === 4 ? [{ kind: 'cross-ratio', on, like: other as [string, string, string, string] }] : []
  }
  if (times !== 2 || !one.includes(p) || !two.includes(p)) return []
  // The same four, the first two changed over: a number that is its own inverse, and not 1.
  const [x, y] = [last(one), last(two)], on = three(x)
  return on && x[0] === y[1] && x[1] === y[0] && x[2] === y[2] ? [{ kind: 'cross-ratio', on }] : []
}

/** Six points on one conic: five placed, the sixth on theirs. */
export const conicLoci: LociOf = (args, { p, placed }) => {
  const others = args.filter(q => q !== p)
  return others.length === 5 && new Set(others).size === 5 && others.every(q => placed(q))
    ? [{ kind: 'through-five', points: others as [string, string, string, string, string] }] : []
}

/** Rays a-b and c-d that run to one end: p along its ray from the point it starts at, or behind the point the ray goes through. */
export const limitingLoci: LociOf = ([a, b, c, d], { p, placed }) => {
  if ([a, b, c, d].filter(q => q === p).length !== 1) return []
  return ([[a, b, c, d], [c, d, a, b]] as const).flatMap(([from, to, x, y]) => {
    const partner = p === from ? to : p === to ? from : null
    if (!partner || partner === x && p === from || !placed(partner) || !placed(x) || !placed(y) || x === y) return []
    return [{ kind: 'limiting' as const, from: partner, like: [x, y] as [string, string], ...(p === from ? { away: true } : {}) }]
  })
}

/**
 * Angles x-a-c and y-c-a equal, where the rays a-x and c-y run to one end: a and c are on one horocycle
 * about it, so either is on the horocycle through the other.
 */
export const horocycleLoci: LociOf = (args, { p, placed, together }) => {
  const t1 = args.slice(0, 3), [a, c] = [args[1], args[4]]
  const other = (t: string[], q: string) => t[0] === q ? t[2] : t[2] === q ? t[0] : null
  const x = other(t1, c), y = other(args.slice(3), a)
  if (!x || !y || a === c || !together.some(([e, f, g, h]) => (e === a && f === x && g === c && h === y) || (e === c && f === y && g === a && h === x))) return []
  return [[c, a, x], [a, c, y]].flatMap(([mine, q, to]) =>
    mine === p && to !== p && placed(q) && placed(to) ? [{ kind: 'horocycle' as const, through: q, about: [q, to] as [string, string] }] : [])
}
