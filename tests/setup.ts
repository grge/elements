/**
 * Before each test, let the worker answer the test runner. The checks are long and synchronous, and the
 * runner reports an error for a worker silent for a minute, however its tests go.
 */
import { beforeEach } from 'vitest'

beforeEach(() => new Promise<void>(resolve => setTimeout(resolve, 0)))
