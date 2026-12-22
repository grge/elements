<template>
  <!-- What the library says of a word: its definition or axioms, what concludes it, what assumes it. -->
  <div class="statements" :style="{ '--bands': columns.length }" :class="{ banded }">
    <div class="sheet">
      <div class="bands" aria-hidden="true"><span v-for="c in columns" :key="c.plane" :style="c.colours" /></div>
      <template v-for="g in groups" :key="g.id">
        <h2 class="heading">
          <button :aria-expanded="!folded.has(g.id)" @click="fold(g.id)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="folded.has(g.id) ? 'M9 5L16 12L9 19' : 'M5 9L12 16L19 9'" /></svg>{{ g.title }}<span class="count">{{ g.count }}</span>
          </button>
        </h2>
        <template v-if="!folded.has(g.id)">
          <template v-for="part in g.parts" :key="part.id">
            <h3 v-if="part.module" class="heading">
              <button :aria-expanded="!folded.has(part.id)" @click="fold(part.id)">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="folded.has(part.id) ? 'M9 5L16 12L9 19' : 'M5 9L12 16L19 9'" /></svg>{{ moduleTitle(part.module) }}<span class="count">{{ part.rows.length }}</span>
              </button>
            </h3>
            <template v-if="!folded.has(part.id)">
              <div v-for="s in part.rows" :key="statementKey(s.item)" class="row" :class="{ current: statementKey(s.item) === current }">
                <span v-for="c in columns" :key="c.plane" class="cell" :style="c.colours">
                  <button v-if="markIn(c.plane, s)" class="mark" :class="CLASS[markIn(c.plane, s)!.sign]" :title="markIn(c.plane, s)!.why" @click="emit('choose', s)">{{ markIn(c.plane, s)!.sign }}</button>
                </span>
                <!-- The row chooses the statement; a word in it, with the key held, opens the word. -->
                <div
                  class="clause" role="button" tabindex="0" :aria-pressed="statementKey(s.item) === current"
                  @click="e => choose(e, s)" @keydown.enter.prevent="emit('choose', s)" @keydown.space.prevent="emit('choose', s)"
                  @pointermove="e => over(e, s)" @pointerleave="emit('hover', null)"
                >
                  <span v-if="s.item.kind === 'lemma'" class="ask">? </span><template v-for="(p, i) in predicates(s)" :key="i"><span class="atom" :data-name="p.name" :data-args="p.args.join(' ')"><span class="pred" :class="{ word: p.name === word }">{{ p.name }}</span><template v-for="(a, j) in p.args" :key="j">{{ ' ' }}<span class="arg" :class="{ lit: statementKey(s.item) === current && lit.includes(a) }" :data-point="a">{{ a }}</span></template></span>{{ i === 0 ? (predicates(s).length > 1 ? ': ' : '') : i < predicates(s).length - 1 ? ', ' : '' }}</template>
                </div>
                <a v-if="!part.module" class="module" :href="href({ kind: 'module', name: s.module })">{{ moduleTitle(s.module) }}</a>
              </div>
            </template>
          </template>
        </template>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { EditorHover } from './CodeEditor.vue'
import { moduleTitle, type WordStatements } from '../composables/useKB'
import { useRoute } from '../composables/useRoute'
import type { Mark } from '../standing/marks'
import { statementKey, type Statement } from '../standing/standing'
import { say } from '../text'

const props = defineProps<{
  word: string
  /** The module the word is at home in: its statements come first open. */
  home: string
  statements: WordStatements
  /** The planes, a band of marks each; coloured, when there are several. */
  columns: readonly { plane: string; colours?: Record<string, string> }[]
  markIn: (plane: string, s: Statement) => Mark | null
  /** The statement the figure draws, by its key. */
  current: string | null
  /** The points hovered in the figure. */
  lit: readonly string[]
}>()
const emit = defineEmits<{ choose: [s: Statement]; open: [word: string]; hover: [target: EditorHover] }>()

const { href } = useRoute()
const banded = computed(() => props.columns.some(c => c.colours))
const CLASS = { '✓': 'proved', '?': 'open', '✗': 'fails', '…': 'checking' } as const

/** More statements than this, from several modules, are folded by module. */
const FEW = 8

interface Part { id: string; module?: string; rows: Statement[] }
interface Group { id: string; title: string; count: number; parts: Part[] }
const groups = computed<Group[]>(() => {
  const { definition, axioms, concludes, assumes } = props.statements
  const all: [string, string, Statement[]][] = [
    ['definition', say('word.definition'), definition], ['axioms', say('word.axioms'), axioms],
    ['concludes', say('word.concludes'), concludes], ['assumes', say('word.assumes'), assumes],
  ]
  return all.filter(([, , rows]) => rows.length).map(([id, title, rows]) => {
    const modules = [...new Set(rows.map(s => s.module))]
    const parts = rows.length > FEW && modules.length > 1
      ? modules.map(m => ({ id: `${id}:${m}`, module: m, rows: rows.filter(s => s.module === m) }))
      : [{ id: `${id}:`, rows }]
    return { id, title, count: rows.length, parts }
  })
})

/** What is folded away: at first, of a group in parts, every module but the word's own (or the first). */
const folded = ref<ReadonlySet<string>>(new Set())
watch(() => props.word, () => {
  folded.value = new Set(groups.value.flatMap(g => {
    const open = g.parts.find(p => p.module === props.home) ?? g.parts[0]
    return g.parts.filter(p => p.module && p !== open).map(p => p.id)
  }))
}, { immediate: true })
function fold(id: string) {
  const next = new Set(folded.value)
  if (!next.delete(id)) next.add(id)
  folded.value = next
}

const predicates = ({ item }: Statement) => item.kind === 'lemma' ? [item.lemma.head, ...item.lemma.hypotheses] : [item.rule.head, ...item.rule.body]

function choose(e: MouseEvent, s: Statement) {
  const atom = (e.target as HTMLElement).closest<HTMLElement>('.pred')?.closest<HTMLElement>('.atom')
  if ((e.metaKey || e.ctrlKey) && atom?.dataset.name) emit('open', atom.dataset.name)
  else emit('choose', s)
}
/** What is under the pointer in the statement drawn, for the figure to bring forward. */
function over(e: PointerEvent, s: Statement) {
  if (statementKey(s.item) !== props.current) return
  const el = e.target as HTMLElement, point = el.closest<HTMLElement>('.arg')?.dataset.point, atom = el.closest<HTMLElement>('.atom')
  emit('hover', point ? { kind: 'name', name: point, line: -1 }
    : atom ? { kind: 'atom', name: atom.dataset.name!, args: atom.dataset.args!.split(' ').filter(Boolean), line: -1 } : null)
}
</script>

<style scoped>
.statements { overflow: auto; scrollbar-width: thin; scrollbar-color: var(--soft) transparent; font: var(--ed-size) / 1.5 var(--font-mono); }
.sheet { position: relative; min-height: 100%; box-sizing: border-box; padding-bottom: 1.5rem; --column: var(--ed-gutter); --left: calc(var(--bands) * var(--column)); }
.banded .sheet { --column: calc(var(--band) + 3px); }
/* The bands run the height of the page behind the rows' marks. */
.bands { position: absolute; inset: 0 auto 0 0; display: flex; }
.bands span { width: var(--band); margin-right: 3px; background: var(--paper); }
.statements:not(.banded) .bands { display: none; }

.heading { position: relative; margin: 0; padding-left: var(--left); }
.heading button {
  display: flex; align-items: center; gap: 0.5rem; padding: 0.9rem 0.6rem 0.4rem; background: none; border: 0; cursor: pointer; color: var(--ink);
  font: 900 1rem var(--font-display); letter-spacing: 0.04em; text-transform: uppercase; text-shadow: var(--halo);
}
h3.heading button { font: 600 0.9rem var(--font-mono); letter-spacing: 0; text-transform: none; padding: 0.4rem 0.6rem 0.3rem 1.6rem; color: var(--soft); }
.heading button:hover { color: var(--accent); }
.heading svg { width: 18px; height: 18px; }
.heading path { fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.count { font: 400 0.9rem var(--font-mono); color: var(--soft); letter-spacing: 0; }

.row { position: relative; display: grid; grid-template-columns: repeat(var(--bands), var(--column)) minmax(0, 1fr) auto; align-items: stretch; }
.cell { display: grid; place-items: center; width: 100%; color: var(--ink); }
.banded .cell { width: var(--band); }
.mark { width: 100%; height: 100%; background: none; border: 0; padding: 0; cursor: pointer; color: var(--ink); font: 700 1.05em var(--font-mono); text-shadow: var(--halo); }
.banded .mark { text-shadow: none; }
.mark.fails { color: var(--accent); }
.mark.open, .mark.checking { color: var(--soft); }
.mark.checking { animation: cm-pulse 1s infinite ease-in-out; }

.clause { padding: 0.25rem 0.6rem 0.25rem 2.6rem; text-indent: -2rem; cursor: pointer; text-shadow: var(--halo); }
.atom { white-space: nowrap; }
.pred { font-weight: 600; }
.pred.word { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 0.22em; }
.arg { color: var(--accent); }
.ask, .clause { color: var(--soft); }
.pred { color: var(--ink); }
.module { align-self: start; padding: 0.55rem 0.8rem 0 0.4rem; font-size: 0.66em; color: var(--soft); text-decoration: none; white-space: nowrap; text-shadow: var(--halo); }
.module:hover { text-decoration: underline; color: var(--ink); }
.clause:hover .pred.word { text-decoration-color: var(--accent); }
.clause:focus-visible, .mark:focus-visible, .heading button:focus-visible { outline: 3px solid var(--accent); outline-offset: -3px; }

/* The statement drawn: on ink. */
.row.current .clause, .row.current .module { background: var(--ink); color: var(--paper); text-shadow: none; }
.row.current .module { align-self: stretch; }
.row.current .pred, .row.current .ask { color: var(--paper); }
.row.current .arg { color: var(--accent-on-ink); }
.row.current .arg.lit { background: var(--accent-on-ink); color: var(--ink); border-radius: 2px; }

@media (max-width: 720px) {
  .module { display: none; }
  .row { grid-template-columns: repeat(var(--bands), var(--column)) minmax(0, 1fr); }
}
</style>
