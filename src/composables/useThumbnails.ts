/**
 * Thumbnails of words' and modules' figures for the contents.
 *
 * A thumbnail is the figure a page would draw at first: a word's page its head as the only fact, a
 * module's its first clause worth drawing (clauseFigure.ts), unfolded, planned and realised (realising
 * is seeded, so a thumbnail is stable). They are computed
 * in idle time, a few milliseconds at a time, and cached per knowledge base and plane, so editing a user
 * predicate (which makes a new knowledge base) refreshes them.
 */

import { shallowRef, triggerRef, watch } from 'vue'
import type { GroundPredicate, KnowledgeBase } from '../logic/inference'
import { extract, inPlane, type Extraction } from '../figure/extraction'
import { marksNow, mergedMarks } from './useClosure'
import { buildModel, plan, realise, type Point } from '../figure/planner'
import { DEFAULT_PLANE } from '../planes'
import type { Plane } from '../planes/plane'
import { lemmasIn, planeTheory } from '../standing/theory'
import { drawFigure, type Figure } from '../figure/figure'
import type { Lemma } from '../language/parser'
import { libraryLemmas, moduleItems, pageLemmas } from './useKB'
import { axiomClaim, clauseFacts } from './clauseFigure'
import { settings } from './useSettings'

export interface Thumbnail {
  figure: Figure
  coords: Map<string, Point>
  /** What it was drawn from (for merging its marks by the closure). */
  extraction: Extraction
  /** The plane it was drawn in. */
  plane: Plane
}

/** The figure of `name args`, or null if there is nothing to draw. */
export function computeThumbnail(kb: KnowledgeBase, name: string, args: readonly string[], lemmas: readonly Lemma[] = [], plane = DEFAULT_PLANE): Thumbnail | null {
  // Marked as its page is: by the relations in play there (its own `?` lines).
  return figureOf(kb, [{ name, args: [...args] }], lemmas, pageLemmas(name), plane)
}

/** The figure of the first clause of a module worth drawing, or null if it has none. */
export function computeModuleThumbnail(kb: KnowledgeBase, id: string, lemmas: readonly Lemma[] = [], plane = DEFAULT_PLANE): Thumbnail | null {
  for (const item of moduleItems(id)) {
    const facts = clauseFacts(item, kb)
    if (!facts) continue
    const claim = axiomClaim(item, kb), says = claim ?? (item.kind === 'lemma' ? item.lemma : null)
    const th = figureOf(kb, facts, claim ? [...lemmas, claim] : lemmas, says ? [says] : [], plane)
    if (th) return th
  }
  return null
}

/** Facts drawn as a page draws them: marked by `lemmas`, for the relations `statement` puts in play. */
function figureOf(kb: KnowledgeBase, given: readonly GroundPredicate[], lemmas: readonly Lemma[], statement: readonly Lemma[], plane: Plane): Thumbnail | null {
  const x = inPlane(extract(kb, given), plane)
  const figure = drawFigure(kb, x, lemmas, statement, settings.marksAside)
  if (!figure) return null
  const { drawing } = realise(plan(buildModel(x.constraints, given.flatMap(f => f.args)), { plane }))
  return drawing.coords.size ? { figure, coords: drawing.coords, extraction: x, plane } : null
}

type Known = Map<string, Thumbnail | null>
let cache = new WeakMap<KnowledgeBase, Map<Plane, Known>>()
/** What is known of a knowledge base's thumbnails in a plane, to look up and add to. */
function knownIn(kb: KnowledgeBase, plane: Plane): Known {
  let planes = cache.get(kb)
  if (!planes) cache.set(kb, planes = new Map())
  let known = planes.get(plane)
  if (!known) planes.set(plane, known = new Map())
  return known
}
// A thumbnail's marks follow the settings: drawn afresh when they change.
watch(() => settings.marksAside, () => { cache = new WeakMap() })
const SLICE_MS = 12

/** What a thumbnail is of: a word, or a module (whose `name` is `moduleKey`). */
export interface ThumbnailOf {
  name: string
  args?: readonly string[]
  module?: string
  /** The module a word is at home in. */
  home?: string
}
/** A plane, its theory, and the rules it is read with. */
export interface Reading { plane: Plane; theory: ReadonlySet<string> | null; kb: KnowledgeBase }
/** A module's thumbnail's name, which no word can have. */
export const moduleKey = (id: string) => `module:${id}`
export const ofModule = (id: string): ThumbnailOf => ({ name: moduleKey(id), module: id })

export function useThumbnails() {
  /** Computed so far: a thumbnail, null (nothing to draw), or absent (not yet computed). */
  const thumbnails = shallowRef(new Map<string, Thumbnail | null>())
  let queue: Array<{ kb: KnowledgeBase; plane: Plane; of: ThumbnailOf }> = []
  let scheduled = false

  const idle = (cb: () => void) => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
    if (w.requestIdleCallback) w.requestIdleCallback(cb, { timeout: 200 })
    else setTimeout(cb, 16)
  }

  function pump() {
    scheduled = false
    const start = performance.now()
    while (queue.length && performance.now() - start < SLICE_MS) {
      const { kb, plane, of } = queue.shift()!
      const name = of.name, known = knownIn(kb, plane)
      if (!known.has(name)) {
        try {
          // Only what is proved within the plane's theory marks a figure in it.
          const lemmas = lemmasIn(libraryLemmas, planeTheory(plane, kb))
          const raw = of.module ? computeModuleThumbnail(kb, of.module, lemmas, plane) : computeThumbnail(kb, name, of.args ?? [], lemmas, plane)
          // Marks as far as the closure is known: the rest are drawn when it answers.
          const now = raw && marksNow(kb, raw.extraction, raw.figure)
          const th = raw && now ? { ...raw, figure: now.figure } : null
          known.set(name, th)
          if (raw && th && !now!.settled) void mergedMarks(kb, raw.extraction, raw.figure, 'background').then(figure => {
            if (known.get(name) !== th) return
            const next = { ...th, figure }
            known.set(name, next)
            if (thumbnails.value.get(name) === th) { thumbnails.value.set(name, next); triggerRef(thumbnails) }
          }).catch(() => {})
        }
        catch { known.set(name, null) }
      }
      thumbnails.value.set(name, known.get(name)!)
    }
    triggerRef(thumbnails)
    if (queue.length) schedule()
  }

  function schedule() {
    if (scheduled) return
    scheduled = true
    idle(pump)
  }

  /**
   * Show these thumbnails: cached ones at once, the rest as they are computed, in this order. Each is
   * drawn in the first of the planes whose theory has its module.
   */
  function request(readings: readonly Reading[], entries: readonly ThumbnailOf[]) {
    const next = new Map<string, Thumbnail | null>()
    queue = []
    for (const e of entries) {
      const module = e.module ?? e.home
      const { kb, plane } = readings.find(r => !module || !r.theory || r.theory.has(module)) ?? readings[0]
      const known = knownIn(kb, plane)
      if (known.has(e.name)) next.set(e.name, known.get(e.name)!)
      else queue.push({ kb, plane, of: e })
    }
    thumbnails.value = next
    if (queue.length) schedule()
  }

  return { thumbnails, request }
}
