/**
 * Drawability (decision register, question 38): which of the book's lemmas the app can draw a figure of,
 * in the first plane whose theory holds their module. A module ships once some plane reads its words;
 * what cannot be drawn yet is listed, a checklist for the planner (question 50, step 4), not a bar.
 *
 * The record (library/drawability.json, written by scripts/standing.ts --write) lists only the lemmas
 * that cannot be drawn: in their first plane, with no figure of the hypotheses found; or with no plane
 * in the app whose theory holds the module (the finite planes, the sphere). The tests hold it to the
 * library both ways, so a lemma that becomes drawable shows as a diff.
 */
import type { KnowledgeBase } from '../logic/inference'
import type { Lemma } from '../language/parser'
import type { Plane } from '../planes/plane'
import { PLANES } from '../planes'
import { numericEvidence, uniquenessMerged, type Evidence } from './evidence'
import { theoryOf } from './theory'
import drawability from '../library/drawability.json'

/** By lemma (theory.ts, `lemmaKey`): why it cannot be drawn. */
export const DRAWABILITY: Readonly<Record<string, string>> = drawability

/** The first plane, in the app's order, whose theory holds the module; undefined if none. */
export function firstPlane(module: string, kb: KnowledgeBase): Plane | undefined {
  return Object.values(PLANES).find(p => theoryOf(p.id, kb)?.includes(module))
}

/** Why a lemma cannot be drawn in its module's first plane, or null if it can; with the evidence found. */
export function undrawable(lemma: Lemma, kb: KnowledgeBase, plane: Plane | undefined): { why: string | null; evidence?: Evidence } {
  if (!plane) return { why: 'no plane in the app holds its module' }
  let evidence: Evidence | undefined
  // A claim that two points are one is drawn with them one (question 51).
  const drawn = uniquenessMerged(lemma) ?? { ...lemma, steps: undefined }
  try { evidence = numericEvidence(drawn, kb, undefined, plane) } catch { evidence = undefined }
  return { why: evidence?.witness ? null : `no figure of the hypotheses in the ${plane.id} plane`, evidence }
}
