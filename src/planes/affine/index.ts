/**
 * The affine plane: the Euclidean plane with no lengths and no angles (decision register, question 35:
 * a Euclidean figure read with fewer words). Its ruler draws lines and parallels and applies an area
 * to a line; it has no compass. The picture is the Euclidean plane's.
 */

import type { Plane, Tools } from '../plane'
import { measures } from './measure'
import { energies } from './energy'
import { tools as euclid } from '../euclidean/tools'
import { domain } from '../euclidean'
import { pens } from '../euclidean/pens'
import { identity } from '../mobius'

const tools: Tools = { gives: new Set(['line', 'parallel', 'area']), curvesOf: euclid.curvesOf }

export const affine: Plane = { id: 'affine', measures, tools, domain, energies, pens, models: [{ id: 'affine', label: 'the plane', map: identity }] }
