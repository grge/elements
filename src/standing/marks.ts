/**
 * The marks a page shows beside a statement, one for each plane it is read in: ✓ proved, or true on every figure of a finite plane; ? true on the
 * figures tried, or with none to try; ✗ failing on a figure; and … while it is being worked out. Choosing the statement says why in a word or two, and shows the figure
 * it fails on.
 *
 * A library statement's comes from its standing (standing.ts); a line of the reader's own from the
 * checker's verdict on it (verdict.ts).
 */
import type { Point } from '../planes/plane'
import { say } from '../text'
import type { Standing } from './standing'
import type { Verdict } from './verdict'

export interface Mark {
  sign: '✓' | '?' | '✗' | '…'
  why: string
  /** For a ✗: what fails, and the figure it fails on. */
  failing?: string
  coords?: Map<string, Point>
}

export const CHECKING: Mark = { sign: '…', why: say('mark.checking') }
const proved: Mark = { sign: '✓', why: say('mark.proved') }
const every: Mark = { sign: '✓', why: say('mark.every') }
const open = (samples = 0): Mark =>
  ({ sign: '?', why: !samples ? say('mark.none') : samples === 1 ? say('mark.figure') : say('mark.figures', { samples }) })
const fails = (at: { failing?: string; coords?: Map<string, Point> }): Mark => ({ sign: '✗', why: say('mark.fails'), failing: at.failing, coords: at.coords })

/** The mark of a library statement; null for one the plane does not read, which has none. */
export function markOf(s: Standing): Mark | null {
  switch (s.type) {
    case 'meaningless': return null
    case 'verified': return s.every ? every : proved
    case 'false': return fails(s)
    case 'unproven': return open(s.samples)
  }
}

/** The mark of a line of the reader's own. One that contradicts itself has no figure, so it is a `?`. */
export function markOfVerdict(v: Verdict): Mark {
  switch (v.type) {
    case 'unknown': return CHECKING
    case 'verified': return v.every ? every : proved
    case 'false': case 'alarm': return v.wrong ? open() : fails(v)
    case 'unproven': case 'vacuous': return open(v.samples)
  }
}
