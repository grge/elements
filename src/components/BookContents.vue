<template>
  <!-- The book's contents: its chapters, their modules, and the words each module is the first to define. -->
  <div ref="root" class="book" @scroll.passive="onScroll">
    <nav class="side" :aria-label="say('contents.chapters')">
      <a class="side-scratch" :href="href({ kind: 'scratch' })">{{ say('masthead.scratch') }}</a>
      <ol>
        <li v-if="front">
          <a
            class="side-chapter" :class="{ current: here === FRONT }" :aria-current="here === FRONT || undefined"
            :href="href({ kind: 'contents' })" @click.exact.prevent="scrollTo(FRONT, 'smooth')"
          >{{ lookOf(front.id).name }}</a>
        </li>
        <li v-for="c in chapters" :key="c.id">
          <a
            class="side-chapter" :class="{ current: c.id === here }" :aria-current="c.id === here || undefined"
            :href="href({ kind: 'chapter', name: c.id })" @click.exact.prevent="scrollTo(c.id, 'smooth')"
          >{{ c.title }}</a>
          <ol v-if="c.id === here && c.modules.length">
            <li v-for="m in c.modules" :key="m.id"><a class="side-module" :href="href({ kind: 'module', name: m.id })">{{ m.title }}</a></li>
          </ol>
        </li>
      </ol>
    </nav>

    <main class="chapters">
      <GeometryFront v-if="front" :data-chapter="FRONT" class="chapter" :plane="front" :kb="kb" />
      <section v-for="c in chapters" :key="c.id" :data-chapter="c.id" class="chapter">
        <h2>{{ c.title }}</h2>
        <p v-for="(p, i) in c.prose" :key="i" class="prose">{{ p }}</p>
        <div class="modules">
        <div v-for="m in c.modules" :key="m.id" class="module" :style="{ '--tiles': Math.max(1, m.words.length) }">
          <h3>
            <a :href="href({ kind: 'module', name: m.id })">{{ m.title }}</a>
            <!-- With several planes, those it holds in. -->
            <span v-if="readings.length > 1" class="holds">
              <i v-for="r in readings.filter(r => !r.theory || r.theory.has(m.id))" :key="r.plane.id" role="img" :style="PLANE_COLOURS[r.plane.id]" :title="lookOf(r.plane.id).name" :aria-label="lookOf(r.plane.id).name" />
            </span>
          </h3>
          <div class="tiles">
            <a v-for="w in m.words" :key="w.name" class="tile" :href="href({ kind: 'word', name: w.name })">
              <FigureThumb :thumbnail="thumbnails.get(w.name)" :fallback="w.args.join(' ')" />
              <span class="tile-name">{{ w.name }}</span>
              <span class="tile-args">{{ w.args.join(' ') }}</span>
            </a>
            <!-- A module with no words of its own is all theorem: its figure. -->
            <a v-if="!m.words.length" class="tile" :href="href({ kind: 'module', name: m.id })" :aria-label="m.title">
              <FigureThumb :thumbnail="thumbnails.get(moduleKey(m.id))" />
            </a>
          </div>
        </div>
        </div>
        <div v-if="c.id === YOURS" class="tiles">
          <a v-for="w in yours" :key="w.name" class="tile" :href="href({ kind: 'yours', name: w.name })">
            <FigureThumb :thumbnail="thumbnails.get(w.name)" :fallback="w.args.join(' ')" />
            <span class="tile-name">{{ w.name }}</span>
            <span class="tile-args">{{ w.args.join(' ') }}</span>
          </a>
          <button class="tile new" @click="emit('new')">{{ say('contents.new') }}</button>
        </div>
      </section>
    </main>
  </div>
</template>

<script lang="ts">
/** Where the contents were last scrolled to, for coming back to them. */
let lastTop = 0
/** The reader's own words, as a chapter after the book's. */
export const YOURS = 'yours'
</script>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import FigureThumb from './FigureThumb.vue'
import GeometryFront from './GeometryFront.vue'
import { say } from '../text'
import { useRoute } from '../composables/useRoute'
import { moduleKey, ofModule, useThumbnails, type Reading, type ThumbnailOf } from '../composables/useThumbnails'
import { moduleTitle, type PredicateEntry } from '../composables/useKB'
import type { OrderedChapter } from '../language/chapters'
import type { KnowledgeBase } from '../logic/inference'
import { lookOf, PLANE_COLOURS } from '../composables/usePlanes'

const props = defineProps<{
  /** The chapters, in the plane's order, each with the modules it has there. */
  book: readonly OrderedChapter[]
  words: readonly PredicateEntry[]
  /** The planes the book is read in, and its figures drawn in. */
  readings: readonly Reading[]
  /** The library and the reader's rules. */
  kb: KnowledgeBase
  /** The chapter to open at, if one was asked for; otherwise where the contents were left. */
  at?: string
}>()
const emit = defineEmits<{ new: [] }>()

const { href } = useRoute()
/** Read in one geometry, the contents open with its front page. */
const FRONT = 'front'
const front = computed(() => props.readings.length === 1 ? props.readings[0].plane : null)
const wordsOf = (id: string) => props.words.filter(w => w.namespace === id)
const yours = computed(() => wordsOf('user'))
const chapters = computed(() => [
  ...props.book.map(({ chapter, modules }) => ({
    id: chapter.id, title: chapter.title,
    prose: chapter.prose.split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ')),
    modules: modules.map(id => ({ id, title: moduleTitle(id), words: wordsOf(id) })),
  })),
  { id: YOURS, title: say('contents.yours'), prose: [], modules: [] },
])

// ── the chapter being read: the last whose top has passed the top of the page ──

const root = ref<HTMLElement | null>(null)
const here = ref(front.value ? FRONT : chapters.value[0]?.id)
const sections = () => [...root.value?.querySelectorAll<HTMLElement>('[data-chapter]') ?? []]
function onScroll() {
  const el = root.value
  if (!el) return
  lastTop = el.scrollTop
  const top = el.getBoundingClientRect().top + 140
  const passed = sections().filter(s => s.getBoundingClientRect().top <= top)
  // At the foot of the page the last chapter is too short to reach the top.
  const last = el.scrollTop + el.clientHeight >= el.scrollHeight - 2 ? sections().at(-1) : undefined
  here.value = (last ?? passed.at(-1) ?? sections()[0])?.dataset.chapter ?? here.value
}
function scrollTo(id: string, behavior: ScrollBehavior = 'instant') {
  sections().find(s => s.dataset.chapter === id)?.scrollIntoView({ behavior, block: 'start' })
}
onMounted(() => {
  if (props.at) scrollTo(props.at)
  else if (root.value) root.value.scrollTop = lastTop
  onScroll()
})
watch(() => props.at, at => { if (at) scrollTo(at) }, { flush: 'post' })
// Other planes have other chapters, and several together no front page.
watch(chapters, onScroll, { flush: 'post' })

// ── thumbnails: every figure of the contents, those of the chapter being read first ──

const { thumbnails, request } = useThumbnails()
watch([here, chapters, () => props.readings], () => {
  const of = (c: typeof chapters.value[number]): ThumbnailOf[] =>
    c.id === YOURS ? yours.value : c.modules.flatMap((m): ThumbnailOf[] => m.words.length ? m.words.map(w => ({ name: w.name, args: w.args, home: m.id })) : [ofModule(m.id)])
  const at = Math.max(0, chapters.value.findIndex(c => c.id === here.value))
  request(props.readings, [...chapters.value.slice(at), ...chapters.value.slice(0, at)].flatMap(of))
}, { immediate: true })
</script>

<style scoped>
.book {
  --dg-ink: var(--ink); --dg-accent: var(--accent); --dg-paper: var(--paper);
  --tile: 150px; --gap: 0.9rem;
  height: 100%; overflow: auto; display: grid; grid-template-columns: 19rem minmax(0, 1fr); align-items: start;
  scrollbar-width: thin; scrollbar-color: var(--soft) transparent;
}
.holds { display: inline-flex; gap: 3px; margin-left: 0.6rem; vertical-align: middle; }
.holds i { width: 11px; height: 11px; background: var(--paper); }
ol { list-style: none; margin: 0; padding: 0; }
a { color: inherit; text-decoration: none; }

.side { position: sticky; top: 0; padding: 2rem 1rem 2rem 2.5rem; }
.side-scratch, .side-chapter {
  display: block; padding: 0.28rem 0;
  font: 900 1.05rem/1.25 var(--font-display); text-transform: uppercase; letter-spacing: 0.03em;
}
.side-scratch { color: var(--accent); margin-bottom: 1.4rem; }
.side-chapter { color: var(--soft); }
.side-chapter.current { color: var(--ink); }
.side-module { display: block; padding: 0.18rem 0; font: 0.8rem/1.4 var(--font-mono); color: var(--soft); }
.side li ol { padding: 0.15rem 0 0.7rem; }
.side a:hover { color: var(--accent); }

.chapters { padding: 0 2.5rem 6rem 1rem; }
.chapter { padding: 1.8rem 0 2.6rem; scroll-margin-top: -8px; }
.chapter + .chapter { border-top: 8px solid var(--ink); }
h2 { margin: 0 0 0.9rem; font: 900 2.2rem/1.1 var(--font-display); text-transform: uppercase; letter-spacing: 0.03em; }
.prose { margin: 0 0 0.8rem; max-width: 68ch; font: 0.9rem/1.6 var(--font-mono); color: var(--soft); }

/* Modules side by side, each as wide as its words, so that a chapter is seen at once. */
.modules { display: flex; flex-wrap: wrap; gap: 1.8rem 1.6rem; margin-top: 1.6rem; }
.module { width: calc(var(--tiles) * var(--tile) + (var(--tiles) - 1) * var(--gap)); max-width: 100%; border-top: 3px solid var(--ink); }
h3 { margin: 0; padding: 0.5rem 0 0.6rem; min-height: calc(2.5em + 1.1rem); font: 900 0.85rem/1.25 var(--font-display); text-transform: uppercase; letter-spacing: 0.03em; }
h3 a:hover { color: var(--accent); }

.tiles { display: flex; flex-wrap: wrap; gap: 1rem var(--gap); }
.tile {
  display: flex; flex-direction: column; align-items: flex-start; gap: 0.1rem; width: var(--tile);
  background: none; border: 0; padding: 0; color: var(--ink); text-align: left; cursor: pointer;
}
.tile :deep(.figure-thumb) { background: color-mix(in srgb, var(--ink) 6%, transparent); margin-bottom: 0.35rem; transition: background 0.15s; }
.tile:hover :deep(.figure-thumb) { background: color-mix(in srgb, var(--ink) 13%, transparent); }
.tile-name { font: 600 0.85rem/1.3 var(--font-mono); overflow-wrap: anywhere; }
.tile:hover .tile-name { color: var(--accent); }
.tile-args { font: 0.8rem var(--font-mono); color: var(--accent); }
.tile.new {
  justify-content: center; align-items: center; min-height: 96px; font: 0.85rem var(--font-mono); color: var(--soft);
  border: 2px dashed color-mix(in srgb, var(--ink) 25%, transparent);
}
.tile.new:hover { color: var(--ink); }

@media (max-width: 720px) {
  .book { display: block; }
  .side { position: static; padding: 1.2rem 1rem 1.6rem; border-bottom: 8px solid var(--ink); }
  .side li ol { display: none; }
  .side-chapter, .side-chapter.current { color: var(--ink); }
  .side-scratch { margin-bottom: 0.6rem; }
  .chapters { padding: 0 1rem 4rem; }
  .chapter { padding: 1.4rem 0 1.8rem; }
  h2 { font-size: 1.6rem; }
  /* Three figures across a phone. */
  .book { --gap: 0.7rem; --tile: calc((100vw - 2rem - 2 * var(--gap)) / 3); }
  .modules { gap: 1.4rem var(--gap); }
  h3 { font-size: 0.75rem; }
}
</style>
