<template>
  <!-- The page's figure in one plane: alone, behind the text; one of several, a pane in its plane's colours. -->
  <section class="plane-figure" :class="{ pane }" :style="pane ? PLANE_COLOURS[plane.id] : undefined" :aria-label="lookOf(plane.id).name">
    <GeometryDiagram
      class="figure"
      :figure="t.noFigure.value ? null : t.state.figure.value"
      :construction="t.state.construction.value"
      :model="shown"
      :use-planner="t.usingConstruction.value"
      :solution="t.state.solution.value"
      :veil="veil"
      :floor="floor"
      :ceiling="pane ? 24 : 0"
      :padding="pane ? 32 : 48"
      :focus="t.figureFocus.value"
      :touch="hovers.step.value"
      :animate="ws.readOnly.value"
      @update:construction="t.state.setConstruction"
      @hover-point="p => (t.pointHover.value = p)"
      @hover-element="e => (t.elementHover.value = e)"
    >
      <template #empty><span class="empty">{{ t.state.meaningless.value ? say('figure.unread') : t.state.impossible.value ? say('figure.none') : say('figure.empty') }}</span></template>
    </GeometryDiagram>
    <h2 v-if="pane" class="name">{{ lookOf(plane.id).name }}</h2>

    <footer ref="foot" class="foot">
      <!-- Why the chosen statement has the mark it has here. -->
      <p v-if="mark && !elementText" class="why" role="status"><b :class="{ fails: mark.sign === '✗' }">{{ mark.sign }}</b>{{ mark.why }}</p>
      <!-- How the figure was drawn, when that needs saying: a plate, set like the masthead. -->
      <div v-if="notice && !elementText" class="notice" :class="notice.level" role="status" :title="pane ? notice.text : undefined">
        <span class="notice-tag"><span v-if="notice.level === 'solved'" class="notice-star" aria-hidden="true">✱</span>{{ notice.tag }}</span>
        <span v-if="!pane" class="notice-body">{{ notice.text }}</span>
      </div>
      <p v-if="status" class="status">{{ status }}</p>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import GeometryDiagram from './GeometryDiagram.vue'
import { lookOf, MODEL_CHOICES, PLANE_COLOURS } from '../composables/usePlanes'
import { settings } from '../composables/useSettings'
import { useTether, type Hovers, type Tether } from '../composables/useTether'
import type { useWorkspace } from '../composables/useWorkspace'
import type { ToolId } from '../figure/tools'
import type { Plane } from '../planes/plane'
import type { Mark } from '../standing/marks'
import { say } from '../text'

const props = defineProps<{
  ws: ReturnType<typeof useWorkspace>
  plane: Plane
  hovers: Hovers
  /** One of several, side by side. */
  pane: boolean
  /** The chosen statement's mark in this plane. */
  mark?: Mark | null
  /** The page's own tether, for the first plane; any other has one of its own. */
  tether?: Tether
  /** Width of the text lying over the figure's left (none, for a pane). */
  veil: number
}>()

/** The way of drawing it chosen for this plane, where it has two. */
const shown = computed(() => { const c = MODEL_CHOICES.find(m => m.plane === props.plane.id); return c && settings[c.setting] })

const emit = defineEmits<{
  /** What the pointer is over in the figure, in the text: names, and lines (0-based). */
  lit: [at: { names: string[]; lines: number[] }]
  /** The tools put away that the figure would be constructed with. */
  lacking: [tools: ReadonlySet<ToolId>]
}>()

const t = props.tether ?? useTether(props.ws, props.ws.figureIn(computed(() => props.plane)), props.hovers)

const elementText = computed(() => t.elementInfo.value?.text)
const status = computed(() => elementText.value ?? t.unreadNote.value)
const notice = computed(() => t.notice.value)
watch(t.state.lacking, tools => emit('lacking', tools), { immediate: true })
watch([t.litNames, t.elementInfo], ([names, info]) => emit('lit', { names, lines: info?.lines ?? [] }))

// What is said at the figure's foot: the figure keeps its points above it.
const foot = ref<HTMLElement | null>(null)
const floor = ref(0)
watch([notice, () => props.mark], async () => {
  await nextTick()
  floor.value = (notice.value || props.mark) && foot.value ? foot.value.getBoundingClientRect().height + 16 : 0
}, { immediate: true, flush: 'post' })
</script>

<style scoped>
.plane-figure { position: absolute; inset: 0; }
.plane-figure.pane {
  position: relative; inset: auto; min-width: 0; min-height: 0; overflow: hidden; background: var(--paper); color: var(--ink);
  --halo: 0 0 2px var(--paper), 0 0 4px var(--paper), 0 0 7px var(--paper), 0 0 12px var(--paper);
  --dg-ink: var(--ink); --dg-paper: var(--paper); --dg-accent: var(--accent); --dg-soft: var(--soft);
}
.figure { position: absolute; inset: 0; }
.name {
  position: absolute; top: 0.7rem; left: 0.9rem; margin: 0; pointer-events: none;
  font: 900 1rem var(--font-display); letter-spacing: 0.04em; text-transform: uppercase; text-shadow: var(--halo);
}
.foot {
  position: absolute; z-index: 1; left: calc(v-bind(veil) * 1px + 1.5rem); right: 4.5rem; bottom: 0.8rem;
  display: flex; align-items: flex-end; flex-wrap: wrap; gap: 0.6rem 1.5rem;
  pointer-events: none;
}
.pane .foot { left: 0.9rem; right: 0.9rem; bottom: 0.6rem; }
.foot > * { pointer-events: auto; }
.status, .why { margin: 0; font: 0.85rem/1.4 var(--font-mono); color: var(--ink); text-shadow: var(--halo); }
.status { flex: 1; }
.why { font-size: 1.05rem; }
.why b { margin-right: 0.6rem; }
.why b.fails { color: var(--accent); }
.empty { color: var(--soft); font-family: var(--font-mono); padding-left: calc(v-bind(veil) * 1px); }

/* The notice: a plate in the masthead's manner, a tag in the display face and the words in mono.
   Solved: the tag a block of ink, the words on paper inside a rule of ink. An error: the whole plate
   in the accent, knocked out in the paper colour, with a hard offset shadow of ink, like a sticker
   slapped on the poster. */
.notice {
  flex: none; display: flex; align-items: stretch; max-width: min(100%, 44rem);
  font: 0.85rem/1.4 var(--font-mono);
  animation: notice-in 0.22s ease-out;
}
.notice-tag {
  flex: none; display: flex; align-items: center; gap: 0.4rem;
  padding: 0.35rem 0.8rem;
  font: 900 0.95rem var(--font-display); letter-spacing: 0.06em; text-transform: uppercase;
}
.notice-body { padding: 0.45rem 0.8rem; }
.notice-star { font-family: var(--font-mono); font-weight: 400; font-size: 1.15em; line-height: 1; }

.notice.solved .notice-tag { background: var(--ink); color: var(--paper); }
.notice.solved .notice-body { background: var(--paper); color: var(--ink); box-shadow: inset 0 0 0 3px var(--ink); }

.notice.error { background: var(--accent); color: var(--paper); box-shadow: 6px 6px 0 var(--ink); transform: rotate(-0.6deg); }
.notice.error .notice-tag { font-size: 1.15rem; }
.notice.error .notice-tag:has(+ .notice-body) { border-right: 3px solid var(--paper); }
.notice.error .notice-body { font-weight: 600; }
.pane .notice .notice-tag { font-size: 0.8rem; padding: 0.25rem 0.6rem; }

@keyframes notice-in { from { opacity: 0; translate: 0 6px; } }
</style>
