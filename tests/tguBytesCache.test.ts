import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * A Land's Textgegenüberstellung, held a day as the Land served it
 * (`server/utils/laender/texts/tguBytesService.ts`, 13.12.2026), sits in a
 * memory mount of its own (`nuxt.config.ts`, `nitro.storage`), so that a
 * run of opened comparisons evicts Textgegenüberstellungen and never the
 * RIS corpus in `cache`. Two halves can drift apart, as with the icons
 * (`iconCache.test.ts`): the mount, and the key the cached function writes
 * under — Nitro's `/cache`, group `nitro/functions`, the function's name.
 * A renamed function would send the PDFs back into `cache` without a word.
 */

const ROOT = join(import.meta.dirname, '..')

// The wrapper runs at module load; only the bound is read here.
vi.stubGlobal('defineCachedFunction', (fn: unknown) => fn)
const { KEEP_MAX_BYTES } = await import('../server/utils/laender/texts/tguBytesService')

interface StorageMount { driver: string; maxSize?: number; max?: number }

type Mounts = Record<string, StorageMount>

async function nitroConfig(): Promise<{ storage: Mounts; devStorage: Mounts }> {
  vi.stubGlobal('defineNuxtConfig', (config: unknown) => config)
  const path: string = join(ROOT, 'nuxt.config.ts')
  const mod = (await import(/* @vite-ignore */ path)) as { default: { nitro: { storage: Mounts; devStorage: Mounts } } }
  return mod.default.nitro
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the Textgegenüberstellungen\' mount', () => {
  it('is where the cached function writes: no base of its own, Nitro\'s group, its name', () => {
    const source = readFileSync(join(ROOT, 'server', 'utils', 'laender', 'texts', 'tguBytesService.ts'), 'utf8')
    const options = /defineCachedFunction\([\s\S]*?\{([\s\S]*?)\n {2}\},\n\)/.exec(source)?.[1] ?? ''
    expect(options).toMatch(/name: 'land-tgu-pdf'/)
    expect(options).not.toMatch(/\bbase:|\bgroup:/)
  })

  it('is a bounded memory LRU, small beside `cache`, and holds the largest document it keeps', async () => {
    const { storage } = await nitroConfig()
    const mount = storage['cache:nitro:functions:land-tgu-pdf']
    expect(mount).toMatchObject({ driver: '#server/utils/cache/memoryDriver' })
    expect(mount!.maxSize!).toBeLessThanOrEqual(storage.cache!.maxSize! / 8)
    // A kept document as base64, four characters for three bytes, fits.
    expect(mount!.maxSize!).toBeGreaterThan(Math.ceil(KEEP_MAX_BYTES / 3) * 4)
    expect(mount!.max).toBeGreaterThan(0)
  })

  it('is mounted in dev too, with a driver Nitro\'s builder can import', async () => {
    // A `#server/…` driver left to dev broke `nuxt dev` and `nuxt typecheck` (13.12.2026), as `documents` did on 12.11.2026.
    const { devStorage } = await nitroConfig()
    expect(devStorage['cache:nitro:functions:land-tgu-pdf']).toEqual({ driver: 'memory' })
  })
})
