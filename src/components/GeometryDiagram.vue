<template>
  <div class="geometry-diagram" ref="containerRef" :class="[{ dragging: dragging !== null || turning, turns: !!scene?.ball }, scene?.diagram && `order-${scene.diagram.order}`]">
    <svg
      v-if="scene"
      :width="viewportWidth"
      :height="viewportHeight"
      :viewBox="`0 0 ${viewportWidth} ${viewportHeight}`"
      @pointerdown="startInteraction"
      @wheel.prevent
    >
      <defs>
        <!-- Left of the veil the figure is drawn as a dotted ghost; right of it, crisp. -->
        <linearGradient :id="`${uid}-in`" gradientUnits="userSpaceOnUse" :x1="fadeAt - VEIL_FADE" :x2="fadeAt + VEIL_FADE" y1="0" y2="0">
          <stop offset="0" stop-color="black" />
          <stop offset="1" stop-color="white" />
        </linearGradient>
        <linearGradient :id="`${uid}-out`" gradientUnits="userSpaceOnUse" :x1="fadeAt - VEIL_FADE" :x2="fadeAt + VEIL_FADE" y1="0" y2="0">
          <stop offset="0" stop-color="white" />
          <stop offset="1" stop-color="black" />
        </linearGradient>
        <mask :id="`${uid}-crisp`" maskUnits="userSpaceOnUse" x="0" y="0" :width="viewportWidth" :height="viewportHeight">
          <rect :width="viewportWidth" :height="viewportHeight" :fill="`url(#${uid}-in)`" />
        </mask>
        <mask :id="`${uid}-ghost`" maskUnits="userSpaceOnUse" x="0" y="0" :width="viewportWidth" :height="viewportHeight">
          <rect :width="viewportWidth" :height="viewportHeight" :fill="`url(#${uid}-out)`" />
        </mask>
        <!-- Hatchings for triangles of one area: a class each, each at its own angle. -->
        <pattern v-for="(angle, i) in HATCH_ANGLES" :key="`hp${i}`" :id="`${uid}-hatch${i}`" patternUnits="userSpaceOnUse"
          :width="HATCH_GAP" :height="HATCH_GAP" :patternTransform="`rotate(${angle})`">
          <line class="hatch-line" x1="0" y1="0" x2="0" :y2="HATCH_GAP" />
        </pattern>
      </defs>

      <!-- A globe: the ball, then what is behind it, seen through it. -->
      <template v-if="scene.ball">
        <circle class="rim" :cx="scene.ball.c[0]" :cy="scene.ball.c[1]" :r="scene.ball.r" />
        <g class="crisp behind" :class="{ pen: pen }" :style="{ '--pen-ms': `${penMs}ms` }">
          <template v-for="(f, i) in scene.fills" :key="`bf${i}`">
            <path v-if="f.far" class="fill" :d="f.far" :fill="`url(#${uid}-hatch${(f.n - 1) % HATCH_ANGLES.length})`" :style="look(f.level, 'fills', i)" />
          </template>
          <template v-for="s in scene.strokes" :key="`b ${strokeKey(s)}`">
            <path v-if="s.far" :class="strokeClass(s)" :d="s.far" :style="inked(strokeLook(s), s.farLength)" />
          </template>
          <template v-for="(r, i) in scene.route" :key="`br${i}`"><path v-if="r.kind === 'seen'" class="route" :d="r.far" /></template>
        </g>
      </template>

      <!-- A finite plane: all its points and lines, behind the figure. -->
      <g v-if="scene.diagram" class="diagram">
        <path v-if="scene.diagram.frame" class="frame" :d="scene.diagram.frame" />
        <path v-if="scene.diagram.joins" class="frame joined" :d="scene.diagram.joins" />
        <path class="every" :d="scene.diagram.lines" />
      </g>

      <!-- The rim of a plane that has one (the Poincaré disk): the edge of the plane, never reached. -->
      <circle v-if="scene.rim" class="rim" :cx="scene.rim[0]" :cy="scene.rim[1]" :r="scene.rim[2]" />
      <path v-if="scene.joins" class="joins" :d="scene.joins" />
      <!-- The point at infinity: a point dragged onto it goes there. -->
      <text v-if="scene.infinity" class="infinity" :class="{ far: scene.infinity.far }" :x="scene.infinity.x" :y="scene.infinity.y" text-anchor="middle" dominant-baseline="central">∞</text>
      <template v-if="scene.edge">
        <path class="rim-side" :d="scene.edge.side" />
        <line class="rim" :x1="scene.edge.line[0]" :y1="scene.edge.line[1]" :x2="scene.edge.line[2]" :y2="scene.edge.line[3]" />
      </template>

      <g class="ghost" :mask="`url(#${uid}-ghost)`">
        <template v-for="(l, i) in scene.lines" :key="`gl${i}`">
          <path v-if="l[5]" class="curve" :d="arcPath(l)" :style="look(l[4], 'lines', i)" />
          <line v-else :x1="l[0]" :y1="l[1]" :x2="l[2]" :y2="l[3]" :style="look(l[4], 'lines', i)" />
        </template>
        <circle v-for="(c, i) in scene.circles" :key="`gc${i}`" :cx="c[0]" :cy="c[1]" :r="c[2]" :style="look(c[3], 'circles', i)" />
        <template v-for="(l, i) in scene.segments" :key="`gs${i}`">
          <path v-if="l[5]" class="curve" :d="arcPath(l)" :style="look(l[4], 'segments', i)" />
          <line v-else :x1="l[0]" :y1="l[1]" :x2="l[2]" :y2="l[3]" :style="look(l[4], 'segments', i)" />
        </template>
        <line v-for="(l, i) in scene.ticks" :key="`gk${i}`" :x1="l[0]" :y1="l[1]" :x2="l[2]" :y2="l[3]" :style="look(l[4], 'segments', scene.meta.ticks[i])" />
        <template v-if="!scene.ball && !scene.diagram">
          <path v-for="(s, i) in scene.strokes" :key="`gn${i}`" class="curve" :d="s.near" :style="strokeLook(s)" />
        </template>
        <path v-for="(a, i) in scene.arcs" :key="`ga${i}`" :d="a.d" :style="look(a.level, 'arcs', i)" />
      </g>

      <g class="crisp" :class="{ pen: pen }" :mask="`url(#${uid}-crisp)`" :style="{ '--pen-ms': `${penMs}ms` }">
        <path v-for="(f, i) in scene.fills" :key="`f${i}`" class="fill" :d="f.d"
          :fill="`url(#${uid}-hatch${(f.n - 1) % HATCH_ANGLES.length})`" :style="look(f.level, 'fills', i)" />
        <template v-for="s in scene.strokes" :key="`n ${strokeKey(s)}`">
          <path v-if="s.near" :class="strokeClass(s)" :d="s.near" :style="inked(strokeLook(s), s.nearLength)" />
        </template>
        <!-- Keyed by what they are drawn through, so a new element is a new node, and the pen draws it. -->
        <template v-for="(l, i) in penLines" :key="keys.lines[i]">
          <path v-if="l[5]" class="curve" :d="arcPath(l)" :style="inked(look(l[4], 'lines', i), strokeLength(l))" />
          <line v-else :x1="l[0]" :y1="l[1]" :x2="l[2]" :y2="l[3]" :style="inked(look(l[4], 'lines', i), Math.hypot(l[2] - l[0], l[3] - l[1]))" />
        </template>
        <circle v-for="(c, i) in scene.circles" :key="keys.circles[i]" :cx="c[0]" :cy="c[1]" :r="c[2]" :style="inked(look(c[3], 'circles', i), 2 * Math.PI * c[2])" />
        <template v-for="(l, i) in scene.segments" :key="keys.segments[i]">
          <path v-if="l[5]" class="segment curve" :d="arcPath(l)" :style="inked(look(l[4], 'segments', i), strokeLength(l))" />
          <line v-else class="segment" :x1="l[0]" :y1="l[1]" :x2="l[2]" :y2="l[3]" :style="inked(look(l[4], 'segments', i), Math.hypot(l[2] - l[0], l[3] - l[1]))" />
        </template>
        <line v-for="(l, i) in scene.ticks" :key="`k${i}`" class="tick" :x1="l[0]" :y1="l[1]" :x2="l[2]" :y2="l[3]" :style="look(l[4], 'segments', scene.meta.ticks[i])" />
        <path v-for="(a, i) in scene.arcs" :key="`a${i}`" class="arc" :class="a.kind" :d="a.d" :style="look(a.level, 'arcs', i)" />
        <template v-for="(r, i) in scene.route" :key="`r${i}`">
          <line v-if="r.kind === 'line'" class="route" :x1="r.x1" :y1="r.y1" :x2="r.x2" :y2="r.y2" />
          <path v-else-if="r.kind === 'seen'" class="route" :d="r.near" />
          <circle v-else class="route" :cx="r.cx" :cy="r.cy" :r="r.r" />
        </template>
        <!-- The plane's other points, over the lines that go through them. -->
        <circle v-for="(p, i) in scene.diagram?.dots" :key="`d${i}`" class="place" :class="{ on: p.on }" :cx="p.x" :cy="p.y" :r="p.on ? 4.5 : 3.5" />
        <text v-for="p in scene.points" :key="`t${p.name}${p.twin ? '~' : ''}`" class="label" :class="{ aux: p.aux, lit: lit(p.name), dim: dimPoint(p.name), far: p.far }" :x="p.lx" :y="p.ly" text-anchor="middle" dominant-baseline="central">{{ p.label }}</text>
      </g>

      <!-- Wide invisible strokes over each element: hovering one says where it came from. -->
      <g v-if="!dragging && !turning" class="hits">
        <template v-if="scene.strokes">
          <path v-for="(s, i) in scene.strokes" :key="`hb${i}`" :d="`${s.far} ${s.near}`" @pointerenter="hoverElement(madeBy(s))" @pointerleave="hoverElement(null)" />
        </template>
        <path v-for="(f, i) in scene.fills" :key="`hf${i}`" class="hit-fill" :d="f.d"
          @pointerenter="hoverElement(scene.meta.fills[i])" @pointerleave="hoverElement(null)" />
        <template v-for="(l, i) in scene.lines" :key="`hl${i}`">
          <path v-if="l[5]" :d="arcPath(l)" @pointerenter="hoverElement({ facts: scene.meta.lines[i], mark: null })" @pointerleave="hoverElement(null)" />
          <line v-else :x1="l[0]" :y1="l[1]" :x2="l[2]" :y2="l[3]"
            @pointerenter="hoverElement({ facts: scene.meta.lines[i], mark: null })" @pointerleave="hoverElement(null)" />
        </template>
        <circle v-for="(c, i) in scene.circles" :key="`hc${i}`" :cx="c[0]" :cy="c[1]" :r="c[2]"
          @pointerenter="hoverElement({ facts: scene.meta.circles[i], mark: null })" @pointerleave="hoverElement(null)" />
        <template v-for="(l, i) in scene.segments" :key="`hs${i}`">
          <path v-if="l[5]" :d="arcPath(l)" @pointerenter="hoverElement(scene.meta.segments[i])" @pointerleave="hoverElement(null)" />
          <line v-else :x1="l[0]" :y1="l[1]" :x2="l[2]" :y2="l[3]"
            @pointerenter="hoverElement(scene.meta.segments[i])" @pointerleave="hoverElement(null)" />
        </template>
        <path v-for="(a, i) in scene.arcs" :key="`ha${i}`" :d="a.d"
          @pointerenter="hoverElement(scene.meta.arcs[i])" @pointerleave="hoverElement(null)" />
      </g>

      <!-- Points stay crisp and grabbable everywhere, even under the text. -->
      <g
        v-for="p in scene.points"
        :key="`${p.name}${p.twin ? '~' : ''}`"
        class="pt"
        :class="[p.kind, { aux: p.aux, active: dragging === p.name, lit: lit(p.name), dim: dimPoint(p.name), far: p.far }]"
        :data-point="p.name"
        :transform="`translate(${p.x} ${p.y})`"
        @pointerenter="hoverPoint(p.name)"
        @pointerleave="hoverPoint(null)"
      >
        <title>{{ p.title }}</title>
        <circle class="hit" r="22" />
        <circle class="ring" r="14" />
        <!-- A solved point: a pencilled asterisk, in the hand of its name. -->
        <g v-if="p.kind === 'solved'" class="dot asterisk">
          <g :transform="`scale(${p.aux ? 0.7 : 1})`">
            <path class="under" :d="asteriskFor(p.name)" /><path :d="asteriskFor(p.name)" />
          </g>
        </g>
        <circle v-else class="dot" :r="p.aux ? 5 : 7" />
      </g>
    </svg>
    <div v-else class="empty-diagram">
      <slot name="empty">{{ say('figure.empty') }}</slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, computed, watch, onMounted, onUnmounted } from 'vue'
import { solve, type WitnessModel } from '../figure/solver'
import type { Figure } from '../figure/figure'
import type { ElementRef } from '../figure/provenance'
import { computeRenderTransform, screenToWorld, type RenderTransform } from '../figure/view'
import { arcPath, buildScene, emphasise, strokeLength, type Stroke, type Emphasis, type Helper } from '../figure/scene'
import { facing, placeAt, turned, type Turn } from '../figure/globe'
import type { GroundPredicate } from '../logic/inference'
import {
  execute, drag as dragConstruction, draggable, plan as planConstruction, realise,
  type ConstructionPlan, type Point,
  curveNear,
} from '../figure/planner'
import type { Model } from '../planes/plane'
import { DEFAULT_PLANE } from '../planes'
import { apply, inverse, isIdentity } from '../planes/mobius'
import { displayName, isAuxiliary } from '../logic/names'
import { asteriskFor } from './asterisks'
import { say } from '../text'
import type { ConstructionState, Solution } from '../composables/useWorkspace'

const props = defineProps<{
  /** What to draw through the points (figure.ts). */
  figure: Figure | null
  /**
   * The construction model and, if one was found, its plan. With usePlanner the plan places the
   * points; without it the numerical solver places them from the same model.
   */
  construction?: ConstructionState | null
  usePlanner?: boolean
  /** Without the planner: the solved figure, and which points the construction left to the solver. */
  solution?: Solution | null
  /** Width in px of the strip on the left where text lies over the figure. */
  veil?: number
  /** Pixels at the foot kept clear of points (a notice over the figure's foot). */
  floor?: number
  /** Pixels at the head kept clear of the figure (its plane's name). */
  ceiling?: number
  padding?: number
  /** Bring forward what these facts draw and these points (what is hovered in the source). */
  /** What to bring forward: elements made by `facts`, `points`, and mark members (`class:member`). */
  focus?: { facts: GroundPredicate[]; points: string[]; marks?: string[] } | null
  /** A point touched from outside the figure (a construction step hovered): its route is shown. */
  touch?: string | null
  /**
   * Draw each new figure by its construction, quickly: the plan's steps in order, each point arriving
   * with the loci that place it, and every element once its points are there. A transition, for
   * read-only pages; not while editing, where every keystroke would replay it.
   */
  animate?: boolean
  /** The model to show the plane in, by id (the plan's plane's first, its planning model, if absent or not one of its). */
  model?: string
}>()

const emit = defineEmits<{
  'update:construction': [state: ConstructionState]
  /** The point under the pointer, or null when it leaves. */
  'hover-point': [name: string | null]
  /** The element (line, circle, segment, arc) under the pointer, or null when it leaves. */
  'hover-element': [element: ElementRef | null]
}>()

const VEIL_FADE = 48
/** Length of a tick mark across an equal segment, in px: bold, as Byrne draws them. */
const TICK = 16
/** Hatchings for classes of equal triangles, in degrees: one way, the other, across, along, between. */
const HATCH_ANGLES = [45, -45, 0, 90, 22.5, -67.5]
const HATCH_GAP = 9
const uid = `dg${Math.random().toString(36).slice(2, 8)}`

// The construction being shown; dragging changes it locally and reports it on release.
const local = shallowRef<ConstructionState | null>(null)
let lastCoords: Map<string, Point> | undefined

const containerRef = ref<HTMLElement>()
const draggedWitness = ref<WitnessModel | null>(null)
const frozenTransform = ref<RenderTransform | null>(null)
const animatedTransform = ref<RenderTransform | null>(null)
const viewportWidth = ref(400)
const viewportHeight = ref(400)
const dragging = ref<string | null>(null)
/** How a globe is turned (null until its figure is first drawn), and whether it is being turned. */
const turn = shallowRef<Turn | null>(null)
const turning = ref(false)
let resizeObserver: ResizeObserver | null = null
let animationFrame: number | null = null

const planning = computed(() => !!(props.usePlanner && local.value))
const veilAt = computed(() => props.veil ?? 0)
/** Where the ghost gives way to the figure: with no text over it, before its edge. */
const fadeAt = computed(() => veilAt.value || -VEIL_FADE)

const baseWitness = computed<WitnessModel | null>(() => {
  if (!props.figure || !props.construction) return null
  try {
    if (planning.value) {
      // Keep each intersection on the branch it was on (continuity while dragging).
      const drawing = execute(local.value!.plan, local.value!.params, { previous: lastCoords })
      if (!drawing.failure) lastCoords = drawing.coords
      return { coords: drawing.coords, energy: 0 }
    }
    return props.solution?.witness ?? solve(props.construction.model, undefined, undefined, undefined, props.construction.plan.plane) ?? null
  } catch (e) {
    console.warn('Drawing error:', e)
    return null
  }
})

const activeWitness = computed(() => draggedWitness.value ?? baseWitness.value)
const displayTransform = computed(() => frozenTransform.value ?? animatedTransform.value)

function currentPadding() {
  return props.padding ?? Math.max(60, Math.min(viewportWidth.value, viewportHeight.value) * 0.12)
}

function fit(witness: WitnessModel) {
  const top = props.ceiling ?? 0
  const t = computeRenderTransform(witness, viewportWidth.value, viewportHeight.value - top, currentPadding(), props.figure, veilAt.value, props.floor ?? 0, local.value?.plan.plane, shownModel.value)
  return t && { ...t, offsetY: t.offsetY + top }
}

/** The turn that shows the figure's points: not those only its construction uses. */
function facingFigure(witness: WitnessModel): Turn {
  const drawn = new Set([...props.figure?.points ?? [], ...(props.figure?.marks ?? []).flatMap(m => m.members.flatMap(x => x.points))])
  return facing([...witness.coords].flatMap(([p, c]) => drawn.has(p) ? [c] : []))
}

/** The model the plane is shown in: the one asked for, if the plan's plane has it, else its planning model. */
const shownModel = computed<Model>(() => {
  const plane = local.value?.plan.plane ?? DEFAULT_PLANE
  return plane.models.find(m => m.id === props.model) ?? plane.models[0]
})
/** A point of the shown model back in the planning model, where the plan is carried out. */
const toPlanning = (p: Point): Point => shownModel.value.straight ? shownModel.value.straight.back(p) : isIdentity(shownModel.value.map) ? p : apply(inverse(shownModel.value.map), p)

// ── how each point can be moved ──

type PointKind = 'free' | 'slide' | 'fixed' | 'locked' | 'solved'
const freeable = new WeakMap<ConstructionPlan, Map<string, boolean>>()

/** Can this determined point become an input under another order of construction, losing nothing? */
function canFree(state: ConstructionState, point: string): boolean {
  let cache = freeable.get(state.plan)
  if (!cache) freeable.set(state.plan, cache = new Map())
  if (!cache.has(point)) cache.set(point, planConstruction(state.model, { free: [point], plane: state.plan.plane }).used >= state.plan.used)
  return cache.get(point)!
}

function kindOf(point: string): PointKind {
  if (!planning.value) {
    // Solved: the points left to the solver say so; the rest keep how the construction places them
    // (any point drags, the solver following, so none is locked).
    if (props.solution?.points.has(point)) return 'solved'
    const step = props.construction?.plan.steps.find(s => s.point === point)
    return !step || step.kind === 'free' ? 'free' : step.kind === 'on' ? 'slide' : 'fixed'
  }
  const step = local.value!.plan.steps.find(s => s.point === point)
  if (!step || step.kind === 'free') return 'free'
  if (step.kind === 'on') return 'slide'
  return draggable(local.value!.plan, point) || canFree(local.value!, point) ? 'fixed' : 'locked'
}

const TITLES: Record<PointKind, string> = {
  free: say('figure.free'),
  slide: say('figure.slide'),
  fixed: say('figure.fixed'),
  locked: say('figure.locked'),
  solved: say('figure.solved'),
}

// ── the scene in screen coordinates ──

/**
 * How a level is drawn: each level deeper is thinner and fainter, down to a floor, so a
 * construction's own lines lead and the scaffolding of the constructions inside it recedes.
 */
function weight(level: number | undefined) {
  const n = level ?? 0
  if (n === 0) return undefined
  return { strokeWidth: `calc(var(--dg-stroke, 3) * ${Math.max(0.3, 0.68 ** n).toFixed(3)})`, opacity: Math.max(0.22, 0.62 ** n).toFixed(3) }
}

/** What the focus brings forward; everything else recedes. */
const emphasis = computed<Emphasis | null>(() =>
  props.focus && scene.value ? emphasise(scene.value, props.focus.facts, props.focus.points, new Set(props.focus.marks ?? [])) : null)

/** How an element is drawn: its level, and whether the focus brings it forward or lets it recede. */
function look(level: number | undefined, kind: 'lines' | 'circles' | 'conics' | 'segments' | 'arcs' | 'fills', i: number) {
  const base = weight(level)
  const em = emphasis.value
  if (!em || !focusing.value) return base   // a name alone lights its point, nothing else
  if (em[kind].has(i)) return { strokeWidth: `calc(var(--dg-stroke, 3) * 1.25)`, opacity: '1' }
  return { ...(base ?? {}), opacity: '0.18' }
}
// On a globe, every stroke is a path: which of the scene's elements it is says how it is drawn.
const strokeLook = (s: Stroke) => s.kind === 'ticks' ? look(s.level, 'segments', scene.value!.meta.ticks[s.i]) : look(s.level, s.kind, s.i)
const strokeClass = (s: Stroke) => s.kind === 'ticks' ? 'arc' : s.kind === 'arcs' ? ['arc', s.mark] : 'curve'
const strokeKey = (s: Stroke) => s.kind === 'lines' || s.kind === 'circles' || s.kind === 'conics' || s.kind === 'segments' ? keys.value[s.kind][s.i] : `${s.kind}${s.i}`
function madeBy(s: Stroke): ElementRef {
  const m = scene.value!.meta
  return s.kind === 'lines' || s.kind === 'circles' || s.kind === 'conics' ? { facts: m[s.kind][s.i], mark: null } : s.kind === 'arcs' ? m.arcs[s.i] : m.segments[s.kind === 'ticks' ? m.ticks[s.i] : s.i]
}
const lit = (name: string) => !!emphasis.value?.points.has(name)
/** Does the focus pick out elements (facts or marks), not only points? Then the rest recedes. */
const focusing = computed(() => !!props.focus?.facts.length || !!props.focus?.marks?.length)
const dimPoint = (name: string) => !!emphasis.value && focusing.value && !emphasis.value.points.has(name)

function hoverElement(el: ElementRef | null) {
  emit('hover-element', el ? { facts: el.facts, mark: el.mark } : null)
}

function hoverPoint(name: string | null) {
  if (dragging.value) return
  hovered.value = name
  emit('hover-point', name)
}

/** The point touched (hovered, or held while dragging): its route is shown. */
const hovered = ref<string | null>(null)
const touched = computed(() => dragging.value ?? hovered.value ?? props.touch ?? null)

/** The loci the construction used to place the touched point, at the current positions. */
function helpersFor(coords: Map<string, Point>, point = touched.value): Helper[] {
  if (!planning.value || !point) return []
  const out: Helper[] = []
  for (const step of local.value!.plan.steps) {
    if (step.point !== point) continue
    const loci = step.kind === 'on' ? [step.locus] : step.kind === 'meet' ? step.loci : []
    for (const locus of loci) {
      const curve = curveNear(locus, coords, coords.get(step.point)!, local.value!.plan.plane)
      if (!curve) continue
      out.push(curve.kind === 'line'
        ? { point: step.point, kind: 'line', p: curve.p, d: curve.d, ray: curve.ray }
        : curve.kind === 'path' ? { point: step.point, kind: 'path', path: curve }
        : { point: step.point, kind: 'circle', c: curve.c, r: curve.r })
    }
  }
  return out
}

// ── the construction, animated (prop `animate`) ──

/** While animating, how many of the plan's steps are drawn (the last one with its loci); null when done. */
const revealed = ref<number | null>(null)
let revealTimer: ReturnType<typeof setInterval> | null = null
/** Each step's time, in ms, and the most a whole construction may take. */
const STEP_MS = 140, MAX_MS = 1400
function stopReveal() {
  if (revealTimer) clearInterval(revealTimer)
  revealTimer = null
  revealed.value = null
}
function startReveal() {
  stopReveal()
  // The incoming construction's steps: this runs before the construction reaches `local`.
  const count = () => props.construction?.plan.steps.length ?? 0
  const steps = count()
  if (!props.animate || !props.usePlanner || steps < 2) return
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  revealed.value = 1
  revealTimer = setInterval(() => {
    if (revealed.value === null || revealed.value >= count()) { stopReveal(); return }
    revealed.value++
  }, Math.min(STEP_MS, MAX_MS / steps))
}
// A new construction (by its steps, not a recomputation with the same ones) is drawn afresh; not one
// this diagram made itself, re-ordering the plan so that a determined point can be dragged.
watch(() => props.construction?.plan.steps.map(s => s.point).join(' ') ?? '', (key, old) => {
  if (key && key !== old) { if (props.construction?.plan !== local.value?.plan) startReveal() }
  else if (!key) stopReveal()
})

// ── the pen: a new line, circle or segment is drawn as a pen would draw it ──

/**
 * On read-only pages, as the construction animation; its stroke takes most of a step. Kept while
 * dragging (the dash follows each stroke's length): turning it off and on would redraw every stroke.
 */
const pen = computed(() => !!props.animate)
const penMs = computed(() => {
  const steps = props.construction?.plan.steps.length ?? 0
  return revealed.value !== null && steps ? Math.round(0.9 * Math.min(STEP_MS, MAX_MS / steps)) : 320
})
/** A stroke's style with its length, which the pen's dash runs along (CSS `--len`). */
function inked(style: Record<string, string> | undefined, len: number) {
  return { ...(style ?? {}), '--len': `${Math.max(1, len).toFixed(1)}` }
}
/** Names for the elements, unique: two arms continued past one vertex share a name otherwise. */
const keys = computed(() => {
  const unique = (xs: readonly string[]) => {
    const seen = new Map<string, number>()
    return xs.map(x => { const n = seen.get(x) ?? 0; seen.set(x, n + 1); return n ? `${x}#${n}` : x })
  }
  const k = scene.value?.meta.keys
  return { lines: unique(k?.lines ?? []), circles: unique(k?.circles ?? []), conics: unique(k?.conics ?? []), segments: unique(k?.segments ?? []) }
})
/**
 * The lines, cut to the view (with a margin): they run far past it, so that a pen drawing the whole
 * of one would spend most of its stroke off the page.
 */
const penLines = computed(() => (scene.value?.lines ?? []).map(l => clipToView(l)))
function clipToView(l: number[]): number[] {
  if (l[5]) return l   // an arc, from rim to rim: within the view already
  const m = 40, [x0, y0, x1, y1] = l, dx = x1 - x0, dy = y1 - y0
  let lo = 0, hi = 1
  for (const [p, q] of [[-dx, x0 + m], [dx, viewportWidth.value + m - x0], [-dy, y0 + m], [dy, viewportHeight.value + m - y0]]) {
    if (p === 0) { if (q < 0) return l; continue }
    const r = q / p
    if (p < 0) lo = Math.max(lo, r); else hi = Math.min(hi, r)
  }
  if (lo >= hi) return l
  return [x0 + lo * dx, y0 + lo * dy, x0 + hi * dx, y0 + hi * dy, ...l.slice(4)]
}

const scene = computed(() => {
  const witness = activeWitness.value, t = displayTransform.value
  if (!props.figure || !witness || !t) return null
  let coords = witness.coords
  let helpers: Helper[] = []
  const shown = revealed.value
  if (shown !== null && planning.value && !dragging.value) {
    // The points placed so far, and the loci that place the newest.
    const steps = local.value!.plan.steps.slice(0, shown)
    coords = new Map(steps.flatMap(s => witness.coords.has(s.point) ? [[s.point, witness.coords.get(s.point)!] as [string, Point]] : []))
    try { helpers = helpersFor(witness.coords, steps[steps.length - 1]?.point) } catch { /* draw without */ }
  } else {
    try { helpers = helpersFor(witness.coords) } catch { /* a step whose points are missing: draw without */ }
  }
  const base = buildScene(props.figure, coords, t, viewportWidth.value, viewportHeight.value, TICK, helpers, local.value?.plan.plane, shownModel.value, turn.value ?? undefined)
  const points = base.points.map(p => {
    const kind = kindOf(p.name)
    return { ...p, kind, aux: isAuxiliary(p.name), label: displayName(p.name), title: say('figure.point', { point: displayName(p.name), how: TITLES[kind] }) }
  })
  return { ...base, points }
})

// ── dragging ──

function animateToTransform(from: RenderTransform, to: RenderTransform, durationMs = 220) {
  if (animationFrame) cancelAnimationFrame(animationFrame)
  const start = performance.now()
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / durationMs)
    const e = 1 - Math.pow(1 - t, 3)
    const mix = (a: number, b: number) => a + (b - a) * e
    animatedTransform.value = {
      minX: mix(from.minX, to.minX), minY: mix(from.minY, to.minY), scale: mix(from.scale, to.scale),
      offsetX: mix(from.offsetX, to.offsetX), offsetY: mix(from.offsetY, to.offsetY),
    }
    animationFrame = t < 1 ? requestAnimationFrame(step) : null
  }
  animationFrame = requestAnimationFrame(step)
}

/** A drag that starts off the points turns the globe. */
function startTurning(e: PointerEvent) {
  if (!turn.value) return
  e.preventDefault()
  turning.value = true
  let [x, y] = [e.clientX, e.clientY]
  const onMove = (ev: PointerEvent) => {
    if (ev.pointerId !== e.pointerId || !turn.value || !displayTransform.value) return
    turn.value = turned(turn.value, ev.clientX - x, ev.clientY - y, displayTransform.value)
    ;[x, y] = [ev.clientX, ev.clientY]
  }
  const onUp = (ev: PointerEvent) => {
    if (ev.pointerId !== e.pointerId) return
    turning.value = false
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerup', onUp)
    document.removeEventListener('pointercancel', onUp)
  }
  document.addEventListener('pointermove', onMove)
  document.addEventListener('pointerup', onUp)
  document.addEventListener('pointercancel', onUp)
}

function startInteraction(e: PointerEvent) {
  if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
  stopReveal()
  const target = (e.target as Element | null)?.closest('[data-point]') as SVGGElement | null
  const point = target?.dataset.point
  const witness = activeWitness.value
  const svgEl = target?.ownerSVGElement
  if (!point && scene.value?.ball) { startTurning(e); return }
  if (!point || !witness || !svgEl) return
  e.preventDefault()

  // A point the construction determines can still be dragged if another order of construction
  // makes it free without losing any fact.
  if (planning.value && !draggable(local.value!.plan, point)) {
    if (!canFree(local.value!, point)) return
    // In the plane the figure is drawn in (a plan made without it would be the Euclidean plane's).
    const alt = planConstruction(local.value!.model, { free: [point], plane: local.value!.plan.plane })
    const r = realise(alt, { previous: witness.coords })
    if (!r.valid) return
    local.value = { ...local.value!, plan: alt, params: r.params }
  }

  const transform = displayTransform.value ?? fit(witness)
  if (!transform) return
  frozenTransform.value = transform
  dragging.value = point
  const far = !!scene.value?.points.find(p => p.name === point)?.far   // on a globe, it stays on its side
  const rect = svgEl.getBoundingClientRect()

  function onMove(ev: PointerEvent) {
    if (ev.pointerId !== e.pointerId) return
    const x = (ev.clientX - rect.left) * (viewportWidth.value / rect.width), y = (ev.clientY - rect.top) * (viewportHeight.value / rect.height)
    const infinity = local.value?.plan.plane?.domain.infinity, spot = scene.value?.infinity
    const world = planning.value && infinity && spot && !!spot.far === far && Math.hypot(x - spot.x, y - spot.y) < (shownModel.value.globe ? 12 : 44) ? infinity
      : shownModel.value.globe && turn.value ? placeAt(x, y, turn.value, transform!, far) : toPlanning(screenToWorld(x, y, transform!))
    if (planning.value) {
      local.value = { ...local.value!, params: dragConstruction(local.value!.plan, local.value!.params, point!, world, lastCoords) }
      return
    }
    const warmStart = new Map(witness!.coords)
    warmStart.set(point!, world)
    try { draggedWitness.value = solve(props.construction!.model, 0, warmStart, new Map([[point!, world]]), props.construction!.plan.plane) }
    catch { draggedWitness.value = { coords: warmStart, energy: witness!.energy } }
  }

  function onUp(ev: PointerEvent) {
    if (ev.pointerId !== e.pointerId) return
    if (planning.value) emit('update:construction', { ...local.value!, coords: lastCoords })
    dragging.value = null
    const from = frozenTransform.value
    frozenTransform.value = null
    draggedWitness.value = null
    const to = baseWitness.value ? fit(baseWitness.value) : null
    if (from && to) { animatedTransform.value = from; animateToTransform(from, to) }
    else animatedTransform.value = null
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerup', onUp)
    document.removeEventListener('pointercancel', onUp)
  }

  // Pointer events cover mouse, touch and pen alike.
  document.addEventListener('pointermove', onMove)
  document.addEventListener('pointerup', onUp)
  document.addEventListener('pointercancel', onUp)
}

// ── layout ──

function updateViewportSize() {
  const el = containerRef.value
  if (!el) return
  viewportWidth.value = Math.max(100, Math.round(el.clientWidth))
  viewportHeight.value = Math.max(100, Math.round(el.clientHeight))
}

onMounted(() => {
  updateViewportSize()
  resizeObserver = new ResizeObserver(updateViewportSize)
  if (containerRef.value) resizeObserver.observe(containerRef.value)
})

onUnmounted(() => {
  stopReveal()
  resizeObserver?.disconnect()
  if (animationFrame) cancelAnimationFrame(animationFrame)
})

// A construction arrives with where it was drawn: branches are kept from there, not from the last figure.
watch(() => props.construction, c => {
  if (c?.plan !== local.value?.plan) turn.value = null   // a new figure: turned afresh to show it
  local.value = c ?? null
  if (c?.coords) lastCoords = c.coords
}, { immediate: true })

// A new figure (not just its marks merging) starts afresh.
watch([() => props.figure?.points.join(' '), () => props.usePlanner], () => {
  draggedWitness.value = null
  frozenTransform.value = null
  animatedTransform.value = null
}, { immediate: true })

watch([baseWitness, viewportWidth, viewportHeight, veilAt, () => props.floor, () => props.ceiling, shownModel], () => {
  if (frozenTransform.value || !baseWitness.value) return
  if (!turn.value && shownModel.value.globe) turn.value = facingFigure(baseWitness.value)
  animatedTransform.value = fit(baseWitness.value)
}, { immediate: true })

</script>

<style scoped>
.geometry-diagram {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  user-select: none;
}
.geometry-diagram svg { display: block; touch-action: none; }  /* a finger on the figure drags points, not the page */

.empty-diagram {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--dg-soft, #888);
}

/* ── lines and circles ── */
.crisp line, .crisp > circle, .crisp path.curve {
  fill: none;
  stroke: var(--dg-ink, #fff);
  stroke-width: var(--dg-stroke, 3);
}
.crisp .tick { stroke-width: var(--dg-stroke, 3); stroke-linecap: round; }
.crisp .arc, .ghost path { fill: none; stroke: var(--dg-ink, #fff); stroke-width: var(--dg-stroke, 3); stroke-linecap: round; }
.crisp .arc.square { stroke-linejoin: miter; stroke-linecap: butt; }
/* Arrows along parallel lines: chevrons with a rounded tip. */
.crisp .arc.arrow { stroke-linejoin: round; }
/* Supplements not side by side: open, dotted arcs, which never mean equal. */

/* The pen: a new stroke is drawn from one end to the other (its dash, as long as the stroke, slides
   into place). Only on insertion: an element already drawn keeps its node, so it is not redrawn. */
.crisp.pen line:not(.tick), .crisp.pen > circle, .crisp.pen path.curve {
  stroke-dasharray: var(--len) var(--len);
  animation: pen var(--pen-ms, 320ms) ease-out both;
}
@keyframes pen {
  from { stroke-dashoffset: var(--len); }
  to { stroke-dashoffset: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .crisp.pen line, .crisp.pen > circle, .crisp.pen path.curve { animation: none; stroke-dasharray: none; }
}

/* Behind a globe: seen through it, faint and fine. */
.behind { opacity: 0.32; --dg-stroke: 2; }
.pt.far .dot, .pt.far .ring { opacity: 0.45; }
.label.far { opacity: 0.5; }
.turns svg { cursor: grab; }
.turns.dragging svg { cursor: grabbing; }

/* The route: the loci that placed the touched point. Not the figure, so drawn apart: thin, dashed,
   in the accent colour. */
.crisp .route {
  fill: none;
  stroke: var(--dg-accent, #f40);
  stroke-width: 1.5;
  stroke-dasharray: 6 5;
  opacity: 0.9;
  pointer-events: none;
}

/* Behind the text the figure becomes a dotted ghost, like a construction pencilled in. */
.ghost line, .ghost circle, .ghost path.curve {
  fill: none;
  stroke: var(--dg-ink, #fff);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-dasharray: 0.1 10;
  opacity: 0.45;
}

/* The rim of the Poincaré disk: the edge of the plane, which no point reaches. Faint and fine, the
   plane inside it washed with a little ink, so the disk reads as the plane and the page round it not. */
.rim-side { fill: var(--dg-ink, #fff); fill-opacity: 0.05; stroke: none; pointer-events: none; }
.rim {
  fill: var(--dg-ink, #fff); fill-opacity: 0.05;
  stroke: var(--dg-ink, #fff); stroke-width: 1.2; stroke-opacity: 0.35;
  pointer-events: none;
}

/* A rim whose opposite points are one: an arrow on each half, both running the way they are joined. */
.joins { fill: none; stroke: var(--dg-soft, #888); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }

/* A finite plane, whole: its lines hardly there, fainter the more of them, and its points small and
   quiet, the ones on the figure's lines in ink. */
.diagram { pointer-events: none; }
.diagram path { fill: none; stroke: var(--dg-ink, #fff); stroke-linecap: round; stroke-linejoin: round; }
.every { stroke-width: 1.5; opacity: 0.32; }
/* The more lines, the finer they are drawn. */
.order-4 { --dg-stroke: 2.6; }
.order-5 { --dg-stroke: 2.4; }
.order-3 .every { opacity: 0.17; }
.order-4 .every { stroke-width: 1.2; opacity: 0.15; }
.order-5 .every { stroke-width: 1.2; opacity: 0.11; }
.frame { stroke-width: 1.2; stroke-dasharray: 3 6; opacity: 0.6; }
.frame.joined { stroke-width: 1.6; stroke-dasharray: none; opacity: 0.75; }
.crisp > circle.place { fill: var(--dg-soft, #888); stroke: var(--dg-paper, #000); stroke-width: 2; stroke-dasharray: none; animation: none; pointer-events: none; }
.crisp > circle.place.on { fill: var(--dg-ink, #fff); }

/* The point at infinity. */
.infinity { fill: var(--dg-soft, #888); font-size: 34px; pointer-events: none; }
.infinity.far { opacity: 0.5; }

/* Triangles of one area: hatched in the ink, light enough that lines read over them. */
.crisp .fill { stroke: none; transition: opacity 0.15s; }
.hatch-line { stroke: var(--dg-ink, #fff); stroke-width: 1.7; opacity: 0.6; }

/* ── hovering an element ── */
.hits line, .hits circle, .hits path { fill: none; stroke: transparent; stroke-width: 14; pointer-events: stroke; }
.hits path.hit-fill { fill: transparent; stroke: none; pointer-events: fill; }

/* ── points ── */
.pt { cursor: grab; }
.pt.locked { cursor: default; }
.dragging, .dragging .pt { cursor: grabbing; }

.pt .hit { fill: transparent; }
.pt .ring {
  fill: none;
  stroke: var(--dg-accent, #f40);
  stroke-width: 2.5;
  opacity: 0;
  transform: scale(0.6);
  transition: opacity 0.15s, transform 0.15s;
}
.pt .dot {
  fill: var(--dg-accent, #f40);
  stroke: var(--dg-paper, #000);
  stroke-width: 2.5;
  transition: transform 0.15s;
}
.pt .ring, .pt .dot { transform-box: fill-box; transform-origin: center; }

/* free: solid; slide: solid with a standing ring; determined: open; locked: small and quiet;
   solved: a pencilled asterisk, placed by the solver rather than by ruler and compass */
.pt.slide .ring { opacity: 0.5; transform: scale(0.75); }
.pt.fixed .dot, .pt.locked .dot { fill: var(--dg-paper, #000); stroke: var(--dg-accent, #f40); stroke-width: 3; }
.pt.locked .dot { transform: scale(0.8); }
/* A solved point: an asterisk pencilled in, over a halo in the paper colour so lines break around it. */
.asterisk path { fill: none; stroke: var(--dg-accent, #f40); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.asterisk path.under { stroke: var(--dg-paper, #000); stroke-width: 6; }

.pt:not(.locked):hover .ring, .pt.active .ring { opacity: 1; transform: scale(1); }
.pt:not(.locked):hover .dot, .pt.active .dot { transform: scale(1.3); }

.label {
  font-family: var(--dg-font, sans-serif);
  font-weight: 900;  /* the display face has one weight; a fallback family takes its heaviest */
  font-size: var(--dg-label-size, 24px);
  fill: var(--dg-accent, #f40);
  /* A halo in the paper colour, so lines break around the letters. */
  paint-order: stroke;
  stroke: var(--dg-paper, #000);
  stroke-width: 7px;
  stroke-linejoin: round;
  pointer-events: none;
}
.label.aux { font-size: calc(var(--dg-label-size, 24px) * 0.75); }

/* ── the focus: what is hovered in the source comes forward, the rest recedes ── */
.crisp line, .crisp > circle, .ghost line, .ghost circle { transition: opacity 0.15s, stroke-width 0.15s; }
.label, .pt { transition: opacity 0.15s; }
.label.dim, .pt.dim { opacity: 0.3; }
.pt.lit .ring { opacity: 1; transform: scale(1); }
.pt.lit .dot { transform: scale(1.3); }
</style>
