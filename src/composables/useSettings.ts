/**
 * Working settings: choices the design has not settled, kept open so they can be tried on the book
 * (the marks in the settings pane, the model in the bar at the foot). Each is remembered in this browser
 * only. When a choice settles, it leaves this list and becomes the design.
 */

import { reactive, watch } from 'vue'

export interface Settings {
  /**
   * Marks a page's own statement does not call for: proven by lemmas about a relation the page does
   * not talk about (figure.ts `lemmasInPlay`). Left off, or drawn faint, receding like scaffolding.
   */
  marksAside: 'off' | 'faint'
  /** The model the hyperbolic plane is shown in: the Poincaré disk, the half-plane, or Klein's disk, its lines straight. */
  model: 'disk' | 'half-plane' | 'klein'
  /** The model the sphere is shown in: the globe, or its map from the top. */
  sphere: 'globe' | 'stereographic'
  /** The model the inversive plane is shown in: flat, infinity to one side, or a ball. */
  inversive: 'flat' | 'ball'
  /** The model the projective plane is shown in: a disk, which has all of it, or flat, its line at infinity left out. */
  projective: 'disk' | 'flat'
}

/** What each setting can be. */
export const OPTIONS: { [K in keyof Settings]: readonly Settings[K][] } = { marksAside: ['off', 'faint'], model: ['disk', 'half-plane', 'klein'], sphere: ['globe', 'stereographic'], inversive: ['flat', 'ball'], projective: ['disk', 'flat'] }

const DEFAULTS: Settings = { marksAside: 'off', model: 'disk', sphere: 'globe', inversive: 'flat', projective: 'disk' }
const KEY = 'elements.settings'

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>
    const out = { ...DEFAULTS }
    for (const key of Object.keys(OPTIONS) as (keyof Settings)[]) {
      const v = saved[key]
      if ((OPTIONS[key] as readonly unknown[]).includes(v)) (out as Record<string, unknown>)[key] = v
    }
    return out
  } catch { return { ...DEFAULTS } }
}

/** The settings, shared by every component; changing one is remembered. */
export const settings = reactive<Settings>(load())

watch(settings, s => {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private window: not remembered */ }
})
