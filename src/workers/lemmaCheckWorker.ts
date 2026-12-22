/**
 * Checks a page's `?` lines off the main thread, posting a mark for each as it is decided. The checking
 * itself is standing/pageCheck.ts; this is its shell, and keeps the proofs found for the worker's life.
 */

import type { Rule } from '../language/parser'
import { checkPage, KeptProofs } from '../standing/pageCheck'
import type { EditorMark } from '../components/CodeEditor.vue'

interface VerifyRequest {
  requestId: number
  text: string
  rules: Rule[]
  plane?: string
  ownRules?: boolean
  module?: string
  modules?: string[]
}

type VerifyResponse =
  | { requestId: number; kind: 'mark'; mark: EditorMark }
  | { requestId: number; kind: 'done' }
  | { requestId: number; kind: 'error'; message: string }

const kept = new KeptProofs()

self.onmessage = (event: MessageEvent<VerifyRequest>) => {
  const { requestId, ...request } = event.data
  const post = (r: VerifyResponse) => self.postMessage(r)
  try {
    checkPage(request, kept, ({ line, endLine, type, message, note, reach }) =>
      post({ requestId, kind: 'mark', mark: { line, ...(endLine !== undefined ? { endLine } : {}), type, message, ...(note ? { note } : {}), ...(reach ? { reach } : {}) } }))
    post({ requestId, kind: 'done' })
  } catch (error) {
    post({ requestId, kind: 'error', message: `${error}` })
  }
}
