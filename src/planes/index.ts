/**
 * The planes elements knows, and the one a figure is planned in until the reader chooses
 * another (the bar at the foot, PlaneBar.vue).
 */

import { euclidean } from './euclidean'
import { hyperbolic } from './hyperbolic'
import { affine } from './affine'
import { projective } from './projective'
import { sphere } from './sphere'
import { elliptic } from './elliptic'
import { inversive } from './inversive'
import { finitePlanes } from './finite'
import type { Plane } from './plane'

export const PLANES: Record<string, Plane> = { euclidean, hyperbolic, affine, projective, sphere, elliptic, inversive, ...finitePlanes }

export const DEFAULT_PLANE: Plane = euclidean
