<template>
  <!-- The modules the page is proved from: its `needs` line, or the whole book. The list opens above the bar. -->
  <div class="row">
    <h2>{{ say('bar.modules') }}</h2>
    <div class="chosen">
      <button v-for="m in needs" :key="m" class="chip" :title="say('bar.remove')" @click="toggle(m)">{{ moduleTitle(m) }}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18" /></svg></button>
      <span v-if="!needs.length" class="every">{{ say('bar.all') }}</span>
    </div>
    <button class="more" :class="{ on: open }" :title="say('bar.choose')" :aria-label="say('bar.choose')" :aria-expanded="open" @click="open = !open">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="open ? 'M5 12H19' : 'M12 5V19M5 12H19'" /></svg>
    </button>

    <section v-if="open" class="list" :aria-label="say('bar.modules')"><div class="columns">
      <div v-for="c in contents" :key="c.chapter.id" class="chapter">
        <h3>{{ c.chapter.title }}</h3>
        <button
          v-for="m in c.modules" :key="m" role="checkbox" :aria-checked="needs.includes(m)" :class="{ chosen: needs.includes(m), within: scope?.has(m) }"
          @click="toggle(m)"
        >{{ moduleTitle(m) }}</button>
      </div>
    </div></section>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { moduleTitle } from '../composables/useKB'
import type { OrderedChapter } from '../language/chapters'
import { say } from '../text'

const props = defineProps<{
  /** The modules named, and all they bring in (null: the whole book). */
  needs: readonly string[]
  scope: ReadonlySet<string> | null
  /** The chapters to choose from, as the planes have them. */
  contents: readonly OrderedChapter[]
}>()
const emit = defineEmits<{ 'update:needs': [modules: string[]] }>()

const open = ref(false)
const toggle = (m: string) => emit('update:needs', props.needs.includes(m) ? props.needs.filter(n => n !== m) : [...props.needs, m])

function onKey(e: KeyboardEvent) { if (e.key === 'Escape' && open.value) { open.value = false; e.preventDefault() } }
// Before the page's own, which would put a chosen statement away as well.
onMounted(() => window.addEventListener('keydown', onKey, true))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey, true))
</script>

<style scoped>
.row { display: flex; align-items: center; min-width: 0; }
h2 { flex: none; width: 7rem; margin: 0; font: 900 1rem var(--font-display); text-transform: uppercase; letter-spacing: 0.05em; }
button { border: 0; padding: 0; background: none; color: var(--ink); font: 0.95rem var(--font-mono); cursor: pointer; }
button:focus-visible { outline: 3px solid var(--accent); outline-offset: -3px; }
svg { display: block; width: 24px; height: 24px; }
path { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; }
.chosen { display: flex; align-items: center; gap: 0.4rem; min-width: 0; overflow-x: auto; scrollbar-width: none; }
.every { color: var(--soft); font: 0.95rem var(--font-mono); padding-right: 0.4rem; }
.chip { flex: none; display: flex; align-items: center; gap: 0.3rem; height: 32px; padding: 0 0.4rem 0 0.7rem; background: var(--ink); color: var(--paper); white-space: nowrap; }
.chip svg { width: 16px; height: 16px; }
.chip:hover { color: var(--accent); }
.more { flex: none; margin-left: 0.3rem; width: 44px; height: 44px; display: grid; place-items: center; color: var(--soft); }
.more:hover { color: var(--accent); }
.more.on { background: var(--ink); color: var(--paper); }

.list {
  position: absolute; left: 0; right: 0; bottom: 100%; z-index: 6; max-height: min(60vh, 34rem); overflow: auto; box-sizing: border-box;
  padding: 1.4rem 2.5rem 1.6rem;
  border-top: 8px solid var(--ink); background: var(--paper); color: var(--ink);
}
.columns { columns: 15rem; column-gap: 2rem; }
.chapter { break-inside: avoid; padding-bottom: 1.1rem; }
h3 { margin: 0 0 0.3rem; font: 900 0.85rem var(--font-display); text-transform: uppercase; letter-spacing: 0.05em; }
.chapter button { display: block; width: 100%; padding: 0.22rem 0.5rem; text-align: left; font-size: 0.88rem; color: var(--soft); }
.chapter button:hover { color: var(--accent); }
.chapter button.within { color: var(--ink); box-shadow: inset 3px 0 0 var(--ink); }
.chapter button.chosen { background: var(--ink); color: var(--paper); }
@media (max-width: 720px) {
  h2 { width: 5.6rem; font-size: 0.8rem; }
  .list { padding: 1rem 1rem 1.2rem; }
  .columns { columns: 10rem; column-gap: 1rem; }
  .chapter button { padding: 0.45rem 0.5rem; }
}
</style>
