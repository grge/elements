/**
 * The projective plane: points and lines, every two lines meeting once (decision register, question 35).
 * It has no lengths, angles or areas, no parallels (two lines always meet), and no order: a line closes
 * up, so three points on it have no one between the others, and only separation, two pairs of four, is
 * left. It measures incidence, cross-ratios and conics.
 *
 * Its points and lines are the elliptic plane's, read with one word fewer (no quarter turn), so it is
 * planned as that plane is, on the disk whose opposite rim points are one: every point has a place there,
 * those at infinity on the rim. The flat picture is the same disk seen from the ball's middle (space.ts,
 * `flat`), which straightens every line and sends the rim to infinity.
 */

import type { Measures, Plane, Tools } from '../plane'
import { domain, energies, measures as elliptic } from '../elliptic'
import { withCrossRatios } from '../conics'
import { tools as ballTools } from '../sphere/tools'
import { pens } from '../sphere/pens'
import { flat } from '../sphere/space'
import { identity } from '../mobius'

const measures: Measures = { size: 1, distance: elliptic.distance, offLine: elliptic.offLine, projective: elliptic.projective, placed: elliptic.placed }

const tools: Tools = { gives: new Set(['line']), curvesOf: ballTools.curvesOf }

export const projective: Plane = {
  id: 'projective', measures, domain, energies, ...withCrossRatios({ measures, tools, pens }),
  models: [
    { id: 'disk', label: 'a disk whose opposite rim points are one', map: identity },
    { id: 'flat', label: 'flat, its line at infinity left out', map: identity, straight: flat },
  ],
}
