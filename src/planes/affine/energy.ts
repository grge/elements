/**
 * The affine plane's energies for the solver: the Euclidean plane's, but for equal lengths, which here
 * are segments one slide (or a slide and a half turn) carries onto another.
 */

import type { Coords, Energies } from '../plane'
import { energies as euclid } from '../euclidean/energy'

/** Equal segments: each segment of a class pulled to the first one's slide, or to its reverse, whichever is nearer. */
function equalLengths(x: Coords, g: Coords, classes: readonly (readonly (readonly [number, number])[])[], w = 1e3): number {
  let e = 0
  for (const ends of classes) {
    const [p0, q0] = ends[0]
    const u = [x[q0 * 2] - x[p0 * 2], x[q0 * 2 + 1] - x[p0 * 2 + 1]]
    for (const [p, q] of ends.slice(1)) {
      const v = [x[q * 2] - x[p * 2], x[q * 2 + 1] - x[p * 2 + 1]]
      const same = (v[0] - u[0]) ** 2 + (v[1] - u[1]) ** 2, half = (v[0] + u[0]) ** 2 + (v[1] + u[1]) ** 2
      const s = same <= half ? -1 : 1   // v + s·u is pulled to nothing
      const r = [v[0] + s * u[0], v[1] + s * u[1]]
      e += w * (r[0] * r[0] + r[1] * r[1])
      for (const k of [0, 1]) {
        const d = 2 * w * r[k]
        g[q * 2 + k] += d; g[p * 2 + k] -= d
        g[q0 * 2 + k] += s * d; g[p0 * 2 + k] -= s * d
      }
    }
  }
  return e
}

export const energies: Energies = { ...euclid, equalLengths }
