/**
 * The planes' text files (planeFile.ts), read with the app, by plane: its title, prose, models and the
 * sentence for each word it reads. A test holds each to its plane's code (tests/planeFiles.test.ts).
 * The finite planes of a kind are told apart by their order only, so they share one file, `finite.md`.
 */
import { parsePlaneFile, type PlaneFile } from './planeFile'
import { ORDERS } from './finite'

const sources = import.meta.glob('./*/plane.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const finite = import.meta.glob('./*/finite.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export const PLANE_FILES: Readonly<Record<string, PlaneFile>> = Object.fromEntries([
  ...Object.entries(sources).map(([path, source]) => [path.split('/')[1], parsePlaneFile(source, path)]),
  ...Object.entries(finite).flatMap(([path, source]) => { const file = parsePlaneFile(source, path); return ORDERS.map(q => [`${path.split('/')[1]}-${q}`, file]) }),
])
