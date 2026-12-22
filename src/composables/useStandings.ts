/**
 * The marks of the library's statements in each plane (standing/marks.ts). What is on record shows at
 * once; the rest is tried on figures in a worker (workers/standingWorker.ts), the page last opened
 * first, and kept: the library does not change while the app is open.
 */
import { shallowRef, triggerRef } from 'vue'
import type { Plane } from '../planes/plane'
import { CHECKING, markOf, type Mark } from '../standing/marks'
import { recorded, statementKey, type Standing, type Statement } from '../standing/standing'
import type { StandingAnswer, StandingRequest } from '../workers/standingWorker'

const known = shallowRef(new Map<string, Standing>())
const at = (plane: string, key: string) => `${plane} ${key}`

let queue: StandingRequest[] = []
let worker: Worker | null = null
/** What the worker is at, so that it is sent one statement at a time and a new page goes before the rest. */
let asking: string | null = null

function next() {
  if (asking !== null) return
  const r = queue.shift()
  if (!r) return
  if (!worker) {
    worker = new Worker(new URL('../workers/standingWorker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<StandingAnswer>) => {
      const { plane, key, standing } = event.data
      known.value.set(at(plane, key), standing)
      triggerRef(known)
      asking = null
      next()
    }
  }
  asking = at(r.plane, r.key)
  worker.postMessage(r)
}

/** Does it take a figure to know (a lemma not on record as proved, or where an axiom fails)? */
const toTry = (s: Statement, plane: Plane, theory: ReadonlySet<string> | null) => {
  const r = recorded(s, plane, theory)
  return r === 'ask' || r?.type === 'false'
}

export interface PlaneReading { plane: Plane; theory: ReadonlySet<string> | null }

export function useStandings() {
  /** A statement's mark in a plane, as far as it is known; null for none. */
  function markIn({ plane, theory }: PlaneReading, s: Statement): Mark | null {
    const r = recorded(s, plane, theory)
    if (r === null) return null
    const found = known.value.get(at(plane.id, statementKey(s.item)))
    return found ? markOf(found) : r === 'ask' ? CHECKING : markOf(r)
  }
  /** Have these worked out, before whatever else is waiting. */
  function want(planes: readonly PlaneReading[], statements: readonly Statement[]) {
    const fresh = new Map<string, StandingRequest>()
    for (const p of planes) for (const s of statements) {
      const key = statementKey(s.item), k = at(p.plane.id, key)
      if (!known.value.has(k) && k !== asking && toTry(s, p.plane, p.theory)) fresh.set(k, { plane: p.plane.id, key })
    }
    if (!fresh.size) return
    queue = [...fresh.values(), ...queue.filter(r => !fresh.has(at(r.plane, r.key)))]
    next()
  }
  return { markIn, want }
}
