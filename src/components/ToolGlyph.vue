<template>
  <svg class="glyph" viewBox="0 0 40 40" aria-hidden="true">
    <path v-if="look.thin" :d="look.thin" stroke-width="1.8" />
    <path class="gives" :d="look.bold" stroke-width="3.6" />
    <path v-if="look.dots" :d="look.dots" stroke-width="7" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { TOOL_LOOKS } from '../composables/useTools'
import type { ToolId } from '../figure/tools'

const props = defineProps<{ tool: ToolId }>()
const look = computed(() => TOOL_LOOKS[props.tool])
</script>

<style scoped>
.glyph { display: block; width: 32px; height: 32px; overflow: visible; }
path { fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }
</style>
