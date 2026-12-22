/**
 * Working settings: choices the design has not settled, kept open so they can be tried on the book
 * (the settings pane in the masthead). Each is remembered in this browser only. When a choice
 * settles, it leaves this list and becomes the design.
 */

import { reactive, watch } from 'vue'
import { say } from '../text'

export interface Settings {
  /**
   * Marks a page's own statement does not call for: proven by lemmas about a relation the page does
   * not talk about (figure.ts `lemmasInPlay`). Left off, or drawn faint, receding like scaffolding.
   */
  marksAside: 'off' | 'faint'
  /**
   * The plane a page is read in (docs/map.md): the Euclidean, the hyperbolic plane drawn in the
   * Poincaré disk, the affine or the projective plane. A plain switch until the redesign decides how
   * planes are chosen (docs/roadmap.md, *Next*).
   */
  plane: 'euclidean' | 'hyperbolic' | 'affine' | 'projective'
  /** The model the hyperbolic plane is shown in: the Poincaré disk, or the half-plane. */
  model: 'disk' | 'half-plane'
}

interface Choice<K extends keyof Settings> {
  key: K
  label: string
  help: string
  options: { value: Settings[K]; label: string }[]
}

const PLANE_NAMES: Record<string, string> = {
  euclidean: say('plane.euclidean'), hyperbolic: say('plane.hyperbolic'), affine: say('plane.affine'), projective: say('plane.projective'),
}
/** A plane's name, as it is said in a sentence (`the hyperbolic plane`). */
export const planeName = (id: string): string => PLANE_NAMES[id] ?? id

export const SETTING_CHOICES: Choice<keyof Settings>[] = [
  {
    key: 'marksAside',
    label: say('settings.marks'),
    help: say('settings.marks-help'),
    options: [{ value: 'off', label: say('settings.marks-off') }, { value: 'faint', label: say('settings.marks-faint') }],
  },
  {
    key: 'plane',
    label: say('settings.plane'),
    help: say('settings.plane-help'),
    options: (['euclidean', 'hyperbolic', 'affine', 'projective'] as const).map(value => ({ value, label: planeName(value) })),
  },
  {
    key: 'model',
    label: say('settings.model'),
    help: say('settings.model-help'),
    options: [{ value: 'disk', label: say('settings.model-disk') }, { value: 'half-plane', label: say('settings.model-half-plane') }],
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
