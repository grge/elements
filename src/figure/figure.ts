/**
 * What the figure draws, read from the depicted facts (extraction.ts), each drawn as its relation
 * says (depiction.ts `draw`): lines, finite straight lines, circles, angles (arcs and right-angle
 * squares), and the marks, classes of equal segments and equal angles stated or proven (marks.ts).
 * Every element has its depth (how many definitions were unfolded to reach it; the figure draws
 * deeper elements fainter) and the facts that made it, for the page to say where it came from.
 *
 * Where the points go is the construction's business (planner.ts), or the solver's; this is
 * only what to draw through them.
 */

import type { GroundPredicate, KnowledgeBase } from '../logic/inference'
import type { Lemma } from '../language/parser'
import { analyseStructure } from '../logic/structure'
import { factKey, type DrawableFact, type Extraction } from './extraction'
import { DEPICTION, depictionOf, type Pen } from './depiction'
import { UnionFind, mergeLines, segmentKey } from './classes'
import type { Plane, Point } from '../planes/plane'
import { DEFAULT_PLANE } from '../planes'
import type { Circline } from '../planes/substrate'
import { equalities, markClasses, provenMarks, type MarkClass } from './marks'

/** Every element says which facts made it, by key (extraction.ts `factKey`). */
interface Made { depth: number; facts: string[] }

export interface Figure {
  /** Every point a depicted fact mentions. */
  points: string[]
  /**
   * Lines through their points, merged where they share two points. `faint` when only finite
   * straight lines lie on it (`between`): the line is their continuation, drawn faint.
   */
  lines: ({ points: string[]; faint: boolean } & Made)[]
  /** Finite straight lines, drawn at full strength; a `ray`, from its first end through its second to where it runs to. */
  strokes: ({ ends: [string, string]; ray?: boolean } & Made)[]
  /**
   * Circles about a centre through their points; circles with the same centre and radius are one. A
   * circle with no centre (`null`) is the circle through its points (`cyclic`), or, with `about`, the
   * horocycle through them about the end those rays run to.
   */
  circles: ({ center: string | null; points: string[]; about?: [string, string][] } & Made)[]
  /** Conics through their points; two through five of the same points are one. */
  conics: ({ points: string[] } & Made)[]
  /** Angles drawn as themselves (not as marks of equality): a right angle's square. */
  angles: ({ points: [string, string, string]; as: 'square' } & Made)[]
  /** Classes of equal segments, equal angles (any recognised equivalence): what ticks and arcs mark. */
  marks: MarkClass[]
  /** The facts elements were made from, by key. */
  sources: Map<string, DrawableFact>
  /** Facts drawn because a lemma proves them (a mark relation's), by key: the facts its match used. */
  provenBy: Map<string, DrawableFact[]>
}

/**
 * The lemmas whose marks a page draws: those whose relation is in play there, the relations its
 * figure's unfolding mentions and those its own `?` lines (`statement`) conclude. A lemma about
 * something the page does not talk about is left off, though it holds of the figure: the
 * parallelogram's page says nothing of area, so the area lemmas of a later chapter do not hatch it,
 * while a page whose lemma concludes equal areas draws its hatching. Marks of sub-constructions are
 * kept, drawn at their depth (fainter). Without a statement, every lemma marks (as before).
 */
/** How many levels deeper (so fainter) a mark from elsewhere is drawn, when such marks are shown. */
const ASIDE = 2

export function lemmasInPlay(x: Extraction, lemmas: readonly Lemma[], statement?: readonly Lemma[]): readonly Lemma[] {
  if (!statement) return lemmas
  const inPlay = new Set([...x.outline.map(f => f.name), ...statement.map(l => l.head.name)])
  return lemmas.filter(l => inPlay.has(l.head.name))
}

/**
 * The figure of an extraction, with its marks: equalities it states, and those that `lemmas` (✓
 * ones only) prove about the constructions it uses.
 */
export function drawFigure(
  kb: KnowledgeBase, x: Extraction, lemmas: readonly Lemma[], statement?: readonly Lemma[], aside: 'off' | 'faint' = 'off',
): Figure | null {
  const structure = analyseStructure(kb.allRules()), { equivalences } = structure
  // Lemmas about what the page does not talk about: left off, or drawn faint (ASIDE levels deeper).
  const inPlay = lemmasInPlay(x, lemmas, statement)
  const set = new Set(inPlay)
  const others = aside === 'faint' ? lemmas.filter(l => !set.has(l)) : []
  lemmas = inPlay
  // Facts whose drawing is a mark are drawn wherever a lemma proves them, unless already written.
  const written = new Set(x.depicted.map(factKey))
  const isMark = (name: string) => !!DEPICTION.get(name)?.mark && !equivalences.has(name)
  const deeper = <T extends { depth: number }>(e: T): T => ({ ...e, depth: e.depth + ASIDE })
  const proven = [
    ...provenMarks(x.outline, lemmas, isMark),
    ...provenMarks(x.outline, others, isMark).map(p => ({ ...p, fact: deeper(p.fact) })),
  ].filter(p => !written.has(factKey(p.fact)))
  const known = [
    ...equalities(x.outline, x.depicted, lemmas, structure),
    ...equalities(x.outline, [], others, structure).map(deeper),
  ]
  const figure = figureOf([...x.depicted, ...proven.map(p => p.fact)], markClasses(known, structure))
  for (const p of proven) figure?.provenBy.set(factKey(p.fact), p.facts)
  // A proven mark is made by the constructions its lemma matched: they are sources too.
  for (const f of x.outline) if (!figure?.sources.has(factKey(f))) figure?.sources.set(factKey(f), f)
  return figure
}

/** The figure of the depicted facts; null when nothing is drawn. */
export function figureOf(depicted: readonly (GroundPredicate & { depth?: number; origin?: number })[], marks: MarkClass[] = []): Figure | null {
  const facts = depicted.filter(f => depictionOf(f))
  if (!facts.length) return null
  const points: string[] = []
  for (const f of facts) for (const p of f.args) if (!points.includes(p)) points.push(p)

  const sources = new Map<string, DrawableFact>()
  const groups: ({ points: Set<string>; faint: boolean } & Made)[] = []
  const strokes: Figure['strokes'] = []
  const angles: Figure['angles'] = []
  const onCircles: { center: string | null; through: readonly string[]; depth: number; key: string }[] = []
  const conics: Figure['conics'] = [], horocycles: Figure['circles'] = []
  const radii = new UnionFind()
  for (const f of facts) {
    const key = factKey(f)
    const depth = f.depth ?? 0
    sources.set(key, { ...f, depth })
    const pen: Pen = {
      line: pts => groups.push({ points: new Set(pts), faint: false, depth, facts: [key] }),
      segment: (a, c, through) => {
        strokes.push({ ends: [a, c], depth, facts: [key] })
        groups.push({ points: new Set(through), faint: true, depth, facts: [key] })
      },
      circle: (center, through) => onCircles.push({ center, through, depth, key }),
      circleThrough: points => onCircles.push({ center: null, through: points, depth, key }),
      ray: (a, b) => {
        const known = strokes.find(s => s.ray && s.ends[0] === a && s.ends[1] === b)
        if (known) { known.depth = Math.min(known.depth, depth); known.facts.push(key); return }
        strokes.push({ ends: [a, b], ray: true, depth, facts: [key] })
        groups.push({ points: new Set([a, b]), faint: true, depth, facts: [key] })
      },
      horocycle: (...rays) => {
        // One with any other about the same end through one of the same points.
        const known = horocycles.find(h => h.about!.some(([p, q]) => rays.some(([r, s]) => p === r && q === s)))
        if (!known) { horocycles.push({ center: null, points: rays.map(([p]) => p), about: rays, depth, facts: [key] }); return }
        for (const [p, q] of rays) if (!known.points.includes(p)) { known.points.push(p); known.about!.push([p, q]) }
        known.depth = Math.min(known.depth, depth)
        known.facts.push(key)
      },
      conic: points => {
        const known = conics.find(k => new Set(points.filter(p => k.points.includes(p))).size >= 5)
        if (!known) { conics.push({ points: [...new Set(points)], depth, facts: [key] }); return }
        for (const p of points) if (!known.points.includes(p)) known.points.push(p)
        known.depth = Math.min(known.depth, depth)
        known.facts.push(key)
      },
      angle: (a, b, c, as) => angles.push({ points: [a, b, c], as, depth, facts: [key] }),
      arms: (a, b, c) => strokes.push({ ends: [b, a], depth, facts: [key] }, { ends: [b, c], depth, facts: [key] }),
      sameLength: (a, b, c, d) => radii.union(segmentKey(a, b), segmentKey(c, d)),
    }
    depictionOf(f)!.draw?.(f.args, pen)
  }

  const lines = mergeLines(groups, (into, from) => {
    into.faint = into.faint && from.faint
    into.facts.push(...from.facts)
  }).filter(l => l.points.size >= 2).map(l => ({ ...l, points: [...l.points] }))

  // A circle is its centre and its radius; radii stated equal make one radius.
  const byKey = new Map<string, Figure['circles'][number]>()
  for (const c of onCircles) {
    if (!c.through.length) continue
    // A circle through its points alone is one with any other through the same points.
    const key = c.center === null ? `\u0003${[...new Set(c.through)].sort().join(' ')}` : `${c.center}\u0002${radii.find(segmentKey(c.center, c.through[0]))}`
    const circle = byKey.get(key) ?? { center: c.center, points: [], depth: c.depth, facts: [] }
    for (const p of c.through) if (!circle.points.includes(p)) circle.points.push(p)
    circle.depth = Math.min(circle.depth, c.depth)
    circle.facts.push(c.key)
    byKey.set(key, circle)
  }

  return { points, lines, strokes, circles: [...byKey.values(), ...horocycles], conics, angles, marks, sources, provenBy: new Map() }
}

/**
 * A circle of the figure at given positions, as the plane's pens draw it: about a centre, as far out
 * as its points are on average; through its points alone, the circle through three of them not on one
 * line. Null if there is none.
 */
export function circleAt(circle: Pick<Figure['circles'][number], 'center' | 'points' | 'about'>, coords: ReadonlyMap<string, Point>, plane: Plane = DEFAULT_PLANE): Circline | null {
  const pts = circle.points.map(p => coords.get(p)).filter((p): p is Point => !!p)
  if (circle.center !== null) {
    const c = coords.get(circle.center)
    return c ? plane.pens.circle(c, pts) : null
  }
  if (circle.about) {
    const [a, b] = circle.about[0].map(p => coords.get(p))
    return a && b ? plane.pens.horocycle?.(a, a, b) ?? null : null
  }
  return plane.pens.circleThrough(pts)
}
