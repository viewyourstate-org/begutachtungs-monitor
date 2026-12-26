import { readFileSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * nitropack's cached-function runtime as installed — reached through Nuxt,
 * which brings it — for the tests that hold our code to how it behaves
 * (`memoryDriver.test.ts`, `risCorpusIndex.test.ts`, `staleRelease.test.ts`,
 * `staleWithin.test.ts`, `storageKey.test.ts`). A nitropack update that
 * changed what they rest on fails them instead of changing an answer.
 */
export function nitroCacheSource(): string {
  return readFileSync(join(dirname(nitropackPackageJson()), 'dist', 'runtime', 'internal', 'cache.mjs'), 'utf8')
}

/** What a cached function reads from and writes to, as far as Nitro's own code asks. */
export interface CacheStorage {
  getItem: (key: string) => Promise<unknown>
  setItem: (key: string, value: unknown, opts?: { ttl?: number }) => Promise<void>
}

/**
 * nitropack's `defineCachedFunction` itself, run over a storage of the
 * test's — for what a caller holds WHILE a refresh runs, which no copy of
 * its rules can show (`staleRelease.test.ts`). Its imports are handed in: the
 * storage, an app that swallows reported errors, and a constant hash (the
 * integrity check has nothing to tell apart in one test).
 */
export function nitroDefineCachedFunction(storage: CacheStorage): <A extends unknown[], T>(
  fn: (...args: A) => Promise<T>,
  opts: Record<string, unknown>,
) => (...args: A) => Promise<T> {
  const source = nitroCacheSource()
  const from = source.indexOf('function defaultCacheOptions')
  const to = source.indexOf('export function defineCachedEventHandler')
  if (from < 0 || to < from) throw new Error('nitropack: cache.mjs has another shape')
  const body = source.slice(from, to).replace(/^export /gm, '')
  const make = new Function('useStorage', 'useNitroApp', 'hash', 'isEvent', `${body}\nreturn defineCachedFunction`)
  return make(() => storage, () => ({ captureError: () => {} }), () => 'same', () => false)
}

function nitropackPackageJson(): string {
  const root = join(import.meta.dirname, '..', '..')
  const fromNuxt = createRequire(realpathSync(join(root, 'node_modules', 'nuxt', 'package.json')))
  const fromServer = createRequire(realpathSync(fromNuxt.resolve('@nuxt/nitro-server/package.json')))
  return fromServer.resolve('nitropack/package.json')
}

/**
 * The h3 and node-mock-http the installed nitropack serves requests with —
 * h3 runs the middleware chain, node-mock-http is `localFetch`, a page's
 * in-process API call. Executed, for the test that holds the waiting context
 * (`cache/stale.ts`) to how a request carries it (`staleWithin.test.ts`).
 */
export async function nitroRequestModules(): Promise<{
  h3: typeof import('h3')
  fetchNodeRequestHandler: (
    handler: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => unknown,
    url: string,
    init?: { headers?: Record<string, string> },
  ) => Promise<Response>
}> {
  const fromNitro = createRequire(realpathSync(nitropackPackageJson()))
  // `require.resolve` finds the CommonJS build; Nitro runs the ES one beside it.
  const esm = (name: string) => pathToFileURL(fromNitro.resolve(name).replace(/\.cjs$/, '.mjs')).href
  const h3 = (await import(esm('h3'))) as typeof import('h3')
  const mock = (await import(esm('node-mock-http'))) as Awaited<ReturnType<typeof nitroRequestModules>>
  return { h3, fetchNodeRequestHandler: mock.fetchNodeRequestHandler }
}

/**
 * unstorage's `normalizeKey` as the installed nitropack uses it — every key
 * a cached function writes passes through it (`server/utils/cache/key.ts`).
 * Executed, not matched as text: what it does to a key is the subject.
 */
export async function unstorageNormalizeKey(): Promise<(key: string) => string> {
  return (await installedUnstorage()).normalizeKey
}

/**
 * The installed unstorage over a driver that hands each written string to
 * `write` — for when it serialises a value it is given, which
 * `cache/stale.ts` rests on (`staleRelease.test.ts`).
 */
export async function unstorageOver(write: (value: string) => Promise<void>): Promise<CacheStorage> {
  const { createStorage } = await installedUnstorage()
  return createStorage({
    driver: { hasItem: () => false, getItem: () => null, getKeys: () => [], setItem: (_key, value) => write(value) },
  })
}

interface Unstorage {
  normalizeKey: (key: string) => string
  createStorage: (opts: {
    driver: {
      hasItem: (key: string) => boolean
      getItem: (key: string) => null
      getKeys: () => string[]
      setItem: (key: string, value: string) => Promise<void>
    }
  }) => CacheStorage
}

async function installedUnstorage(): Promise<Unstorage> {
  const fromNitro = createRequire(realpathSync(nitropackPackageJson()))
  return (await import(pathToFileURL(fromNitro.resolve('unstorage')).href)) as Unstorage
}
