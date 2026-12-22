<template>
  <!-- The bar at the foot of the page: which plane the book is read in. Closed, it is a tab in the corner. -->
  <button v-if="!open" class="tab" :title="say('bar.open')" :aria-label="say('bar.open')" aria-expanded="false" @click="emit('toggle')">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15L12 8L19 15" /></svg>
  </button>
  <footer v-else class="bar">
    <h2>{{ say('bar.plane') }}</h2>
    <div class="planes" role="radiogroup" :aria-label="say('bar.plane')" @keydown="onKey">
      <button
        v-for="p in PLANE_LOOKS" :key="p.id" ref="tiles" role="radio" class="plane" :class="{ current: p.id === current }"
        :style="coloursOf(p)" :title="p.name" :aria-label="p.name" :aria-checked="p.id === current" :tabindex="p.id === current ? 0 : -1"
        @click="readIn([p.id])"
      ><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="p.icon" /></svg></button>
    </div>
    <span class="name">{{ lookOf(current).name }}</span>
    <!-- The hyperbolic plane can be drawn two ways. -->
    <div v-if="current === 'hyperbolic'" class="models" role="radiogroup" :aria-label="say('bar.model')">
      <button
        v-for="m in MODELS" :key="m.id" role="radio" :class="{ current: settings.model === m.id }"
        :title="m.label" :aria-label="m.label" :aria-checked="settings.model === m.id" @click="settings.model = m.id"
      ><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="MODEL_ICONS[m.id]" /></svg></button>
    </div>
    <button class="close" :title="say('bar.close')" :aria-label="say('bar.close')" aria-expanded="true" @click="emit('toggle')">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9L12 16L19 9" /></svg>
    </button>
  </footer>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { say } from '../text'
import { coloursOf, lookOf, MODEL_ICONS, PLANE_LOOKS } from '../composables/usePlanes'
import { useRoute } from '../composables/useRoute'
import { settings } from '../composables/useSettings'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ toggle: [] }>()

const { planes, readIn } = useRoute()
const current = computed(() => planes.value[0])
const MODELS = [{ id: 'disk', label: say('bar.disk') }, { id: 'half-plane', label: say('bar.half-plane') }] as const

/** The arrow keys go through the planes, as in any group of radio buttons. */
const tiles = ref<HTMLButtonElement[]>([])
function onKey(e: KeyboardEvent) {
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
  if (!step) return
  e.preventDefault()
  const n = PLANE_LOOKS.length, i = (PLANE_LOOKS.findIndex(p => p.id === current.value) + step + n) % n
  readIn([PLANE_LOOKS[i].id])
  tiles.value[i]?.focus()
}
</script>

<style scoped>
button { border: 0; padding: 0; cursor: pointer; }
button:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
svg { display: block; width: 26px; height: 26px; }
path { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

.tab {
  position: absolute; right: 0; bottom: 0; z-index: 5; width: 56px; height: 44px; display: grid; place-items: center;
  background: var(--ink); color: var(--paper);
}
.tab:hover { color: var(--accent); }

.bar {
  flex: none; display: flex; align-items: center; gap: 1.2rem; height: 84px; box-sizing: border-box; padding: 0 1.2rem 0 2.5rem;
  border-top: 8px solid var(--ink); background: var(--paper); color: var(--ink);
}
h2 { margin: 0; font: 900 1rem var(--font-display); text-transform: uppercase; letter-spacing: 0.05em; }
.planes { display: flex; gap: 2px; }
.plane { width: 46px; height: 52px; display: grid; place-items: center; background: var(--paper); color: var(--ink); }
.plane.current { box-shadow: inset 0 0 0 3px var(--ink); }
.plane:hover svg { color: var(--accent); }
.name { font: 0.95rem var(--font-mono); color: var(--soft); }
.models { display: flex; gap: 0.3rem; }
.models button, .close { width: 44px; height: 44px; display: grid; place-items: center; background: none; color: var(--soft); }
.models button.current { color: var(--ink); box-shadow: inset 0 -3px 0 var(--accent); }
.models button:hover, .close:hover { color: var(--accent); }
.close { margin-left: auto; }

@media (max-width: 720px) {
  .bar { gap: 0.7rem; padding: 0 0.4rem 0 1rem; height: 72px; }
  h2 { display: none; }
  .plane { width: 42px; height: 46px; }
  .name { font-size: 0.8rem; }
  .models { gap: 0; }
  .models button { width: 34px; }
}
/* No room for the name beside the models: the tile and the colour say it. */
@media (max-width: 420px) {
  .name:has(+ .models) { display: none; }
}
</style>
