/**
 * Checks a page's `?` lines off the main thread, posting a verdict for each as it is decided. The checking
 * itself is standing/pageCheck.ts; this is its shell, and keeps the proofs found for the worker's life.
 */

import type { Rule } from '../language/parser'
import { checkPage, KeptProofs } from '../standing/pageCheck'
import type { Verdict } from '../standing/verdict'

export interface VerifyRequest {
  requestId: number
  text: string
  rules: readonly Rule[]
  plane: string
}

/** A `?` line (0-based) and its verdict. */
export interface LineVerdict extends Verdict { line: number }

export type VerifyResponse =
  | { requestId: number; kind: 'mark'; mark: LineVerdict }
  | { requestId: number; kind: 'done' }
  | { requestId: number; kind: 'error'; message: string }

const kept = new KeptProofs()

self.onmessage = (event: MessageEvent<VerifyRequest>) => {
  const { requestId, ...request } = event.data
  const post = (r: VerifyResponse) => self.postMessage(r)
  try {
    checkPage(request, kept, ({ line, type, message, samples, failing, coords, wrong }) =>
      post({ requestId, kind: 'mark', mark: { line, type, message, samples, failing, coords, wrong } }))
    post({ requestId, kind: 'done' })
  } catch (error) {
    post({ requestId, kind: 'error', message: `${error}` })
  }
}
