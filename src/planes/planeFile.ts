/**
 * A plane's text file, `plane.md` beside its code (decision register, questions 3, 40 and 53): just
 * enough structure for what it needs.
 *
 *   # Title
 *   Prose about the plane.
 *   ## Figure
 *   - `facts`: the figure its front page has, as facts of the book, and what it shows.
 *   ## Models
 *   - `id`: what the reader is shown, one model per item: first the ones the code draws, in its order
 *     (the first is the one it plans in), then alternatives, which it does not.
 *   ## Readings
 *   - `word a b c`: one sentence saying what the word means here, for each word the plane reads.
 *
 * It names no module: which modules hold in a plane is discovered (standing/discovery.ts). A reading is
 * as much content as an axiom, since it decides which modules hold, so it is said here to be reviewed,
 * and shown to the reader under the plane. An item may run on over indented lines.
 */

export interface PlaneFile {
  title: string
  prose: string
  /** The figure of its front page: the facts it draws, as written, and what it shows. */
  figure: { facts: string; text: string }
  models: { id: string; text: string }[]
  /** By word: the atom as written (`between a b c`) and its sentence. */
  readings: Map<string, { atom: string; text: string }>
}

const SECTIONS = ['Figure', 'Models', 'Readings'] as const

/** The items of a section: `- \`code\`: text`, continuation lines indented. */
function items(lines: readonly string[], where: string): { code: string; text: string }[] {
  const out: { code: string; text: string }[] = []
  for (const line of lines) {
    if (!line.trim()) continue
    const m = /^- `([^`]+)`:\s*(.*)$/.exec(line)
    if (m) out.push({ code: m[1].trim(), text: m[2].trim() })
    else if (/^\s+\S/.test(line) && out.length) out[out.length - 1].text += ' ' + line.trim()
    else throw new Error(`${where}: not an item: ${line}`)
  }
  return out
}

export function parsePlaneFile(source: string, where = 'plane.md'): PlaneFile {
  const lines = source.split('\n')
  const titleAt = lines.findIndex(l => /^#\s+\S/.test(l))
  if (titleAt < 0) throw new Error(`${where} has no title (a line starting # )`)
  const heads = lines.flatMap((l, i) => /^##\s+/.test(l) ? [{ name: l.replace(/^##\s+/, '').trim(), at: i }] : [])
  for (const h of heads) if (!(SECTIONS as readonly string[]).includes(h.name)) throw new Error(`${where}: no section ${h.name} (only ${SECTIONS.join(', ')})`)
  const section = (name: string) => {
    const i = heads.findIndex(h => h.name === name)
    if (i < 0) throw new Error(`${where} has no ${name} section`)
    return lines.slice(heads[i].at + 1, heads[i + 1]?.at ?? lines.length)
  }
  const figures = items(section('Figure'), `${where}, Figure`)
  if (figures.length !== 1) throw new Error(`${where} needs one figure, not ${figures.length}`)
  const models = items(section('Models'), `${where}, Models`).map(({ code, text }) => ({ id: code, text }))
  if (!models.length) throw new Error(`${where} lists no model`)
  const readings = new Map<string, { atom: string; text: string }>()
  for (const { code, text } of items(section('Readings'), `${where}, Readings`)) {
    const word = code.split(/\s+/)[0]
    if (readings.has(word)) throw new Error(`${where} reads ${word} twice`)
    readings.set(word, { atom: code, text })
  }
  const prose = lines.slice(titleAt + 1, heads[0]?.at ?? lines.length).join('\n').trim()
  return { title: lines[titleAt].replace(/^#\s+/, '').trim(), prose, figure: { facts: figures[0].code, text: figures[0].text }, models, readings }
}
