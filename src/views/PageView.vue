<template>
  <div class="page" :class="{ short, book: ws.mode.value === 'contents' }" :style="[themeStyle, heightStyle]" @keydown.esc="settingsOpen = false">
    <header class="masthead">
      <a class="wordmark" :href="hashOf({ kind: 'contents' })">{{ say('masthead.name') }}</a>
      <nav v-if="ws.mode.value === 'contents'" class="views" :aria-label="say('contents.browse')">
        <a v-for="v in VIEWS" :key="v.kind" :href="hashOf(v)" :class="{ current: v.kind === view }" :aria-current="v.kind === view || undefined">{{ v.label }}</a>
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
      <a v-if="home" class="within" :href="hashOf(home.route)">{{ home.title }}</a>
      <button v-if="ws.selectedNamespace.value === 'user'" class="quiet" @click="deleteWord">{{ say('masthead.delete') }}</button>

      <div class="themes" role="group" :aria-label="say('theme.all')">
        <button
          v-for="(t, i) in THEMES" :key="t.id"
          class="swatch" :class="{ current: i === themeIndex }"
          :style="{ background: t.paper, color: t.accent, borderColor: t.ink }"
          :title="t.name" :aria-label="t.name" :aria-pressed="i === themeIndex"
          @click="setTheme(i)"
        ><span /></button>
        <button
          class="quiet shuffle" :class="{ on: shuffle }" :aria-pressed="shuffle"
          :title="say('theme.shuffle-help')"
          @click="toggleShuffle"
        >{{ say('theme.shuffle') }}</button>
      </div>
      <button
        class="quiet settings-toggle" :class="{ on: settingsOpen }" :aria-expanded="settingsOpen"
        :title="say('masthead.settings-help')"
        @click="settingsOpen = !settingsOpen"
      >{{ say('masthead.settings') }}</button>
      <!-- Phones: one dot, the current theme, that steps to the next. -->
      <button
        class="swatch cycle"
        :style="{ background: THEMES[themeIndex].paper, color: THEMES[themeIndex].accent, borderColor: THEMES[themeIndex].ink }"
        :title="say('theme.next', { theme: THEMES[themeIndex].name })"
        :aria-label="say('theme.next-label', { theme: THEMES[themeIndex].name })"
        @click="setTheme((themeIndex + 1) % THEMES.length)"
      ><span /></button>
    </header>

    <template v-if="settingsOpen">
      <div class="settings-backdrop" @click="settingsOpen = false" />
      <section class="settings" role="dialog" :aria-label="say('settings.title')">
        <header class="settings-head">
          <h2>{{ say('settings.title') }}</h2>
          <button class="quiet" @click="settingsOpen = false">{{ say('settings.close') }}</button>
        </header>
        <p class="settings-note">{{ say('settings.note') }}</p>
        <div v-for="c in SETTING_CHOICES" :key="c.key" class="setting">
          <div class="setting-label">{{ c.label }}</div>
          <div class="setting-options" role="radiogroup" :aria-label="c.label">
            <button
              v-for="o in c.options" :key="String(o.value)" role="radio"
              :class="{ current: settings[c.key] === o.value }" :aria-checked="settings[c.key] === o.value"
              @click="choose(c.key, o.value)"
            >{{ o.label }}</button>
          </div>
          <p class="setting-help">{{ c.help }}</p>
        </div>
      </section>
    </template>

    <BookContents
      v-if="view === 'contents'" class="contents" :book="ws.contents.value" :words="ws.predicates.value" :kb="ws.euclideanKb.value"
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

    <main v-else class="stage" :style="{ '--veil': `${veil}px` }">
      <GeometryDiagram
        class="figure"
        :figure="ws.figure.value"
        :construction="ws.construction.value"
        :model="settings.model"
        :use-planner="usingConstruction"
        :solution="ws.solution.value"
        :veil="veil"
        :floor="noticeFloor"
        :padding="48"
        :focus="figureFocus"
        :touch="stepHover"
        :animate="ws.readOnly.value"
        @update:construction="ws.setConstruction"
        @hover-point="p => (pointHover = p)"
        @hover-element="e => (elementHover = e)"
      >
        <template #empty><span class="empty">{{ say('figure.empty') }}</span></template>
      </GeometryDiagram>

      <section ref="textRef" class="text">
        <div class="editor">
          <CodeEditor
            v-model="ws.text.value"
            :readonly="ws.readOnly.value"
            :marks="marks"
            :predicates="completions"
            :known="knownNames"
            :error="ws.parseError.value"
            :highlight="codeHighlight"
            :highlight-lines="sourceLines"
            :placeholder="say('editor.placeholder')"
            @hover="h => (editorHover = h)"
            @open="openByName"
            @reading="line => ws.setReadingLine(line)"
          />
        </div>
        <ol v-if="planSteps.length" class="steps">
          <li
            v-for="(s, i) in planSteps" :key="i"
            :class="{ failed: failure?.step === i, touched: stepHover === s.name, solved: s.solved }"
            @pointerenter="stepHover = s.name" @pointerleave="stepHover = null"
          ><PointKey :name="s.name" :kind="s.kind" /><b>{{ s.point }}</b><span>{{ s.how }}</span></li>
          <li
            v-for="(u, i) in unconstructedFacts" :key="`u${i}`" class="unconstructed" :class="{ touched: factHover === i, unmet: !u.holds }"
            @pointerenter="factHover = i" @pointerleave="factHover = null"
          >{{ u.text }}</li>
        </ol>
      </section>

      <footer class="foot">
        <!-- How the figure was drawn, when that needs saying: a plate, set like the masthead. -->
        <div v-if="notice && !elementInfo?.text" ref="noticeEl" class="notice" :class="notice.level" role="status">
          <span class="notice-tag"><span v-if="notice.level === 'solved'" class="notice-star" aria-hidden="true">✱</span>{{ notice.tag }}</span>
          <span class="notice-body">{{ notice.text }}</span>
        </div>
        <p v-if="status || !notice || elementInfo?.text" class="status">{{ status }}</p>
      </footer>
    </main>

  </div>
</template>

<script setup lang="ts">
import { choose, planeName, settings, SETTING_CHOICES } from '../composables/useSettings'
import { listed, say } from '../text'
import { DISCOVERY, within } from '../standing/theory'
import { book, order } from '../language/book'
import type { Lemma } from '../language/parser'
import { DEPICTION } from '../figure/depiction'
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useWorkspace } from '../composables/useWorkspace'
import { useVerification } from '../composables/useVerification'
import CodeEditor, { type EditorHover } from '../components/CodeEditor.vue'
import PointKey from '../components/PointKey.vue'
import { extract } from '../figure/extraction'
import { provenance, type ElementRef } from '../figure/provenance'
import type { GroundPredicate } from '../logic/inference'
import GeometryDiagram from '../components/GeometryDiagram.vue'
import BookContents, { YOURS } from '../components/BookContents.vue'
import WordIndex, { type IndexRow } from '../components/WordIndex.vue'
import WordGraph from '../components/WordGraph.vue'
import { vocabulary } from '../figure/vocabulary'
import { useThumbnails } from '../composables/useThumbnails'
import { describeFact, describeLocus, type Step } from '../figure/planner'
import { displayName } from '../logic/names'
import { moduleTitle, type Namespace } from '../composables/useKB'
import { hashOf, useRoute, type Route } from '../composables/useRoute'

const ws = useWorkspace()
const settingsOpen = ref(false)

// ── what is open, by the address (useRoute.ts) ──

const { route, open } = useRoute()
type View = 'contents' | 'index' | 'graph'
/** The three ways to see the book: by chapter, and every word as a table or a graph. */
const VIEWS: { kind: View; label: string }[] = [
  { kind: 'contents', label: say('contents.contents') }, { kind: 'index', label: say('contents.index') }, { kind: 'graph', label: say('contents.graph') },
]
const view = computed<View | null>(() => ws.mode.value !== 'contents' ? null
  : route.value.kind === 'index' || route.value.kind === 'graph' ? route.value.kind : 'contents')
const wordRoute = (name: string, ns: Namespace): Route => ({ kind: ns === 'user' ? 'yours' : 'word', name })

watch(route, (r, before) => {
  if (r.kind === 'scratch') ws.openScratchpad()
  else if (r.kind === 'module' && order.includes(r.name)) ws.openPage(r.name)
  else if (r.kind === 'word' || r.kind === 'yours') {
    const word = ws.predicates.value.find(p => p.name === r.name && (p.namespace === 'user') === (r.kind === 'yours'))
    if (word) ws.openPredicate(word.name, word.namespace)
    else ws.openContents()
  } else ws.openContents()
  if (before && ws.mode.value !== 'contents' && shuffle.value) shuffleTheme()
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

// ── colour themes (contrast checked: ink and accent ≥ 4.5:1 on paper, soft ≥ 4.5:1) ──

/** `id` is what the browser remembers it by. */
interface Theme { id: string; name: string; paper: string; ink: string; accent: string; soft: string }
const THEMES: Theme[] = [
  { id: 'Byrne blue', name: say('theme.byrne-blue'), paper: '#0a3fd0', ink: '#ffffff', accent: '#ffc21a', soft: '#bfcdf3' },
  { id: 'Vermilion', name: say('theme.vermilion'), paper: '#b01c12', ink: '#fff4e2', accent: '#ffe066', soft: '#f2d1c1' },
  { id: 'Ochre', name: say('theme.ochre'), paper: '#f0b400', ink: '#141210', accent: '#8a1208', soft: '#4d3c0c' },
  { id: 'Vellum', name: say('theme.vellum'), paper: '#f3ecdc', ink: '#1d1b17', accent: '#b8221a', soft: '#55514a' },
  { id: 'Night', name: say('theme.night'), paper: '#121419', ink: '#ece7dc', accent: '#f2b705', soft: '#b3b0a9' },
  { id: 'Verdigris', name: say('theme.verdigris'), paper: '#0a4f46', ink: '#f3ecdc', accent: '#ffc845', soft: '#b6c3b5' },
]

function stored(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
function store(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* private window etc.: not remembered */ }
}

const themeIndex = ref(Math.max(0, THEMES.findIndex(t => t.id === stored('elements.theme'))))
const shuffle = ref(stored('elements.shuffle') !== 'off')
const themeStyle = computed(() => {
  const t = THEMES[themeIndex.value]
  return { '--paper': t.paper, '--ink': t.ink, '--accent': t.accent, '--soft': t.soft }
})
function setTheme(i: number) {
  themeIndex.value = i
  store('elements.theme', THEMES[i].id)
}
function toggleShuffle() {
  shuffle.value = !shuffle.value
  store('elements.shuffle', shuffle.value ? 'on' : 'off')
}
function shuffleTheme() {
  const others = THEMES.map((_, i) => i).filter(i => i !== themeIndex.value)
  setTheme(others[Math.floor(Math.random() * others.length)])
}

// ── text over the figure: the diagram is told how wide the text column is ──

// On narrow screens the text sits above the figure instead of over it, so there is no veil.
const narrow = window.matchMedia('(max-width: 720px)')
const textRef = ref<HTMLElement | null>(null)
const veil = ref(0)
// The notice plate over the figure's foot: the figure keeps its points above it.
const noticeEl = ref<HTMLElement | null>(null)
const noticeFloor = ref(0)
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

// ── source, verification, contents ──

/**
 * The library module the page shows, when the plane's theory leaves it out (the parallel postulate's,
 * read in the disk): its own rules are not assumed there, and the page says so.
 */
const moduleOutside = computed(() => {
  const ns = ws.selectedNamespace.value, th = ws.theory.value
  return ws.mode.value !== 'scratchpad' && ns && ns !== 'user' && th !== null && order.includes(ns) && !th.has(ns) ? ns : null
})
const { verificationMarks } = useVerification(() => ws.text.value, () => ws.checkingKb.value,
  () => {
    const ns = ws.selectedNamespace.value
    // A word's page gathers its clauses from the modules that have them, and is proved in all their scopes.
    const modules = ws.mode.value === 'predicate' && ns !== 'user' ? { modules: ws.pageModules.value } : {}
    return { plane: ws.plane.value.id, ownRules: !moduleOutside.value, ...(ns && order.includes(ns) ? { module: ns, ...modules } : {}) }
  })

// Read in a plane other than the Euclidean, a ✓ whose proof rests on modules outside the plane's theory
// is grey, and says which (standing/theory.ts): it holds in the Euclidean plane, and in this one only if
// some other proof shows it.
const marks = computed(() => verificationMarks.value.map(m => {
  if (m.type !== 'verified' || within(m.reach, ws.theory.value)) return m
  const outside = m.reach?.filter(x => !ws.theory.value?.has(x)) ?? []
  return { ...m, beyond: true, note: true, message: outside.length
    ? say('mark.other-modules', { modules: listed(outside), plane: planeName(ws.plane.value.id) })
    : say('mark.other-proof', { plane: planeName(ws.plane.value.id) }) }
}))
// A lemma that checks, in the plane, lends its marks to the figure.
watch(marks, ms => ws.setVerified(ms.filter(m => m.type === 'verified' && !m.beyond).map(m => m.line)), { immediate: true })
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
watch([view, () => ws.euclideanKb.value], () => {
  if (view.value === 'index' || view.value === 'graph') request(ws.euclideanKb.value, indexRows.value.filter(r => r.page).map(r => ({ name: r.name, args: r.args })))
}, { immediate: true })

function deleteWord() {
  ws.deleteSelected()
  open({ kind: 'chapter', name: YOURS })
}
function addUser() {
  const name = window.prompt(say('contents.new-name'))
  if (name && ws.newUserPredicate(name)) open({ kind: 'yours', name })
}

// ── the tether between source and figure ──

const editorHover = ref<EditorHover>(null)
const pointHover = ref<string | null>(null)
/** The point of the construction step hovered in the list: the figure shows its route. */
const stepHover = ref<string | null>(null)
/** The element of the figure under the pointer: the page says where it came from. */
const elementHover = ref<ElementRef | null>(null)

/** Where a written fact is on the page (1-based): its own line, or for the page's subject, its definition. */
function lineOf(f: GroundPredicate): number | null {
  const same = (p: { name: string; args: readonly string[] }) => p.name === f.name && p.args.join(' ') === f.args.join(' ')
  for (const item of ws.items.value) {
    if (item.kind === 'goal' && same(item.pred)) return item.sourceRef?.startLine ?? null
  }
  if (ws.mode.value !== 'scratchpad' && f.name === ws.selectedPred.value) {
    const def = ws.items.value.find(i => i.kind === 'rule' && i.rule.head.name === f.name)
    return def?.sourceRef?.startLine ?? null
  }
  return null
}

const elementInfo = computed(() => {
  const el = elementHover.value, figure = ws.figure.value, rt = ws.runtime.value
  if (!el || !figure || !rt) return null
  const written = rt.configuration.allFacts()
  const p = provenance(figure, el, written, lineOf)
  const lines = p.origins.flatMap(o => { const l = written[o] ? lineOf(written[o]) : null; return l ? [l - 1] : [] })
  return { text: p.text, lines }
})
const sourceLines = computed(() => {
  if (factHover.value !== null) {
    const line = unconstructedFacts.value[factHover.value]?.line
    return line ? [line - 1] : []
  }
  if (elementInfo.value?.lines?.length) return elementInfo.value.lines
  // A page as written: the clause the figure is drawing.
  const drawn = ws.mode.value === 'page' ? ws.drawnClause.value?.sourceRef : undefined
  return drawn ? Array.from({ length: drawn.endLine - drawn.startLine + 1 }, (_, i) => drawn.startLine - 1 + i) : []
})

/**
 * A name in the source as a point of the figure: the point itself, or, for a variable of the page's
 * construction that only its body mentions (`d` in `transfer`), the auxiliary point it became (`d₁`).
 */
function pointOf(name: string): string | null {
  const coords = ws.drawing.value?.coords
  if (!coords) return null
  return coords.has(name) ? name : coords.has(`${name}#1`) ? `${name}#1` : null
}

/** The lemma whose `?` line (or a line it continues on) is this source line, 0-based. */
function lemmaAtLine(line: number): Lemma | null {
  const parsed = ws.items.value
  for (const i of parsed) {
    if (i.kind !== 'lemma' || !i.sourceRef) continue
    if (line >= i.sourceRef.startLine - 1 && line <= (i.sourceRef.endLine ?? i.sourceRef.startLine) - 1) return i.lemma
  }
  return null
}

const lemmaKey = (l: Lemma) => JSON.stringify([l.head, l.hypotheses])

/**
 * What a lemma's line brings forward: the marks its proof put on the figure (each member it joined
 * to another, by class and member), their points, and what its claim draws (a line for `collinear`).
 */
function lemmaFocus(lemma: Lemma): { facts: GroundPredicate[]; points: string[]; marks: string[] } | null {
  const figure = ws.figure.value, rt = ws.runtime.value
  if (!figure) return null
  const key = lemmaKey(lemma)
  const marks: string[] = []
  const points = new Set<string>()
  figure.marks.forEach((cls, ci) => {
    for (const e of cls.edges) {
      if (e.source.kind !== 'proven' || lemmaKey(e.source.lemma) !== key) continue
      for (const mi of [e.from, e.to]) {
        marks.push(`${ci}:${mi}`)
        cls.members[mi].points.forEach(p => points.add(p))
      }
    }
  })
  // Its claim, read with the page's names, where its points are the figure's (a lemma about the
  // page's own construction): the marks of the blocks it says are equal, whoever proved them (a
  // lemma whose hypotheses name points the figure lacks marks nothing itself), and what it draws.
  let facts: GroundPredicate[] = []
  const args = lemma.head.args.map(a => pointOf(a))
  if (args.every(a => a !== null)) {
    figure.marks.forEach((cls, ci) => {
      if (cls.name !== lemma.head.name || args.length !== 2 * cls.k) return
      const blocks = [args.slice(0, cls.k), args.slice(cls.k)] as string[][]
      // A member is a block up to its symmetries: an angle by its vertex and its arms either way, any
      // other block by its points.
      const angle = DEPICTION.get(cls.name)?.classMark?.as === 'arcs'
      const same = (m: string[], b: string[]) => angle
        ? m[1] === b[1] && new Set([m[0], m[2], b[0], b[2]]).size === 2
        : m.length === b.length && b.every(p => m.includes(p))
      cls.members.forEach((m, mi) => {
        if (blocks.some(b => same(m.points, b))) { marks.push(`${ci}:${mi}`); m.points.forEach(p => points.add(p)) }
      })
    })
  }
  if (rt && args.every(a => a !== null)) {
    try { facts = extract(rt.kb, [{ name: lemma.head.name, args: args as string[] }]).outline } catch { facts = [] }
    args.forEach(a => points.add(a!))
  }
  return marks.length || facts.length ? { facts, points: [...points], marks } : null
}

/** What the figure brings forward: the hovered name's point, or everything the hovered atom draws. */
const figureFocus = computed(() => {
  if (stepHover.value) return { facts: [], points: [stepHover.value] }
  const u = factHover.value !== null ? unconstructedFacts.value[factHover.value] : null
  if (u) return { facts: [u.fact], points: [...u.fact.args] }
  const el = elementHover.value, figure = ws.figure.value
  if (el && figure) {
    // A mark brings forward its whole class: what made each equality in its chain.
    const cls = el.mark ? figure.marks[el.mark.mark] : null
    const facts: GroundPredicate[] = cls
      ? cls.edges.flatMap(e => e.source.kind === 'stated' ? [e.source.fact] : e.source.kind === 'proven' ? e.source.facts : [])
      : el.facts.flatMap(k => { const f = figure.sources.get(k); return f ? [f] : [] })
    return facts.length ? { facts, points: [] } : null
  }
  const h = editorHover.value
  if (!h) return null
  if (h.kind === 'name') {
    const p = pointOf(h.name)
    return p ? { facts: [], points: [p] } : null
  }
  // A `?` line, anywhere but on a point's name: what its lemma marks on the figure.
  const lemma = lemmaAtLine(h.line)
  if (lemma) return lemmaFocus(lemma)
  if (h.kind === 'line') return null
  // The page's own predicate with its signature is the whole figure: nothing to single out.
  if (ws.mode.value !== 'scratchpad' && h.name === ws.selectedPred.value) return null
  const rt = ws.runtime.value
  if (!rt) return null
  try {
    const args = h.args.map(a => pointOf(a) ?? a)
    // Its outline: what it draws, and the constructions in it whose lemmas mark the figure.
    const facts = extract(rt.kb, [{ name: h.name, args }]).outline
    return facts.length ? { facts, points: args.filter(a => pointOf(a) !== null) } : null
  } catch { return null }
})

/**
 * The point hovered in the figure, as the name the source uses for it: the inverse of `pointOf`, so an
 * auxiliary point lights its name only where that name is it (`d₁` is `d` in `transfer`, but not in
 * `square`, whose `d` is a corner and whose `d₁` is inside its right angle).
 */
const codeHighlight = computed(() => {
  const p = pointHover.value
  if (!p) return []
  const name = p.split('#')[0]
  return pointOf(name) === p ? [name] : []
})

function openByName(name: string) {
  const entry = ws.predicates.value.find(p => p.name === name && p.namespace !== 'user')
    ?? ws.predicates.value.find(p => p.name === name)
  if (entry) open(wordRoute(entry.name, entry.namespace))
}

// ── the construction, in words ──

function describe(s: Step): string {
  switch (s.kind) {
    case 'free': return say('steps.anywhere')
    case 'on': return say('steps.on', { locus: describeLocus(s.locus) })
    case 'meet': return say('steps.meet', { first: describeLocus(s.loci[0]), second: describeLocus(s.loci[1]) })
  }
}
const planSteps = computed(() =>
  (ws.construction.value?.plan.steps ?? []).map(s => ({
    name: s.point, point: displayName(s.point), solved: !!ws.solution.value?.points.has(s.point),
    how: ws.solution.value?.points.has(s.point) ? say('steps.then-solved', { how: describe(s) }) : describe(s),
    kind: ws.solution.value?.points.has(s.point) ? 'solved' as const
      : s.kind === 'free' ? 'free' as const : s.kind === 'on' ? 'slide' as const : 'fixed' as const,
  })))

/**
 * A solved figure: the facts its construction does not give, each with the point the solver places
 * for it and whether the solved figure meets it. A fact unfolded from a written one says which.
 */
const factHover = ref<number | null>(null)
const unconstructedFacts = computed(() => {
  const sol = ws.solution.value, rt = ws.runtime.value
  if (!sol || !rt) return []
  const written = rt.configuration.allFacts()
  return sol.facts.map(u => {
    const from = u.fact.depth > 0 && u.fact.origin !== undefined ? written[u.fact.origin] : undefined
    const fact = from ? say('steps.from', { fact: describeFact(u.fact), written: describeFact(from) }) : describeFact(u.fact)
    const text = u.holds
      ? say('steps.not-constructed', { fact, point: displayName(u.point) })
      : say('steps.not-met', { fact })
    return { ...u, text, line: from ? lineOf(from) : lineOf(u.fact) }
  })
})

// Ruler and compass when a valid construction exists; otherwise the numerical solver.
const usingConstruction = computed(() => !!ws.construction.value?.valid)
const failure = computed(() => usingConstruction.value ? ws.drawing.value?.failure : undefined)
// Facts the figure has no reading for (eq-point, triangle, a user's open predicate) are said, not dropped.
// While the source has an error the figure is the last good one, and so is its list: not worth saying.
const unreadNote = computed(() => {
  if (ws.parseError.value) return ''
  const names = [...new Set(ws.extraction.value.unread.map(f => f.name))]
  return names.length > 1 ? say('figure.not-drawn-many', { words: listed(names) }) : names.length ? say('figure.not-drawn', { word: names[0] }) : ''
})
/**
 * How the figure was drawn, when that needs saying: solved numerically (mild), or a figure that does
 * not meet its facts (an error: the solver failed, the construction cannot be carried out from
 * here, or a fact does not hold in this drawing).
 */
const notice = computed<{ level: 'solved' | 'error' | 'plane'; tag: string; text: string } | null>(() => {
  const sol = ws.solution.value
  if (sol) {
    const points = [...sol.points].map(displayName)
    if (sol.facts.some(u => !u.holds) || (!sol.facts.length && sol.witness.energy > 1e-4)) {
      return { level: 'error', tag: say('notice.not-met'), text: say('notice.not-met-solver') }
    }
    if (!sol.facts.length) return { level: 'solved', tag: say('notice.solved'), text: say('notice.solved-whole') }
    return { level: 'solved', tag: say('notice.solved'), text: points.length > 1 ? say('notice.solved-points', { points: listed(points) }) : say('notice.solved-point', { point: points[0] }) }
  }
  const d = ws.drawing.value
  if (!usingConstruction.value || !d) return null
  if (d.failure) return { level: 'error', tag: say('notice.stuck'), text: say('notice.stuck-at', { point: displayName(d.failure.point), why: d.failure.reason }) }
  if (d.violations.length) return { level: 'error', tag: say('notice.not-met'), text: say('notice.not-met-here', { facts: d.violations.map(v => v.what).join('; ') }) }
  return planeNotice.value
})
/** A page whose module does not hold in the plane it is read in, said: its axioms are not assumed, and its lemmas are read without them. */
const planeNotice = computed<{ level: 'plane'; tag: string; text: string } | null>(() => {
  const m = moduleOutside.value
  if (!m) return null
  const state = DISCOVERY[ws.plane.value.id]?.[m]?.verdict
  const plane = planeName(ws.plane.value.id)
  const text = state === 'fails' ? say('notice.not-here-fails', { plane })
    : state === 'meaningless' ? say('notice.not-here-meaningless', { plane })
    : state === 'empty' ? say('notice.not-here-empty', { plane })
    : say('notice.not-here-needs', { plane })
  return { level: 'plane', tag: say('notice.not-here'), text }
})
watch(notice, async n => {
  await nextTick()
  noticeFloor.value = n && noticeEl.value ? noticeEl.value.getBoundingClientRect().height + 16 : 0
}, { immediate: true })
const status = computed(() => elementInfo.value?.text ?? unreadNote.value)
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

.themes { margin-left: auto; margin-right: 1.5rem; align-self: center; display: flex; align-items: center; gap: 0.45rem; }
.swatch {
  width: 22px; height: 22px; border-radius: 50%; padding: 0; cursor: pointer;
  border: 2px solid; display: grid; place-items: center;
  transition: transform 0.15s;
}
.swatch span { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
.swatch:hover { transform: scale(1.15); }
.swatch.current { outline: 2px solid var(--ink); outline-offset: 3px; }
.cycle { display: none; }
.shuffle { margin-left: 0.4rem; text-decoration-style: dotted; }
.shuffle.on { color: var(--ink); text-decoration-style: solid; }
.themes { margin-right: 1rem; }
.settings-toggle { align-self: center; margin-right: 1.5rem; text-decoration-style: dotted; }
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
.settings-note { margin: 0.3rem 0 1rem; color: var(--soft); font: 0.75rem var(--font-mono); }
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
.setting-help { margin: 0.6rem 0 0; font: 0.8rem/1.5 var(--font-mono); color: var(--soft); }

/* ── stage: the figure fills it, the text floats over its left side ── */
.stage { position: relative; flex: 1; min-height: 0; }
.figure { position: absolute; inset: 0; }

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

.foot {
  position: absolute; z-index: 1; left: calc(var(--veil) + 1.5rem); right: 1.5rem; bottom: 0.8rem;
  display: flex; align-items: flex-end; gap: 1.5rem;
  pointer-events: none;
}
.foot > * { pointer-events: auto; }
.status {
  flex: 1; margin: 0; min-height: 1em;
  font: 0.85rem/1.4 var(--font-mono); color: var(--ink);
  text-shadow: var(--halo);
}
.empty { color: var(--soft); font-family: var(--font-mono); padding-left: var(--veil); }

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

.notice.solved .notice-tag, .notice.plane .notice-tag { background: var(--ink); color: var(--paper); }
.notice.solved .notice-body, .notice.plane .notice-body { background: var(--paper); color: var(--ink); box-shadow: inset 0 0 0 3px var(--ink); }

.notice.error { background: var(--accent); color: var(--paper); box-shadow: 6px 6px 0 var(--ink); transform: rotate(-0.6deg); }
.notice.error .notice-tag { font-size: 1.15rem; border-right: 3px solid var(--paper); }
.notice.error .notice-body { font-weight: 600; }

@keyframes notice-in { from { opacity: 0; translate: 0 6px; } }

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
  .title { font-size: 1.3rem; }
  .within, .shuffle { display: none; }
  .views { gap: 0.9rem; }
  .views a { font-size: 0.8rem; }
  .contents.words { padding: 1.2rem 1rem 3rem; }
  /* The contents' three views take a phone's masthead. */
  .book .settings-toggle, .book .cycle { display: none; }
  .settings-toggle { margin: 0 0 0 auto; }
  .settings { top: auto; bottom: 1rem; right: 1rem; }
  /* One theme dot instead of six, so the title has room. */
  .themes { display: none; }
  .cycle {
    display: grid; flex: none; align-self: center; margin: 0 0.9rem 0 0.8rem;
    width: 30px; height: 30px; position: relative;
  }
  .cycle span { width: 11px; height: 11px; }
  .cycle::after { content: ''; position: absolute; inset: -8px; }  /* a 46px target */
  .stage { display: flex; flex-direction: column; }
  .text { order: -1; position: relative; width: 100%; max-height: 45%; flex: none; padding: 1rem; }
  /* Phones show the source and the figure only, without the construction steps. */
  .page { --ed-size: 15px; --ed-leading: 1.6; --ed-gutter: 1.8rem; }
  .editor { min-height: 6rem; }
  .steps { display: none; }
  .short .text { max-height: 60%; padding-block: 0.6rem; }
  .figure { position: relative; inset: auto; flex: 1; min-height: 0; }
  .foot { left: 1rem; right: 1rem; }
}
</style>
