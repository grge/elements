<template>
  <!-- The tools the figure is drawn with: each picked up or put away. -->
  <div class="row">
    <h2>{{ say('bar.tools') }}</h2>
    <div class="tools" role="group" :aria-label="say('bar.tools')">
      <button
        v-for="t in here" :key="t.id" class="tool" :class="{ away: putAway.has(t.id), lacking: lacking.has(t.id) }" role="checkbox"
        :aria-checked="!putAway.has(t.id)" :title="TOOL_LOOKS[t.id].name" :aria-label="TOOL_LOOKS[t.id].name" @click="toggle(t.id)"
      >
        <ToolGlyph :tool="t.id" />
        <span v-if="planes.length > 1" class="planes" aria-hidden="true"><i v-for="p in t.planes" :key="p" :style="PLANE_COLOURS[p]" /></span>
      </button>
    </div>
    <button
      class="set" :class="{ current: isEuclids }" :title="say('bar.euclid')" :aria-label="say('bar.euclid')" :aria-pressed="isEuclids"
      @click="keep(EUCLIDS)"
    ><ToolGlyph v-for="t in EUCLIDS" :key="t" :tool="t" /></button>
    <button class="all" :disabled="!putAway.size" @click="keep(TOOL_IDS)">{{ say('bar.all') }}</button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ToolGlyph from './ToolGlyph.vue'
import { PLANE_COLOURS } from '../composables/usePlanes'
import { putAway, TOOL_LOOKS } from '../composables/useTools'
import { EUCLIDS, TOOL_IDS, toolsIn, type ToolId } from '../figure/tools'
import type { Plane } from '../planes/plane'
import { say } from '../text'

const props = defineProps<{
  planes: readonly Plane[]
  /** Those the figure could be constructed with and lacks. */
  lacking: ReadonlySet<ToolId>
}>()

/** The tools any of the planes has, and which. */
const here = computed(() => {
  const has = props.planes.map(p => ({ id: p.id, tools: new Set(toolsIn(p)) }))
  return TOOL_IDS.map(id => ({ id, planes: has.filter(p => p.tools.has(id)).map(p => p.id) })).filter(t => t.planes.length)
})
const isEuclids = computed(() => here.value.every(t => putAway.value.has(t.id) !== EUCLIDS.includes(t.id)))

function keep(tools: readonly ToolId[]) { putAway.value = new Set(TOOL_IDS.filter(t => !tools.includes(t))) }
function toggle(id: ToolId) { keep(TOOL_IDS.filter(t => t === id ? putAway.value.has(t) : !putAway.value.has(t))) }
</script>

<style scoped>
.row { display: flex; align-items: center; min-width: 0; }
h2 { flex: none; width: 7rem; margin: 0; font: 900 1rem var(--font-display); text-transform: uppercase; letter-spacing: 0.05em; }
button { border: 0; padding: 0; background: none; color: var(--ink); cursor: pointer; }
button:focus-visible { outline: 3px solid var(--accent); outline-offset: -3px; }
.tools { display: flex; min-width: 0; overflow-x: auto; scrollbar-width: none; }
.tool { position: relative; flex: none; width: 36px; height: 46px; display: grid; place-items: center; }
.tool:hover, .set:hover { color: var(--accent); }
.tool.away .glyph { opacity: 0.3; }
.tool.lacking { outline: 3px dashed var(--accent); outline-offset: -3px; }
.tool.lacking .glyph { opacity: 0.7; }
.planes { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: center; gap: 1px; }
.planes i { width: 6px; height: 6px; background: var(--paper); }
.set { flex: none; display: flex; align-items: center; height: 34px; margin-left: 0.8rem; padding: 0 4px; box-shadow: inset 0 0 0 1.5px var(--soft); }
.set .glyph { width: 22px; height: 22px; }
.set.current { background: var(--ink); color: var(--paper); box-shadow: none; }
.all { flex: none; min-height: 44px; padding: 0 0.6rem; color: var(--soft); font: 0.95rem var(--font-mono); }
.all:hover:not(:disabled) { color: var(--accent); }
.all:disabled { opacity: 0.5; cursor: default; }
@media (max-width: 720px) {
  h2 { width: 5.6rem; font-size: 0.8rem; }
  .tool { height: 42px; }
}
</style>
