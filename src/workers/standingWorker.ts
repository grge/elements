/**
 * Tries library statements on figures off the main thread (standing/standing.ts), one for each message:
 * the plane and the statement's text in, its standing out. The library is the worker's own, so what is
 * sent is short.
 */
import { book } from '../language/book'
import { parseGeoFile, parseRules } from '../language/parser'
import { inModule } from '../logic/modules'
import { KnowledgeBase } from '../logic/inference'
import { PLANES } from '../planes'
import { statementKey, tried, type Standing, type Statement } from '../standing/standing'

export interface StandingRequest { plane: string; key: string }
export interface StandingAnswer extends StandingRequest { standing: Standing }

const kb = new KnowledgeBase(book.modules.flatMap(m => inModule(parseRules(m.source), m.id)))
const statements = new Map<string, Statement['item']>()
for (const m of book.modules) for (const item of parseGeoFile(m.source, m.file)) {
  if (item.kind === 'rule' || item.kind === 'lemma') statements.set(statementKey(item), item)
}

self.onmessage = (event: MessageEvent<StandingRequest>) => {
  const { plane, key } = event.data
  const item = statements.get(key)
  let standing: Standing = { type: 'unproven', samples: 0 }
  try { if (item) standing = tried(item, kb, PLANES[plane]) } catch (e) { console.warn('Standing error:', key, e) }
  self.postMessage({ plane, key, standing } satisfies StandingAnswer)
}
