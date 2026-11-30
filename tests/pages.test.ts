/**
 * Every lemma is shown where it is written. The app files a `?` line on the word page of the
 * latest-defined word it mentions, in that word's home page (useKB.ts, `owner`). So a lemma stated only
 * in older words lands among an older page's words, out of sight of its own page's reader: the circle
 * chapter's first draft lost ten of its eleven that way. A lemma in a debts section ("Debts of ...") is
 * the exception: a fact about an earlier page's figure, shown on that figure's page by design. So is a
 * lemma whose page owns none of its words, as the parallel postulate's page owns none.
 */

import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseGeoFile, type Lemma } from '../src/language/parser'
import { pages } from './book'

const extraDir = resolve(__dirname, '../src/language/extra/')
const loaded = [
  ...pages.map(p => ({ id: p.id, source: p.source, items: parseGeoFile(p.source, p.file) })),
  ...readdirSync(extraDir).filter(f => f.endsWith('.geo')).sort().map(f => {
    const source = readFileSync(resolve(extraDir, f), 'utf8')
    return { id: f.replace(/\.geo$/, ''), source, items: parseGeoFile(source, f) }
  }),
]

// As useKB.ts: where each word is first defined, and the page that is its home.
const definedAt = new Map<string, number>(), homeOf = new Map<string, string>()
loaded.forEach((c, ci) => c.items.forEach((item, ii) => {
  if (item.kind === 'rule' && !definedAt.has(item.rule.head.name)) {
    definedAt.set(item.rule.head.name, ci * 100_000 + ii)
    homeOf.set(item.rule.head.name, c.id)
  }
}))
const owner = (l: Lemma) => {
  const mentioned = [l.head, ...l.hypotheses].map(p => p.name).filter(n => definedAt.has(n))
  return mentioned.reduce((best, n) => definedAt.get(n)! > definedAt.get(best)! ? n : best, mentioned[0] ?? l.head.name)
}

describe('every lemma is shown on its own page', () => {
  for (const c of loaded) {
    it(c.id, () => {
      // The first line of a debts section, if the page has one: lemmas after it may be shown elsewhere.
      const debts = c.source.split('\n').findIndex(line => /^# ══ (Debts of|Chapter \d+'s debts)/.test(line)) + 1
      const away = c.items.flatMap(item => {
        if (item.kind !== 'lemma') return []
        const home = homeOf.get(owner(item.lemma))
        if (home === c.id) return []
        if (debts > 0 && (item.sourceRef?.startLine ?? 0) > debts) return []
        // A page that owns none of the lemma's words (the parallel postulate's own lemmas, about parallel)
        // has no word page to show it on: it is shown on its latest word's page.
        if (![item.lemma.head, ...item.lemma.hypotheses].some(p => homeOf.get(p.name) === c.id)) return []
        return [`? ${item.lemma.head.name} ${item.lemma.head.args.join(' ')}: shown on ${owner(item.lemma)}'s page (${home})`]
      })
      expect(away).toEqual([])
    })
  }
})
