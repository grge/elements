/**
 * Mapping between world coordinates (the figure) and screen coordinates (the SVG).
 */

import type { WitnessModel } from './solver'
import { circleAt, type Figure } from './figure'
import type { Model, Plane, Point } from '../planes/plane'
import { atInfinity, pointAt } from '../planes/substrate'
import { apply, image, isIdentity } from '../planes/mobius'
import { DEFAULT_PLANE } from '../planes'

/** The model a plane is first shown in: its planning model, unless it says another. */
export const firstModel = (plane: Plane): Model => plane.models.find(m => m.first) ?? plane.models[0]

/** How far a label's centre sits from its point, in pixels. */
export const LABEL_OFFSET = 22

export interface RenderTransform {
  minX: number
  minY: number
  scale: number
  offsetX: number
  offsetY: number
}

/**
 * Fit a figure into a viewport. Its points must lie in the region right of `insetLeft` (where text
 * may cover the left of the page) and above `insetBottom` (where a notice may cover its foot); its
 * whole circles must lie within the viewport, so geometry may extend behind the text while the points
 * stay clear of it. The largest scale satisfying both wins.
 */
export function computeRenderTransform(
  witness: WitnessModel,
  width = 400,
  height = 400,
  padding = 40,
  figure?: Figure | null,
  insetLeft = 0,
  insetBottom = 0,
  plane: Plane = DEFAULT_PLANE,
  /** The model the plane is shown in: the figure is fitted as it shows it. */
  model: Model = plane.models[0],
): RenderTransform | null {
  // Fit what is drawn: points only the planner's route uses are not (scene.ts).
  const drawn = figure ? new Set([...figure.points, ...figure.marks.flatMap(m => m.members.flatMap(x => x.points))]) : null
  const { straight } = model, mapped = !isIdentity(model.map)
  const M = (p: Point): Point => straight ? straight.to(p) : mapped ? apply(model.map, p) : p
  const coords = new Map([...witness.coords].filter(([p, c]) => (!drawn || drawn.has(p)) && !(plane.domain.infinity && atInfinity(c) && !model.globe)).map(([p, c]) => [p, M(c)] as [string, Point]))
  if (!coords.size) return null

  // A finite plane is shown whole, clear of the text, whatever is on it.
  if (plane.finite) {
    const all = [...plane.finite.places.flat(), ...plane.finite.strands.flat(2), ...(plane.finite.frame ? [[-1, -1], [1, 1]] : [])]
    const [xs, ys] = [0, 1].map(i => all.map(p => p[i])), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const left = Math.min(insetLeft, width * 0.6) + padding, foot = Math.min(insetBottom, height * 0.4)
    const scale = Math.max(20, Math.min((width - padding - left) / (x1 - x0), (height - foot - 2 * padding) / (y1 - y0)))
    return { minX: 0, minY: 0, scale, offsetX: (left + width - padding) / 2 - scale * (x0 + x1) / 2, offsetY: (height - foot) / 2 - scale * (y0 + y1) / 2 }
  }

  // A globe is shown whole, clear of the text, whatever is on it: its middle, and its radius as the scale.
  if (model.globe) {
    const left = Math.min(insetLeft, width * 0.6) + padding, foot = Math.min(insetBottom, height * 0.4)
    const scale = Math.max(20, Math.min(width - padding - left, height - foot - 2 * padding) / 2)
    return { minX: 0, minY: 0, scale, offsetX: (left + width - padding) / 2, offsetY: (height - foot) / 2 }
  }

  // A plane with a rim is shown whole where its model makes the rim a circle (the disk): the rim is
  // fitted as the points are. Where the model makes it a line (the half-plane), the points' feet on it
  // are, so the edge is in sight. Where it is at infinity, so may points be, and they are left off the page.
  const rim = plane.domain.rim
  const rimAt = straight && rim !== undefined ? Math.hypot(...M([rim, 0])) : 0, boundless = !(rimAt < 1e6)
  if (boundless) {
    const out = [...coords].map(([p, c]) => [p, Math.hypot(...c)] as const).sort((a, b) => a[1] - b[1]), most = 6 * Math.max(0.5, out[Math.floor((out.length - 1) / 2)][1])
    for (const [p, r] of out) if (r > most) coords.delete(p)
  }
  const shownRim = rim === undefined || boundless ? null : straight ? { kind: 'circle' as const, c: [0, 0] as Point, r: rimAt } : mapped ? image(model.map, { kind: 'circle', c: [0, 0], r: rim }) : { kind: 'circle' as const, c: [0, 0] as Point, r: rim }
  const ends: number[][] = !shownRim ? []
    : shownRim.kind === 'circle' ? [[shownRim.c[0] - shownRim.r, shownRim.c[1] - shownRim.r], [shownRim.c[0] + shownRim.r, shownRim.c[1] + shownRim.r]]
    : [...coords.values()].map(q => { const [p, d] = [shownRim.p, shownRim.d], k = ((q[0] - p[0]) * d[0] + (q[1] - p[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]); return [p[0] + k * d[0], p[1] + k * d[1]] })
  const px = [...[...coords.values()].map(([x]) => x), ...ends.map(([x]) => x)]
  const py = [...[...coords.values()].map(([, y]) => y), ...ends.map(([, y]) => y)]
  const ax = [...px], ay = [...py]
  // Where circles can be straight, one nearly so may run off the page as a straight one does.
  const most = plane.domain.infinity ? 1.5 * Math.hypot(Math.max(...px) - Math.min(...px), Math.max(...py) - Math.min(...py)) : Infinity
  for (const circle of figure?.circles ?? []) {
    const planned = circleAt(circle, witness.coords, plane)
    // A straight one, through infinity, crosses the page wherever it is.
    if (planned?.kind === 'line') continue
    if (straight) {
      // Not a circle as shown: its places are fitted.
      for (let k = 0; planned && k < 24; k++) {
        const p = pointAt(planned, k * Math.PI / 12)
        if (rim !== undefined && Math.hypot(...p) >= rim) continue
        const [x, y] = M(p); ax.push(x); ay.push(y)
      }
      continue
    }
    const found = planned && (mapped ? image(model.map, { kind: 'circle', c: planned.c, r: planned.r }) : planned)
    const at = found?.kind === 'circle' ? found : null
    if (!at || at.r > most) continue
    ax.push(at.c[0] - at.r, at.c[0] + at.r)
    ay.push(at.c[1] - at.r, at.c[1] + at.r)
  }
  for (const conic of figure?.conics ?? []) {
    // A conic that closes up on the page is fitted as a circle is.
    const at = conic.points.map(p => witness.coords.get(p)).filter((p): p is Point => !!p)
    for (const path of plane.pens.conic?.(at) ?? []) {
      const ps = Array.from({ length: 60 }, (_, k) => M(pointAt(path, k * Math.PI / 30))).filter(p => Number.isFinite(p[0] + p[1]))
      if (!ps.length) continue
      const [xs, ys] = [0, 1].map(i => ps.map(p => p[i])), size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))
      if (size <= 1.8 * Math.hypot(Math.max(...px) - Math.min(...px), Math.max(...py) - Math.min(...py))) { ax.push(...xs); ay.push(...ys) }
    }
  }
  const [pMinX, pMaxX] = [Math.min(...px), Math.max(...px)]
  const [pMinY, pMaxY] = [Math.min(...py), Math.max(...py)]
  const [aMinX, aMaxX] = [Math.min(...ax), Math.max(...ax)]
  const [aMinY, aMaxY] = [Math.min(...ay), Math.max(...ay)]

  const left = Math.min(insetLeft, width * 0.6) + padding  // where the points' region starts
  const right = width - padding
  const top = padding, bottom = height - padding - Math.min(insetBottom, height * 0.4)  // and ends below
  const scale = Math.min(
    Math.max(40, right - left) / Math.max(pMaxX - pMinX, 1e-3),
    Math.max(40, bottom - top) / Math.max(pMaxY - pMinY, 1e-3),
    Math.max(40, width - 2 * padding) / Math.max(aMaxX - aMinX, 1e-3),
    Math.max(40, height - 2 * padding) / Math.max(aMaxY - aMinY, 1e-3),
  )

  // Horizontal offset: centre the points in their region, as far as the circles allow.
  const lo = Math.max(left - pMinX * scale, padding - aMinX * scale)
  const hi = Math.min(right - pMaxX * scale, right - aMaxX * scale)
  const centred = (left + right) / 2 - ((pMinX + pMaxX) / 2) * scale
  const offsetX = lo <= hi ? Math.min(hi, Math.max(lo, centred)) : (lo + hi) / 2
  // Vertical offset: centre everything, as far as keeping the points above the inset allows.
  const yLo = Math.max(top - pMinY * scale, padding - aMinY * scale)
  const yHi = Math.min(bottom - pMaxY * scale, height - padding - aMaxY * scale)
  const middle = height / 2 - ((aMinY + aMaxY) / 2) * scale
  const offsetY = insetBottom > 0
    ? (yLo <= yHi ? Math.min(yHi, Math.max(yLo, middle)) : Math.min(middle, bottom - pMaxY * scale))
    : middle
  return { minX: 0, minY: 0, scale, offsetX, offsetY }
}

export function screenToWorld(x: number, y: number, t: RenderTransform): [number, number] {
  return [(x - t.offsetX) / t.scale + t.minX, (y - t.offsetY) / t.scale + t.minY]
}
