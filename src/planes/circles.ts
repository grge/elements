/**
 * The circle tools (planes/plane.ts, `Locus`: `through`, `touching`, `across`), for every plane whose
 * circles are the canvas's and whose angles are too. They are taken on the sphere the canvas unrolls from
 * (sphere/space.ts), where a circle is a plane n·x = h, straight ones no different: one through infinity
 * is a plane through the top. Two cross at right angles when n·m = h·k, and a point p is on one when
 * n·p = h, so a point counts as the circle (p, 1), and one circle is at right angles to any three things.
 */

import type { Locus, Point } from './plane'
import type { Circline } from './substrate'
import { len, section, times, up, dot, type V } from './sphere/space'

type Four = [number, number, number, number]
const place = (p: Point): Four => { const [x, y, z] = up(p); return [x, y, z, 1] }

/** What is at right angles to three circles, a point counting as one; null when they are not three (four on one pencil). */
function square(a: Four, b: Four, c: Four): Four | null {
  const minor = (i: number, j: number, k: number) =>
    a[i] * (b[j] * c[k] - b[k] * c[j]) - a[j] * (b[i] * c[k] - b[k] * c[i]) + a[k] * (b[i] * c[j] - b[j] * c[i])
  const n: V = [minor(1, 2, 3), -minor(0, 2, 3), minor(0, 1, 3)], h = minor(0, 1, 2), size = len(n)
  return size < 1e-12 ? null : [...times(n, 1 / size), h / size] as Four
}

const drawn = (c: Four | null): Circline[] => { const found = c && section([c[0], c[1], c[2]], c[3]); return found ? [found] : [] }

/** The circle through three points, straight if it goes through infinity. */
export const through = (a: Point, b: Point, c: Point): Circline | null => drawn(square(place(a), place(b), place(c)))[0] ?? null

/** The curves of a circle locus; null for any other locus. */
export function circlesOf(locus: Locus, at: ReadonlyMap<string, Point>): Circline[] | null {
  const g = (q: string) => place(at.get(q)!)
  if (locus.kind === 'through') { const [a, b, c] = locus.points.map(g); return drawn(square(a, b, c)) }
  if (locus.kind !== 'touching' && locus.kind !== 'across') return null
  const [a, b, c] = locus.circle.map(g), mirror = square(a, b, c)
  if (!mirror) return []
  if (locus.kind === 'across') return drawn(square(g(locus.through[0]), g(locus.through[1]), mirror))
  // The circles touching it at a are it and a, in any proportion: the one that d is on.
  const d = g(locus.through), v = (p: Four): V => [p[0], p[1], p[2]]
  const gap = 1 - dot(v(a), v(d))
  if (gap < 1e-14) return []
  const k = (dot(v(mirror), v(d)) - mirror[3]) / gap, n = mirror.map((x, i) => x + k * a[i]) as Four, size = len(v(n))
  return size < 1e-12 ? [] : drawn(times(v(n), 1 / size).concat(n[3] / size) as Four)
}
