/**
 * useKB — the knowledge base: the bundled book plus the user's own clauses.
 *
 * The book is its pages, the `.geo` files of src/language/book/ in the order of its contents.json
 * (language/book.ts); a page's title is its first comment line. The user's clauses live in the browser.
 *
 * Each clause belongs to a namespace (a page's id, or 'user'). A rule belongs to the predicate of
 * its head. A lemma belongs to the predicate it is about: of the predicates it mentions, the one
 * defined latest in the book (so `? eq-lines a c b d: vesica a b c d` belongs to vesica).
 */

import { inModule } from '../kb/modules'
import { bookPages } from '../language/book'
import { ref, computed } from 'vue'
import { parseRules, parseSource, parseGeoFile, validateConsistentArities, type Lemma, type Rule, type TopLevel, type SourceRef } from '../language/parser'
import { KnowledgeBase } from '../kb/inference'

/** A page's id (its file name without `.geo`), or 'user'. */
export type Namespace = string
export type { Lemma, SourceRef }

export interface Chapter {
  id: Namespace
  title: string
}

export interface UserClause {
  id: string
  source: string
  namespace: Namespace
}

export interface PredicateEntry {
  name: string
  namespace: Namespace
  readOnly: boolean
  arity: number
  /** Argument names to show: its definition's (`vesica a b c d`), or plain letters if it has none. */
  args: string[]
  /** The first paragraph of its first clause's doc comment, if it has one. */
  doc?: string
}

export interface ClauseItem {
  id: string
  source: string
  predName: string
  namespace: Namespace
  readOnly: boolean
  sourceRef?: SourceRef
  /** For a rule, its head's arguments. */
  args?: string[]
  /** For a rule, the first paragraph of its doc comment. */
  doc?: string
}

const pageSources = import.meta.glob('../language/book/*.geo', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
/**
 * Chapters after the book that are not part of it (`extra/`: the stress test). Their pages are pages
 * like any other, and their lemmas are checked on them, but never taken as proven for the figure's
 * marks, since they need not be ✓.
 */
const extraSources = import.meta.glob('../language/extra/*.geo', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

const extraOf = ([path, source]: [string, string]) => {
  const file = path.split('/').pop()!
  const id = file.replace(/\.geo$/, '')
  return { id, title: source.match(/^#\s*(.+)$/m)?.[1].trim() ?? id, file, source }
}
const loaded = [
  ...bookPages(pageSources).map(p => ({ ...p, extra: false, items: parseGeoFile(p.source, p.file) })),
  ...Object.entries(extraSources).sort(([a], [b]) => a.localeCompare(b)).map(extraOf).map(p => ({ ...p, extra: true, items: parseGeoFile(p.source, p.file) })),
]
validateConsistentArities(loaded.map(c => ({ sourceName: c.file, items: c.items })))

export const chapters: Chapter[] = loaded.map(({ id, title }) => ({ id, title }))

/**
 * A page of the book as written, for a page that owns no words (the parallel postulate): its text
 * (its title line, which the masthead shows, left out), and the word it is about, the head of its first rule, whose figure it draws.
 */
export function bookPage(id: Namespace): { title: string; source: string; about?: string } | undefined {
  const c = loaded.find(p => p.id === id)
  if (!c) return undefined
  const first = c.items.find(i => i.kind === 'rule')
  return { title: c.title, source: reflowComments(c.source.replace(/^#[^\n]*\n(#\n)?/, '')), about: first?.kind === 'rule' ? first.rule.head.name : undefined }
}

/**
 * A file's comments as the editor shows a doc comment: each paragraph on one line, which the editor
 * wraps. Section rules (`# ══`, `# ──`) and indented comments, in a written proof, are kept as written.
 */
function reflowComments(source: string): string {
  const out: string[] = []
  const prose = (l: string) => /^# \S/.test(l) && !/^# (══|──)/.test(l)
  for (const raw of source.split('\n')) {
    // A section rule's trailing ═ fills the file's width; in the editor it would wrap onto lines of its own.
    const line = raw.replace(/^(# ══ .*?)\s*═+\s*$/, '$1')
    const last = out[out.length - 1]
    if (prose(line) && last !== undefined && prose(last)) out[out.length - 1] = `${last} ${line.slice(2)}`
    else out.push(line)
  }
  return out.join('\n')
}
/** The book's lemmas. All are ✓ (the tests require it), so the figure takes their marks as proven. */
/** The book's lemmas shown on a predicate's page (its `?` lines), by predicate. */
export function pageLemmas(name: string): Lemma[] {
  return bookLemmas.filter(l => owner(l) === name)
}

export const bookLemmas: Lemma[] = loaded.filter(c => !c.extra).flatMap(c => c.items.flatMap(i => i.kind === 'lemma' ? [i.lemma] : []))
// Each page a module (kb/modules.ts): its rules marked with it.
const bookRules: Rule[] = loaded.flatMap(c => inModule(parseRules(c.source), c.id))

// Where each predicate is first defined in the book (page, then position), for ordering.
const definedAt = new Map<string, number>()
loaded.forEach((c, ci) => c.items.forEach((item, ii) => {
  if (item.kind === 'rule' && !definedAt.has(item.rule.head.name)) definedAt.set(item.rule.head.name, ci * 100_000 + ii)
}))

function owner(lemma: Lemma): string {
  const mentioned = [lemma.head, ...lemma.hypotheses].map(p => p.name).filter(n => definedAt.has(n))
  return mentioned.reduce((best, n) => definedAt.get(n)! > definedAt.get(best)! ? n : best, mentioned[0] ?? lemma.head.name)
}

// The page that first defines each predicate: its home. Clauses and lemmas about a predicate on later
// pages (side-angle-side concludes eq-lines) show on its word page, not as a card of their own there.
const homeOf = new Map<string, Namespace>()
loaded.forEach(c => c.items.forEach(item => {
  if (item.kind === 'rule' && !homeOf.has(item.rule.head.name)) homeOf.set(item.rule.head.name, c.id)
}))

const builtinClauses: ClauseItem[] = loaded.flatMap(c => c.items.flatMap(item =>
  toClauseItem(item, c.id, c.source).map(ci => ({ ...ci, namespace: homeOf.get(ci.predName) ?? ci.namespace }))))

/** A clause with its doc comment above it, each paragraph of the comment on one line (the editor wraps it). */
function withDocComment(source: string, item: TopLevel): string {
  if (!item.docComment) return source
  const paragraphs = item.docComment.split(/\n\s*\n/).map(p => p.split('\n').map(l => l.trim()).join(' '))
  return `${paragraphs.map(p => `# ${p}`).join('\n#\n')}\n${source}`
}

/** The first paragraph of a doc comment, as one line. */
function firstParagraph(doc: string | undefined): string | undefined {
  return doc?.split(/\n\s*\n/)[0].split('\n').map(l => l.trim()).join(' ') || undefined
}

function ruleToSource(r: Rule): string {
  const head = `${r.head.name} ${r.head.args.join(' ')}`
  if (!r.body || r.body.length === 0) return `${head}: -`
  const body = r.body.map((p) => `${p.name} ${p.args.join(' ')}`).join('\n    ')
  return r.body.length === 1
    ? `${head}: ${r.body[0].name} ${r.body[0].args.join(' ')}`
    : `${head}:\n    ${body}`
}

function lemmaToSource(l: Lemma): string {
  const head = `${l.head.name} ${l.head.args.join(' ')}`
  if (!l.hypotheses || l.hypotheses.length === 0) return `? ${head}: -`
  const hyps = l.hypotheses.map((p) => `${p.name} ${p.args.join(' ')}`).join(', ')
  return `? ${head}: ${hyps}`
}

/**
 * A lemma as its page shows it. One with a written proof is shown as written, its steps and their
 * comments with it: rebuilt from the parse, it would lose them, and the page would check the bare
 * lemma.
 */
function lemmaSource(item: TopLevel & { kind: 'lemma' }, source: string): string {
  if (!item.lemma.steps || !item.sourceRef) return lemmaToSource(item.lemma)
  return source.split('\n').slice(item.sourceRef.startLine - 1, item.sourceRef.endLine).join('\n')
}

function toClauseItem(item: TopLevel, namespace: Namespace, source: string): ClauseItem[] {
  switch (item.kind) {
    case 'rule':
      return [{
        id: `${namespace}:${item.rule.head.name}:${Math.random()}`,
        source: withDocComment(ruleToSource(item.rule), item),
        predName: item.rule.head.name,
        namespace,
        readOnly: true,
        sourceRef: item.sourceRef,
        args: item.rule.head.args,
        doc: firstParagraph(item.docComment),
      }]
    case 'lemma':
      return [{
        id: `lemma:${item.lemma.head.name}:${Math.random()}`,
        source: withDocComment(lemmaSource(item, source), item),
        predName: owner(item.lemma),
        namespace,
        readOnly: true,
        sourceRef: item.sourceRef,
      }]
    default:
      return []
  }
}

// The name predates the project's rename; changing it would lose clauses users have saved.
const LS_KEY = 'elements2.user_clauses'

function loadUserClauses(): UserClause[] {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return JSON.parse(raw) as UserClause[]
  } catch {}
  return []
}

function saveUserClauses(clauses: UserClause[]) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(clauses)) } catch {}
}

const userClauses = ref<UserClause[]>(loadUserClauses())

const kb = computed<KnowledgeBase>(() => {
  const userRules = userClauses.value.flatMap(c => {
    try { return parseRules(c.source) } catch { return [] }
  })
  return new KnowledgeBase([...bookRules, ...userRules])
})

/** The contradiction marker: a predicate of the logic, not something to browse. */
const RESERVED_FALSE = 'false'

const predicates = computed<PredicateEntry[]>(() => {
  const seen = new Map<string, PredicateEntry>()

  for (const item of builtinClauses) {
    if (item.predName === RESERVED_FALSE) continue
    const key = `${item.namespace}:${item.predName}`
    const entry = seen.get(key)
    if (!entry) {
      seen.set(key, {
        name: item.predName,
        namespace: item.namespace,
        readOnly: true,
        arity: arityOf(item),
        args: item.args ?? [],
        doc: item.doc,
      })
    } else {
      if (!entry.args.length && item.args) entry.args = item.args
      entry.doc ??= item.doc
    }
  }
  for (const c of userClauses.value) {
    try {
      for (const item of parseSource(c.source)) {
        if (item.kind !== 'rule') continue
        const r = item.rule
        const key = `user:${r.head.name}`
        if (!seen.has(key)) {
          seen.set(key, {
            name: r.head.name,
            namespace: 'user',
            readOnly: false,
            arity: r.head.args.length,
            args: r.head.args,
            doc: firstParagraph(item.docComment),
          })
        }
      }
    } catch {}
  }

  // Show a defined predicate with its definition's arguments; anything else (axioms such as
  // `eq-lines a b b a` come first) with plain letters.
  const definitions = kb.value.definitions()
  for (const entry of seen.values()) {
    const def = definitions.get(entry.name)
    entry.args = def?.kind === 'definition'
      ? def.clause.head.args
      : Array.from({ length: entry.arity }, (_, i) => String.fromCharCode(97 + i))
  }

  // Book predicates in the order the book defines them; the user's alphabetically, after.
  const rank = (p: PredicateEntry) => definedAt.get(p.name) ?? Infinity
  return [...seen.values()].sort((a, b) =>
    (a.namespace === 'user' ? 1 : 0) - (b.namespace === 'user' ? 1 : 0) || rank(a) - rank(b) || a.name.localeCompare(b.name)
  )
})

function arityOf(item: ClauseItem): number {
  const firstNonCommentLine = item.source.split('\n').find(line => !line.trimStart().startsWith('#')) ?? ''
  const firstLine = firstNonCommentLine.replace(/^\? /, '').split(':')[0].trim()
  return firstLine ? firstLine.split(/\s+/).length - 1 : 0
}

function clausesForPredicate(name: string, ns: Namespace): ClauseItem[] {
  if (ns === 'user') {
    return userClauses.value
      .filter(c => { try { return parseRules(c.source).some(r => r.head.name === name) } catch { return false } })
      .map(c => ({ id: c.id, source: c.source, predName: name, namespace: 'user' as Namespace, readOnly: false }))
  }
  return builtinClauses.filter(c => c.predName === name && c.namespace === ns)
}

function addUserClause(source: string): UserClause {
  const clause: UserClause = { id: crypto.randomUUID(), source, namespace: 'user' }
  userClauses.value = [...userClauses.value, clause]
  saveUserClauses(userClauses.value)
  return clause
}

function updateUserClause(id: string, source: string) {
  userClauses.value = userClauses.value.map(c => c.id === id ? { ...c, source } : c)
  saveUserClauses(userClauses.value)
}

/** The user clause (if any) that has a clause for `predName`. */
function userClauseFor(predName: string): UserClause | null {
  return userClauses.value.find(c => {
    try { return parseRules(c.source).some(r => r.head.name === predName) }
    catch { return false }
  }) ?? null
}

function deleteUserClause(id: string) {
  userClauses.value = userClauses.value.filter(c => c.id !== id)
  saveUserClauses(userClauses.value)
}

export function useKB() {
  return {
    kb,
    predicates,
    userClauses,
    chapters,
    addUserClause,
    updateUserClause,
    deleteUserClause,
    clausesForPredicate,
    userClauseFor,
  }
}
