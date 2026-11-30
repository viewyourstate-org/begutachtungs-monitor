import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import type { H3Event } from 'h3'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { SITE_FEEDBACK_DAILY_CAP, SITE_FEEDBACK_REFUSALS } from '../shared/utils/siteFeedback'

/**
 * POST /api/site-feedback (`server/api/site-feedback.post.ts`), run for real
 * against a temporary state directory: the order of its refusals, the 204,
 * and that a refused entry leaves nothing on disk and nothing in a log.
 *
 * Faked: h3's `defineEventHandler` as the identity, the header readers over
 * a plain object, `createError` keeping `data` (the suite's own fake drops
 * it, and `data.reason` is what the form reads), and Nitro's
 * `useRuntimeConfig`, declared here because only this test needs it.
 */
declare global {
  const useRuntimeConfig: (event?: unknown) => { public: Record<string, unknown> }
}

interface Refusal {
  statusCode: number
  statusMessage: string
  data?: { reason?: string }
}

const config = { public: { siteFeedback: true as unknown, siteUrl: 'https://monitor.example' } }
let responseHeaders: Record<string, unknown> = {}

vi.stubGlobal('defineEventHandler', <T>(handler: T): T => handler)
vi.stubGlobal('useRuntimeConfig', () => config)
vi.stubGlobal('getRequestHeader', (event: { __headers: Record<string, string> }, name: string) => event.__headers[name.toLowerCase()])
vi.stubGlobal('setResponseHeader', (_event: unknown, name: string, value: unknown) => {
  responseHeaders[name] = value
})
vi.stubGlobal('createError', (input: Refusal): Refusal => ({ ...input }))

const { default: handler, SITE_FEEDBACK_REFUSAL_STATUS } = await import('../server/api/site-feedback.post')

let stateDir: string
const savedStateDir = process.env.BM_STATE_DIR

beforeAll(async () => {
  stateDir = await mkdtemp(join(tmpdir(), 'bm-site-feedback-route-'))
  process.env.BM_STATE_DIR = stateDir
})

afterAll(() => {
  if (savedStateDir === undefined) delete process.env.BM_STATE_DIR
  else process.env.BM_STATE_DIR = savedStateDir
  vi.unstubAllGlobals()
})

beforeEach(() => {
  responseHeaders = {}
  config.public.siteFeedback = true
})

const SAME_SITE = { 'content-type': 'application/json', origin: 'https://monitor.example', host: 'monitor.example' }

function post(body: string | object | Readable, headers: Record<string, string> = SAME_SITE) {
  const req = body instanceof Readable ? body : Readable.from([Buffer.from(typeof body === 'string' ? body : JSON.stringify(body))])
  const event = { __headers: headers, node: { req } }
  return (handler as unknown as (e: H3Event) => Promise<unknown>)(event as unknown as H3Event)
}

async function refusal(promise: Promise<unknown>): Promise<[number, string | undefined]> {
  try {
    await promise
  } catch (err) {
    const e = err as Refusal
    return [e.statusCode, e.data?.reason]
  }
  throw new Error('expected a refusal')
}

async function inbox(): Promise<string[]> {
  return readdir(join(stateDir, 'site-feedback', 'inbox')).catch(() => [])
}

const ENTRY = { text: 'Geheimer Probetext', page: '/suche?q=Suchwort', elapsedMs: 5000 }

describe('POST /api/site-feedback', () => {
  it('stores an entry and answers 204 without a body', async () => {
    const warn = vi.spyOn(console, 'warn')
    await expect(post(ENTRY)).resolves.toBeNull()
    expect(responseHeaders['Cache-Control']).toBe('no-store')
    const names = await inbox()
    expect(names).toHaveLength(1)
    const stored = JSON.parse(await readFile(join(stateDir, 'site-feedback', 'inbox', names[0]!), 'utf8'))
    expect(stored).toMatchObject({ v: 1, page: '/suche', text: 'Geheimer Probetext' })
    expect(warn).not.toHaveBeenCalled()
    warn.mockRestore()
  })

  it('refuses each case with its status and reason, and stores nothing', async () => {
    const before = (await inbox()).length
    const cases: [Promise<unknown>, number, string][] = [
      [post(ENTRY, { ...SAME_SITE, 'content-type': 'text/plain' }), 400, 'bad-request'],
      [post(ENTRY, { ...SAME_SITE, origin: 'https://evil.example' }), 403, 'cross-site'],
      [post(ENTRY, { ...SAME_SITE, 'sec-fetch-site': 'cross-site' }), 403, 'cross-site'],
      [post(ENTRY, { 'content-type': 'application/json', host: 'monitor.example' }), 403, 'cross-site'],
      [post(ENTRY, { ...SAME_SITE, 'content-length': String(64 * 1024) }), 413, 'too-long'],
      [post(`{"text":"${'a'.repeat(40 * 1024)}"}`), 413, 'too-long'],
      [post('{not json'), 400, 'bad-request'],
      [post({ ...ENTRY, website: 'x' }), 422, 'bot'],
      [post({ ...ENTRY, elapsedMs: 100 }), 422, 'too-fast'],
      [post({ ...ENTRY, text: '  ' }), 422, 'empty'],
      [post({ ...ENTRY, text: 'a'.repeat(4001) }), 413, 'too-long'],
    ]
    for (const [promise, status, reason] of cases) {
      expect(await refusal(promise)).toEqual([status, reason])
    }
    expect(await inbox()).toHaveLength(before)
  })

  it('refuses a body the reader broke off mid-send as bad-request, and logs nothing', async () => {
    const before = (await inbox()).length
    const warn = vi.spyOn(console, 'warn')
    const error = vi.spyOn(console, 'error')
    // What Node's request does when the connection goes: an error, then close.
    const aborted = new Readable({
      read() {
        this.push('{"text":"Geheimer Probe')
        this.destroy(Object.assign(new Error('aborted'), { code: 'ECONNRESET' }))
      },
    })
    expect(await refusal(post(aborted))).toEqual([400, 'bad-request'])
    // Only closed, without an error: it must not wait for ever.
    const closed = new Readable({
      read() {
        this.push('{"text":"Geheimer Probe')
        this.destroy()
      },
    })
    expect(await refusal(post(closed))).toEqual([400, 'bad-request'])
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    expect(await inbox()).toHaveLength(before)
    warn.mockRestore()
    error.mockRestore()
  })

  it('has a status line of ASCII only for every refusal, so none loses a letter', () => {
    expect(Object.keys(SITE_FEEDBACK_REFUSAL_STATUS).sort()).toEqual([...SITE_FEEDBACK_REFUSALS].sort())
    for (const [reason, { statusMessage }] of Object.entries(SITE_FEEDBACK_REFUSAL_STATUS)) {
      expect(statusMessage, reason).toMatch(/^[\x20-\x7E]+$/)
    }
  })

  it('reads the switch as the contract does', async () => {
    for (const value of [false, 'false', 1, '1', 'yes', undefined, null]) {
      config.public.siteFeedback = value
      expect(await refusal(post(ENTRY, {})), String(value)).toEqual([404, 'off'])
    }
    config.public.siteFeedback = 'true'
    expect(await post(ENTRY)).toBeNull()
  })

  it('answers „off" with the door\'s 404 when the feature is not on, before reading anything', async () => {
    config.public.siteFeedback = false
    expect(await refusal(post(ENTRY, {}))).toEqual([404, 'off'])
  })

  it('refuses once the day is full, with the seconds to the next UTC midnight', async () => {
    const dir = join(stateDir, 'site-feedback', 'inbox')
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const existing = (await inbox()).filter((n) => n.startsWith(today)).length
    for (let i = existing; i < SITE_FEEDBACK_DAILY_CAP; i++) {
      await writeFile(join(dir, `${today}T0000Z-${i.toString(16).padStart(12, '0')}.json`), '{}')
    }
    const before = (await inbox()).length
    expect(await refusal(post(ENTRY))).toEqual([503, 'day-full'])
    const retry = responseHeaders['Retry-After'] as number
    expect(retry).toBeGreaterThan(0)
    expect(retry).toBeLessThanOrEqual(24 * 60 * 60)
    expect(await inbox()).toHaveLength(before)
  })

  it('answers store-failed when the write fails, and logs the code, never the entry', async () => {
    const own = await mkdtemp(join(tmpdir(), 'bm-site-feedback-route-'))
    await mkdir(join(own, 'site-feedback'), { recursive: true })
    // A file where the inbox should be.
    await writeFile(join(own, 'site-feedback', 'inbox'), '')
    process.env.BM_STATE_DIR = own
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      expect(await refusal(post(ENTRY))).toEqual([500, 'store-failed'])
      const logged = JSON.stringify(warn.mock.calls)
      expect(warn).toHaveBeenCalledTimes(1)
      expect(logged).not.toContain('Probetext')
      expect(logged).not.toContain('/suche')
    } finally {
      warn.mockRestore()
      process.env.BM_STATE_DIR = stateDir
    }
  })
})
