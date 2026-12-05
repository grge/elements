/**
 * The Euclidean plane's energies for the numeric solver (planes/plane.ts, `Energies`; figure/solver.ts),
 * over flat coordinates (x at 2i, y at 2i+1), with analytic gradients. Each structure of a figure
 * (points on a line, equal lengths, orders, points kept apart) is zero exactly when it holds.
 */

import type { Coords, Energies, Point } from '../plane'

function dist2(x: Coords, i: number, j: number): number {
  const dx = x[i*2]-x[j*2], dy = x[i*2+1]-x[j*2+1]
  return dx*dx + dy*dy
}
function dist(x: Coords, i: number, j: number): number {
  return Math.sqrt(dist2(x, i, j))
}

// Gauge: fix p0=(0,0), p1=(1,0)
function gauge(x: Coords, g: Coords, p0: number, p1: number, w = 1e6): number {
  const [i0x, i0y] = [p0 * 2, p0 * 2 + 1], [i1x, i1y] = [p1 * 2, p1 * 2 + 1]
  const e = w*(x[i0x]**2 + x[i0y]**2) + w*(x[i1x]-1)**2 + w*x[i1y]**2
  g[i0x] += 2*w*x[i0x]; g[i0y] += 2*w*x[i0y]
  g[i1x] += 2*w*(x[i1x]-1); g[i1y] += 2*w*x[i1y]
  return e
}

// Triangle area squared: zero iff collinear
function triAreaSq(x: Coords, a: number, b: number, c: number): number {
  const ax=x[b*2]-x[a*2], ay=x[b*2+1]-x[a*2+1]
  const bx=x[c*2]-x[a*2], by=x[c*2+1]-x[a*2+1]
  const cr = ax*by - ay*bx
  return cr*cr
}
function triAreaSqGrad(x: Coords, g: Coords, a: number, b: number, c: number, w: number) {
  const ax=x[b*2]-x[a*2], ay=x[b*2+1]-x[a*2+1]
  const bx=x[c*2]-x[a*2], by=x[c*2+1]-x[a*2+1]
  const cr = ax*by - ay*bx
  const k = 2*w*cr
  // d(cr)/d(each coord):
  g[b*2]   += k * by;   g[b*2+1] += k * (-bx)
  g[c*2]   += k * (-ay); g[c*2+1] += k * ax
  g[a*2]   += k * (ay - by); g[a*2+1] += k * (bx - ax)
}

function collinear(x: Coords, g: Coords, lines: readonly (readonly number[])[], w = 1e4): number {
  let e = 0
  for (const pts of lines) {
    if (pts.length < 2) continue
    // Anchor-pair formulation: perpendicular distance from line through pts[0],pts[1]
    // for all other points. O(n) terms, no collapse degeneracy.
    // For the anchor pair itself: use a separation term to keep them apart.
    const [p0, p1] = pts
    // Soft separation between the two anchors (prevent them collapsing)
    const d2 = dist2(x, p0, p1)
    if (d2 < 1.0) {
      const penalty = w * (d2 - 1.0) ** 2
      e += penalty
      if (d2 > 1e-10) {
        const k = 4 * w * (d2 - 1.0)
        g[p0*2]   += k*(x[p0*2]-x[p1*2]);   g[p0*2+1] += k*(x[p0*2+1]-x[p1*2+1])
        g[p1*2]   += k*(x[p1*2]-x[p0*2]);   g[p1*2+1] += k*(x[p1*2+1]-x[p0*2+1])
      }
    }
    // All other points: area of triangle with anchors = 0
    for (let i = 2; i < pts.length; i++) {
      e += w * triAreaSq(x, p0, p1, pts[i])
      triAreaSqGrad(x, g, p0, p1, pts[i], w)
    }
  }
  return e
}

// Equal lengths: within each class of segments, every length is pulled to the class's mean. (The
// derivative of the mean drops out, since the differences from it sum to zero.)
function equalLengths(x: Coords, g: Coords, classes: readonly (readonly (readonly [number, number])[])[], w = 1e3): number {
  let e = 0
  for (const ends of classes) {
    const lens = ends.map(([a, b]) => dist(x, a, b))
    const mean = lens.reduce((s, l) => s + l, 0) / lens.length
    ends.forEach(([a, b], i) => {
      const diff = lens[i] - mean
      e += w * diff * diff
      if (lens[i] < 1e-10) return
      const k = 2 * w * diff / lens[i]
      g[a*2]   += k*(x[a*2]-x[b*2]);   g[a*2+1] += k*(x[a*2+1]-x[b*2+1])
      g[b*2]   += k*(x[b*2]-x[a*2]);   g[b*2+1] += k*(x[b*2+1]-x[a*2+1])
    })
  }
  return e
}

// Order on a line: b between a and c. Collinear (the area term), and in order: (b - a)·(c - b) >= 0,
// which holds exactly when b is on the segment (or at an end). A point on the wrong side is pushed
// across at a rate that does not fade with distance. (A penalty on b's position t along a-c, as
// before, fades as c moves away, so it sent an end off to infinity on the wrong side instead: four
// right angles drew their supplements' points beyond the wrong vertex, where the angles they were to
// copy are the same angle, and so trivially equal.)
function between(x: Coords, g: Coords, triples: readonly (readonly [number, number, number])[], w = 1e4): number {
  let e = 0
  for (const [ai, bi, ci2] of triples) {
    e += w * triAreaSq(x, ai, bi, ci2)
    triAreaSqGrad(x, g, ai, bi, ci2, w)
    const ux = x[bi*2] - x[ai*2], uy = x[bi*2+1] - x[ai*2+1]     // b - a
    const vx = x[ci2*2] - x[bi*2], vy = x[ci2*2+1] - x[bi*2+1]   // c - b
    const dot = ux * vx + uy * vy
    if (dot >= 0) continue
    e += w * dot * dot
    const k = 2 * w * dot
    // d(dot)/da = -(c - b), d(dot)/db = (c - b) - (b - a), d(dot)/dc = b - a
    g[ai*2]   += k * -vx;        g[ai*2+1]  += k * -vy
    g[bi*2]   += k * (vx - ux);  g[bi*2+1]  += k * (vy - uy)
    g[ci2*2]  += k * ux;         g[ci2*2+1] += k * uy
  }
  return e
}

// Points that must differ: held at least minSep apart (on the gauge's scale, where the first two points
// are 1 apart). Without it an auxiliary point could sit on the vertex it extends from, where the
// angle it makes is no angle and any condition on it holds.
function apart(x: Coords, g: Coords, pairs: readonly (readonly [number, number])[], minSep: number, w = 1e3): number {
  let e = 0
  for (const [i, j] of pairs) {
    const d = Math.sqrt(dist2(x, i, j))
    if (d >= minSep) continue
    // On the distance, not its square, so the push does not fade as the points close in.
    const short = minSep - d
    e += w * short * short
    if (d < 1e-9) continue
    const k = -2 * w * short / d
    g[i*2]   += k * (x[i*2] - x[j*2]);     g[i*2+1] += k * (x[i*2+1] - x[j*2+1])
    g[j*2]   += k * (x[j*2] - x[i*2]);     g[j*2+1] += k * (x[j*2+1] - x[i*2+1])
  }
  return e
}

function separation(x: Coords, g: Coords, tied: ReadonlySet<string>, minSep: number, w = 1.0): number {
  // Only penalise pairs that share NO geometric constraint.
  // Points on the same line/circle are allowed to be close.
  const n = x.length / 2; let e = 0
  const minSep2 = minSep * minSep
  for (let i = 0; i < n; i++)
    for (let j = i+1; j < n; j++) {
      if (tied.has(`${i},${j}`)) continue  // skip geometrically linked pairs
      const d2 = dist2(x, i, j)
      if (d2 > minSep2) continue
      const denom = d2 + 1e-6
      e += w / denom
      const k = -2*w / (denom*denom)
      g[i*2]   += k*(x[i*2]-x[j*2]);   g[i*2+1] += k*(x[i*2+1]-x[j*2+1])
      g[j*2]   += k*(x[j*2]-x[i*2]);   g[j*2+1] += k*(x[j*2+1]-x[i*2+1])
    }
  return e
}

function pin(x: Coords, g: Coords, at: readonly (readonly [number, Point])[], w = 1e4): number {
  let e = 0
  for (const [i, [px, py]] of at) {
    const dx = x[i * 2] - px, dy = x[i * 2 + 1] - py
    e += w * (dx * dx + dy * dy)
    g[i * 2] += 2 * w * dx; g[i * 2 + 1] += 2 * w * dy
  }
  return e
}

/** Positions moved by the rotation, scaling and translation that put p0 at (0,0) and p1 at (1,0). */
function toGauge(coords: Map<string, Point>, p0: string, p1: string): Map<string, Point> {
  const z0 = coords.get(p0), z1 = coords.get(p1)
  if (!z0 || !z1) return coords
  const [dx, dy] = [z1[0] - z0[0], z1[1] - z0[1]]
  const n = dx * dx + dy * dy
  if (n < 1e-18) return coords
  // (z - z0) / (z1 - z0), as complex numbers.
  return new Map([...coords].map(([p, [x, y]]) => {
    const [u, v] = [x - z0[0], y - z0[1]]
    return [p, [(u * dx + v * dy) / n, (v * dx - u * dy) / n]]
  }))
}

export const energies: Energies = { gauge, toGauge, pin, collinear, equalLengths, between, apart, separation }
