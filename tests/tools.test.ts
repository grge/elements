/**
 * The scratchpad's bar: the tools a figure is planned with (figure/tools.ts), and the modules a page is
 * proved from, kept as its `needs` line (language/needs.ts).
 */
import { nextTick } from 'vue'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { parseSource } from '../src/language/parser'
import { needsIn, withNeeds } from '../src/language/needs'
import { EUCLIDS, TOOL_IDS, TOOLS, toolsIn, toolsOf, without, type ToolId } from '../src/figure/tools'
import { PLANES } from '../src/planes'
import { useRoute } from '../src/composables/useRoute'
import { putAway } from '../src/composables/useTools'

;(globalThis as any).Worker ??= class { postMessage() {} terminate() {} addEventListener() {} }
let ws: ReturnType<typeof import('../src/composables/useWorkspace').useWorkspace>
beforeAll(async () => { ws = (await import('../src/composables/useWorkspace')).useWorkspace() })
afterEach(() => { putAway.value = new Set(); useRoute().readIn(['euclidean']) })

const only = (tools: readonly ToolId[]) => { putAway.value = new Set(TOOL_IDS.filter(t => !tools.includes(t))) }
/** Open the scratchpad on a text, and let its figure be planned. */
const write = async (text: string) => { ws.openScratchpad(); ws.text.value = text; await nextTick() }

describe('the tools', () => {
  it('are every locus a plane gives, each in one tool', () => {
    const kinds = Object.values(TOOLS).flat() as string[]
    expect(new Set(kinds).size).toBe(kinds.length)
    for (const p of Object.values(PLANES)) for (const k of p.tools.gives) expect(kinds, `${p.id}: ${k}`).toContain(k)
  })

  it('are a plane\'s own: the projective has a straightedge and what cross-ratios give, the affine no compass', () => {
    expect(toolsIn(PLANES.projective)).toEqual(['straightedge', 'cross-ratio', 'conic'])
    expect(toolsIn(PLANES.affine)).not.toContain('compass')
    expect(toolsIn(PLANES.hyperbolic)).not.toContain('parallel')
  })

  it('put away are not given, and a plane that has none of them is itself', () => {
    const p = without(PLANES.euclidean, new Set(['compass', 'perpendicular']))
    expect(p.tools.gives.has('circle') || p.tools.gives.has('drop') || p.tools.gives.has('perpendicular')).toBe(false)
    expect(p.tools.gives.has('line')).toBe(true)
    expect(PLANES.euclidean.tools.gives.has('circle')).toBe(true)
    expect(without(PLANES.projective, new Set(['compass']))).toBe(PLANES.projective)
  })
})

describe('the scratchpad with tools put away', () => {
  it('plans with those in hand', async () => {
    await write('parallel a b c d\nparallel a c b d')
    expect([...toolsOf(ws.construction.value!.plan)]).toEqual(['parallel'])
    expect(ws.primary.lacking.value.size).toBe(0)
  })

  it('says which tool a figure lacks, and has the solver draw it', async () => {
    only(EUCLIDS)
    await write('parallel a b c d\nparallel a c b d')
    expect(ws.construction.value!.valid).toBe(false)
    expect([...ws.primary.lacking.value]).toEqual(['parallel'])
    expect(ws.solution.value!.witness.energy).toBeLessThan(1e-4)
  })

  it('says so too when the points stand where the tool had put them', async () => {
    await write('parallel a b c d\nparallel a c b d')
    const before = ws.drawing.value!.coords
    only(EUCLIDS)
    await nextTick()
    expect([...ws.primary.lacking.value]).toEqual(['parallel'])
    for (const [p, at] of ws.solution.value!.witness.coords) expect(Math.hypot(at[0] - before.get(p)![0], at[1] - before.get(p)![1]), p).toBeLessThan(1e-3)
  })

  it('still constructs what they do', async () => {
    only(EUCLIDS)
    await write('equilateral a b c')
    expect(ws.construction.value!.valid).toBe(true)
    expect(ws.primary.lacking.value.size).toBe(0)
  })

  it('leaves the book\'s figures alone', async () => {
    only(['straightedge'])
    ws.openPage('circles')
    await nextTick()
    expect(ws.construction.value!.valid).toBe(true)
    expect(ws.construction.value!.plan.plane).toBe(PLANES.euclidean)
  })
})

describe('the needs line', () => {
  it('is written at the top, changed in place, and taken away with its last name', () => {
    const page = '# mine\ncircle a b c\n'
    const one = withNeeds(page, ['circles'])
    expect(one).toBe(`needs circles\n\n${page}`)
    expect(needsIn(one)).toEqual(['circles'])
    const two = withNeeds(one, ['circles', 'lines'])
    expect(two).toBe(`needs circles lines\n\n${page}`)
    expect(withNeeds(two, [])).toBe(page)
    expect(withNeeds(page, [])).toBe(page)
    expect(needsIn(page)).toBeUndefined()
  })

  it('keeps what stands before and after it', () => {
    const page = '# a page\nneeds lines  # for now\ncircle a b c'
    expect(withNeeds(page, ['circles'])).toBe('# a page\nneeds circles # for now\ncircle a b c')
    expect(() => parseSource(withNeeds(page, ['circles', 'lines']))).not.toThrow()
  })

  it('is read as the parser reads it, and not from a word that starts like it', () => {
    for (const text of ['needs lines circles\n\ncircle a b c', 'needs-more a b', 'circle a b c']) {
      const item = parseSource(text).find(i => i.kind === 'needs')
      expect(needsIn(text), text).toEqual(item?.kind === 'needs' ? item.modules : undefined)
    }
  })
})

describe('the scratchpad with modules named', () => {
  it('has the whole book without a needs line', async () => {
    await write('circle a b c')
    expect(ws.scope.value).toBeNull()
    expect(ws.primary.theory.value).toEqual(ws.theory.value)
  })

  it('has those named and what they need', async () => {
    await write('circle a b c')
    ws.setNeeds(['circles'])
    expect(ws.text.value).toBe('needs circles\n\ncircle a b c')
    expect(ws.scope.value!.has('length')).toBe(true)
    expect(ws.scope.value!.has('parallelograms')).toBe(false)
    expect(ws.primary.theory.value).toEqual(ws.scope.value)
  })

  it('has of those only what holds in the plane', async () => {
    await write('needs parallelograms\n\ncircle a b c')
    expect(ws.primary.theory.value!.has('parallelograms')).toBe(true)
    useRoute().readIn(['hyperbolic'])
    const inDisk = ws.primary.theory.value!
    expect(inDisk.has('parallelograms')).toBe(ws.theory.value!.has('parallelograms'))
    for (const m of inDisk) expect(ws.theory.value!.has(m) && ws.scope.value!.has(m)).toBe(true)
  })

  it('leaves the book\'s pages with the whole book', async () => {
    await write('needs lines\n\ncircle a b c')
    ws.openPage('circles')
    expect(ws.needs.value).toEqual([])
    expect(ws.scope.value).toBeNull()
  })
})
