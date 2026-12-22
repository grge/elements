/**
 * How each plane looks: its name, its icon in the picker, and its colours, which are the page's when it
 * is read in that plane (contrast checked: ink and accent at least 4.5:1 on paper, soft too).
 */
import { say } from '../text'
import type { PlaneId } from './useRoute'

export interface Colours { paper: string; ink: string; accent: string; soft: string }
export interface PlaneLook extends Colours {
  id: PlaneId
  name: string
  /** A path in a 24-unit square, stroked. */
  icon: string
}

const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`

/** The planes, in the picker's order. */
export const PLANE_LOOKS: readonly PlaneLook[] = [
  { id: 'projective', name: say('plane.projective'), paper: '#121419', ink: '#ece7dc', accent: '#f2b705', soft: '#b3b0a9',
    icon: 'M2 8H22M12 8L4 21M12 8V21M12 8L20 21' },
  { id: 'affine', name: say('plane.affine'), paper: '#0a4f46', ink: '#f3ecdc', accent: '#ffc845', soft: '#b6c3b5',
    icon: 'M8 6H22L16 18H2Z' },
  { id: 'euclidean', name: say('plane.euclidean'), paper: '#0a3fd0', ink: '#ffffff', accent: '#ffc21a', soft: '#bfcdf3',
    icon: `M4.5 4.5H19.5V19.5H4.5Z${ring(12, 12, 7.5)}` },
  { id: 'hyperbolic', name: say('plane.hyperbolic'), paper: '#b01c12', ink: '#fff4e2', accent: '#ffe066', soft: '#f2d1c1',
    icon: `${ring(12, 12, 9)}M4.2 7.5Q12 11 14.5 3.3M4.2 16.5Q12 13 14.5 20.7` },
  { id: 'sphere', name: say('plane.sphere'), paper: '#4b1f6f', ink: '#f8effc', accent: '#ffb84a', soft: '#d6c3e2',
    icon: `${ring(12, 12, 9)}M3 12A9 3.6 0 0 0 21 12M12 3A3.6 9 0 0 0 12 21` },
  { id: 'elliptic', name: say('plane.elliptic'), paper: '#593a10', ink: '#fbf1de', accent: '#ffc24d', soft: '#dbc8a8',
    icon: `${ring(12, 12, 9)}M5.6 5.6Q8 16 18.4 18.4M18.4 5.6Q8 8 5.6 18.4` },
  { id: 'inversive', name: say('plane.inversive'), paper: '#9a1259', ink: '#fff1f7', accent: '#ffd24d', soft: '#f0c6da',
    icon: `${ring(9, 9, 6.5)}${ring(15.5, 15.5, 6)}` },
]

/** The planes that can be drawn two ways: the setting each choice is kept in, and the models by their ids. */
export const MODEL_CHOICES = [
  { plane: 'hyperbolic', setting: 'model', models: [
    { id: 'disk', label: say('bar.disk'), icon: ring(12, 12, 9) },
    { id: 'half-plane', label: say('bar.half-plane'), icon: 'M2 20H22M6 20A6 6 0 0 1 18 20' },
  ] },
  { plane: 'sphere', setting: 'sphere', models: [
    { id: 'globe', label: say('bar.globe'), icon: `${ring(12, 12, 9)}M3 12A9 3.6 0 0 0 21 12` },
    { id: 'stereographic', label: say('bar.map'), icon: `M3 3H21V21H3Z${ring(10, 13, 4.5)}` },
  ] },
  { plane: 'inversive', setting: 'inversive', models: [
    { id: 'flat', label: say('bar.map'), icon: `M3 3H21V21H3Z${ring(10, 13, 4.5)}` },
    { id: 'ball', label: say('bar.globe'), icon: `${ring(12, 12, 9)}M3 12A9 3.6 0 0 0 21 12` },
  ] },
] as const

export const lookOf = (id: string): PlaneLook => PLANE_LOOKS.find(p => p.id === id)!
/** A plane's name, as it is said in a sentence (`the Hyperbolic plane`). */
export const planeName = (id: string): string => PLANE_LOOKS.find(p => p.id === id)?.name ?? id

/** The page's colours when several planes are side by side: none of theirs, which are the bands' and the figures'. */
export const NEUTRAL: Colours = { paper: '#f3ecdc', ink: '#1d1b17', accent: '#b8221a', soft: '#55514a' }

/** A page's colours, as the custom properties its styles read. */
export const coloursOf = (c: Colours) => ({ '--paper': c.paper, '--ink': c.ink, '--accent': c.accent, '--soft': c.soft })
/** Each plane's colours, for its band and its figure. */
export const PLANE_COLOURS: Readonly<Record<string, Record<string, string>>> = Object.fromEntries(PLANE_LOOKS.map(p => [p.id, coloursOf(p)]))
