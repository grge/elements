<template>
  <!-- The bar at the foot of the page: which plane the book is read in. Closed, it is a tab in the corner. -->
  <button v-if="!open" class="tab" :title="say('bar.open')" :aria-label="say('bar.open')" aria-expanded="false" @click="emit('toggle')">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15L12 8L19 15" /></svg>
  </button>
  <footer v-else class="bar" :class="{ tall: $slots.default }">
    <div class="plane-row">
    <h2>{{ say('bar.plane') }}</h2>
    <!-- One plane, or, with the columns pressed, any number of them side by side. -->
    <div class="planes" :role="several ? 'group' : 'radiogroup'" :aria-label="say('bar.plane')" @keydown="onKey">
      <button
        v-for="p in TILES" :key="p.id" ref="tiles" :role="several ? 'checkbox' : 'radio'" class="plane"
        :class="{ current: chosen(p.id), out: several && !chosen(p.id) }"
        :style="PLANE_COLOURS[p.id]" :title="p.name" :aria-label="p.name" :aria-checked="chosen(p.id)" :tabindex="several || chosen(p.id) ? 0 : -1"
        @click="choose(p.id)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="p.icon" /></svg>
        <span v-if="several" class="tick" aria-hidden="true">{{ chosen(p.id) ? '✓' : '' }}</span>
      </button>
    </div>
    <button class="columns" :class="{ on: several }" :title="say('bar.several')" :aria-label="say('bar.several')" :aria-pressed="several" @click="toggleSeveral">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4H20V20H4ZM9.3 4V20M14.7 4V20" /></svg>
    </button>
    <button v-if="several" class="all" :disabled="TILES.every(p => planes.includes(p.id))" @click="readIn(TILES.map(p => p.id))">{{ say('bar.all') }}</button>
    <span v-else class="name">{{ lookOf(current).name }}</span>
    <!-- A plane there is with fewer numbers: how many, ℝ for all of them. -->
    <template v-for="p in TILES" :key="p.id">
      <div v-if="chosen(p.id) && orders(p.id).length > 1" class="orders" :style="PLANE_COLOURS[p.id]" :role="several ? 'group' : 'radiogroup'" :aria-label="say('bar.order')">
        <button
          v-for="o in orders(p.id)" :key="o.id" :role="several ? 'checkbox' : 'radio'" :class="{ current: planes.includes(o.id) }"
          :title="o.name" :aria-label="o.name" :aria-checked="planes.includes(o.id)" @click="chooseOrder(o.id)"
        >{{ o.order ?? say('bar.real') }}</button>
      </div>
    </template>
    <!-- A plane that can be drawn two ways. -->
    <template v-for="c in MODEL_CHOICES" :key="c.plane">
      <div v-if="planes.includes(c.plane)" class="models" role="radiogroup" :aria-label="say('bar.model')">
        <button
          v-for="m in c.models" :key="m.id" role="radio" :class="{ current: settings[c.setting] === m.id }"
          :title="m.label" :aria-label="m.label" :aria-checked="settings[c.setting] === m.id" @click="Object.assign(settings, { [c.setting]: m.id })"
        ><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="m.icon" /></svg></button>
      </div>
    </template>
    </div>
    <!-- On the scratchpad, what the page is drawn with and proved from. -->
    <div v-if="$slots.default" class="rows"><slot /></div>
    <button class="close" :title="say('bar.close')" :aria-label="say('bar.close')" aria-expanded="true" @click="emit('toggle')">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9L12 16L19 9" /></svg>
    </button>
  </footer>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { say } from '../text'
import { lookOf, MODEL_CHOICES, PLANE_COLOURS, PLANE_LOOKS, TILES, tileOf } from '../composables/usePlanes'
import { useRoute, type PlaneId } from '../composables/useRoute'
import { settings } from '../composables/useSettings'
import { DEFAULT_PLANE } from '../planes'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ toggle: [] }>()

const { planes, readIn } = useRoute()
const current = computed(() => planes.value[0])

/** Are several planes chosen, or about to be? */
const several = ref(planes.value.length > 1)
/** The plane last read by itself, to go back to. */
let alone: PlaneId = planes.value.length === 1 ? planes.value[0] : DEFAULT_PLANE.id as PlaneId
watch(planes, ps => { if (ps.length > 1) several.value = true; else alone = ps[0] })
function toggleSeveral() {
  several.value = !several.value
  if (!several.value) readIn([planes.value.includes(alone) ? alone : planes.value[0]])
}
/** Is a tile's plane being read in, or a finite one under it? */
const chosen = (tile: PlaneId) => planes.value.some(p => tileOf(p) === tile)
/** The planes under a tile, by how many numbers they have. */
const orders = (tile: PlaneId) => PLANE_LOOKS.filter(p => tileOf(p.id) === tile)
/** Read in this tile's plane; or, of several, with or without what is under it. The last one stays. */
function choose(tile: PlaneId) {
  if (!several.value) {
    if (chosen(tile)) return
    // From one finite plane to another of the same order, where there is one.
    return readIn([orders(tile).find(p => p.order === lookOf(current.value).order)?.id ?? tile])
  }
  const next = chosen(tile) ? planes.value.filter(p => tileOf(p) !== tile) : [...planes.value, tile]
  if (next.length) readIn(next)
}
function chooseOrder(id: PlaneId) {
  if (!several.value) return readIn([id])
  const next = planes.value.includes(id) ? planes.value.filter(p => p !== id) : [...planes.value, id]
  if (next.length) readIn(next)
}

/** The arrow keys go through the planes, as in any group of radio buttons. */
const tiles = ref<HTMLButtonElement[]>([])
function onKey(e: KeyboardEvent) {
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
  if (!step || several.value) return
  e.preventDefault()
  const n = TILES.length, i = (TILES.findIndex(p => p.id === tileOf(current.value)) + step + n) % n
  choose(TILES[i].id)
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
  position: relative; flex: none; display: flex; align-items: center; gap: 1.2rem; height: 84px; box-sizing: border-box; padding: 0 1.2rem 0 2.5rem;
  border-top: 8px solid var(--ink); background: var(--paper); color: var(--ink);
}
/* With rows of its own beside the planes, or, where there is no room, under them. */
.bar.tall { height: auto; min-height: 84px; flex-wrap: wrap; row-gap: 0; padding-block: 0.3rem; }
.plane-row { flex: none; display: flex; align-items: center; gap: 1.2rem; }
.rows { flex: 1 1 44rem; min-width: 0; padding-right: 3.2rem; }
.tall .close { position: absolute; right: 1.2rem; top: 0.3rem; }
h2 { margin: 0; font: 900 1rem var(--font-display); text-transform: uppercase; letter-spacing: 0.05em; }
.planes { display: flex; gap: 2px; }
.plane { position: relative; width: 46px; height: 52px; display: grid; place-items: center; background: var(--paper); color: var(--ink); }
.plane.current { box-shadow: inset 0 0 0 3px var(--ink); }
.plane:hover svg { color: var(--accent); }
.plane.out { opacity: 0.45; }
.plane.out:hover, .plane.out:focus-visible { opacity: 1; }
.tick {
  position: absolute; top: 4px; right: 4px; width: 11px; height: 11px; border: 1.5px solid var(--ink);
  font: 700 10px/11px var(--font-mono);
}
.columns { width: 44px; height: 44px; display: grid; place-items: center; background: none; color: var(--soft); }
.columns:hover { color: var(--accent); }
.columns.on { background: var(--ink); color: var(--paper); }
.all { background: none; color: var(--soft); font: 0.95rem var(--font-mono); min-height: 44px; }
.all:hover:not(:disabled) { color: var(--accent); }
.all:disabled { opacity: 0.5; cursor: default; }
.name { font: 0.95rem var(--font-mono); color: var(--soft); }
.orders { display: flex; background: var(--paper); }
.orders button { width: 34px; height: 44px; background: none; color: var(--soft); font: 700 1rem var(--font-mono); }
.orders button.current { color: var(--ink); box-shadow: inset 0 -3px 0 var(--accent); }
.orders button:hover { color: var(--accent); }
.models { display: flex; gap: 0.3rem; }
.models button, .close { width: 44px; height: 44px; display: grid; place-items: center; background: none; color: var(--soft); }
.models button.current { color: var(--ink); box-shadow: inset 0 -3px 0 var(--accent); }
.models button:hover, .close:hover { color: var(--accent); }
.close { margin-left: auto; }

@media (max-width: 720px) {
  .bar { gap: 0.7rem; padding: 0 0.4rem 0 1rem; height: 72px; }
  h2 { display: none; }
  .bar.tall { padding-block: 0.2rem; min-height: 72px; }
  .plane-row { gap: 0.7rem; min-height: 56px; }
  .rows { flex-basis: 100%; padding-right: 0.4rem; }
  .tall .close { right: 0.4rem; }
  .plane { width: 42px; height: 46px; }
  .name { font-size: 0.8rem; }
  .models { gap: 0; }
  .models button { width: 34px; }
  .orders button { width: 28px; }
}
/* No room for the name beside the models: the tile and the colour say it. */
@media (max-width: 420px) {
  .name:has(+ .models, + .orders), .bar:has(.models, .orders) .all { display: none; }
  .plane-row { flex: 0 1 auto; min-width: 0; gap: 0.2rem; overflow-x: auto; }
  /* The orders under the tiles. */
  .bar:has(.orders) { height: auto; min-height: 72px; }
  .plane-row:has(.orders) { flex: 1; flex-wrap: wrap; padding-block: 0.2rem; }
  .models button { width: 28px; }
  .plane { width: 26px; flex: none; }
  .plane svg { width: 20px; }
  .orders button { width: 40px; height: 40px; }
  .plane-row:has(.orders) .columns { margin-right: 3rem; }
  .columns, .models, .orders { flex: none; }
  .columns { width: 30px; }
}
@media (max-width: 385px) {
  .plane { width: 23px; }
  .models button { width: 24px; }
  .close { flex: none; }
}
</style>
