/**
 * The ruler and compass as a reader picks them up: each tool, and the loci it gives (planes/plane.ts,
 * `Locus`). A plane with some of its tools put away plans figures with the rest; a figure they do not
 * give is left to the solver.
 */
import type { Locus, Plane } from '../planes/plane'
import type { ConstructionPlan } from './planner'

export const TOOLS = {
  straightedge: ['line'],
  compass: ['circle'],
  bisector: ['bisector'],
  midpoint: ['halfway'],
  perpendicular: ['perpendicular', 'drop'],
  angle: ['angle'],
  'angle-bisector': ['angle-bisector'],
  parallel: ['parallel'],
  slide: ['slid'],
  scale: ['scaled'],
  thales: ['thales'],
  circumcircle: ['through'],
  area: ['area'],
  proportional: ['proportional'],
  apollonius: ['apollonius'],
  quadrance: ['quadrance'],
  turn: ['turned'],
  inscribed: ['seen'],
  quarter: ['quarter'],
  touching: ['touching'],
  across: ['across'],
  limiting: ['limiting'],
  horocycle: ['horocycle'],
  'cross-ratio': ['cross-ratio'],
  conic: ['through-five'],
} as const satisfies Record<string, readonly Locus['kind'][]>

export type ToolId = keyof typeof TOOLS
export const TOOL_IDS = Object.keys(TOOLS) as ToolId[]

/** The straightedge and the compass: Euclid's own. */
export const EUCLIDS: readonly ToolId[] = ['straightedge', 'compass']

/** The tools a plane has. */
export const toolsIn = (plane: Plane): ToolId[] => TOOL_IDS.filter(t => TOOLS[t].some(k => plane.tools.gives.has(k)))

/** The plane with some of its tools put away; the plane itself when it has none of them. */
export function without(plane: Plane, away: ReadonlySet<ToolId>): Plane {
  const gone = new Set<Locus['kind']>(toolsIn(plane).filter(t => away.has(t)).flatMap(t => TOOLS[t]))
  if (!gone.size) return plane
  return { ...plane, tools: { ...plane.tools, gives: new Set([...plane.tools.gives].filter(k => !gone.has(k))) } }
}

/** The tools a construction uses. */
export function toolsOf(plan: ConstructionPlan): Set<ToolId> {
  const kinds = new Set(plan.steps.flatMap(s => s.kind === 'free' ? [] : s.kind === 'on' ? [s.locus.kind] : s.loci.map(l => l.kind)))
  return new Set(TOOL_IDS.filter(t => TOOLS[t].some(k => kinds.has(k))))
}
