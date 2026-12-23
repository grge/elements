/**
 * A figure in a finite plane, in screen coordinates. The whole plane is in the picture, every point of it
 * and faintly every line (planes/finite/layout.ts), and the figure is drawn on it: its points, and each
 * line of it whole, along all its strands, since nothing here is a part of a line. Parallel lines carry
 * arrows, as anywhere. A point of the rim is shown at both of its places, each with its name.
 */
import { DEPICTION } from './depiction'
import { factKey } from './extraction'
import type { Figure } from './figure'
import type { Diagram, Scene, Stroke } from './scene'
import { LABEL_OFFSET, type RenderTransform } from './view'
import type { Finite, Point } from '../planes/plane'

const pathOf = (strands: readonly (readonly Point[])[]) => strands.map(s => `M ${s.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(' L ')}`).join(' ')
const lengthOf = (s: readonly Point[]) => s.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0)
const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Places along a path, `step` apart, each with the direction the path runs in there. */
function along(path: readonly Point[], step: number): { at: Point; u: Point }[] {
  const out: { at: Point; u: Point }[] = []
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], l = apart(a, b), n = Math.max(1, Math.round(l / step))
    if (l < 1e-9) continue
    const u: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    for (let k = i > 1 ? 1 : 0; k <= n; k++) out.push({ at: [a[0] + u[0] * l * k / n, a[1] + u[1] * l * k / n], u })
  }
  return out
}

export function finiteScene(figure: Figure, coords: ReadonlyMap<string, Point>, t: RenderTransform, tick: number, f: Finite): Scene {
  const show = ([x, y]: Point): Point => [t.offsetX + (x - t.minX) * t.scale, t.offsetY + (y - t.minY) * t.scale]
  const { structure } = f
  const strands = f.strands.map(line => line.map(s => s.map(show))), places = f.places.map(ps => ps.map(show))
  const at = new Map([...coords].map(([p, c]) => [p, f.indexOf(c)] as const))

  const top = Math.min(...[...figure.lines, ...figure.strokes].map(e => e.depth), ...figure.marks.flatMap(m => m.members.map(x => x.depth)), Infinity)
  const level = (d: number) => Math.max(0, d - (Number.isFinite(top) ? top : 0))

  // The figure's lines, each once however many things draw it, at the strength of the shallowest.
  const lines = new Map<number, { level: number; facts: string[] }>()
  const line = (points: readonly string[], lv: number, facts: readonly string[]): number => {
    const on = points.map(p => at.get(p)).filter(v => v !== undefined)
    const other = on.find(v => v !== on[0])
    if (other === undefined) return -1
    const l = structure.join(on[0]!, other), known = lines.get(l) ?? { level: lv, facts: [] }
    known.level = Math.min(known.level, lv)
    for (const k of facts) if (!known.facts.includes(k)) known.facts.push(k)
    lines.set(l, known)
    return l
  }
  for (const s of figure.strokes) line(s.ends, level(s.depth), s.facts)
  for (const l of figure.lines) line(l.points, level(l.depth), l.facts)

  // Parallels: each class one more arrow than the last, on every line of it, all pointing one way.
  const arrows: { line: number; n: number; level: number; facts: string[]; mark: { mark: number; member: number }; along?: number }[] = []
  let classes = 0
  figure.marks.forEach((cls, ci) => {
    if (DEPICTION.get(cls.name)?.classMark?.as !== 'arrows' || cls.k !== 2) return
    const on = new Map<number, (typeof arrows)[number]>()
    cls.members.forEach((m, mi) => {
      if (!m.points.every(p => at.has(p))) return
      const facts = [...new Set(cls.edges.filter(e => e.from === mi || e.to === mi).flatMap(e => e.source.kind === 'stated' ? [factKey(e.source.fact)] : e.source.kind === 'proven' ? e.source.facts.map(factKey) : []))]
      const l = line(m.points, level(m.depth), facts)
      if (l >= 0 && !on.has(l)) on.set(l, { line: l, n: classes + 1, level: level(m.depth), facts, mark: { mark: ci, member: mi } })
    })
    if (on.size < 2) return
    classes++
    arrows.push(...on.values())
  })

  const meta: Scene['meta'] = { lines: [], circles: [], conics: [], segments: [], arcs: [], fills: [], ticks: [], keys: { lines: [], circles: [], conics: [], segments: [] } }
  const strokes: Stroke[] = []
  for (const [l, { level: lv, facts }] of lines) {
    strokes.push({ kind: 'lines', i: meta.lines.length, level: lv, near: pathOf(strands[l]), far: '', nearLength: Math.max(...strands[l].map(lengthOf)), farLength: 0 })
    meta.lines.push(facts)
    meta.keys.lines.push(`line ${l}`)
  }

  // Arrows where there is most room along the line: away from the points on it and the other lines drawn.
  const others = (l: number) => [...lines.keys()].filter(k => k !== l).flatMap(k => strands[k].flatMap(s => along(s, 6).map(c => c.at)))
  const ways = new Map<number, Point>()
  for (const a of arrows) {
    const size = tick * 0.7, gap = tick * 0.65, span = size + (a.n - 1) * gap, clear = others(a.line)
    let best: { at: Point; u: Point } | null = null, most = -Infinity
    for (const s of strands[a.line]) {
      const steps = along(s, 4), total = lengthOf(s)
      steps.forEach((c, i) => {
        const from = total * i / steps.length
        if (from < span || total - from < span) return
        const room = Math.min(...places.flat().map(p => apart(p, c.at)), ...clear.map(p => 1.5 * apart(p, c.at)), span / 2 + tick * 2)
        // Of places with as much room, the one nearest the middle of its strand.
        const score = room - Math.abs(from / total - 0.5)
        if (score > most) { most = score; best = c }
      })
    }
    const place = best as { at: Point; u: Point } | null
    if (!place) continue
    let u = place.u
    const way = ways.get(a.mark.mark)
    if (!way) ways.set(a.mark.mark, u); else if (u[0] * way[0] + u[1] * way[1] < 0) u = [-u[0], -u[1]]
    for (let i = 0; i < a.n; i++) {
      const off = (i - (a.n - 1) / 2) * gap + size / 2, tip: Point = [place.at[0] + u[0] * off, place.at[1] + u[1] * off]
      const back: Point = [tip[0] - u[0] * size, tip[1] - u[1] * size], n: Point = [-u[1] * size * 0.75, u[0] * size * 0.75]
      strokes.push({ kind: 'arcs', i: meta.arcs.length, level: a.level, mark: 'arrow', near: pathOf([[[back[0] + n[0], back[1] + n[1]], tip, [back[0] - n[0], back[1] - n[1]]]]), far: '', nearLength: 3 * size, farLength: 0 })
      meta.arcs.push({ facts: a.facts, mark: a.mark })
    }
  }

  // Each point's name beside it, on the side with most room.
  const drawn = [...lines.keys()].flatMap(l => strands[l].flatMap(s => along(s, 5).map(c => c.at)))
  const mentioned = new Set([...figure.points, ...figure.marks.flatMap(m => m.members.flatMap(x => x.points))])
  const named = [...at].filter(([p]) => mentioned.has(p))
  const taken: Point[] = named.flatMap(([, v]) => places[v])
  const points = named.flatMap(([name, v]) => places[v].map(([x, y], i) => {
    const near = drawn.filter(c => apart(c, [x, y]) < 3 * LABEL_OFFSET), dots = places.flat().filter(c => apart(c, [x, y]) < 3 * LABEL_OFFSET && apart(c, [x, y]) > 1)
    let best: Point = [x, y], most = -Infinity
    for (let k = 0; k < 32; k++) {
      const a = 2 * Math.PI * k / 32, c: Point = [x + LABEL_OFFSET * Math.cos(a), y + LABEL_OFFSET * Math.sin(a)]
      const room = Math.min(LABEL_OFFSET, ...near.map(d => apart(d, c)), ...dots.map(d => apart(d, c)), ...taken.filter(d => apart(d, [x, y]) > 1).map(d => apart(d, c) - 6))
      // Up and to the right, where there is as much room; and out from the middle for a point of the rim.
      const score = room + 0.8 * Math.cos(a + Math.PI / 4)
      if (score > most) { most = score; best = c }
    }
    taken.push(best)
    return { name, x, y, lx: best[0], ly: best[1], ...(i ? { twin: true } : {}) }
  }))

  const onLine = new Set([...lines.keys()].flatMap(l => structure.lines[l]))
  return {
    lines: [], circles: [], segments: [], ticks: [], arcs: [], fills: [], route: [], points, strokes, meta,
    diagram: {
      dots: places.flatMap((ps, i) => ps.map(([x, y]) => ({ x, y, on: onLine.has(i) }))),
      lines: strands.map(pathOf).join(' '), order: f.order, ...(f.frame ? frame(show, tick) : {}),
    },
  }
}

/** The square whose opposite edges are joined, with the arrows that say so: one on the sides, two on top and bottom. */
function frame(show: (p: Point) => Point, tick: number): Pick<Diagram, 'frame' | 'joins'> {
  const s = tick * 0.35
  const arrow = (at: Point, u: Point, n: number) => Array.from({ length: n }, (_, i) => {
    const [x, y] = show(at), off = (i - (n - 1) / 2) * s * 1.7, tip: Point = [x + u[0] * (off + s / 2), y + u[1] * (off + s / 2)], back: Point = [tip[0] - u[0] * s, tip[1] - u[1] * s]
    return [[back[0] - u[1] * s, back[1] + u[0] * s], tip, [back[0] + u[1] * s, back[1] - u[0] * s]] as Point[]
  })
  return {
    frame: `${pathOf([[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => show(p as Point))])} Z`,
    joins: pathOf([...arrow([-1, 0], [0, -1], 1), ...arrow([1, 0], [0, -1], 1), ...arrow([0, -1], [1, 0], 2), ...arrow([0, 1], [1, 0], 2)]),
  }
}
