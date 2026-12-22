/**
 * A finite plane's points and lines, by number, with nothing drawn: the projective plane of order q has
 * q² + q + 1 of each, the affine plane its q² points and q² + q lines (the projective plane without
 * one line, the line at infinity). Points are homogeneous coordinates over the field of q numbers,
 * scaled so that the last that is not 0 is 1.
 */
import { field, type Field, type Order } from './field'

export type Triple = readonly [number, number, number]

export interface Incidence {
  kind: 'projective' | 'affine'
  field: Field
  points: readonly Triple[]
  /** Each line's points. */
  lines: readonly (readonly number[])[]
  /** The line through two different points; -1 for one point. */
  join(a: number, b: number): number
  on(p: number, line: number): boolean
  /** The point two lines share; null when they share none, or are one line. */
  cross(k: number, l: number): number | null
  /**
   * The cross-ratio (a, b; c, d) of four different points of a line, a number of the field; null of any
   * others.
   */
  ratio(a: number, b: number, c: number, d: number): number | null
  /** Are the points on one conic, their coordinates meeting one equation of the second degree? */
  conic(points: readonly number[]): boolean
  /**
   * The points sorted by what the plane's motions that keep every one of `kept` where it is can do: two
   * points have one number when such a motion carries one to the other. A figure is as true at one as at
   * the other, so a search tries one of each (figure/finite.ts).
   */
  alike(kept: readonly number[]): Int8Array
}

export function incidence(kind: Incidence['kind'], q: Order): Incidence {
  const F = field(q), numbers = Array.from({ length: q }, (_, i) => i)
  const points: Triple[] = numbers.flatMap(x => numbers.map((y): Triple => [x, y, 1]))
  if (kind === 'projective') points.push(...numbers.map((x): Triple => [x, 1, 0]), [1, 0, 0])
  const n = points.length

  const det = (a: Triple, b: Triple, c: Triple) => {
    const minor = (i: number, j: number) => F.sub(F.mul(b[i], c[j]), F.mul(b[j], c[i]))
    return F.add(F.sub(F.mul(a[0], minor(1, 2)), F.mul(a[1], minor(0, 2))), F.mul(a[2], minor(0, 1)))
  }
  const lines: number[][] = [], joins = new Int8Array(n * n).fill(-1)
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    if (joins[a * n + b] >= 0) continue
    const line = points.flatMap((p, i) => det(points[a], points[b], p) === 0 ? [i] : [])
    for (const i of line) for (const j of line) if (i !== j) joins[i * n + j] = lines.length
    lines.push(line)
  }
  const sets = lines.map(l => new Set(l))
  const join = (a: number, b: number) => joins[a * n + b]
  const crossings = lines.map((k, i) => lines.map((_, j) => i === j ? null : k.find(p => sets[j].has(p)) ?? null))

  const measured = (a: number, b: number, c: number, d: number) => {
    const line = join(a, b)
    if (line < 0 || new Set([a, b, c, d]).size < 4 || !sets[line].has(c) || !sets[line].has(d)) return null
    // Seen from a point off the line.
    const from = points[points.findIndex((_, i) => !sets[line].has(i))]
    const see = (i: number, j: number) => det(from, points[i], points[j])
    return F.mul(F.mul(see(a, c), see(b, d)), F.inv(F.mul(see(a, d), see(b, c))))
  }

  // Asked for again and again, so each is worked out once: -1 not yet, -2 for no cross-ratio.
  const ratios = new Int8Array(n ** 4).fill(-1)
  const ratio = (a: number, b: number, c: number, d: number) => {
    const k = ((a * n + b) * n + c) * n + d
    if (ratios[k] === -1) ratios[k] = measured(a, b, c, d) ?? -2
    return ratios[k] < 0 ? null : ratios[k]
  }

  const conic = (ps: readonly number[]) => {
    // Six terms and a condition for each point: on a conic when some terms not all 0 meet them all.
    const rows = ps.map(i => { const [x, y, z] = points[i]; return [[x, x], [y, y], [z, z], [x, y], [y, z], [z, x]].map(([s, t]) => F.mul(s, t)) })
    let rank = 0
    for (let col = 0; col < 6 && rank < rows.length; col++) {
      const at = rows.findIndex((r, i) => i >= rank && r[col])
      if (at < 0) continue
      ;[rows[rank], rows[at]] = [rows[at], rows[rank]]
      const over = F.inv(rows[rank][col])
      for (let i = rank + 1; i < rows.length; i++) {
        const k = F.mul(rows[i][col], over)
        if (k) rows[i] = rows[i].map((v, c) => F.sub(v, F.mul(k, rows[rank][c])))
      }
      rank++
    }
    return rank < 6
  }

  const alike = (given: readonly number[]) => {
    const kept = [...new Set(given)], out = new Int8Array(n)
    const each = () => { for (let i = 0; i < n; i++) out[i] = i; return out }
    if (!kept.length) return out
    if (kept.length === 1) { out[kept[0]] = 1; return out }
    // All on one line: two of a projective line's points leave the rest of it alike; a third, or two in
    // the affine plane, keep the whole line. What is off it is alike.
    const all = (line: number) => kept.filter(p => sets[line].has(p)).length
    const first = join(kept[0], kept[1])
    if (all(first) === kept.length) {
      const whole = kind === 'affine' || kept.length > 2
      lines[first].forEach((p, i) => { out[p] = whole ? i + 1 : 1 })
      kept.forEach((p, i) => { if (!whole) out[p] = i + 2 })
      return out
    }
    if (kind === 'affine') return each()
    // All but one, c, on a line. A triangle leaves the rest of each side alike, and all the rest; with
    // three on the line it is kept whole, and so is every line through c.
    for (const c of kept) {
      const others = kept.filter(p => p !== c), line = join(others[0], others[1])
      if (sets[line].has(c) || all(line) !== others.length) continue
      if (others.length === 2) {
        ;[[others[0], others[1]], [others[1], c], [c, others[0]]].forEach(([a, b], i) => { for (const p of lines[join(a, b)]) out[p] = i + 1 })
        kept.forEach((p, i) => { out[p] = i + 4 })
        return out
      }
      lines[line].forEach((foot, i) => { for (const p of lines[join(c, foot)]) out[p] = 10 + i; out[foot] = i + 1 })
      out[c] = 0
      return out
    }
    return each()   // four of them no three on a line: nothing else can move
  }

  return { kind, field: F, points, lines, join, on: (p, l) => sets[l].has(p), cross: (k, l) => crossings[k][l], ratio, conic, alike }
}
