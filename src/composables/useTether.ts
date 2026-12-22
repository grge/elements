/**
 * The tether between a page's text and one of its figures: what the pointer is over in one, brought
 * forward in the other; and what is said of the figure, how it was drawn and where a mark came from.
 * Each figure on the page has its own (PlaneFigure.vue), and all read the same hovers in the text.
 */
import { computed, ref, type Ref } from 'vue'
import type { EditorHover } from '../components/CodeEditor.vue'
import type { Lemma } from '../language/parser'
import { DEPICTION } from '../figure/depiction'
import { extract } from '../figure/extraction'
import { describeFact, describeLocus, type Step } from '../figure/planner'
import { provenance, type ElementRef } from '../figure/provenance'
import type { GroundPredicate } from '../logic/inference'
import { displayName } from '../logic/names'
import { listed, say } from '../text'
import type { PlaneFigureState } from './usePlaneFigure'
import type { useWorkspace } from './useWorkspace'

/** What the pointer is over beside the figures. */
export interface Hovers {
  /** In the text. */
  source: Ref<EditorHover>
  /** The point of the construction step hovered in the list: the figure shows its route. */
  step: Ref<string | null>
  /** The fact, of those no step constructs, hovered in the list. */
  fact: Ref<number | null>
}
export interface Notice { level: 'solved' | 'error'; tag: string; text: string }

function describe(s: Step): string {
  switch (s.kind) {
    case 'free': return say('steps.anywhere')
    case 'on': return say('steps.on', { locus: describeLocus(s.locus) })
    case 'meet': return say('steps.meet', { first: describeLocus(s.loci[0]), second: describeLocus(s.loci[1]) })
  }
}

export function useTether(ws: ReturnType<typeof useWorkspace>, state: PlaneFigureState, hovers: Hovers) {
  /** What the pointer is over in the figure: a point, or an element, which the page says came from where. */
  const pointHover = ref<string | null>(null)
  const elementHover = ref<ElementRef | null>(null)

  /** Where a written fact is on the page (1-based): its own line, or for the page's subject, its definition. */
  function lineOf(f: GroundPredicate): number | null {
    const same = (p: { name: string; args: readonly string[] }) => p.name === f.name && p.args.join(' ') === f.args.join(' ')
    for (const item of ws.items.value) {
      if (item.kind === 'goal' && same(item.pred)) return item.sourceRef?.startLine ?? null
    }
    if (ws.mode.value !== 'scratchpad' && f.name === ws.selectedPred.value) {
      const def = ws.items.value.find(i => i.kind === 'rule' && i.rule.head.name === f.name)
      return def?.sourceRef?.startLine ?? null
    }
    return null
  }

  const elementInfo = computed(() => {
    const el = elementHover.value, figure = state.figure.value, rt = ws.runtime.value
    if (!el || !figure || !rt) return null
    const written = rt.configuration.allFacts()
    const p = provenance(figure, el, written, lineOf)
    const lines = p.origins.flatMap(o => { const l = written[o] ? lineOf(written[o]) : null; return l ? [l - 1] : [] })
    return { text: p.text, lines }
  })

  /**
   * A name in the source as a point of the figure: the point itself, or, for a variable of the page's
   * construction that only its body mentions (`d` in `transfer`), the auxiliary point it became (`d₁`).
   */
  function pointOf(name: string): string | null {
    const coords = state.drawing.value?.coords
    if (!coords) return null
    return coords.has(name) ? name : coords.has(`${name}#1`) ? `${name}#1` : null
  }

  /** The lemma whose `?` line (or a line it continues on) is this source line, 0-based. */
  function lemmaAtLine(line: number): Lemma | null {
    const parsed = ws.items.value
    for (const i of parsed) {
      if (i.kind !== 'lemma' || !i.sourceRef) continue
      if (line >= i.sourceRef.startLine - 1 && line <= (i.sourceRef.endLine ?? i.sourceRef.startLine) - 1) return i.lemma
    }
    return null
  }

  const lemmaKey = (l: Lemma) => JSON.stringify([l.head, l.hypotheses])

  /**
   * What a lemma's line brings forward: the marks its proof put on the figure (each member it joined
   * to another, by class and member), their points, and what its claim draws (a line for `collinear`).
   */
  function lemmaFocus(lemma: Lemma): { facts: GroundPredicate[]; points: string[]; marks: string[] } | null {
    const figure = state.figure.value, rt = ws.runtime.value
    if (!figure) return null
    const key = lemmaKey(lemma)
    const marks: string[] = []
    const points = new Set<string>()
    figure.marks.forEach((cls, ci) => {
      for (const e of cls.edges) {
        if (e.source.kind !== 'proven' || lemmaKey(e.source.lemma) !== key) continue
        for (const mi of [e.from, e.to]) {
          marks.push(`${ci}:${mi}`)
          cls.members[mi].points.forEach(p => points.add(p))
        }
      }
    })
    // Its claim, read with the page's names, where its points are the figure's (a lemma about the
    // page's own construction): the marks of the blocks it says are equal, whoever proved them (a
    // lemma whose hypotheses name points the figure lacks marks nothing itself), and what it draws.
    let facts: GroundPredicate[] = []
    const args = lemma.head.args.map(a => pointOf(a))
    if (args.every(a => a !== null)) {
      figure.marks.forEach((cls, ci) => {
        if (cls.name !== lemma.head.name || args.length !== 2 * cls.k) return
        const blocks = [args.slice(0, cls.k), args.slice(cls.k)] as string[][]
        // A member is a block up to its symmetries: an angle by its vertex and its arms either way, any
        // other block by its points.
        const angle = DEPICTION.get(cls.name)?.classMark?.as === 'arcs'
        const same = (m: string[], b: string[]) => angle
          ? m[1] === b[1] && new Set([m[0], m[2], b[0], b[2]]).size === 2
          : m.length === b.length && b.every(p => m.includes(p))
        cls.members.forEach((m, mi) => {
          if (blocks.some(b => same(m.points, b))) { marks.push(`${ci}:${mi}`); m.points.forEach(p => points.add(p)) }
        })
      })
    }
    if (rt && args.every(a => a !== null)) {
      try { facts = extract(rt.kb, [{ name: lemma.head.name, args: args as string[] }]).outline } catch { facts = [] }
      args.forEach(a => points.add(a!))
    }
    return marks.length || facts.length ? { facts, points: [...points], marks } : null
  }

  /** What the figure brings forward: the hovered name's point, or everything the hovered atom draws. */
  const figureFocus = computed(() => {
    if (hovers.step.value) return { facts: [], points: [hovers.step.value] }
    const u = hovers.fact.value !== null ? unconstructedFacts.value[hovers.fact.value] : null
    if (u) return { facts: [u.fact], points: [...u.fact.args] }
    const el = elementHover.value, figure = state.figure.value
    if (el && figure) {
      // A mark brings forward its whole class: what made each equality in its chain.
      const cls = el.mark ? figure.marks[el.mark.mark] : null
      const facts: GroundPredicate[] = cls
        ? cls.edges.flatMap(e => e.source.kind === 'stated' ? [e.source.fact] : e.source.kind === 'proven' ? e.source.facts : [])
        : el.facts.flatMap(k => { const f = figure.sources.get(k); return f ? [f] : [] })
      return facts.length ? { facts, points: [] } : null
    }
    const h = hovers.source.value
    if (!h) return null
    if (h.kind === 'name') {
      const p = pointOf(h.name)
      return p ? { facts: [], points: [p] } : null
    }
    // A `?` line, anywhere but on a point's name: what its lemma marks on the figure.
    const lemma = lemmaAtLine(h.line)
    if (lemma) return lemmaFocus(lemma)
    if (h.kind === 'line') return null
    // The page's own predicate with its signature is the whole figure: nothing to single out.
    if (ws.mode.value !== 'scratchpad' && h.name === ws.selectedPred.value) return null
    const rt = ws.runtime.value
    if (!rt) return null
    try {
      const args = h.args.map(a => pointOf(a) ?? a)
      // Its outline: what it draws, and the constructions in it whose lemmas mark the figure.
      const facts = extract(rt.kb, [{ name: h.name, args }]).outline
      return facts.length ? { facts, points: args.filter(a => pointOf(a) !== null) } : null
    } catch { return null }
  })

  /**
   * The point hovered in the figure, as the name the source uses for it: the inverse of `pointOf`, so an
   * auxiliary point lights its name only where that name is it (`d₁` is `d` in `transfer`, but not in
   * `square`, whose `d` is a corner and whose `d₁` is inside its right angle).
   */
  const litNames = computed(() => {
    const p = pointHover.value
    if (!p) return []
    const name = p.split('#')[0]
    return pointOf(name) === p ? [name] : []
  })

  const planSteps = computed(() =>
    (state.construction.value?.plan.steps ?? []).map(s => ({
      name: s.point, point: displayName(s.point), solved: !!state.solution.value?.points.has(s.point),
      how: state.solution.value?.points.has(s.point) ? say('steps.then-solved', { how: describe(s) }) : describe(s),
      kind: state.solution.value?.points.has(s.point) ? 'solved' as const
        : s.kind === 'free' ? 'free' as const : s.kind === 'on' ? 'slide' as const : 'fixed' as const,
    })))

  /**
   * A solved figure: the facts its construction does not give, each with the point the solver places
   * for it and whether the solved figure meets it. A fact unfolded from a written one says which.
   */
  const unconstructedFacts = computed(() => {
    const sol = state.solution.value, rt = ws.runtime.value
    if (!sol || !rt) return []
    const written = rt.configuration.allFacts()
    return sol.facts.map(u => {
      const from = u.fact.depth > 0 && u.fact.origin !== undefined ? written[u.fact.origin] : undefined
      const fact = from ? say('steps.from', { fact: describeFact(u.fact), written: describeFact(from) }) : describeFact(u.fact)
      const text = u.holds
        ? say('steps.not-constructed', { fact, point: displayName(u.point) })
        : say('steps.not-met', { fact })
      return { ...u, text, line: from ? lineOf(from) : lineOf(u.fact) }
    })
  })

  // Ruler and compass when a valid construction exists; otherwise the numerical solver.
  const usingConstruction = computed(() => !!state.construction.value?.valid)
  const failure = computed(() => usingConstruction.value ? state.drawing.value?.failure : undefined)
  // Facts the figure has no reading for (eq-point, triangle, a user's open predicate) are said, not dropped.
  // While the source has an error the figure is the last good one, and so is its list: not worth saying.
  const unreadNote = computed(() => {
    if (ws.parseError.value) return ''
    const names = [...new Set(state.extraction.value.unread.map(f => f.name))]
    return names.length ? say('figure.not-drawn', { word: names.join(', ') }) : ''
  })

  /** Did the solver, in place of the construction, end short of what the page says? */
  const unmet = computed(() => {
    const sol = state.solution.value
    return !!sol && !sol.found && (sol.facts.some(u => !u.holds) || (!sol.facts.length && sol.witness.energy > 1e-4))
  })
  /**
   * A page of the book whose figure is not to be had in this plane (a right angle, in the affine one): the
   * solver's closest try would show what the page does not say, so nothing is drawn. On a page being
   * written it is, and the notice says it falls short.
   */
  const noFigure = computed(() => state.impossible.value || (ws.readOnly.value && unmet.value))

  /**
   * How the figure was drawn, when that needs saying: solved numerically (mild), or a figure that does
   * not meet its facts (an error: the solver failed, the construction cannot be carried out from
   * here, or a fact does not hold in this drawing).
   */
  const notice = computed<Notice | null>(() => {
    const sol = state.solution.value
    if (sol?.found || noFigure.value) return null
    if (sol) {
      const points = [...sol.points].map(displayName)
      if (unmet.value) {
        return { level: 'error', tag: say('notice.not-met'), text: say('notice.not-met-solver') }
      }
      if (!sol.facts.length) return { level: 'solved', tag: say('notice.solved'), text: say('notice.solved-whole') }
      return { level: 'solved', tag: say('notice.solved'), text: points.length > 1 ? say('notice.solved-points', { points: listed(points) }) : say('notice.solved-point', { point: points[0] }) }
    }
    const d = state.drawing.value
    if (!usingConstruction.value || !d) return null
    if (d.failure) return { level: 'error', tag: say('notice.stuck'), text: say('notice.stuck-at', { point: displayName(d.failure.point), why: d.failure.reason }) }
    if (d.violations.length) return { level: 'error', tag: say('notice.not-met'), text: say('notice.not-met-here', { facts: d.violations.map(v => v.what).join('; ') }) }
    return null
  })

  return { state, pointHover, elementHover, elementInfo, figureFocus, litNames, planSteps, unconstructedFacts, usingConstruction, failure, unreadNote, noFigure, notice, lineOf }
}
export type Tether = ReturnType<typeof useTether>
