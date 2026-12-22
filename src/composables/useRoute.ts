/**
 * What is open, in the address bar's hash, so that the browser's back button, bookmarks and links work:
 *
 *   #/                  the book's contents
 *   #/chapter/circles   the contents, at a chapter
 *   #/index, #/graph    every word, as a table or as a graph
 *   #/scratch           the scratchpad
 *   #/module/circles    a module
 *   #/word/midpoint     a word of the book
 *   #/yours/thing       a word of the reader's own
 */
import { ref } from 'vue'

export type Route =
  | { kind: 'contents' | 'index' | 'graph' | 'scratch' }
  | { kind: 'chapter' | 'module' | 'word' | 'yours'; name: string }

const PLAIN = ['index', 'graph', 'scratch'] as const
const NAMED = ['chapter', 'module', 'word', 'yours'] as const

/** What a hash opens: the contents, if it says nothing it knows. */
export function routeOf(hash: string): Route {
  const [kind = '', name = ''] = hash.replace(/^#?\/?/, '').split('/').map(part => { try { return decodeURIComponent(part) } catch { return '' } })
  const plain = PLAIN.find(k => k === kind), named = NAMED.find(k => k === kind)
  return plain ? { kind: plain } : named && name ? { kind: named, name } : { kind: 'contents' }
}

export const hashOf = (r: Route): string =>
  r.kind === 'contents' ? '#/' : 'name' in r ? `#/${r.kind}/${encodeURIComponent(r.name)}` : `#/${r.kind}`

const route = ref<Route>(typeof window === 'undefined' ? { kind: 'contents' } : routeOf(window.location.hash))
if (typeof window !== 'undefined') window.addEventListener('hashchange', () => { route.value = routeOf(window.location.hash) })

export function useRoute() {
  /** Open something: a step in the browser's history. */
  function open(r: Route) { window.location.hash = hashOf(r) }
  return { route, open }
}
