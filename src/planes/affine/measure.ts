/**
 * The affine plane's measures (planes/plane.ts, `Measures`): the Euclidean plane's picture with no
 * lengths and no angles. Its motions are slides and half turns, and what they keep is what it
 * measures: lines, order, directions (parallels), areas, ratios along one direction, cross-ratios.
 * Distances are the picture's, used only to tell points apart.
 */

import type { Measures, Point } from '../plane'
import { measures as euclid } from '../euclidean/measure'

const slide = (a: Point, b: Point): Point => [b[0] - a[0], b[1] - a[1]]

export const measures: Measures = {
  distance: euclid.distance,
  offLine: euclid.offLine,
  along: euclid.along,
  area: euclid.area,
  crossing: euclid.crossing,
  projective: euclid.projective,
  placed: euclid.placed,
  slide,
}
