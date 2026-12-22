/**
 * The planes' text files (planeFile.ts), read with the app, by plane: its title, prose, models and the
 * sentence for each word it reads. A test holds each to its plane's code (tests/planeFiles.test.ts).
 */
import { parsePlaneFile, type PlaneFile } from './planeFile'

const sources = import.meta.glob('./*/plane.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export const PLANE_FILES: Readonly<Record<string, PlaneFile>> = Object.fromEntries(
  Object.entries(sources).map(([path, source]) => [path.split('/')[1], parsePlaneFile(source, path)]))
