<template>
  <div class="page" :class="{ short, book: ws.mode.value === 'contents' }" :style="[pageColours, heightStyle]">
    <header class="masthead">
      <a class="wordmark" :href="href({ kind: 'contents' })">{{ say('masthead.name') }}</a>
      <nav v-if="ws.mode.value === 'contents'" class="views" :aria-label="say('contents.browse')">
        <a v-for="v in VIEWS" :key="v.kind" :href="href(v)" :class="{ current: v.kind === view }" :aria-current="v.kind === view || undefined">{{ v.label }}</a>
      </nav>
      <h1 v-else class="title">
        <template v-if="ws.mode.value === 'scratchpad'">{{ say('masthead.scratch') }}</template>
        <template v-else-if="ws.mode.value === 'page'">{{ moduleTitle(ws.selectedNamespace.value) }}</template>
        <template v-else>
          {{ ws.selectedPred.value }}
          <span v-for="(a, i) in headArgs" :key="i" class="arg">{{ a }}</span>
        </template>
      </h1>
      <!-- Where the page is: a word's module, a module's chapter. -->
      <a v-if="home" class="within" :href="href(home.route)">{{ home.title }}</a>
      <button v-if="ws.selectedNamespace.value === 'user'" class="quiet" @click="deleteWord">{{ say('masthead.delete') }}</button>

      <button
        class="quiet settings-toggle" :class="{ on: settingsOpen }" :aria-expanded="settingsOpen"
        @click="settingsOpen = !settingsOpen"
      >{{ say('masthead.settings') }}</button>
    </header>

    <template v-if="settingsOpen">
      <div class="settings-backdrop" @click="settingsOpen = false" />
      <section class="settings" role="dialog" :aria-label="say('settings.title')">
        <header class="settings-head">
          <h2>{{ say('settings.title') }}</h2>
          <button class="quiet" @click="settingsOpen = false">{{ say('settings.close') }}</button>
        </header>
        <div class="setting">
          <div class="setting-label">{{ say('settings.marks') }}</div>
          <div class="setting-options" role="radiogroup" :aria-label="say('settings.marks')">
            <button
              v-for="o in OPTIONS.marksAside" :key="o" role="radio" :class="{ current: settings.marksAside === o }"
              :aria-checked="settings.marksAside === o" @click="settings.marksAside = o"
            >{{ o === 'off' ? say('settings.marks-off') : say('settings.marks-faint') }}</button>
          </div>
        </div>
      </section>
    </template>

    <BookContents
      v-if="view === 'contents'" class="contents" :book="ws.contents.value" :words="ws.predicates.value" :readings="readings" :kb="ws.kb.value"
      :at="route.kind === 'chapter' ? route.name : undefined" @new="addUser"
    />
    <main v-else-if="ws.mode.value === 'contents'" class="contents words">
      <WordIndex
        v-if="view === 'index'" :rows="indexRows" :thumbnail="name => thumbnails.get(name)"
        @open="(name, ns) => open(wordRoute(name, ns))"
      />
      <WordGraph
        v-else :rows="indexRows" :lanes="lanes" :thumbnail="name => thumbnails.get(name)"
        @open="(name, ns) => open(wordRoute(name, ns))"
      />
    </main>

    <main v-else class="stage" :class="{ several }">
      <div class="figures" :class="`of-${readings.length}`">
        <PlaneFigure
          v-for="(p, i) in ws.planes.value" :key="i === 0 ? 'first' : p.id" :ws="ws" :plane="p" :hovers="hovers" :pane="several"
          :tether="i === 0 ? tether : undefined" :mark="chosenMarks[p.id]" :veil="several ? 0 : veil" @lit="at => (lit = at)" @lacking="ts => (lackingIn = { ...lackingIn, [p.id]: ts })"
        />
      </div>

      <section ref="textRef" class="text">
        <div v-if="several" class="heads" aria-hidden="true">
          <span v-for="p in readings" :key="p.plane.id" :style="PLANE_COLOURS[p.plane.id]"><svg viewBox="0 0 24 24"><path :d="lookOf(p.plane.id).icon" /></svg></span>
        </div>
        <StatementList
          v-if="ws.wordPage.value" class="list" :word="ws.selectedPred.value" :home="ws.selectedNamespace.value" :statements="ws.wordPage.value"
          :columns="bands" :mark-in="markIn" :current="current" :lit="lit.names"
          @choose="chooseStatement" @open="openByName" @hover="h => (hovers.source.value = h)"
        />
        <div v-else class="editor">
          <CodeEditor
            v-model="ws.text.value"
            :readonly="ws.readOnly.value"
            :columns="columns"
            :notes="notes"
            :predicates="completions"
            :known="knownNames"
            :error="ws.parseError.value"
            :highlight="lit.names"
            :highlight-lines="sourceLines"
            :placeholder="say('editor.placeholder')"
            @hover="h => (hovers.source.value = h)"
            @choose="chooseLine"
            @open="openByName"
            @reading="line => ws.setReadingLine(line)"
          />
        </div>
        <div v-if="prose.length" class="prose" :style="{ '--bands': bands.length }"><p v-for="(p, i) in prose" :key="i">{{ p }}</p></div>
        <ol v-if="!several && !ws.wordPage.value && !tether.noFigure.value && tether.planSteps.value.length" class="steps">
          <li
            v-for="(s, i) in tether.planSteps.value" :key="i"
            :class="{ failed: tether.failure.value?.step === i, touched: hovers.step.value === s.name, solved: s.solved }"
            @pointerenter="hovers.step.value = s.name" @pointerleave="hovers.step.value = null"
          ><PointKey :name="s.name" :kind="s.kind" /><b>{{ s.point }}</b><span>{{ s.how }}</span></li>
          <li
            v-for="(u, i) in tether.unconstructedFacts.value" :key="`u${i}`" class="unconstructed" :class="{ touched: hovers.fact.value === i, unmet: !u.holds }"
            @pointerenter="hovers.fact.value = i" @pointerleave="hovers.fact.value = null"
          >{{ u.text }}</li>
        </ol>
      </section>
    </main>

    <PlaneBar :open="barOpen" @toggle="barPinned = !barOpen">
      <template v-if="ws.mode.value === 'scratchpad'" #default>
        <ToolRow :planes="ws.planes.value" :lacking="lacking" />
        <ModuleRow :needs="ws.needs.value" :scope="ws.scope.value" :contents="ws.contents.value" @update:needs="ws.setNeeds" />
      </template>
    </PlaneBar>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, shallowRef, watch, onMounted, onBeforeUnmount } from 'vue'
import { OPTIONS, settings } from '../composables/useSettings'
import { coloursOf, lookOf, NEUTRAL, PLANE_COLOURS, tileOf } from '../composables/usePlanes'
import { say } from '../text'
import { book, order } from '../language/book'
import { DEFAULT_PLANE } from '../planes'
import { useWorkspace } from '../composables/useWorkspace'
import { useVerification } from '../composables/useVerification'
import { useStandings } from '../composables/useStandings'
import { useTether, type Hovers } from '../composables/useTether'
import { useThumbnails } from '../composables/useThumbnails'
import { moduleItems, moduleStatements, moduleTitle, type Namespace } from '../composables/useKB'
import { useRoute, type PlaneId, type Route } from '../composables/useRoute'
import { markOfVerdict, type Mark } from '../standing/marks'
import { statementKey, type Statement } from '../standing/standing'
import { theoryKb } from '../standing/theory'
import { vocabulary } from '../figure/vocabulary'
import PlaneBar from '../components/PlaneBar.vue'
import ToolRow from '../components/ToolRow.vue'
import ModuleRow from '../components/ModuleRow.vue'
import type { ToolId } from '../figure/tools'
import PlaneFigure from '../components/PlaneFigure.vue'
import PointKey from '../components/PointKey.vue'
import CodeEditor, { type EditorHover, type LineMark, type LineNote, type MarkColumn } from '../components/CodeEditor.vue'
import StatementList from '../components/StatementList.vue'
import BookContents, { YOURS } from '../components/BookContents.vue'
import WordIndex, { type IndexRow } from '../components/WordIndex.vue'
import WordGraph from '../components/WordGraph.vue'

const ws = useWorkspace()
const settingsOpen = ref(false)

// ── the planes the page is read in: one, whose colours are the page's, or several side by side ──

const readings = computed(() => ws.planes.value.map((plane, i) => ({ plane, theory: ws.theories.value[i], kb: theoryKb(ws.kb.value, ws.theories.value[i]) })))
const several = computed(() => readings.value.length > 1)
const pageColours = computed(() => several.value ? { ...coloursOf(NEUTRAL), '--accent-on-ink': '#ffc21f' }
  : { ...PLANE_COLOURS[ws.plane.value.id], '--accent-on-ink': ON_INK[tileOf(ws.plane.value.id as PlaneId)] })
/** The accent on a block of ink, where the page's own is too light to read. */
const ON_INK: Readonly<Record<string, string>> = { projective: '#8a5a00', affine: '#8a5200', euclidean: '#0a3fd0', hyperbolic: '#b01c12', sphere: '#6a2a9e', elliptic: '#8a5200', inversive: '#9a1259' }

// ── what is open, by the address (useRoute.ts) ──

const { route, planes, href, open } = useRoute()
type View = 'contents' | 'index' | 'graph'
/** The three ways to see the book: by chapter, and every word as a table or a graph. */
const VIEWS: { kind: View; label: string }[] = [
  { kind: 'contents', label: say('contents.contents') }, { kind: 'index', label: say('contents.index') }, { kind: 'graph', label: say('contents.graph') },
]
const view = computed<View | null>(() => ws.mode.value !== 'contents' ? null
  : route.value.kind === 'index' || route.value.kind === 'graph' ? route.value.kind : 'contents')
const wordRoute = (name: string, ns: Namespace): Route => ({ kind: ns === 'user' ? 'yours' : 'word', name })

// ── the bar at the foot: closed until another plane is wanted, or the scratchpad ──

/** Open or closed by the reader; null while they have not said. */
const barPinned = ref<boolean | null>(null)
const barOpen = computed(() => barPinned.value ?? (route.value.kind === 'scratch' || planes.value.join() !== DEFAULT_PLANE.id))

watch(route, (r, before) => {
  if (r.kind === 'scratch') ws.openScratchpad()
  else if (r.kind === 'module' && order.includes(r.name)) ws.openPage(r.name)
  else if (r.kind === 'word' || r.kind === 'yours') {
    const word = ws.predicates.value.find(p => p.name === r.name && (p.namespace === 'user') === (r.kind === 'yours'))
    if (word) ws.openPredicate(word.name, word.namespace)
    else ws.openContents()
  } else ws.openContents()
  if (r.kind === 'scratch' && before?.kind !== 'scratch') barPinned.value = null
}, { immediate: true })

/** Where the open page is in the book: a word in its module, a module in its chapter. */
const home = computed<{ title: string; route: Route } | null>(() => {
  const ns = ws.selectedNamespace.value
  if (!ns) return null
  if (ns === 'user') return { title: say('contents.yours'), route: { kind: 'chapter', name: YOURS } }
  if (ws.mode.value === 'predicate') return { title: moduleTitle(ns), route: { kind: 'module', name: ns } }
  const chapter = book.chapters.find(c => c.modules.includes(ns))?.chapter
  return chapter ? { title: chapter.title, route: { kind: 'chapter', name: chapter.id } } : null
})

// ── text over the figure: the diagram is told how wide the text column is ──

// On narrow screens the text sits above the figure instead of over it, so there is no veil.
const narrow = window.matchMedia('(max-width: 720px)')
const textRef = ref<HTMLElement | null>(null)
const veil = ref(0)
const measure = () => { veil.value = narrow.matches ? 0 : textRef.value?.offsetWidth ?? 0 }
let observer: ResizeObserver | null = null
// ── the page's height: what is actually visible, so it shrinks when a phone's keyboard opens ──

// 100vh ignores the on-screen keyboard (and on iPhone, Safari's toolbars), which hid the editor
// while typing. The visual viewport is what's left; while pinch-zoomed, keep the last height.
const visibleHeight = ref<number | null>(null)
const vv = window.visualViewport
function onViewport() {
  if (!vv || Math.abs(vv.scale - 1) > 0.01) return
  visibleHeight.value = Math.round(vv.height)
  if (window.scrollY) window.scrollTo(0, 0)
}
const heightStyle = computed(() => visibleHeight.value ? { height: `${visibleHeight.value}px` } : {})
/** Little height to spare (a phone with its keyboard up): the text takes priority over the steps. */
const short = computed(() => (visibleHeight.value ?? window.innerHeight) < 520)
onMounted(() => { onViewport(); vv?.addEventListener('resize', onViewport) })
onBeforeUnmount(() => vv?.removeEventListener('resize', onViewport))

onMounted(() => {
  observer = new ResizeObserver(measure)
  narrow.addEventListener('change', measure)
  // The text is there only while a page is open, not in the contents.
  watch(textRef, el => { observer?.disconnect(); if (el) observer?.observe(el); measure() }, { immediate: true })
})
onBeforeUnmount(() => {
  observer?.disconnect()
  narrow.removeEventListener('change', measure)
})

// ── the marks: how each statement stands in each plane (standing/marks.ts) ──

const { markIn: standingIn, want } = useStandings()
/** The library's statements on the page: a module's with their lines (0-based) and their proofs', or a word's. */
const lineStatements = computed(() => {
  if (ws.mode.value !== 'page') return []
  const known = new Map(moduleStatements(ws.selectedNamespace.value).map(s => [statementKey(s.item), s]))
  return ws.items.value.flatMap(item => {
    const s = item.kind === 'rule' || item.kind === 'lemma' ? known.get(statementKey(item)) : undefined
    return s ? [{ s, line: (item.sourceRef?.startLine ?? 1) - 1, steps: item.kind === 'lemma' ? (item.lemma.steps ?? []).map(p => p.line - 1) : [] }] : []
  })
})
const wordStatements = computed(() => { const w = ws.wordPage.value; return w ? [...w.definition, ...w.axioms, ...w.concludes, ...w.assumes] : [] })
watch([readings, lineStatements, wordStatements], ([rs, lines, word]) => want(rs, [...lines.map(l => l.s), ...word]), { immediate: true })
const markIn = (plane: string, s: Statement): Mark | null => {
  const r = readings.value.find(r => r.plane.id === plane)
  return r ? standingIn(r, s) : null
}

/** The reader's own text, checked in each plane. */
const ownText = computed(() => ws.mode.value !== 'contents' && !ws.readOnly.value ? ws.text.value : null)
const { verdicts } = useVerification(() => ownText.value, () => readings.value.map(r => ({ plane: r.plane.id, kb: r.kb })))

/** Each plane's marks, for the editor's gutters: in the plane's colours, when there are several. */
const bands = computed(() => readings.value.map(r => ({ plane: r.plane.id, colours: several.value ? PLANE_COLOURS[r.plane.id] : undefined })))
const columns = computed<MarkColumn[]>(() => bands.value.map(b => ({
  ...b,
  marks: ownText.value !== null ? (verdicts.value[b.plane] ?? []).map(v => ({ line: v.line, mark: markOfVerdict(v) }))
    : lineStatements.value.flatMap(({ s, line, steps }): LineMark[] => {
      const mark = markIn(b.plane, s)
      // The steps of a proof hold where the lemma it proves does; elsewhere they are not tried.
      return mark ? [{ line, mark }, ...(mark.sign === '✓' ? steps.map(l => ({ line: l, mark })) : [])] : []
    }),
})))
/** What is wrong with a line of the reader's own as it is written: the same in every plane. */
const notes = computed<LineNote[]>(() => {
  const seen = new Map<number, string>()
  for (const v of Object.values(verdicts.value).flat()) if (v.wrong && ownText.value !== null) seen.set(v.line, v.message)
  const unknown = ws.needs.value.filter(m => !order.includes(m))
  if (unknown.length) seen.set(ws.text.value.split('\n').findIndex(l => l.startsWith('needs')), say('syntax.needs-unknown', { word: unknown.join(', ') }))
  return [...seen].map(([line, message]) => ({ line, message }))
})
// A line that checks, in a plane, lends its marks to the figure there.
watch(columns, cs => { for (const c of cs) ws.setVerified(c.plane, c.marks.filter(m => m.mark.sign === '✓').map(m => m.line)) }, { immediate: true })

// ── the statement chosen: drawn by itself in every plane, with why it has the mark it has there ──

function chooseStatement(s: Statement) { ws.ask({ item: s.item, module: s.module }) }
/** Choose the statement a line of the page is in; again, to go back to the page's figure. */
function chooseLine(line: number) {
  const at = ws.items.value.find(i => i.sourceRef && line >= i.sourceRef.startLine - 1 && line <= i.sourceRef.endLine - 1)
  if (!at) return
  const start = at.sourceRef!.startLine - 1, module = ws.mode.value === 'page' ? ws.selectedNamespace.value : undefined
  if (ws.asked.value?.line === start) return ws.ask(null)
  if (at.kind === 'rule' || at.kind === 'lemma') ws.ask({ item: at, module, line: start })
  // A question about the page's own figure: what the page says is what it is asked of.
  else if (at.kind === 'ground-query') ws.ask({ item: { kind: 'lemma', lemma: { head: at.pred, hypotheses: ws.stated() } }, line: start })
}
const chosenMarks = computed<Readonly<Record<string, Mark | null>>>(() => {
  const a = ws.asked.value
  if (!a) return {}
  const s = a.line === undefined ? wordStatements.value.find(s => s.item === a.item) : undefined
  return Object.fromEntries(columns.value.map(c => [c.plane, s ? markIn(c.plane, s) : c.marks.find(m => m.line === a.line)?.mark ?? null]))
})
watch(chosenMarks, ms => ws.setCounterexamples(Object.fromEntries(Object.entries(ms).flatMap(([p, m]) => m?.coords ? [[p, m.coords]] : []))), { immediate: true })
/** On a word's page, the statement the figure draws: the one chosen, or the word's definition. */
const current = computed(() => {
  const item = ws.asked.value?.item ?? ws.wordPage.value?.definition[0]?.item
  return item ? statementKey(item) : null
})
/** What the book says of it, under the list. */
const prose = computed<string[]>(() => {
  const s = wordStatements.value.find(s => statementKey(s.item) === current.value)
  const doc = s && moduleItems(s.module).find(i => i === s.item)?.docComment
  return doc ? doc.split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ').trim()).filter(p => p && !/^[═─=\s]*$/.test(p)) : []
})
/** Esc closes the settings, or puts the chosen statement away; the editor takes it first, for its completions. */
function onKey(e: KeyboardEvent) {
  if (e.key !== 'Escape' || e.defaultPrevented) return
  if (settingsOpen.value) settingsOpen.value = false
  else ws.ask(null)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

// ── the text: completion, and what the masthead says ──

// Completion offers each predicate once, with its arguments and the start of its doc comment.
const completions = computed(() => {
  const seen = new Map<string, { name: string; args: string[]; doc?: string }>()
  for (const p of ws.predicates.value) if (!seen.has(p.name)) seen.set(p.name, { name: p.name, args: p.args, doc: p.doc })
  return [...seen.values()]
})
// Every name the knowledge base mentions; the editor marks a name outside it that the page uses once.
const knownNames = computed(() => new Set(ws.kb.value.allRules().flatMap(r => [r.head.name, ...r.body.map(b => b.name)])))

// The predicate's signature, as the contents show it (its definition's argument names).
const headArgs = computed(() => ws.signature.value ?? [])

// The contents' other views: every word the plane's book has, as an index, with what it can do
// (vocabulary.ts), or as the graph of what each word's definition rests on, in lanes by module.
const { thumbnails, request } = useThumbnails()
/** The modules of the contents, in order, then the reader's own words. */
const lanes = computed<[string, string][]>(() =>
  [...ws.contents.value.flatMap(c => c.modules).map(id => [id, moduleTitle(id)] as [string, string]), ['user', say('contents.yours')]])
const indexRows = computed<IndexRow[]>(() => {
  const preds = ws.predicates.value
  const title = new Map(lanes.value)
  return vocabulary(ws.kb.value).map(w => {
    const i = preds.findIndex(p => p.name === w.name)
    const p = preds[i]
    return {
      ...w, page: p?.namespace, doc: p?.doc,
      chapter: p ? title.get(p.namespace) ?? p.namespace : w.used ? say('index.no-clauses') : say('index.unused'),
      rank: i >= 0 ? i : preds.length + 1,
    }
  }).filter(r => !r.page || title.has(r.page)).sort((a, b) => a.rank - b.rank)
})
watch([view, readings], () => {
  if (view.value === 'index' || view.value === 'graph') request(readings.value, indexRows.value.filter(r => r.page).map(r => ({ name: r.name, args: r.args, home: r.page })))
}, { immediate: true })

function deleteWord() {
  ws.deleteSelected()
  open({ kind: 'chapter', name: YOURS })
}
function addUser() {
  const name = window.prompt(say('contents.new-name'))
  if (name && ws.newUserPredicate(name)) open({ kind: 'yours', name })
}

// ── the tether between text and figures (useTether.ts) ──

const hovers: Hovers = { source: ref<EditorHover>(null), step: ref(null), fact: ref(null) }
const tether = useTether(ws, ws.primary, hovers)
/** What the pointer is over in a figure, as the text has it. */
const lit = shallowRef<{ names: string[]; lines: number[] }>({ names: [], lines: [] })
/** The tools put away that each plane's figure lacks. */
const lackingIn = shallowRef<Readonly<Record<string, ReadonlySet<ToolId>>>>({})
const lacking = computed(() => new Set(ws.planes.value.flatMap(p => [...lackingIn.value[p.id] ?? []])))
const sourceLines = computed(() => {
  if (hovers.fact.value !== null) {
    const line = tether.unconstructedFacts.value[hovers.fact.value]?.line
    return line ? [line - 1] : []
  }
  if (lit.value.lines.length) return lit.value.lines
  // The statement drawn: the one chosen, or, on a page as written, the clause being read.
  const chosen = ws.asked.value?.line
  const drawn = chosen !== undefined ? ws.items.value.find(i => i.sourceRef?.startLine === chosen + 1)?.sourceRef
    : ws.mode.value === 'page' ? ws.drawnClause.value?.sourceRef : undefined
  return drawn ? Array.from({ length: drawn.endLine - drawn.startLine + 1 }, (_, i) => drawn.startLine - 1 + i) : []
})

function openByName(name: string) {
  const entry = ws.predicates.value.find(p => p.name === name && p.namespace !== 'user')
    ?? ws.predicates.value.find(p => p.name === name)
  if (entry) open(wordRoute(entry.name, entry.namespace))
}
</script>

<style>
/* Registered so that theme changes cross-fade instead of jumping. */
@property --paper { syntax: '<color>'; inherits: true; initial-value: #0a3fd0; }
@property --ink { syntax: '<color>'; inherits: true; initial-value: #ffffff; }
@property --accent { syntax: '<color>'; inherits: true; initial-value: #ffc21a; }
@property --soft { syntax: '<color>'; inherits: true; initial-value: #bfcdf3; }
</style>

<style scoped>
.page {
  --halo: 0 0 2px var(--paper), 0 0 4px var(--paper), 0 0 7px var(--paper), 0 0 12px var(--paper);

  --ed-ink: var(--ink);
  --ed-paper: var(--paper);
  --ed-pred: var(--ink);
  --ed-arg: var(--accent);
  --ed-punct: var(--soft);
  --ed-ink-readonly: var(--ink);
  /* Each face falls back to the nearest system face that keeps its role: a heavy grotesque for the
     display voice (asked for at 900, so a family without Archivo Black's single weight still shouts),
     and a modern system monospace rather than Courier. */
  --font-display: 'Archivo Black', 'Arial Black', 'Helvetica Neue', Arial, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, Consolas, 'Liberation Mono', 'Courier New', monospace;

  --ed-font: var(--font-mono);
  /* The book's running text: the clauses' own face, softer. */
  --ed-prose-font: var(--font-mono);
  --ed-prose-adjust: none;
  --ed-prose-size: 0.88em;
  --ed-prose: var(--soft);
  --ed-size: 19px;
  --ed-leading: 1.7;
  --ed-pad: 0.2rem 0;
  --ed-caret: var(--accent);
  --ed-selection: color-mix(in srgb, var(--accent) 35%, transparent);
  --ed-ok: var(--ink);
  --ed-bad: var(--accent);
  --ed-pending: var(--soft);
  --ed-mark-size: 1.15em;
  --ed-gutter: 2.4rem;
  --ed-halo: var(--halo);
  --ed-height: auto;
  /* A plane's band of marks, when several are side by side. */
  --band: 38px;

  --dg-ink: var(--ink);
  --dg-paper: var(--paper);
  --dg-accent: var(--accent);
  --dg-soft: var(--soft);
  --dg-stroke: 3.5;
  --dg-label-size: 26px;
  --dg-font: var(--font-display);

  display: flex; flex-direction: column;
  height: 100vh; height: 100dvh; overflow: hidden;
  background: var(--paper); color: var(--ink);
  transition: --paper 0.7s ease, --ink 0.7s ease, --accent 0.7s ease, --soft 0.7s ease;
}

/* ── masthead ── */
.masthead {
  position: relative; z-index: 2;
  display: flex; align-items: stretch; gap: 1.6rem;
  height: 76px; flex: none;
  background: var(--paper);
  border-bottom: 8px solid var(--ink);
}
.wordmark {
  display: flex; align-items: center;
  background: var(--ink); color: var(--paper); text-decoration: none;
  padding: 0 2rem;
  font: 900 1.7rem var(--font-display);
  letter-spacing: 0.04em; text-transform: uppercase;
}
.title {
  margin: 0; align-self: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  font: 900 2rem var(--font-display);
  letter-spacing: 0.04em; text-transform: uppercase;
}
.arg { color: var(--accent); margin-left: 0.8rem; text-transform: none; }
.within { align-self: center; color: var(--soft); font: 0.95rem var(--font-mono); text-underline-offset: 4px; white-space: nowrap; }
.within:hover { color: var(--ink); }
.masthead > .quiet { align-self: center; }

.settings-toggle { margin-left: auto; margin-right: 2rem; text-decoration-style: dotted; }
.settings-toggle.on { color: var(--ink); text-decoration-style: solid; }

/* ── settings: a card under the masthead, in the page's own colours ── */
.settings-backdrop { position: fixed; inset: 0; z-index: 6; }
.settings {
  position: fixed; z-index: 7; top: 92px; right: 1.5rem; width: min(380px, calc(100vw - 2rem));
  background: var(--paper); color: var(--ink); border: 2px solid var(--ink);
  box-shadow: 6px 6px 0 var(--ink); padding: 1rem 1.2rem 1.2rem;
}
.settings-head { display: flex; align-items: baseline; justify-content: space-between; }
.settings-head h2 { margin: 0; font: 900 1.1rem var(--font-display); letter-spacing: 0.04em; text-transform: uppercase; }
.settings-head { margin-bottom: 1rem; }
.setting + .setting { margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--soft); }
.setting-label { font: 400 0.75rem var(--font-mono); letter-spacing: 0.15em; text-transform: uppercase; margin-bottom: 0.5rem; }
.setting-options { display: inline-flex; border: 2px solid var(--ink); }
.setting-options button {
  background: none; border: 0; padding: 0.25rem 0.9rem; cursor: pointer; color: var(--ink);
  font: 0.85rem var(--font-mono);
}
.setting-options button + button { border-left: 2px solid var(--ink); }
.setting-options button.current { background: var(--ink); color: var(--paper); }
.setting-options button:not(.current):hover { color: var(--accent); }

/* ── stage: the figure fills it, the text floats over its left side ── */
.stage { position: relative; flex: 1; min-height: 0; }

/* ── several planes: the text beside its bands of marks, and a figure for each ── */
.stage.several { display: grid; grid-template-columns: minmax(380px, 46%) minmax(0, 1fr); }
.several .figures { order: 1; display: grid; gap: 3px; background: var(--ink); border-left: 8px solid var(--ink); min-height: 0; grid-auto-rows: minmax(0, 1fr); }
.several .figures.of-3, .several .figures.of-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.several .figures.of-3 > :last-child { grid-column: 1 / -1; }
/* Five or more: rows of three, the last filled out, their names smaller. */
.several .figures:not(.of-1, .of-2, .of-3, .of-4) { --dg-label-size: 18px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.several .figures:not(.of-1, .of-2, .of-3, .of-4) > :last-child:nth-child(3n + 1) { grid-column: span 3; }
.several .figures:not(.of-1, .of-2, .of-3, .of-4) > :last-child:nth-child(3n + 2) { grid-column: span 2; }
.stage.several .text { position: relative; width: auto; min-width: 0; min-height: 0; padding: 0 0 0 1.5rem; pointer-events: auto; }
.several .editor { flex: 1; }
.page:has(.stage.several) { --halo: none; --ed-height: 100%; }
.heads { flex: none; display: flex; }
.heads span { width: var(--band); height: 44px; margin-right: 3px; display: grid; place-items: center; background: var(--paper); color: var(--ink); }
.heads svg { width: 22px; height: 22px; }
.heads path { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

.text {
  position: absolute; z-index: 1; top: 0; bottom: 0; left: 0;
  width: clamp(320px, 38vw, 640px);
  display: flex; flex-direction: column;
  padding: 2rem 1rem 1.5rem 2.5rem;
  pointer-events: none;   /* only the text itself takes the mouse; the gaps belong to the figure */
}
.editor { flex: 0 1 auto; min-height: 0; display: flex; flex-direction: column; pointer-events: auto; }
.steps {
  pointer-events: auto;
  margin: auto 0 0; padding: 1rem 0 0; list-style: none; flex: none; max-height: 30%; overflow: auto;
  scrollbar-width: thin; scrollbar-color: var(--soft) transparent;
  border-top: 2px solid var(--soft);
  font: 0.9rem/1.7 var(--font-mono); color: var(--soft);
  text-shadow: var(--halo);
}
.text:has(.list) { width: clamp(320px, 44vw, 720px); }
.list { flex: 0 1 auto; min-height: 0; pointer-events: auto; }
.several .list { flex: 1; }
/* What the book says of the statement drawn. */
.prose {
  flex: none; max-height: 32%; overflow: auto; margin: auto 0 0; padding: 0.9rem 0.6rem 0 calc(var(--bands) * var(--ed-gutter) + 0.6rem); pointer-events: auto;
  border-top: 2px solid var(--soft); scrollbar-width: thin; scrollbar-color: var(--soft) transparent;
  font: calc(var(--ed-size) * 0.88) / 1.55 var(--font-mono); color: var(--soft); text-shadow: var(--halo);
}
.prose p { margin: 0 0 0.8rem; }
.several .prose { margin: 0; padding: 0.9rem 1rem 0.2rem calc(var(--bands) * (var(--band) + 3px) + 0.6rem); }
/* A key: each point's marker as the figure draws it, its name, how the construction places it. */
.steps li:not(.unconstructed) { display: flex; align-items: baseline; gap: 0.55rem; }
/* Beside the first line of its step, centred on it, however many lines the step wraps to. */
.steps .point-key { align-self: flex-start; margin-top: calc((1.7em - 18px) / 2); }
.steps b { color: var(--accent); font-weight: 600; min-width: 1.4em; }
.steps li.touched { color: var(--ink); }
.steps li.failed { color: var(--ink); text-decoration: underline wavy var(--accent); }
/* A solved figure: the steps that place a solved point, and the facts no step constructs. */
.steps li.unconstructed { color: var(--ink); margin-top: 0.4rem; }
.steps li.unconstructed.touched { color: var(--accent); }
.steps li.unmet { text-decoration: underline wavy var(--accent); }

.quiet {
  background: none; border: 0; color: var(--soft); cursor: pointer; white-space: nowrap;
  font: 0.8rem var(--font-mono); text-decoration: underline; text-underline-offset: 3px;
}
.quiet:hover { color: var(--ink); }

/* ── contents ── */
.contents { flex: 1; min-height: 0; }
.contents.words { overflow: auto; padding: 2rem 2.5rem 4rem; scrollbar-width: thin; scrollbar-color: var(--soft) transparent; }
.views { align-self: center; display: flex; gap: 1.6rem; }
.views a {
  color: var(--soft); text-decoration: none; border-bottom: 3px solid transparent; padding: 0.2rem 0;
  font: 0.95rem var(--font-mono);
}
.views a.current { color: var(--ink); border-bottom-color: var(--accent); }
.views a:hover { color: var(--ink); }

@media (max-width: 720px) {
  .masthead { gap: 0.8rem; }
  .wordmark { padding: 0 1rem; font-size: 1.2rem; }
  .title { font-size: 1.05rem; }
  .title .arg { display: none; }
  .within { display: none; }
  .views { gap: 0.9rem; }
  .views a { font-size: 0.8rem; }
  .contents.words { padding: 1.2rem 1rem 3rem; }
  /* The contents' three views take a phone's masthead. */
  .book .settings-toggle { display: none; }
  .settings-toggle { margin: 0 0 0 auto; }
  .settings { top: auto; bottom: 1rem; right: 1rem; }
  .stage { display: flex; flex-direction: column; }
  .text { order: -1; position: relative; width: 100%; max-height: 45%; flex: none; padding: 1rem; }
  /* Phones show the source and the figure only, without the construction steps. */
  .page { --ed-size: 15px; --ed-leading: 1.6; --ed-gutter: 1.8rem; --band: 26px; }
  .editor { min-height: 6rem; }
  .steps { display: none; }
  .short .text { max-height: 60%; padding-block: 0.6rem; }
  .figures { position: relative; flex: 1; min-height: 0; }
  .prose { display: none; }
  /* Several figures come before the text, two across. */
  .stage.several { display: flex; }
  .several .figures { order: -1; flex: 0 0 52%; border-left: 0; border-bottom: 6px solid var(--ink); }
  .several .figures.of-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .several .figures:not(.of-1, .of-2, .of-3, .of-4) { --dg-label-size: 14px; }
  .stage.several .text { order: 0; flex: 1; max-height: none; padding: 0 0 0 0.6rem; }
}
</style>
