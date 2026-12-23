/** The tools put away, on the scratchpad: figures there are planned with the rest. How each looks in the bar. */
import { shallowRef } from 'vue'
import type { ToolId } from '../figure/tools'
import { say } from '../text'

export const putAway = shallowRef<ReadonlySet<ToolId>>(new Set())

const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
const spots = (...ps: [number, number][]) => ps.map(([x, y]) => `M${x} ${y}h.01`).join('')

/** A tool's drawing, on a 40 by 40 square: what it is given (thin, and its points), and what it gives (bold). */
export interface Glyph { name: string; thin?: string; bold: string; dots?: string }

export const TOOL_LOOKS: Record<ToolId, Glyph> = {
  straightedge: { name: say('tool.straightedge'), bold: 'M3 31L37 9', dots: spots([12, 25.2], [28, 14.8]) },
  compass: { name: say('tool.compass'), bold: ring(20, 20, 15), dots: spots([20, 20], [31.8, 10.8]) },
  bisector: { name: say('tool.bisector'), thin: 'M6 20H34', bold: 'M20 3V37', dots: spots([6, 20], [34, 20]) },
  midpoint: { name: say('tool.midpoint'), thin: 'M5 20H35M12.5 16v8M27.5 16v8', bold: ring(20, 20, 3.5), dots: spots([5, 20], [35, 20]) },
  perpendicular: { name: say('tool.perpendicular'), thin: 'M4 31H36M20 24h7v7', bold: 'M20 31V4', dots: spots([20, 31]) },
  angle: { name: say('tool.angle'), thin: 'M5 33H37M21 33A16 16 0 0 0 16.6 22', bold: 'M5 33L32 7', dots: spots([5, 33]) },
  'angle-bisector': { name: say('tool.angle-bisector'), thin: 'M6 35H37M6 35L18 6', bold: 'M6 35L36 15.6', dots: spots([6, 35]) },
  parallel: { name: say('tool.parallel'), thin: 'M3 32L37 24', bold: 'M3 17L37 9', dots: spots([10, 30.3], [30, 25.7], [20, 13]) },
  slide: { name: say('tool.slide'), thin: 'M5 32L21 28', bold: 'M17 15L33 11M27 8l6 3l-4.5 5.5', dots: spots([5, 32], [21, 28], [17, 15]) },
  scale: { name: say('tool.scale'), thin: 'M5 33L17 30', bold: 'M8 17L35 10M29 7l6 3l-4.5 5.5', dots: spots([5, 33], [17, 30], [8, 17]) },
  quarter: { name: say('tool.quarter'), thin: 'M20 5V20', bold: 'M5 20A15 6 0 0 0 35 20', dots: spots([20, 5]) },
  touching: { name: say('tool.touching'), thin: ring(26, 20, 11), bold: ring(9.5, 20, 5.5), dots: spots([15, 20]) },
  across: { name: say('tool.across'), thin: ring(14, 20, 11), bold: ring(28, 20, 8.6) },
  limiting: { name: say('tool.limiting'), thin: 'M4 32Q20 28 36 8', bold: 'M8 6Q22 4 36 8', dots: spots([4, 32], [8, 6]) },
  horocycle: { name: say('tool.horocycle'), thin: ring(20, 20, 17) + 'M5 20H37', bold: ring(26, 20, 11), dots: spots([15, 20]) },
  'cross-ratio': { name: say('tool.cross-ratio'), thin: 'M3 30L37 14', bold: ring(33, 15.9, 3.5), dots: spots([6, 28.6], [14, 24.8], [23, 20.6]) },
  conic: { name: say('tool.conic'), bold: 'M4 25A17.5 10 -25 1 0 36 15A17.5 10 -25 1 0 4 25', dots: spots([5, 21], [13, 12.6], [28, 9.6], [33, 21], [18, 30]) },
  thales: { name: say('tool.thales'), thin: 'M5 20H35L26.8 6.6L5 20', bold: ring(20, 20, 15), dots: spots([5, 20], [35, 20]) },
  circumcircle: { name: say('tool.circumcircle'), bold: ring(20, 20, 15), dots: spots([7, 12.5], [34.5, 16], [17, 34.7]) },
  area: { name: say('tool.area'), thin: 'M7 34H33L14 11Z', bold: 'M3 11H37', dots: spots([7, 34], [33, 34]) },
  proportional: { name: say('tool.proportional'), thin: ring(20, 20, 7.5), bold: ring(20, 20, 16), dots: spots([20, 20]) },
  apollonius: { name: say('tool.apollonius'), thin: 'M5 20H25', bold: ring(26, 20, 11), dots: spots([5, 20], [24, 20]) },
  quadrance: { name: say('tool.quadrance'), thin: 'M4 34V20H18V34ZM18 34V26H26V34Z', bold: 'M33 4V36' },
  turn: { name: say('tool.turn'), thin: 'M3 29H37M31 29A16 16 0 0 0 26 18M26 18l1 5M26 18l5 .6', bold: 'M9 36L34 7' },
  inscribed: { name: say('tool.inscribed'), thin: 'M7 31L18 9L33 31', bold: 'M7 31A15 15 0 1 1 33 31', dots: spots([7, 31], [33, 31]) },
}
