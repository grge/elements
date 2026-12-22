/**
 * The verdict shown beside a `?` line: the proof search's result, weighed against numeric evidence
 * (evidence.ts). Not derived and failing in a sampled figure is false; not derived and holding in
 * every sample is probably true, or true, where every figure was tried (a finite plane); derived yet failing in a sample is an alarm (a false axiom or a bug).
 * Derived, with hypotheses neither witnessed by a figure nor searched to the end, is not a ✓.
 *
 * It weighs a proof against figures, so it sits above both the logic (logic/) and the figures (figure/); the
 * page shows it as a mark (marks.ts).
 */

import type { CheckResponse, StepResult, WrittenCheck } from '../logic/checker'
import { displayName } from '../logic/names'
import { say } from '../text'
import type { Point } from '../planes/plane'
import type { Evidence } from './evidence'

/**
 * verified ✓ proven; vacuous ⊥ the hypotheses contradict each other; false ✗ a sampled figure refutes
 * it; unproven ? not proven (the reason says why, and whether it held in every sampled figure); alarm !
 * proven, yet a sampled figure refutes it; unknown … being checked.
 */
export type VerdictType = 'verified' | 'vacuous' | 'false' | 'unproven' | 'alarm' | 'unknown'

export interface Verdict {
  type: VerdictType
  message: string
  /** For a ✓, that it is true on every figure there is, not that it was derived. */
  every?: boolean
  /** For a `?`, the figures it held on; none if it has no figure. */
  samples?: number
  /** For a ✗ a figure shows: what fails, and the figure it fails on. */
  failing?: string
  coords?: Map<string, Point>
  /** The line is not one to judge as it is written (it names a point nothing introduces): its message says what is wrong. */
  wrong?: boolean
}

/** The verdict on a lemma, from its proof search and (if there is any) its numeric evidence. */
export function verdict(check: CheckResponse, evidence: Evidence | null): Verdict {
  const ev = evidence
  const against = ev?.kind === 'fails' ? { failing: ev.failing, coords: ev.coords } : {}
  const unproven = check.result === 'out-of-budget' ? say('mark.out-of-budget') : say('mark.not-derived')
  switch (check.result) {
    case 'vacuous':
      return { type: 'vacuous', message: check.message ? say('mark.vacuous-why', { why: check.message }) : say('mark.vacuous') }
    case 'invalid-query':
      return { type: 'false', wrong: true, message: check.message ?? say('mark.not-a-question') }
    case 'unshown':
      return { type: 'unproven', message: say('mark.unshown') }
    case 'verified':
      return ev?.kind === 'fails'
        ? { type: 'alarm', message: say('mark.alarm', { fact: ev.failing }), ...against }
        : { type: 'verified', message: check.apart ? say('mark.follows-apart') : say('mark.follows') }
    default:
      if (ev?.kind === 'fails') return { type: 'false', message: say('mark.false', { fact: ev.failing }), ...against }
      if (ev?.kind === 'holds' && ev.every) return { type: 'verified', every: true, message: say('mark.every') }
      if (ev?.kind === 'holds') return { type: 'unproven', message: say('mark.but-holds', { unproven, samples: ev.samples }), samples: ev.samples }
      return { type: 'unproven', message: ev?.kind === 'none' ? say('mark.no-figures', { unproven, why: ev.why }) : unproven }
  }
}


/** A step of a written proof, as its line's mark shows it. */
export interface StepVerdict extends Verdict { line: number }

function stepVerdict(s: StepResult): StepVerdict {
  const points = (s.newPoints ?? []).map(displayName).join(', ')
  switch (s.result) {
    case 'follows':
      return { line: s.line, type: 'verified', message: s.apart ? say('proof.follows-apart') : say('proof.follows') }
    case 'not-shown':
      return { line: s.line, type: 'unproven', message: say('proof.not-shown') }
    case 'refused':
      return { line: s.line, type: 'false', wrong: true, message: s.construction?.why ? say('proof.cannot-construct', { points, why: s.construction.why }) : say('proof.cannot-construct-figure', { points }) }
    case 'constructed': {
      const c = s.construction!
      if (c.is) return { line: s.line, type: 'verified', message: say('proof.is', { points, point: displayName(c.is.named) }) }
      const how = c.determined ? say('proof.determined') : say('proof.chosen')
      const exists = c.existence === 'unconditional' ? say('proof.always-exists') : say('proof.sampled-exists')
      return { line: s.line, type: 'verified', message: c.apart
        ? say('proof.constructs', { points, how, exists })
        : say('proof.constructs-not-apart', { points, how, exists, why: c.why ?? say('proof.some-figure') }) }
    }
  }
}

/**
 * A lemma with a written proof: each step's verdict, and the lemma's, from its head and its steps. A
 * step not shown, or a construction refused, leaves the lemma unproven, even if its head follows
 * from the steps; a construction that exists only as the figures witness it hedges the ✓.
 */
export function writtenVerdicts(check: WrittenCheck, evidence: Evidence | null): { head: Verdict; steps: StepVerdict[] } {
  const steps = check.steps.map(stepVerdict)
  const head = verdict(check.head, evidence)
  const gap = check.steps.find(s => s.result === 'not-shown' || s.result === 'refused')
  if (gap && !head.every && (head.type === 'verified' || head.type === 'unproven')) {
    const line = gap.line, construction = gap.result === 'refused'
    const message = head.type === 'verified'
      ? construction ? say('proof.gap-construction', { line }) : say('proof.gap-step', { line })
      : construction ? say('proof.unshown-construction', { line }) : say('proof.unshown-step', { line })
    return { steps, head: { type: 'unproven', message } }
  }
  const witnessed = check.steps.find(s => s.result === 'constructed' && s.construction?.existence === 'witnessed')
  if (head.type === 'verified' && witnessed) {
    return { steps, head: { ...head, message: say('mark.follows-given', { follows: head.message, line: witnessed.line }) } }
  }
  return { steps, head }
}
