/**
 * The projective plane: points and lines, every two lines meeting once (decision register, question
 * 35: a Euclidean figure read with fewer words). It has no lengths, angles or areas, no parallels (two
 * lines always meet), and no order: a line closes up, so three points on it have no one between the
 * others, and only separation, two pairs of four, is left. It measures incidence, cross-ratios and
 * conics. It is drawn as the Euclidean plane, a picture that leaves out one line, the line at
 * infinity; its ruler draws lines only.
 */

import type { Measures, Plane, Tools } from '../plane'
import { measures as euclid } from '../euclidean/measure'
import { tools as euclidTools } from '../euclidean/tools'
import { energies } from '../euclidean/energy'
import { domain } from '../euclidean'
import { pens } from '../euclidean/pens'
import { identity } from '../mobius'

const measures: Measures = { distance: euclid.distance, offLine: euclid.offLine, projective: euclid.projective }

const tools: Tools = { gives: new Set(['line']), curvesOf: euclidTools.curvesOf }

export const projective: Plane = { id: 'projective', measures, tools, domain, energies, pens, models: [{ id: 'chart', label: 'the plane, its line at infinity left out', map: identity }] }
