<template>
  <!-- A geometry's front page, above its chapters: what it is, and a figure of its own, in the model it is shown in. -->
  <section class="front">
    <div class="says">
      <h1>{{ file.title }}</h1>
      <p v-for="(p, i) in prose" :key="i">{{ p }}</p>
    </div>
    <figure>
      <div class="canvas">
        <GeometryDiagram
          :figure="state.figure.value" :construction="state.construction.value" :use-planner="!state.solution.value" :solution="state.solution.value"
          :model="shown" :padding="44" animate @update:construction="state.setConstruction"
        />
      </div>
      <figcaption>
        <p>{{ capital(file.figure.text) }}</p>
        <p class="model">{{ capital(model.text) }}</p>
      </figcaption>
    </figure>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import GeometryDiagram from './GeometryDiagram.vue'
import { usePlaneFigure } from '../composables/usePlaneFigure'
import { MODEL_CHOICES } from '../composables/usePlanes'
import { settings } from '../composables/useSettings'
import { parseSource } from '../language/parser'
import type { KnowledgeBase } from '../logic/inference'
import { buildRuntimeState } from '../logic/runtime'
import { PLANE_FILES } from '../planes/files'
import { firstModel } from '../figure/view'
import type { Plane } from '../planes/plane'

const props = defineProps<{ plane: Plane; kb: KnowledgeBase }>()

const file = computed(() => PLANE_FILES[props.plane.id])
const prose = computed(() => file.value.prose.split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ')))
const capital = (s: string) => s[0].toUpperCase() + s.slice(1)

/** The model the plane is shown in, where it has more than one: chosen in the bar at the foot. */
const shown = computed(() => { const c = MODEL_CHOICES.find(m => m.plane === props.plane.id); return c && settings[c.setting] })
const model = computed(() => file.value.models.find(m => m.id === (shown.value ?? firstModel(props.plane).id)) ?? file.value.models[0])

const state = usePlaneFigure(computed(() => props.plane), {
  kb: computed(() => props.kb),
  runtime: computed(() => buildRuntimeState(props.kb, parseSource(file.value.figure.facts.replace(/,\s*/g, '\n')))),
  key: () => 'front',
  statement: ref([]), claim: ref(null), written: ref(true), scope: ref(null), away: ref(new Set<never>()), shown: ref({}),
}, ref([]))
</script>

<style scoped>
.front { display: grid; grid-template-columns: minmax(0, 11fr) minmax(0, 10fr); gap: 0 2.5rem; align-items: start; padding: 1.8rem 0 2.6rem; }
h1 { margin: 0 0 1.4rem; font: 900 clamp(1.9rem, 3.2vw, 3.2rem)/1.04 var(--font-display); text-transform: uppercase; letter-spacing: 0.02em; text-wrap: balance; }
p { margin: 0 0 0.9rem; font: 0.9rem/1.6 var(--font-mono); color: var(--soft); }
h1 + p { font-size: 1rem; color: var(--ink); }
figure { margin: 0; }
.canvas { position: relative; height: min(27rem, 58vh); }
.canvas > * { position: absolute; inset: 0; }
figcaption { margin-top: 1rem; }
figcaption p { font-size: 0.85rem; color: var(--ink); }
figcaption .model { color: var(--soft); }

/* In one column, the figure after the first paragraph. */
@media (max-width: 1080px) {
  .front { grid-template-columns: minmax(0, 1fr); }
  .says { display: contents; }
  .says p { order: 3; }
  .says h1 + p { order: 1; }
  figure { order: 2; margin: 0.6rem 0 1.4rem; }
}
@media (max-width: 720px) {
  .front { padding: 1.4rem 0 1.8rem; }
  /* A finger on the figure scrolls the page. */
  .canvas { height: 20rem; pointer-events: none; }
}
</style>
