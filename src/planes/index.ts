/**
 * The planes elements knows, and the one a figure is planned in until the reader can choose (roadmap,
 * phase 2: a plain plane switch).
 */

import { euclidean } from './euclidean'
import type { Plane } from './plane'

export const PLANES: Record<string, Plane> = { euclidean }

export const DEFAULT_PLANE: Plane = euclidean
