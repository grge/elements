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
 *
 * each in the Euclidean plane, or in the planes named: `#/module/circles?in=hyperbolic`.
 */
import { computed, shallowRef } from 'vue'
import { DEFAULT_PLANE } from '../planes'

export type Route =
  | { kind: 'contents' | 'index' | 'graph' | 'scratch' }
  | { kind: 'chapter' | 'module' | 'word' | 'yours'; name: string }

const PLAIN = ['index', 'graph', 'scratch'] as const
const NAMED = ['chapter', 'module', 'word', 'yours'] as const

/** The planes the book can be read in, in the picker's order. */
const PLANE_ORDER = ['projective', 'projective-2', 'projective-3', 'projective-4', 'projective-5', 'affine', 'affine-2', 'affine-3', 'affine-4', 'affine-5', 'euclidean', 'hyperbolic', 'sphere', 'elliptic', 'inversive'] as const
export type PlaneId = typeof PLANE_ORDER[number]
/** What the book is read in until the reader chooses: the Euclidean plane. */
const FIRST: readonly PlaneId[] = [DEFAULT_PLANE.id as PlaneId]

export interface Address { route: Route; planes: readonly PlaneId[] }

const decoded = (s: string) => { try { return decodeURIComponent(s) } catch { return '' } }
/** Some planes, in the picker's order, each once: the Euclidean if there are none. */
const ordered = (ids: readonly string[]): readonly PlaneId[] => {
  const some = PLANE_ORDER.filter(p => ids.includes(p))
  return some.length ? some : FIRST
}

/** What a hash opens: the contents, if it says nothing it knows. */
export function addressOf(hash: string): Address {
  const [path, query = ''] = hash.replace(/^#?\/?/, '').split('?')
  const [kind = '', name = ''] = path.split('/').map(decoded)
  const plain = PLAIN.find(k => k === kind), named = NAMED.find(k => k === kind)
  return {
    route: plain ? { kind: plain } : named && name ? { kind: named, name } : { kind: 'contents' },
    planes: ordered(/(?:^|&)in=([^&]*)/.exec(query)?.[1].split(',').map(decoded) ?? []),
  }
}

export function hashOf(r: Route, planes: readonly PlaneId[] = FIRST): string {
  const path = r.kind === 'contents' ? '#/' : 'name' in r ? `#/${r.kind}/${encodeURIComponent(r.name)}` : `#/${r.kind}`
  const within = ordered(planes)
  return within.join() === FIRST.join() ? path : `${path}?in=${within.join(',')}`
}

const inBrowser = typeof window !== 'undefined'
const address = shallowRef<Address>(addressOf(inBrowser ? window.location.hash : ''))
if (inBrowser) window.addEventListener('hashchange', () => { address.value = addressOf(window.location.hash) })

const route = computed(() => address.value.route)
/** The planes the book is read in, in the picker's order: one, or several side by side. */
const planes = computed(() => address.value.planes)

export function useRoute() {
  /** A link to something, in the planes being read. */
  const href = (r: Route) => hashOf(r, planes.value)
  /** Open something: a step in the browser's history. */
  function open(r: Route) {
    if (inBrowser) window.location.hash = href(r)
    else address.value = { route: r, planes: planes.value }
  }
  /** Read what is open in other planes: not a step back in the history. */
  function readIn(ids: readonly PlaneId[]) {
    address.value = { route: route.value, planes: ordered(ids) }
    if (inBrowser) window.history.replaceState(null, '', hashOf(route.value, ids))
  }
  return { route, planes, href, open, readIn }
}
