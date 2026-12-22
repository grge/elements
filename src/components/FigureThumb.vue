<template>
  <svg class="figure-thumb" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <template v-if="scene">
      <defs>
        <pattern v-for="(angle, i) in HATCH_ANGLES" :key="`hp${i}`" :id="`${uid}-hatch${i}`" patternUnits="userSpaceOnUse"
          width="4" height="4" :patternTransform="`rotate(${angle})`">
          <line class="hatch" x1="0" y1="0" x2="0" y2="4" />
        </pattern>
      </defs>
      <path v-for="(f, i) in scene.fills" :key="`f${i}`" class="fill" :d="f.d"
        :fill="`url(#${uid}-hatch${(f.n - 1) % HATCH_ANGLES.length})`" :opacity="fade(f.level)" />
      <template v-if="scene.ball">
        <circle class="rim" :cx="scene.ball.c[0]" :cy="scene.ball.c[1]" :r="scene.ball.r" />
        <path v-for="(s, i) in scene.strokes" :key="`bf${i}`" :d="s.far" :opacity="0.35 * Number(fade(s.level))" />
      </template>
      <path v-if="scene.diagram && scene.diagram.order < 4" class="every" :d="scene.diagram.lines" />
      <path v-for="(s, i) in scene.strokes" :key="`bn${i}`" :d="s.near" :opacity="fade(s.level)" />
      <circle v-for="(p, i) in scene.diagram?.dots" :key="`d${i}`" class="place" :cx="p.x" :cy="p.y" r="1.3" />
      <circle v-if="scene.rim" class="rim" :cx="scene.rim[0]" :cy="scene.rim[1]" :r="scene.rim[2]" />
      <template v-for="(l, i) in scene.lines" :key="`l${i}`">
        <path v-if="l[5]" :d="arcPath(l)" :opacity="fade(l[4])" />
        <line v-else :x1="l[0]" :y1="l[1]" :x2="l[2]" :y2="l[3]" :opacity="fade(l[4])" />
      </template>
      <circle v-for="(c, i) in scene.circles" :key="`c${i}`" :cx="c[0]" :cy="c[1]" :r="c[2]" :opacity="fade(c[3])" />
      <template v-for="(l, i) in [...scene.segments, ...scene.ticks]" :key="`s${i}`">
        <path v-if="l[5]" :d="arcPath(l)" :opacity="fade(l[4])" />
        <line v-else :x1="l[0]" :y1="l[1]" :x2="l[2]" :y2="l[3]" :opacity="fade(l[4])" />
      </template>
      <path v-for="(a, i) in scene.arcs" :key="`a${i}`" :d="a.d" :opacity="fade(a.level)" />
      <circle v-for="(p, i) in scene.points" :key="`p${i}`" class="point" :cx="p.x" :cy="p.y" :r="isAuxiliary(p.name) ? 2 : 2.8" />
    </template>
    <text v-else-if="thumbnail === null && fallback" class="fallback" :x="W / 2" :y="H / 2" :font-size="Math.min(22, (1.05 * W) / fallback.length)">{{ fallback }}</text>
  </svg>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'

/** Deeper levels fainter, as on the page (thumbnails are too small for thinner). */
const fade = (level: number | undefined) => Math.max(0.3, 0.62 ** (level ?? 0)).toFixed(3)
import { computeRenderTransform, firstModel } from '../figure/view'
import { arcPath, buildScene } from '../figure/scene'
import { isAuxiliary } from '../logic/names'
import type { Thumbnail } from '../composables/useThumbnails'

const props = defineProps<{
  /** The figure; null if there is nothing to draw; undefined while it is being computed. */
  thumbnail: Thumbnail | null | undefined
  /** Shown when there is nothing to draw. */
  fallback?: string
}>()

const W = 160, H = 112, PAD = 14
const HATCH_ANGLES = [45, -45, 0, 90, 22.5, -67.5]
/** Patterns are found by id across the whole page: each thumbnail needs its own. */
const uid = `thumb-${useId()}`

const scene = computed(() => {
  const th = props.thumbnail
  if (!th) return null
  const model = firstModel(th.plane)
  const t = computeRenderTransform({ coords: th.coords, energy: 0 }, W, H, model.globe ? 5 : PAD, th.figure, 0, 0, th.plane, model)
  return t ? buildScene(th.figure, th.coords, t, W, H, 5, [], th.plane, model) : null
})
</script>

<style scoped>
.figure-thumb { display: block; width: 100%; height: auto; overflow: hidden; }
line, circle, path { fill: none; stroke: var(--dg-ink, currentColor); stroke-width: 1.6; }
.point { fill: var(--dg-accent, currentColor); stroke: var(--dg-paper, transparent); stroke-width: 1; }
.fill { stroke: none; }
.rim { fill: var(--dg-ink, currentColor); fill-opacity: 0.05; stroke-width: 0.8; stroke-opacity: 0.35; }
.every { stroke-width: 0.6; stroke-opacity: 0.3; }
.place { fill: var(--dg-ink, currentColor); stroke: none; opacity: 0.55; }
.hatch { stroke-width: 0.9; opacity: 0.7; }
.fallback {
  fill: var(--dg-accent, currentColor);
  font-family: var(--ed-font, monospace);
  text-anchor: middle;
  dominant-baseline: central;
  letter-spacing: 0.3em;
}
</style>
