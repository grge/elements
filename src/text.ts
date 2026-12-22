/**
 * The interface's own text (decision register, question 55): everything the app says that is not the
 * book, a chapter or a plane. It is all in one plain file, `text.md`, read with the app; the code shows
 * a text only by its name, `say('masthead.settings')`, with the values it shows, `say('steps.on', { locus })`.
 *
 *   ## Where these texts appear
 *   - `name`: the text, its values in braces, `{locus}`.
 *     Where it goes on the page.
 *
 * tests/text.test.ts holds the file to the code: a name the code uses that the file lacks, an entry
 * nothing uses, values that do not match, and text written into a template all fail.
 */
import source from './text.md?raw'

export interface TextEntry {
  /** The heading it is under: where on the page it appears. */
  section: string
  text: string
  /** What it is for, as the file describes it. */
  where: string
}

export function parseText(source: string, file = 'text.md'): Map<string, TextEntry> {
  const out = new Map<string, TextEntry>()
  let section: string | null = null, last: TextEntry | null = null
  source.split('\n').forEach((line, i) => {
    const at = `${file}, line ${i + 1}`
    const head = /^##\s+(.+)$/.exec(line)
    if (head) { section = head[1].trim(); last = null; return }
    // The file's title and introduction.
    if (section === null || !line.trim()) return
    const item = /^- `([^`]+)`:\s*(.+)$/.exec(line)
    if (item) {
      if (out.has(item[1])) throw new Error(`${at}: ${item[1]} is there twice`)
      out.set(item[1], last = { section, text: item[2].trim(), where: '' })
    } else if (/^\s+\S/.test(line) && last) last.where = `${last.where} ${line.trim()}`.trim()
    else throw new Error(`${at}: not an entry: ${line}`)
  })
  for (const [name, e] of out) if (!e.where) throw new Error(`${file}: ${name} does not say where it goes`)
  return out
}

/** The values a text shows, by the names in its braces. */
export const valuesOf = (text: string): string[] => [...new Set([...text.matchAll(/\{([\w-]+)\}/g)].map(m => m[1]))]

export const TEXT: ReadonlyMap<string, TextEntry> = parseText(source)

/** The interface's text of this name, its values put in. (A name the file lacks is a failing test; on the page, its name.) */
export function say(name: string, values: Readonly<Record<string, string | number>> = {}): string {
  const text = TEXT.get(name)?.text
  if (text === undefined) return name
  return text.includes('{') ? text.replace(/\{([\w-]+)\}/g, (all, v: string) => v in values ? String(values[v]) : all) : text
}

/** Items in a sentence: `a`, `a and b`, `a, b and c`. */
export const listed = (items: readonly string[]): string =>
  items.length < 2 ? items[0] ?? '' : say('list.and', { first: items.slice(0, -1).join(', '), last: items[items.length - 1] })
