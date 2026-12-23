/**
 * The globe: a ball seen from outside, in perspective, which can be turned. The sphere is planned on the
 * canvas by stereographic projection (planes/sphere/space.ts); here a place of that canvas goes back up to
 * the ball, turns with it, and is seen from an eye `EYE` radii from its middle. A circle of the ball is
 * seen as an ellipse, so everything is drawn as paths through sampled places, each in two parts: what
 * faces the eye, and what is seen through the ball, on its far side.
 *
 * Seen, x runs right, y down and z away from the eye, so a ball not turned shows the canvas's centre.
 */

import { add, cross, dot, down, len, middle, sub, times, unit, up, type V } from '../planes/sphere/space'
import type { Point } from '../planes/plane'
import { pointAt, type Circline } from '../planes/substrate'
import type { RenderTransform } from './view'

/** How the ball is turned: a rotation, as the three places of the ball seen right, down and away. */
export type Turn = readonly [V, V, V]

/** The eye's distance from the middle, in radii. */
const EYE = 4
/** What faces the eye is nearer it than the edge: −z over 1/EYE. */
const EDGE = 1 / EYE
/** The seen radius of a ball of radius 1 is 1/√(EYE² − 1), so this makes it 1. */
const LENS = Math.sqrt(EYE * EYE - 1)
/** How near the canvas's own far place a point may be dragged: it has no place there. */
const TOP = 0.9995
/** The angle between places sampled along a curve. */
const STEP = Math.PI / 60

/** A curve as seen: SVG path data for what faces the eye and what is behind, with their lengths in pixels. */
export interface Seen { near: string; far: string; nearLength: number; farLength: number }

/** The ball with a turn, its middle and its seen radius on screen. */
export interface Ball {
  see(v: V): { at: Point; far: boolean }
  /** How many radians a length in pixels is, on the part facing the eye. */
  angle(pixels: number): number
  /** The curve through places of the ball, near enough together. */
  path(places: readonly V[]): Seen
  /** The inside of a triangle. */
  inside(a: V, b: V, c: V): { near: string; far: string }
}

const apply = (t: Turn, v: V): V => [dot(t[0], v), dot(t[1], v), dot(t[2], v)]
const back = (t: Turn, v: V): V => add(add(times(t[0], v[0]), times(t[1], v[1])), times(t[2], v[2]))

export function ball(turn: Turn, t: RenderTransform): Ball {
  const eyeward = times(turn[2], -1)
  const height = (v: V) => dot(eyeward, v) - EDGE
  const project = (v: V): Point => {
    const [x, y, z] = apply(turn, v), k = t.scale * LENS / (EYE + z)
    return [t.offsetX + k * x, t.offsetY + k * y]
  }
  /** Where the way from p to q crosses the edge. */
  const crossing = (p: V, q: V): V => { const [a, b] = [height(p), height(q)]; return unit(add(p, times(sub(q, p), a / (a - b)))) }
  const text = (ps: readonly Point[]) => ps.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(2)} ${y.toFixed(2)}`).join(' ')
  const length = (ps: readonly Point[]) => ps.reduce((s, p, i) => i ? s + Math.hypot(p[0] - ps[i - 1][0], p[1] - ps[i - 1][1]) : 0, 0)
  return {
    see: v => ({ at: project(v), far: height(v) < 0 }),
    angle: pixels => pixels * (EYE - 1) / (t.scale * LENS),
    path(places) {
      const runs = { near: [] as Point[][], far: [] as Point[][] }
      let side: 'near' | 'far' | null = null, run: Point[] = []
      places.forEach((v, i) => {
        const now = height(v) < 0 ? 'far' : 'near'
        if (now !== side) {
          const edge = side ? project(crossing(places[i - 1], v)) : null
          if (edge) run.push(edge)
          runs[now].push(run = edge ? [edge] : [])
          side = now
        }
        run.push(project(v))
      })
      return {
        near: runs.near.map(text).join(' '), far: runs.far.map(text).join(' '),
        nearLength: runs.near.reduce((s, r) => s + length(r), 0), farLength: runs.far.reduce((s, r) => s + length(r), 0),
      }
    },
    inside(a, b, c) {
      const round = [...way(a, b), ...way(b, c).slice(1), ...way(c, a).slice(1, -1)]
      const sides = [cross(a, b), cross(b, c), cross(c, a)], hand = Math.sign(dot(a, cross(b, c)))
      const holds = (v: V) => sides.every(n => hand * dot(n, v) >= -1e-9)
      /** The part of the outline on one side of the edge, closed along the edge where it was cut. */
      const part = (keep: 1 | -1): string => {
        const out: V[] = []
        let left: V | null = null, entered: V | null = null
        round.forEach((p, i) => {
          const q = round[(i + 1) % round.length], [inP, inQ] = [keep * height(p) >= 0, keep * height(q) >= 0]
          if (inP) out.push(p)
          if (inP === inQ) return
          const x = crossing(p, q)
          if (inP) { left = x; out.push(x) }
          else { if (left) out.push(...edgeFrom(left, x)); else entered = x; out.push(x) }
        })
        if (left && entered) out.push(...edgeFrom(left, entered))
        if (!out.length) return holds(times(eyeward, keep)) ? edgeWhole() : ''
        return `${text(out.map(project))} Z`
      }
      /** Along the edge from p to q, the way that lies in the triangle. */
      const edgeFrom = (p: V, q: V): V[] => {
        const u = unit(sub(p, times(eyeward, dot(p, eyeward)))), w = cross(eyeward, u)
        const turnTo = Math.atan2(dot(q, w), dot(q, u)), r = Math.sqrt(1 - EDGE * EDGE)
        const at = (k: number): V => add(times(eyeward, EDGE), times(add(times(u, Math.cos(k)), times(w, Math.sin(k))), r))
        const sweep = holds(at(turnTo / 2)) ? turnTo : turnTo - Math.sign(turnTo) * 2 * Math.PI
        const n = Math.ceil(Math.abs(sweep) / STEP)
        return Array.from({ length: Math.max(0, n - 1) }, (_, i) => at(sweep * (i + 1) / n))
      }
      const edgeWhole = () => `M ${t.offsetX - t.scale} ${t.offsetY} a ${t.scale} ${t.scale} 0 1 0 ${2 * t.scale} 0 a ${t.scale} ${t.scale} 0 1 0 ${-2 * t.scale} 0 Z`
      return { near: part(1), far: part(-1) }
    },
  }
}

// ── places along curves of the ball ──

/** The short way from a to b, ends included. */
export function way(a: V, b: V): V[] {
  const u = heading(a, b), θ = apart(a, b), n = Math.max(1, Math.ceil(θ / STEP))
  return Array.from({ length: n + 1 }, (_, i) => i === n ? b : from(a, u, θ * i / n))
}
export const apart = (a: V, b: V) => Math.atan2(len(cross(a, b)), dot(a, b))
/** The direction at a, touching the ball, that sets out for b. */
export const heading = (a: V, b: V): V => unit(sub(b, times(a, dot(a, b))))
/** The place an angle θ from a, setting out in direction u. */
export const from = (a: V, u: V, θ: number): V => add(times(a, Math.cos(θ)), times(u, Math.sin(θ)))

/** A circle of the canvas, straight ones too, all the way round the ball, ending where it starts. */
export function round(curve: Circline): V[] {
  const [a, b, c] = (curve.kind === 'circle' ? [0, 2, 4] : [-1, 0, 1]).map(u => up(pointAt(curve, u)))
  const n = unit(cross(sub(b, a), sub(c, a))), centre = times(n, dot(n, a)), u = sub(a, centre), w = cross(n, u)
  const steps = Math.ceil(2 * Math.PI / STEP)
  return Array.from({ length: steps + 1 }, (_, i) => {
    const θ = 2 * Math.PI * i / steps
    return add(centre, add(times(u, Math.cos(θ)), times(w, Math.sin(θ))))
  })
}

// ── turning ──

/** The turn that shows these places best: the farthest of them from the front as near it as can be. */
export function facing(points: Iterable<Point>): Turn {
  const front = middle([...points].map(up))
  const away = times(front, -1), side: V = Math.abs(front[1]) < 0.95 ? [0, 1, 0] : [0, 0, front[1] > 0 ? 1 : -1]
  const right = unit(cross(side, away))
  return [right, cross(away, right), away]
}

/** The ball turned as a drag by (dx, dy) pixels turns it: what is in front follows the pointer. */
export function turned(turn: Turn, dx: number, dy: number, t: RenderTransform): Turn {
  const d = Math.hypot(dx, dy)
  if (d < 1e-9) return turn
  const θ = d * (EYE - 1) / (t.scale * LENS), [ux, uy] = [dx / d, dy / d], [c, s] = [Math.cos(θ), Math.sin(θ)]
  // The front, −z, goes towards (ux, uy): the plane of that way and z turns, what is across it stays.
  const along = add(times(turn[0], ux), times(turn[1], uy)), across = add(times(turn[0], -uy), times(turn[1], ux))
  const a = unit(add(times(along, c), times(turn[2], -s))), w = unit(cross(across, a))
  const z = dot(w, turn[2]) >= 0 ? w : times(w, -1)
  return [unit(add(times(a, ux), times(across, -uy))), unit(add(times(a, uy), times(across, ux))), z]
}

/** The place of the canvas seen at a place on screen, on the near side or the far; off the ball, at its edge. */
export function placeAt(x: number, y: number, turn: Turn, t: RenderTransform, far: boolean): Point {
  let [sx, sy] = [(x - t.offsetX) / t.scale, (y - t.offsetY) / t.scale]
  const out = Math.hypot(sx, sy)
  if (out > 0.9999) { sx *= 0.9999 / out; sy *= 0.9999 / out }
  // The line of sight, (kx, ky, 1)·s from the eye at z = −EYE, meets the ball twice.
  const [kx, ky] = [sx / LENS, sy / LENS], q = kx * kx + ky * ky + 1
  const s = (EYE + (far ? 1 : -1) * Math.sqrt(Math.max(0, EYE * EYE - q * (EYE * EYE - 1)))) / q
  let v = unit(back(turn, [kx * s, ky * s, s - EYE]))
  if (v[2] > TOP) { const r = Math.sqrt(1 - TOP * TOP), h = Math.hypot(v[0], v[1]) || 1; v = [(v[0] || r) / h * r, v[1] / h * r, TOP] }
  return down(v)
}
