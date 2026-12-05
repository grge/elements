/**
 * The planes elements knows, and the one a figure is planned in until the reader can choose (roadmap,
 * phase 2: a plain plane switch).
 */

import { euclidean } from './euclidean'
import { hyperbolic } from './hyperbolic'
import type { Plane } from './plane'

export const PLANES: Record<string, Plane> = { euclidean, hyperbolic }

export const DEFAULT_PLANE: Plane = euclidean
