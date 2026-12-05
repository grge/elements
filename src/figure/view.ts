/**
 * Mapping between world coordinates (the figure) and screen coordinates (the SVG).
 */

import type { WitnessModel } from './solver'
import { circleAt, type Figure } from './figure'
import type { Plane } from '../planes/plane'
import { DEFAULT_PLANE } from '../planes'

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
): RenderTransform | null {
  // Fit what is drawn: points only the planner's route uses are not (scene.ts).
  const drawn = figure ? new Set([...figure.points, ...figure.marks.flatMap(m => m.members.flatMap(x => x.points))]) : null
  const coords = drawn ? new Map([...witness.coords].filter(([p]) => drawn.has(p))) : witness.coords
  if (!coords.size) return null

  // A plane with a rim (the disk) is shown whole: its rim is fitted as the points are.
  const rim = plane.domain.rim
  const ends = rim === undefined ? [] : [[-rim, -rim], [rim, rim]]
  const px = [...[...coords.values()].map(([x]) => x), ...ends.map(([x]) => x)]
  const py = [...[...coords.values()].map(([, y]) => y), ...ends.map(([, y]) => y)]
  const ax = [...px], ay = [...py]
  for (const circle of figure?.circles ?? []) {
    const at = circleAt(circle, witness.coords, plane)
    if (!at) continue
    ax.push(at.c[0] - at.r, at.c[0] + at.r)
    ay.push(at.c[1] - at.r, at.c[1] + at.r)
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
