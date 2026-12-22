/**
 * The interface's own text (src/text.md, src/text.ts; decision register, question 55), held to the code:
 * every text is in the one file, and shown by its name.
 */
import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'fs'
import { join, relative, resolve } from 'path'
import ts from 'typescript'
import { parse as parseVue } from 'vue/compiler-sfc'
import { TEXT, listed, parseText, say, valuesOf } from '../src/text'

const SRC = resolve(__dirname, '../src')
const files = (readdirSync(SRC, { recursive: true }) as string[]).filter(f => /\.(ts|vue)$/.test(f) && f !== 'text.ts')
  .map(f => ({ file: relative(SRC, join(SRC, f)), source: readFileSync(join(SRC, f), 'utf8') }))

interface Use { at: string; name: string | null; values: string[] | null }

/** The call starting at `from`, read by TypeScript: what follows it in the file does not matter. */
function useAt(source: string, from: number, file: string): Use {
  const at = `${file}:${source.slice(0, from).split('\n').length}`
  const parsed = ts.createSourceFile('x.ts', source.slice(from, from + 1500), ts.ScriptTarget.Latest, true)
  let call: ts.CallExpression | undefined
  const visit = (n: ts.Node) => { if (ts.isCallExpression(n) && n.expression.getStart() === 0 && n.expression.getText() === 'say') call = n; else ts.forEachChild(n, visit) }
  visit(parsed)
  const [name, values] = call?.arguments ?? []
  return {
    at,
    name: name && ts.isStringLiteral(name) ? name.text : null,
    // Values given as a variable (`say('locus.arm', v)`) are not read.
    values: !values ? [] : ts.isObjectLiteralExpression(values) ? values.properties.map(p => p.name!.getText()) : null,
  }
}
const uses = files.flatMap(({ file, source }) => [...source.matchAll(/(?<![\w.'`])say\(/g)].map(m => useAt(source, m.index, file)))

describe('the text file', () => {
  it('reads an entry as a name, its text, and where it goes', () => {
    const t = parseText('# T\nIntro.\n\n## Top\n\n- `top.a`: go to {place}: now\n  At the top,\n  left.\n- `top.b`: b\n  Beside it.\n')
    expect(t.get('top.a')).toEqual({ section: 'Top', text: 'go to {place}: now', where: 'At the top, left.' })
    expect([...t.keys()]).toEqual(['top.a', 'top.b'])
    expect(valuesOf('{a} and {b}, {a}')).toEqual(['a', 'b'])
  })

  it('refuses what it cannot read', () => {
    expect(() => parseText('## A\n- `x`: x\n  here\n- `x`: y\n  here\n')).toThrow(/line 4: x is there twice/)
    expect(() => parseText('## A\n- `x`: x\n')).toThrow(/x does not say where it goes/)
    expect(() => parseText('## A\nloose\n')).toThrow(/line 2: not an entry/)
  })

  it('puts the values in, and joins a list', () => {
    expect(say('index.count', { shown: 2, all: 10 })).toBe('2 of 10')
    expect(listed([])).toBe('')
    expect(listed(['a'])).toBe('a')
    expect(listed(['a', 'b', 'c'])).toBe('a, b and c')
  })
})

describe('the interface\'s text', () => {
  it('is shown by name, a name written out', () => {
    expect(uses.length).toBeGreaterThan(100)
    expect(uses.filter(u => u.name === null).map(u => u.at)).toEqual([])
  })

  it('has every name the code uses', () => {
    expect(uses.filter(u => u.name !== null && !TEXT.has(u.name)).map(u => `${u.at}: ${u.name}`)).toEqual([])
  })

  it('has no entry nothing uses', () => {
    // `list.and` is used by the loader itself (`listed`).
    const used = new Set(['list.and', ...uses.map(u => u.name)])
    expect([...TEXT.keys()].filter(n => !used.has(n))).toEqual([])
  })

  it('is given exactly the values it shows', () => {
    const wrong = uses.filter(u => u.name !== null && u.values !== null && TEXT.has(u.name)
      && [...u.values].sort().join() !== valuesOf(TEXT.get(u.name)!.text).sort().join())
    expect(wrong.map(u => `${u.at}: ${u.name} is given ${u.values!.join(', ') || 'nothing'}`)).toEqual([])
  })

  it('is not written into a template', () => {
    const words = /\p{L}{2,}/u
    const loose: string[] = []
    for (const { file, source } of files.filter(f => f.file.endsWith('.vue'))) {
      const root = parseVue(source).descriptor.template?.ast
      type Node = { type: number; content?: unknown; props?: { type: number; name: string; value?: { content: string } }[]; children?: Node[]; loc: { start: { line: number } } }
      const visit = (n: Node) => {
        if (n.type === 2 && words.test(String(n.content))) loose.push(`${file}:${n.loc.start.line}: ${String(n.content).trim()}`)
        for (const p of n.props ?? []) {
          if (p.type === 6 && /^(title|placeholder|alt|aria-label)$/.test(p.name) && words.test(p.value?.content ?? '')) loose.push(`${file}:${n.loc.start.line}: ${p.name}="${p.value!.content}"`)
        }
        n.children?.forEach(visit)
      }
      if (root) visit(root as unknown as Node)
    }
    expect(loose).toEqual([])
  })
})
