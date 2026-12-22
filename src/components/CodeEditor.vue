<template>
  <div ref="host" class="code-editor" />
</template>

<script setup lang="ts">
/**
 * The source editor: CodeMirror, set as a page rather than as code.
 *
 * - Comments are prose: a text face, the `#` hidden except on the line the cursor is on.
 * - Names never break across lines; wrapped lines hang (comments under their first word, clause
 *   lines one indent deeper than they start).
 * - Each `?` line has its mark (✓, ?, ✗) in the gutter, in a column for each plane; choosing one is
 *   choosing the statement. What is wrong with a line as it is written is said underneath: a syntax
 *   error, which is underlined, or a question about points the page does not have. A predicate name
 *   nothing defines or uses is marked.
 * - Completion offers predicates with their arguments as fields to fill in; Enter continues a clause
 *   body or a comment, and steps out of either on an empty line.
 */
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { EditorState, EditorSelection, StateEffect, StateField, type Range, type Transaction } from '@codemirror/state'
import {
  EditorView, ViewPlugin, Decoration, WidgetType, gutter, GutterMarker, keymap, placeholder as cmPlaceholder, hoverTooltip,
  type DecorationSet, type ViewUpdate,
} from '@codemirror/view'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { autocompletion, snippetCompletion, type Completion, type CompletionContext } from '@codemirror/autocomplete'
import { Compartment } from '@codemirror/state'
import type { Mark } from '../standing/marks'
import { NEEDS } from '../language/parser'
import { say } from '../text'

/** The marks down one side of the text: one plane's, in its colours when there are several. */
export interface MarkColumn {
  plane: string
  /** The plane's colours, as custom properties, for a band; none for the page's own. */
  colours?: Record<string, string>
  marks: readonly LineMark[]
}
export interface LineMark {
  /** 0-based. */
  line: number
  mark: Mark
}
/** What is wrong at a line (0-based), said under it. */
export interface LineNote { line: number; message: string }

export interface EditorPredicate {
  name: string
  args: string[]
  doc?: string
}

const props = defineProps<{
  modelValue: string
  readonly?: boolean
  placeholder?: string
  /** The marks beside the lines, a column for each plane. */
  columns?: readonly MarkColumn[]
  /** What is wrong at a line, said under it. */
  notes?: readonly LineNote[]
  /** Predicates offered by completion. */
  predicates?: EditorPredicate[]
  /** Every predicate name the knowledge base mentions: other names are marked as unknown. */
  known?: ReadonlySet<string>
  /** Where the text fails to parse (1-based line), and why. */
  error?: { line: number; message: string } | null
  /** Names to light up (the point hovered in the figure). */
  highlight?: string[]
  /** Lines (0-based) to light up: where a hovered element of the figure came from. */
  highlightLines?: number[]
}>()

/** What the pointer is over: a name, or a whole atom (when over its predicate). */
/**
 * What is under the pointer in the source, with the line it is on (0-based): a name, an atom (a
 * predicate with its arguments), or only the line (between tokens, on the `?`, on a verdict).
 */
export type EditorHover =
  | ({ line: number } & ({ kind: 'name'; name: string } | { kind: 'atom'; name: string; args: string[] } | { kind: 'line' }))
  | null

const emit = defineEmits<{
  'update:modelValue': [value: string]
  hover: [target: EditorHover]
  /** The mark beside a line (0-based) was chosen. */
  choose: [line: number]
  /** A predicate name was Cmd- or Ctrl-clicked. */
  open: [name: string]
  /**
   * The line (0-based) at the reading position, a third of the way down the text, whenever scrolling
   * settles: what a page as written draws (useWorkspace, `readingLine`). The last line once the end is
   * in view, so the last clauses can be reached.
   */
  reading: [line: number]
}>()

const host = ref<HTMLDivElement | null>(null)
let view: EditorView | null = null

const INDENT = '    '

// ── state the page pushes in ──

const setColumns = StateEffect.define<readonly MarkColumn[]>()
const columnsField = StateField.define<readonly MarkColumn[]>({
  create: () => [],
  update(value, tr) {
    for (const e of tr.effects) if (e.is(setColumns)) return e.value
    return value
  },
})
const setNotes = StateEffect.define<readonly LineNote[]>()
const notesField = StateField.define<readonly LineNote[]>({
  create: () => [],
  update(value, tr) {
    for (const e of tr.effects) if (e.is(setNotes)) return e.value
    return value
  },
})
const setKnown = StateEffect.define<ReadonlySet<string> | null>()
const knownField = StateField.define<ReadonlySet<string> | null>({
  create: () => null,
  update(value, tr) {
    for (const e of tr.effects) if (e.is(setKnown)) return e.value
    return value
  },
})
const setHighlight = StateEffect.define<ReadonlySet<string>>()
const highlightField = StateField.define<ReadonlySet<string>>({
  create: () => new Set(),
  update(value, tr) {
    for (const e of tr.effects) if (e.is(setHighlight)) return e.value
    return value
  },
})
const setHighlightLines = StateEffect.define<ReadonlySet<number>>()
const highlightLinesField = StateField.define<ReadonlySet<number>>({
  create: () => new Set(),
  update(value, tr) {
    for (const e of tr.effects) if (e.is(setHighlightLines)) return e.value
    return value
  },
})
const setError = StateEffect.define<{ line: number; message: string } | null>()
const errorField = StateField.define<{ line: number; message: string } | null>({
  create: () => null,
  update(value, tr) {
    for (const e of tr.effects) if (e.is(setError)) return e.value
    return value
  },
})

// ── the marks: a gutter for each plane ──

class MarkMarker extends GutterMarker {
  constructor(readonly mark: Mark) { super() }
  eq(other: MarkMarker) { return other.mark.sign === this.mark.sign && other.mark.why === this.mark.why }
  toDOM() {
    const el = document.createElement('button')
    el.className = `mark ${this.mark.sign === '…' ? 'checking' : this.mark.sign === '✗' ? 'fails' : this.mark.sign === '?' ? 'open' : 'proved'}`
    el.type = 'button'
    el.title = this.mark.why
    el.textContent = this.mark.sign
    return el
  }
}

/** The gutter of the `i`th plane: a mark chosen is its line's statement chosen. */
const markGutter = (i: number) => gutter({
  class: 'cm-marks',
  lineMarker(v, line) {
    const idx = v.state.doc.lineAt(line.from).number - 1
    const m = v.state.field(columnsField)[i]?.marks.find(m => m.line === idx)
    return m ? new MarkMarker(m.mark) : null
  },
  lineMarkerChange: update => update.startState.field(columnsField) !== update.state.field(columnsField),
  initialSpacer: () => new MarkMarker({ sign: '✓', why: '' }),
  domEventHandlers: {
    click(v, line, event) {
      if (!(event.target as HTMLElement).closest?.('.mark')) return false
      emit('choose', v.state.doc.lineAt(line.from).number - 1)
      return true
    },
  },
})
/** A gutter for each column, their number set by the page. */
const gutters = new Compartment()
const guttersFor = (n: number) => Array.from({ length: n }, (_, i) => markGutter(i))
/** The columns' colours, on the gutters CodeMirror made: with several, each is a band of its plane's. */
function paintGutters() {
  const bands = view?.dom.querySelectorAll<HTMLElement>('.cm-marks') ?? []
  const columns = props.columns ?? []
  bands.forEach((el, i) => {
    el.classList.toggle('band', !!columns[i]?.colours)
    for (const p of ['--paper', '--ink', '--accent', '--soft']) {
      const c = columns[i]?.colours?.[p]
      if (c) el.style.setProperty(p, c); else el.style.removeProperty(p)
    }
  })
}

// ── under a line: what is wrong with it as it is written ──

class ReasonWidget extends WidgetType {
  constructor(readonly text: string, readonly indent: number) { super() }
  eq(o: ReasonWidget) { return o.text === this.text && o.indent === this.indent }
  toDOM() {
    const el = document.createElement('div')
    el.className = 'cm-reason'
    el.style.paddingLeft = `calc(${this.indent}ch + 0.25rem)`
    el.textContent = this.text
    return el
  }
  ignoreEvent() { return false }
}

function reasons(state: EditorState): DecorationSet {
  const out: Range<Decoration>[] = []
  const doc = state.doc
  const lineOf = (i: number) => doc.line(Math.min(doc.lines, Math.max(1, i)))
  const indentOf = (text: string) => /^\s*/.exec(text)![0].length
  for (const m of state.field(notesField)) {
    if (m.line + 1 > doc.lines) continue
    const line = lineOf(m.line + 1)
    out.push(Decoration.widget({ widget: new ReasonWidget(m.message, indentOf(line.text) + 2), block: true, side: 1 }).range(line.to))
  }
  const err = state.field(errorField)
  if (err && err.line <= doc.lines) {
    const line = lineOf(err.line)
    if (line.text.trim()) out.push(Decoration.mark({ class: 'tok-error' }).range(line.from + indentOf(line.text), line.to))
    out.push(Decoration.widget({ widget: new ReasonWidget(err.message, indentOf(line.text)), block: true, side: 1 }).range(line.to))
  }
  return Decoration.set(out, true)
}

const reasonsField = StateField.define<DecorationSet>({
  create: reasons,
  update(value, tr: Transaction) {
    const changed = tr.docChanged || tr.effects.some(e => e.is(setNotes) || e.is(setError))
    return changed ? reasons(tr.state) : value
  },
  provide: f => EditorView.decorations.from(f),
})

// ── the page's typography: tokens, prose comments, hanging indents ──

const NAME = /[A-Za-z0-9_][A-Za-z0-9_-]*/y
const deco = {
  pred: Decoration.mark({ class: 'tok-pred tok-nowrap' }),
  arg: Decoration.mark({ class: 'tok-arg tok-nowrap' }),
  punct: Decoration.mark({ class: 'tok-punct' }),
  prose: Decoration.mark({ class: 'tok-prose' }),
  hash: Decoration.mark({ class: 'tok-hash' }),
  word: Decoration.mark({ class: 'tok-nowrap' }),
  lit: Decoration.mark({ class: 'tok-lit' }),
  hidden: Decoration.replace({}),
}
const unknownMark = (name: string) =>
  Decoration.mark({ class: 'tok-pred tok-nowrap tok-unknown', attributes: { title: say('editor.unknown-word', { word: name }) } })

interface Token { from: number; to: number; text: string; pred: boolean; keyword?: boolean; plain?: boolean }

/** Names and punctuation of a line's code part (before any comment); offsets within the line. */
function tokens(code: string): Token[] {
  const out: Token[] = []
  let expectPred = true
  for (let i = 0; i < code.length;) {
    const ch = code[i]
    if (/\s/u.test(ch)) { i++; continue }
    NAME.lastIndex = i
    const m = NAME.exec(code)
    if (m) {
      out.push({ from: i, to: i + m[0].length, text: m[0], pred: expectPred })
      expectPred = false
      i += m[0].length
    } else {
      if (ch === ',' || ch === ':') expectPred = true
      out.push({ from: i, to: i + 1, text: ch, pred: false })
      i++
    }
  }
  // A module's `needs` line: the keyword, then module names, which are no predicates or points.
  if (out[0]?.text === NEEDS && out.every(t => /^[A-Za-z0-9_]/.test(t.text)))
    return out.map((t, i) => ({ ...t, pred: false, keyword: i === 0, plain: i > 0 }))
  return out
}

function typography(view: EditorView): DecorationSet {
  const { state } = view
  const doc = state.doc
  const known = state.field(knownField)
  const highlight = state.field(highlightField)
  const litLines = state.field(highlightLinesField)
  // The `#` shows on the cursor's line, and only while the editor has focus.
  const cursorLines = new Set(view.hasFocus ? state.selection.ranges.map(r => doc.lineAt(r.head).number) : [])

  // Names the page itself defines, and how often each predicate name appears on it.
  const heads = new Set<string>(), uses = new Map<string, number>()
  const lines: { from: number; text: string; code: string; hash: number }[] = []
  for (let n = 1; n <= doc.lines; n++) {
    const line = doc.line(n)
    const hash = line.text.indexOf('#')
    const code = hash >= 0 ? line.text.slice(0, hash) : line.text
    lines.push({ from: line.from, text: line.text, code, hash })
    const toks = tokens(code)
    toks.forEach((t, i) => {
      if (!t.pred) return
      uses.set(t.text, (uses.get(t.text) ?? 0) + 1)
      const head = !/^\s*\?/.test(code) && i === 0
      if (head && toks.some(u => u.text === ':')) heads.add(t.text)
    })
  }
  const isUnknown = (name: string) =>
    !!known && !known.has(name) && !heads.has(name) && (uses.get(name) ?? 0) === 1

  const out: Range<Decoration>[] = []
  lines.forEach(({ from, text, code, hash }, i) => {
    const indent = /^\s*/.exec(text)![0].length
    const commentOnly = hash >= 0 && !code.trim()
    const showHash = !commentOnly || cursorLines.has(i + 1)

    // Hanging indent: continuation lines start under a comment's first word, or one indent
    // deeper than a clause line.
    const hang = commentOnly ? indent + (showHash ? 2 : 0) : indent + INDENT.length
    if (text.trim()) {
      out.push(Decoration.line({
        class: [commentOnly ? 'cm-prose-line' : '', litLines.has(i) ? 'cm-source-line' : ''].filter(Boolean).join(' ') || undefined,
        attributes: { style: `padding-left: calc(${hang}ch + 0.25rem); text-indent: -${hang}ch` },
      }).range(from))
    }

    for (const t of tokens(code)) {
      // A name still being typed is not marked: the cursor is at its end.
      const typing = view.hasFocus && state.selection.ranges.some(r => r.empty && r.head === from + t.to)
      const d = t.plain ? deco.word : t.keyword ? deco.punct : /^[A-Za-z0-9_]/.test(t.text)
        ? (t.pred ? (isUnknown(t.text) && !typing ? unknownMark(t.text) : deco.pred) : deco.arg)
        : deco.punct
      out.push(d.range(from + t.from, from + t.to))
      if (highlight.has(t.text) && !t.pred) out.push(deco.lit.range(from + t.from, from + t.to))
    }

    if (hash >= 0) {
      const start = from + hash
      const afterHash = text[hash + 1] === ' ' ? hash + 2 : hash + 1
      if (showHash) out.push(deco.hash.range(start, from + afterHash))
      else out.push(deco.hidden.range(start, from + afterHash))
      if (afterHash < text.length) {
        out.push(deco.prose.range(from + afterHash, from + text.length))
        // Hyphenated words (a-c-b-d, eq-triangle) do not break across lines.
        for (const m of text.slice(afterHash).matchAll(/[A-Za-z0-9_]+(?:-[A-Za-z0-9_]+)+/g)) {
          out.push(deco.word.range(from + afterHash + m.index!, from + afterHash + m.index! + m[0].length))
        }
      }
    }
  })
  return Decoration.set(out, true)
}

const typesetter = ViewPlugin.fromClass(class {
  decorations: DecorationSet
  constructor(v: EditorView) { this.decorations = typography(v) }
  update(u: ViewUpdate) {
    const knownChanged = u.startState.field(knownField) !== u.state.field(knownField)
      || u.startState.field(highlightField) !== u.state.field(highlightField)
      || u.startState.field(highlightLinesField) !== u.state.field(highlightLinesField)
    if (u.docChanged || u.selectionSet || u.focusChanged || knownChanged) this.decorations = typography(u.view)
  }
}, { decorations: v => v.decorations })

// ── the tether: what is under the pointer, Cmd/Ctrl-click to open, a predicate's signature on hover ──

/** The token at a document position, with the atom it belongs to. */
function tokenAt(state: EditorState, pos: number): { token: Token; atom: { name: string; args: string[] } | null; lineFrom: number } | null {
  const line = state.doc.lineAt(pos)
  const hash = line.text.indexOf('#')
  const code = hash >= 0 ? line.text.slice(0, hash) : line.text
  const toks = tokens(code)
  const at = pos - line.from
  const isName = (t: Token) => /^[A-Za-z0-9_]/.test(t.text)
  const i = toks.findIndex(t => isName(t) && t.from <= at && at <= t.to)
  if (i < 0) return null
  let start = i
  while (start > 0 && !toks[start].pred) start--
  let atom: { name: string; args: string[] } | null = null
  if (toks[start].pred) {
    const args: string[] = []
    for (let k = start + 1; k < toks.length && isName(toks[k]) && !toks[k].pred; k++) args.push(toks[k].text)
    atom = { name: toks[start].text, args }
  }
  return { token: toks[i], atom, lineFrom: line.from }
}

let lastHover = ''
function hoverAt(view: EditorView, x: number, y: number) {
  const pos = view.posAtCoords({ x, y }, false)
  const hit = pos === null ? null : tokenAt(view.state, pos)
  // The line under the pointer, if the pointer is on the text's height at all.
  const block = view.lineBlockAtHeight(y - view.documentTop)
  const onText = y >= view.documentTop + block.top && y <= view.documentTop + block.bottom
  const line = onText ? view.state.doc.lineAt(block.from).number - 1 : -1
  const target: EditorHover = line < 0 ? null
    : !hit ? { kind: 'line', line }
    : hit.token.pred && hit.atom ? { kind: 'atom', name: hit.atom.name, args: hit.atom.args, line }
    : { kind: 'name', name: hit.token.text, line }
  const key = JSON.stringify(target)
  if (key !== lastHover) { lastHover = key; emit('hover', target) }
}

const pointer = EditorView.domEventHandlers({
  mousemove: (e, view) => { hoverAt(view, e.clientX, e.clientY); return false },
  mouseleave: () => { if (lastHover !== 'null') { lastHover = 'null'; emit('hover', null) } return false },
  // On a page to read, a click on a statement chooses it; a drag still selects text.
  click: (e, view) => {
    if (!props.readonly || e.metaKey || e.ctrlKey || !view.state.selection.main.empty) return false
    const pos = view.posAtCoords({ x: e.clientX, y: e.clientY })
    if (pos !== null) emit('choose', view.state.doc.lineAt(pos).number - 1)
    return false
  },
  mousedown: (e, view) => {
    if (!(e.metaKey || e.ctrlKey)) return false
    const pos = view.posAtCoords({ x: e.clientX, y: e.clientY }, false)
    const hit = pos === null ? null : tokenAt(view.state, pos)
    if (!hit?.token.pred || !(props.predicates ?? []).some(p => p.name === hit.token.text)) return false
    e.preventDefault()
    emit('open', hit.token.text)
    return true
  },
})

const signatureTooltip = hoverTooltip((view, pos) => {
  const hit = tokenAt(view.state, pos)
  if (!hit?.token.pred) return null
  const p = (props.predicates ?? []).find(q => q.name === hit.token.text)
  if (!p) return null
  return {
    pos: hit.lineFrom + hit.token.from,
    end: hit.lineFrom + hit.token.to,
    above: true,
    create: () => {
      const dom = document.createElement('div')
      dom.className = 'cm-signature'
      const part = (cls: string, text: string) => { const el = document.createElement('div'); el.className = cls; el.textContent = text; dom.append(el) }
      part('cm-signature-head', [p.name, ...p.args].join(' '))
      if (p.doc) part('cm-signature-doc', p.doc)
      part('cm-signature-hint', say('editor.open', { key: /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl' }))
      return { dom }
    },
  }
}, { hoverTime: 450 })

// ── keys: Enter continues a body or a comment, Tab indents ──

function insertAt(view: EditorView, from: number, to: number, insert: string): boolean {
  view.dispatch({
    changes: { from, to, insert },
    selection: EditorSelection.cursor(from + insert.length),
    scrollIntoView: true,
    userEvent: 'input',
  })
  return true
}

function enter(view: EditorView): boolean {
  const { state } = view
  const sel = state.selection.main
  if (!sel.empty || state.readOnly) return false
  const line = state.doc.lineAt(sel.head)
  const before = line.text.slice(0, sel.head - line.from)
  const indent = /^\s*/.exec(line.text)![0]
  const atEnd = sel.head === line.to

  if (/^\s*#/.test(line.text)) {
    // An empty comment line ends the comment; otherwise the comment goes on.
    if (atEnd && /^\s*#\s*$/.test(line.text)) return insertAt(view, line.from, line.to, indent)
    return insertAt(view, sel.head, sel.head, `\n${indent}# `)
  }
  if (atEnd && !line.text.trim() && indent.length > 0) {
    // An empty indented line steps out of the body.
    return insertAt(view, line.from, line.to, indent.slice(0, Math.max(0, indent.length - INDENT.length)))
  }
  if (/\S\s*:\s*$/.test(before)) return insertAt(view, sel.head, sel.head, `\n${indent}${INDENT}`)
  return insertAt(view, sel.head, sel.head, `\n${indent}`)
}

function shiftLines(view: EditorView, by: 1 | -1): boolean {
  const { state } = view
  if (state.readOnly) return false
  const seen = new Set<number>()
  const changes: { from: number; to?: number; insert?: string }[] = []
  for (const r of state.selection.ranges) {
    for (let pos = r.from; pos <= r.to;) {
      const line = state.doc.lineAt(pos)
      if (!seen.has(line.number)) {
        seen.add(line.number)
        if (by > 0) changes.push({ from: line.from, insert: INDENT })
        else {
          const n = Math.min(INDENT.length, /^ */.exec(line.text)![0].length)
          if (n) changes.push({ from: line.from, to: line.from + n })
        }
      }
      pos = line.to + 1
    }
  }
  if (changes.length) view.dispatch({ changes, userEvent: by > 0 ? 'input.indent' : 'delete.dedent' })
  return true
}

const keys = keymap.of([
  { key: 'Enter', run: enter },
  { key: 'Tab', run: v => shiftLines(v, 1) },
  { key: 'Shift-Tab', run: v => shiftLines(v, -1) },
])

// ── completion: a predicate with its arguments as fields ──

function complete(context: CompletionContext) {
  const word = context.matchBefore(/[A-Za-z][A-Za-z0-9_-]*/)
  if (!word || (word.from === word.to && !context.explicit)) return null
  const line = context.state.doc.lineAt(word.from)
  const before = line.text.slice(0, word.from - line.from)
  // Only where a predicate is expected (line start, after ?, after , or :), never in a comment.
  if (before.includes('#') || !/^\s*\??\s*$|[,:]\s*$/.test(before)) return null
  const after = line.text.slice(word.to - line.from)
  const withArgs = /^\s*(,|#|$)/.test(after)
  const options: Completion[] = (props.predicates ?? []).map(p => {
    const c: Completion = { label: p.name, detail: p.args.join(' '), info: p.doc, type: 'function' }
    return withArgs && p.args.length
      ? snippetCompletion(`${p.name} ${p.args.map(a => `\${${a}}`).join(' ')}`, c)
      : c
  })
  return { from: word.from, options, validFor: /^[A-Za-z0-9_-]*$/ }
}

// ── theme: all colour and type decisions come from CSS variables set by the page ──

const theme = EditorView.theme({
  '&': { height: 'var(--ed-height, 100%)', maxHeight: '100%', color: 'var(--ed-ink, #c8c8e8)', backgroundColor: 'transparent' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': {
    scrollbarWidth: 'thin',
    scrollbarColor: 'var(--ed-punct, #888) transparent',
    fontFamily: "var(--ed-font, 'JetBrains Mono', monospace)",
    fontSize: 'var(--ed-size, 13px)',
    lineHeight: 'var(--ed-leading, 1.5)',
  },
  '.cm-content': { caretColor: 'var(--ed-caret, currentColor)', padding: 'var(--ed-pad, 0.2rem 0)' },
  '.cm-cursor': { borderLeftColor: 'var(--ed-caret, currentColor)', borderLeftWidth: '2px' },
  '.cm-line': { padding: '0 0.25rem', textShadow: 'var(--ed-halo, none)' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
    backgroundColor: 'var(--ed-selection, rgba(255,255,255,0.25)) !important',
  },
  '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: 'inherit' },
  '.cm-marks': { minWidth: 'var(--ed-gutter, 2rem)' },
  '.cm-marks .cm-gutterElement': { textAlign: 'center' },
  // Several planes: a band each, in the plane's colours, a sliver of the page between them.
  '.cm-marks.band': { width: 'var(--band)', minWidth: 'var(--band)', marginRight: '3px', backgroundColor: 'var(--paper)' },
  '.mark': {
    font: 'inherit', fontWeight: '700', fontSize: 'var(--ed-mark-size, 0.9em)', textShadow: 'var(--ed-halo, none)', lineHeight: 'inherit',
    background: 'none', border: '0', padding: '0', width: '100%', color: 'var(--ink)', cursor: 'pointer',
  },
  '.band .mark': { textShadow: 'none' },
  '.mark.fails': { color: 'var(--accent)' },
  '.mark.open': { color: 'var(--soft)' },
  '.mark.checking': { color: 'var(--soft)', animation: 'cm-pulse 1s infinite ease-in-out' },
  '.tok-nowrap': { whiteSpace: 'nowrap' },
  '.cm-prose-line': { lineHeight: 'var(--ed-prose-leading, 1.45)' },
  '.tok-pred': { color: 'var(--ed-pred, var(--ed-ink, #c8c8e8))', fontWeight: '600' },
  '.tok-arg': { color: 'var(--ed-arg, var(--ed-ink, #c8c8e8))' },
  '.tok-punct': { color: 'var(--ed-punct, #888)' },
  '.tok-hash': { color: 'var(--ed-punct, #888)' },
  '.tok-prose': {
    fontFamily: "var(--ed-prose-font, serif)",
    fontSize: 'var(--ed-prose-size, 1em)',
    // Match the monospace's x-height, so the prose does not look shrunk beside the clauses.
    fontSizeAdjust: 'var(--ed-prose-adjust, 0.5)',
    color: 'var(--ed-prose, var(--ed-ink, #c8c8e8))',
  },
  '.tok-unknown': {
    textDecorationLine: 'underline', textDecorationStyle: 'dotted',
    textDecorationColor: 'var(--ed-bad, #e88e8e)', textDecorationThickness: '2px', textUnderlineOffset: '0.25em',
  },
  '.tok-error': {
    textDecorationLine: 'underline', textDecorationStyle: 'wavy',
    textDecorationColor: 'var(--ed-bad, #e88e8e)', textUnderlineOffset: '0.3em',
  },
  '.cm-reason': {
    fontSize: '0.72em', lineHeight: '1.5', padding: '0 0 0.35rem', textShadow: 'var(--ed-halo, none)',
    color: 'var(--ed-bad, #e88e8e)',
  },
  '.cm-placeholder': { color: 'var(--ed-punct, #888)' },
  '.cm-tooltip': {
    backgroundColor: 'var(--ed-ink, #fff)', color: 'var(--ed-paper, #000)', border: 'none',
    fontFamily: 'var(--ed-font, monospace)', textShadow: 'none',
  },
  '.cm-tooltip-autocomplete': { fontSize: 'calc(var(--ed-size, 13px) * 0.85)' },
  '.cm-tooltip-autocomplete ul li': { padding: '0.2rem 0.6rem' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': {
    backgroundColor: 'var(--ed-caret, #f40)', color: 'var(--ed-paper, #000)',
  },
  '.cm-completionDetail': { fontStyle: 'normal', opacity: '0.7', marginLeft: '0.8em' },
  '.cm-completionInfo': {
    fontFamily: 'var(--ed-prose-font, serif)', fontSize: 'calc(var(--ed-size, 13px) * 0.8)', fontSizeAdjust: 'var(--ed-prose-adjust, 0.5)',
    maxWidth: '24rem', padding: '0.5rem 0.7rem', lineHeight: '1.4',
  },
  // A line a hovered element of the figure came from: a rule in the accent colour beside it.
  '.cm-source-line': { boxShadow: 'inset 3px 0 0 var(--ed-arg, #f40)', backgroundColor: 'color-mix(in srgb, var(--ed-arg, #f40) 12%, transparent)' },
  // A name whose point is hovered in the figure: set in reverse, as Byrne would colour it.
  '.tok-lit': {
    backgroundColor: 'var(--ed-arg, #f40)', color: 'var(--ed-paper, #000)', textShadow: 'none', borderRadius: '2px',
    boxShadow: '0 0 0 2px var(--ed-arg, #f40)',
  },
  '.cm-tooltip.cm-tooltip-hover': { padding: '0.5rem 0.7rem', maxWidth: '26rem' },
  '.cm-signature-head': { fontFamily: 'var(--ed-font, monospace)', fontWeight: '600', fontSize: 'calc(var(--ed-size, 13px) * 0.8)' },
  '.cm-signature-doc': {
    fontFamily: 'var(--ed-prose-font, serif)', fontSizeAdjust: 'var(--ed-prose-adjust, 0.5)',
    fontSize: 'calc(var(--ed-size, 13px) * 0.8)', lineHeight: '1.4', marginTop: '0.3rem',
  },
  '.cm-signature-hint': { fontSize: 'calc(var(--ed-size, 13px) * 0.62)', opacity: '0.65', marginTop: '0.35rem' },
  '.cm-snippetField': { backgroundColor: 'var(--ed-selection, rgba(255,255,255,0.25))' },
})

/**
 * Spaces typed or pasted as anything but a plain space become plain spaces. Chrome on Linux, with
 * an input method, hands the editor no-break spaces (U+00A0) for typed ones; the page's text, and so
 * the saved page, should not keep them. (The lexer accepts them anyway.)
 */
const plainSpaces = EditorState.transactionFilter.of(tr => {
  if (!tr.docChanged) return tr
  const changes: { from: number; to: number; insert: string }[] = []
  tr.changes.iterChanges((_fa, _ta, from, to, inserted) => {
    const text = inserted.toString()
    if (/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/u.test(text)) {
      changes.push({ from, to, insert: text.replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/gu, ' ') })
    }
  })
  return changes.length ? [tr, { changes, sequential: true }] : tr
})

const editable = new Compartment()
const placeholderComp = new Compartment()

onMounted(() => {
  view = new EditorView({
    parent: host.value!,
    state: EditorState.create({
      doc: props.modelValue,
      extensions: [
        history(),
        plainSpaces,
        keys,
        keymap.of([...defaultKeymap, ...historyKeymap]),
        columnsField, notesField, knownField, errorField, highlightField, highlightLinesField, reasonsField, pointer, signatureTooltip,
        gutters.of(guttersFor(props.columns?.length ?? 0)), typesetter, theme,
        EditorView.lineWrapping,
        autocompletion({ override: [complete], icons: false }),
        editable.of([EditorView.editable.of(!props.readonly), EditorState.readOnly.of(!!props.readonly)]),
        placeholderComp.of(cmPlaceholder(props.placeholder ?? '')),
        EditorView.updateListener.of(u => {
          if (u.docChanged) emit('update:modelValue', u.state.doc.toString())
        }),
      ],
    }),
  })
  view.dispatch({ effects: [setColumns.of(props.columns ?? []), setNotes.of(props.notes ?? []), setKnown.of(props.known ?? null), setError.of(props.error ?? null)] })
  paintGutters()
})

// The reading position, reported when scrolling settles (any scroll: the editor's, or the page's on a phone).
let readingTimer: ReturnType<typeof setTimeout> | undefined
function reportReading() {
  if (!view) return
  const s = view.scrollDOM, rect = s.getBoundingClientRect()
  const top = Math.max(rect.top, 0), bottom = Math.min(rect.bottom, window.innerHeight)
  const atEnd = s.scrollTop + s.clientHeight >= s.scrollHeight - 4 && view.documentTop + view.contentHeight <= bottom + 4
  const line = atEnd
    ? view.state.doc.lines - 1
    : view.state.doc.lineAt(view.lineBlockAtHeight(top + (bottom - top) / 3 - view.documentTop).from).number - 1
  emit('reading', line)
}
function onScroll() {
  clearTimeout(readingTimer)
  readingTimer = setTimeout(reportReading, 180)
}
onMounted(() => {
  document.addEventListener('scroll', onScroll, true)
  window.addEventListener('resize', onScroll)
  onScroll()
})
watch(() => props.modelValue, () => onScroll())

onBeforeUnmount(() => {
  document.removeEventListener('scroll', onScroll, true)
  window.removeEventListener('resize', onScroll)
  clearTimeout(readingTimer)
  view?.destroy()
})

watch(() => props.modelValue, v => {
  if (view && v !== view.state.doc.toString()) {
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: v } })
  }
})
watch(() => props.columns, (columns = [], before = []) => {
  view?.dispatch({ effects: [setColumns.of(columns), ...(columns.length !== before.length ? [gutters.reconfigure(guttersFor(columns.length))] : [])] })
  if (columns.length !== before.length || columns.some((c, i) => c.colours !== before[i]?.colours)) paintGutters()
})
watch(() => props.notes, n => view?.dispatch({ effects: setNotes.of(n ?? []) }))
watch(() => props.known, k => view?.dispatch({ effects: setKnown.of(k ?? null) }))
watch(() => props.error, e => view?.dispatch({ effects: setError.of(e ?? null) }))
watch(() => props.highlight, h => view?.dispatch({ effects: setHighlight.of(new Set(h ?? [])) }))
watch(() => props.highlightLines, h => view?.dispatch({ effects: setHighlightLines.of(new Set(h ?? [])) }))
watch(() => props.readonly, ro => view?.dispatch({
  effects: editable.reconfigure([EditorView.editable.of(!ro), EditorState.readOnly.of(!!ro)]),
}))

defineExpose({ focus: () => view?.focus() })
</script>

<style scoped>
.code-editor { height: var(--ed-height, 100%); max-height: 100%; overflow: hidden; display: flex; flex-direction: column; }
</style>

<style>
@keyframes cm-pulse { 0%, 100% { opacity: 0.35 } 50% { opacity: 1 } }
</style>
