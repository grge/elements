/**
 * What each plane's theory proves beyond the reaches on record (standing/proved.ts), held to the library:
 * the page shows these ✓ with the rest (standing/standing.ts), so none may be missing or stale.
 */
import { describe, expect, it, vi } from 'vitest'
import { KnowledgeBase } from '../src/logic/inference'
import { PLANES } from '../src/planes'
import { provedBeyondReach } from '../src/standing/proved'
import { PROVED } from '../src/standing/theory'
import { allRules, library } from './library'

vi.setConfig({ testTimeout: 120_000 })
const kb = new KnowledgeBase(allRules)

describe('the lemmas a plane proves beyond the reaches on record', () => {
  it.each(['euclidean', 'hyperbolic', 'affine', 'projective', 'sphere', 'elliptic', 'inversive'])('in the %s plane', id => {
    expect(provedBeyondReach(PLANES[id], kb, library), 'regenerate library/proved.json (scripts/standing.ts --write)').toEqual(PROVED[id])
  })
})
