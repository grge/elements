/**
 * Working settings: choices the design has not settled, kept open so they can be tried on the book
 * (the settings pane in the masthead). Each is remembered in this browser only. When a choice
 * settles, it leaves this list and becomes the design.
 */

import { reactive, watch } from 'vue'

export interface Settings {
  /**
   * Marks a page's own statement does not call for: proven by lemmas about a relation the page does
   * not talk about (figure.ts `lemmasInPlay`). Left off, or drawn faint, receding like scaffolding.
   */
  marksAside: 'off' | 'faint'
  /**
   * The plane a page is read in (docs/map.md): the Euclidean, the hyperbolic plane drawn in the
   * Poincaré disk, the affine or the projective plane. A plain switch until the redesign decides how
   * planes are chosen (roadmap, 2.2).
   */
  plane: 'euclidean' | 'hyperbolic' | 'affine' | 'projective'
  /** The model the hyperbolic plane is shown in: the Poincaré disk, or the half-plane (roadmap, 2.6). */
  model: 'disk' | 'half-plane'
}

interface Choice<K extends keyof Settings> {
  key: K
  label: string
  help: string
  options: { value: Settings[K]; label: string }[]
}

export const SETTING_CHOICES: Choice<keyof Settings>[] = [
  {
    key: 'marksAside',
    label: 'Marks from elsewhere',
    help: "Equalities a page's lemmas don't speak of, though they hold of its figure: the area of a parallelogram's halves, on the parallelogram's page.",
    options: [{ value: 'off', label: 'off' }, { value: 'faint', label: 'faint' }],
  },
  {
    key: 'plane',
    label: 'Plane',
    help: "Read the page in the Euclidean plane, or in the hyperbolic plane, drawn in the Poincaré disk. In the disk, words that need lines' directions (turns, spreads) have no meaning, a parallel is a line that never meets, and a ✓ whose proof rests on more than the disk is known to have is grey. The affine plane has no lengths or angles; the projective plane has no order or parallels either.",
    options: [{ value: 'euclidean', label: 'Euclidean' }, { value: 'hyperbolic', label: 'hyperbolic' }, { value: 'affine', label: 'affine' }, { value: 'projective', label: 'projective' }],
  },
  {
    key: 'model',
    label: 'Model',
    help: 'How the hyperbolic plane is shown: in the Poincaré disk, or in the half-plane above a line. One plane, drawn two ways, by a map that keeps circles circles and angles as they are. The figure is planned in the disk either way.',
    options: [{ value: 'disk', label: 'disk' }, { value: 'half-plane', label: 'half-plane' }],
  },
]

const DEFAULTS: Settings = { marksAside: 'off', plane: 'euclidean', model: 'disk' }
const KEY = 'elements.settings'

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>
    const out = { ...DEFAULTS }
    for (const c of SETTING_CHOICES) {
      const v = saved[c.key]
      if (c.options.some(o => o.value === v)) (out as Record<string, unknown>)[c.key] = v
    }
    return out
  } catch { return { ...DEFAULTS } }
}

/** The settings, shared by every component; changing one is remembered. */
export const settings = reactive<Settings>(load())

/** Choose an option of a setting (from the settings pane, where the key is any setting's). */
export function choose(key: keyof Settings, value: Settings[keyof Settings]) {
  (settings as Record<string, unknown>)[key] = value
}

watch(settings, s => {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private window: not remembered */ }
})
