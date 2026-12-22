import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { availableParallelism } from 'node:os'

// A few test files at once, never a core each: the heavy ones reach about 1 GB, and the machine stays usable.
const maxWorkers = Math.max(1, Math.min(4, availableParallelism() - 1))

export default defineConfig({
  plugins: [vue()],
  test: { setupFiles: ['tests/setup.ts'], minWorkers: 1, maxWorkers },
})
