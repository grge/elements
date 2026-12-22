/**
 * The marks of the reader's own `?` lines, in each plane the page is read in: checked in a worker, by the
 * same check the tests run (standing/pageCheck.ts). The library's statements are not checked here: how
 * they stand is on record (useStandings.ts).
 */
import { onBeforeUnmount, shallowRef, watch } from 'vue'
import { parseSource } from '../language/parser'
import type { KnowledgeBase } from '../logic/inference'
import type { LineVerdict, VerifyRequest, VerifyResponse } from '../workers/lemmaCheckWorker'

/** The page's `?` lines, by plane; `rules` are those the plane's theory has, with the reader's. */
export function useVerification(text: () => string | null, planes: () => readonly { plane: string; kb: KnowledgeBase }[]) {
  const worker = new Worker(new URL('../workers/lemmaCheckWorker.ts', import.meta.url), { type: 'module' })
  const verdicts = shallowRef<Readonly<Record<string, readonly LineVerdict[]>>>({})
  const put = (plane: string, change: (vs: readonly LineVerdict[]) => readonly LineVerdict[]) => {
    verdicts.value = { ...verdicts.value, [plane]: change(verdicts.value[plane] ?? []) }
  }

  // One plane at a time, the next sent when the last is done: an edit meanwhile replaces those waiting.
  let requestId = 0, busy = false
  let waiting: Omit<VerifyRequest, 'requestId'>[] = []
  let current = { id: 0, plane: '' }
  function next() {
    const r = waiting.shift()
    busy = !!r
    if (!r) return
    current = { id: ++requestId, plane: r.plane }
    worker.postMessage({ requestId, ...r } satisfies VerifyRequest)
  }
  /** Of the text now shown: an answer about an earlier one is not used. */
  let fresh = 0

  worker.onmessage = (event: MessageEvent<VerifyResponse>) => {
    const data = event.data
    if (data.requestId !== current.id) return
    if (data.kind === 'mark') {
      if (current.id >= fresh) put(current.plane, vs => vs.map(v => v.line === data.mark.line ? data.mark : v))
      return
    }
    if (data.kind === 'error' && current.id >= fresh) put(current.plane, vs => vs.map(v => v.type === 'unknown' ? { ...v, type: 'unproven', message: data.message } : v))
    next()
  }

  watch([text, planes], ([source, list]) => {
    if (!source?.trim()) { verdicts.value = {}; waiting = []; fresh = requestId + 1; return }
    let lines: number[]
    try { lines = parseSource(source).flatMap(i => i.kind === 'lemma' || i.kind === 'ground-query' ? [i, ...(i.kind === 'lemma' ? i.lemma.steps ?? [] : [])] : []).map(i => ('sourceRef' in i ? i.sourceRef?.startLine ?? 1 : (i as { line: number }).line) - 1) }
    catch { return }   // The text does not parse (a line half typed): keep the marks until it does.
    fresh = requestId + 1
    // A line keeps its last verdict while it is checked again, so the page does not jump as you type.
    verdicts.value = Object.fromEntries(list.map(({ plane }) =>
      [plane, lines.map(line => verdicts.value[plane]?.find(v => v.line === line) ?? { line, type: 'unknown' as const, message: '' })]))
    waiting = lines.length ? list.map(({ plane, kb }) => ({ text: source, plane, rules: kb.allRules() })) : []
    if (!busy) next()
  }, { immediate: true })

  onBeforeUnmount(() => worker.terminate())
  return { verdicts }
}
