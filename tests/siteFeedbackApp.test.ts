/**
 * The reading app of „Feedback zum Monitor" (`scripts/feedback/app/`,
 * 03.12.2026): what its server lets through, what every answer says, how
 * the window's going ends the reading, the window's command line, and the
 * search of its profile. The server runs for real on 127.0.0.1 and is
 * asked over `node:http`; Chrome is not started here (that is
 * `pnpm feedback:browser-check`).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { request, type IncomingHttpHeaders } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { chromeArgs, chromePath, CHROME_ENV } from '../scripts/feedback/app/chrome'
import { hostAllowed, SECURITY_HEADERS, tokenMatches, writeAllowed } from '../scripts/feedback/app/guard'
import { filesHolding, MIN_PROBE_CHARS, probesOf } from '../scripts/feedback/app/profileScan'
import { startAppServer, type AppServer, type AppServerDeps } from '../scripts/feedback/app/server'
import { formatEntriesFile } from '../scripts/feedback/entriesFile'
import type { Inbox } from '../scripts/feedback/inbox'
import { openReading } from '../scripts/feedback/reading'
import type { AppState, EntriesChange } from '../scripts/feedback/types'

const dirs: string[] = []
const servers: AppServer[] = []
function tempDir(): string {
  const d = mkdtempSync(join(tmpdir(), 'bm-fb-app-test-'))
  dirs.push(d)
  return d
}
afterEach(async () => {
  for (const s of servers.splice(0)) await s.close()
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true })
})

const NAME = '20261201T0815Z-aaaaaaaaaaaa.json'
const ORIGINAL = 'Die Suche findet nichts. Grüße, Brunhilde Zwiebelmayr'

function memoryInbox(): Inbox & { deleted: string[] } {
  const box = {
    where: 'test',
    deleted: [] as string[],
    list: async () => (box.deleted.includes(NAME) ? [] : [NAME]),
    read: async () => ({ v: 1 as const, at: '2026-12-01T08:15Z', page: '/suche', text: ORIGINAL }),
    remove: async (name: string) => {
      box.deleted.push(name)
    },
    readExpired: async () => 0,
    takeExpired: async () => {},
    close: async () => {},
  }
  return box
}

async function start(over: Partial<AppServerDeps> = {}): Promise<{ server: AppServer; token: string; inbox: ReturnType<typeof memoryInbox> }> {
  const d = tempDir()
  const dataPath = join(d, 'entries.json')
  writeFileSync(dataPath, formatEntriesFile({ entries: [], months: [] }))
  const assets = join(d, 'app')
  mkdirSync(join(assets, 'assets'), { recursive: true })
  writeFileSync(join(assets, 'index.html'), '<!doctype html><title>Feedback lesen</title>')
  writeFileSync(join(assets, 'assets', 'app.js'), 'export {}')
  const fonts = join(d, 'fonts')
  mkdirSync(fonts)
  writeFileSync(join(fonts, 'Face.woff2'), 'woff2')
  const inbox = memoryInbox()
  const reading = await openReading({
    inbox,
    dataPath,
    model: 'm',
    checkModel: async () => 'ok',
    rewrite: async () => 'Die Suche funktioniert nicht.',
    now: () => new Date('2026-12-31T20:00:00Z'),
  })
  const change: EntriesChange = { kept: 1, dropped: 0, expired: 0 }
  const server = await startAppServer({
    reading,
    branch: 'feedback-2026-12',
    trial: true,
    pendingCommit: () => change,
    commit: () => ({ hash: 'abc1234' }),
    assetsDir: assets,
    fontsDir: fonts,
    graceMs: 50,
    ...over,
  })
  servers.push(server)
  return { server, token: new URL(server.url).hash.replace(/^#t=/, ''), inbox }
}

interface Answer {
  status: number
  headers: IncomingHttpHeaders
  body: string
}

function call(server: AppServer, path: string, opts: { method?: string; headers?: Record<string, string>; body?: string } = {}): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const req = request({
      host: '127.0.0.1',
      port: server.port,
      path,
      method: opts.method ?? 'GET',
      headers: { host: `127.0.0.1:${server.port}`, ...opts.headers },
    }, (res) => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', (c: string) => {
        body += c
      })
      res.on('end', () => resolve({ status: res.statusCode!, headers: res.headers, body }))
    })
    req.on('error', reject)
    if (opts.body) req.write(opts.body)
    req.end()
  })
}

/** A POST as the window sends it: token, own origin, JSON. */
const post = (server: AppServer, token: string, path: string, body: unknown = {}) => call(server, path, {
  method: 'POST',
  headers: { authorization: `Bearer ${token}`, origin: `http://127.0.0.1:${server.port}`, 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

describe('the guard', () => {
  it('takes 127.0.0.1 with the port as host, nothing else', () => {
    expect(hostAllowed('127.0.0.1:4321', 4321)).toBe(true)
    expect(hostAllowed('localhost:4321', 4321)).toBe(false)
    expect(hostAllowed('evil.example:4321', 4321)).toBe(false)
    expect(hostAllowed('127.0.0.1:4322', 4321)).toBe(false)
    expect(hostAllowed(undefined, 4321)).toBe(false)
  })

  it('takes the token only as a bearer, whole', () => {
    expect(tokenMatches('Bearer abc', 'abc')).toBe(true)
    expect(tokenMatches('Bearer ab', 'abc')).toBe(false)
    expect(tokenMatches('abc', 'abc')).toBe(false)
    expect(tokenMatches(undefined, 'abc')).toBe(false)
  })

  it('takes a change only from the own origin, as JSON', () => {
    expect(writeAllowed('http://127.0.0.1:4321', 'application/json', 4321)).toBe(true)
    expect(writeAllowed('http://127.0.0.1:4321', 'application/json; charset=utf-8', 4321)).toBe(true)
    expect(writeAllowed(undefined, 'application/json', 4321)).toBe(false)
    expect(writeAllowed('https://evil.example', 'application/json', 4321)).toBe(false)
    expect(writeAllowed('http://127.0.0.1:4321', 'text/plain', 4321)).toBe(false)
  })

  it('stores nothing and loads nothing from elsewhere', () => {
    expect(SECURITY_HEADERS['cache-control']).toBe('no-store')
    const csp = SECURITY_HEADERS['content-security-policy']!
    expect(csp).toContain("default-src 'none'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).not.toMatch(/https?:|\*/)
  })
})

describe('the server', () => {
  it('serves the window and its files with the headers, and nothing outside them', async () => {
    const { server } = await start()
    const page = await call(server, '/')
    expect(page.status).toBe(200)
    expect(page.headers['cache-control']).toBe('no-store')
    expect(page.headers['content-security-policy']).toBe(SECURITY_HEADERS['content-security-policy'])
    expect((await call(server, '/assets/app.js')).headers['content-type']).toContain('text/javascript')
    expect((await call(server, '/fonts/Face.woff2')).status).toBe(200)
    // Dot segments are resolved by the URL parser before any check, so
    // `/assets/../x` asks for `/x`; an encoded slash never matches a name.
    for (const path of ['/assets/.hidden', '/assets/../index.html', '/assets/..%2findex.html', '/fonts/../app/index.html', '/etc/passwd']) {
      expect((await call(server, path)).status, path).toBe(404)
    }
    expect((await call(server, '/', { method: 'POST' })).status).toBe(405)
  })

  it('refuses another host name, also for the page', async () => {
    const { server, token } = await start()
    for (const path of ['/', '/api/state']) {
      const res = await call(server, path, { headers: { host: `rebound.example:${server.port}`, authorization: `Bearer ${token}` } })
      expect(res.status).toBe(421)
      expect(res.body).not.toContain('Zwiebelmayr')
    }
  })

  it('hands the original only to a request with the token', async () => {
    const { server, token } = await start()
    const without = await call(server, '/api/state')
    expect(without.status).toBe(401)
    expect(without.body).toBe('')
    const wrong = await call(server, '/api/state', { headers: { authorization: 'Bearer nope' } })
    expect(wrong.status).toBe(401)
    const right = await call(server, '/api/state', { headers: { authorization: `Bearer ${token}` } })
    expect(right.status).toBe(200)
    expect(right.headers['cache-control']).toBe('no-store')
    const state = JSON.parse(right.body) as AppState
    expect(state.reading.entries[0]!.text).toBe(ORIGINAL)
    expect(state).toMatchObject({ branch: 'feedback-2026-12', trial: true, commit: { state: 'not-yet' } })
  })

  it('takes a change only from the own origin as JSON, and says why a decision is refused', async () => {
    const { server, token } = await start()
    const body = JSON.stringify({ name: NAME, staged: { kind: 'drop' } })
    const auth = { authorization: `Bearer ${token}`, 'content-type': 'application/json' }
    expect((await call(server, '/api/stage', { method: 'POST', headers: auth, body })).status).toBe(403)
    expect((await call(server, '/api/stage', { method: 'POST', headers: { ...auth, origin: 'https://evil.example' }, body })).status).toBe(403)
    expect((await call(server, '/api/stage', { method: 'POST', headers: { ...auth, origin: `http://127.0.0.1:${server.port}`, 'content-type': 'text/plain' }, body })).status).toBe(403)

    const refused = await post(server, token, '/api/stage', { name: NAME, staged: { kind: 'keep', text: 'KEIN ANLIEGEN' } })
    expect(refused.status).toBe(422)
    expect(JSON.parse(refused.body)).toEqual({ refused: 'no-concern' })
    expect((await post(server, token, '/api/stage', { name: NAME, staged: { kind: 'publish' } })).status).toBe(400)
    expect((await post(server, token, '/api/stage', { name: NAME, staged: { kind: 'keep', text: 'x'.repeat(9000) } })).status).toBe(400)

    const kept = await post(server, token, '/api/stage', { name: NAME, staged: { kind: 'keep', text: 'Die Suche funktioniert nicht.' } })
    expect(kept.status).toBe(200)
    expect((JSON.parse(kept.body) as AppState).reading.entries[0]!.staged).toEqual({ kind: 'keep', text: 'Die Suche funktioniert nicht.' })
    const checked = JSON.parse((await post(server, token, '/api/check', { name: NAME, text: 'Brunhilde Zwiebelmayr sagt: kaputt.' })).body) as { warnings: unknown[] }
    expect(checked.warnings).toContainEqual({ kind: 'name', match: 'Brunhilde Zwiebelmayr' })
  })

  it('carries the reading out, then commits once on the button', async () => {
    const { server, token, inbox } = await start()
    // Nothing to commit before the end.
    expect((await post(server, token, '/api/commit')).status).toBe(409)
    await post(server, token, '/api/stage', { name: NAME, staged: { kind: 'keep', text: 'Die Suche funktioniert nicht.' } })
    const applied = JSON.parse((await post(server, token, '/api/apply')).body) as AppState
    expect(applied.reading.phase).toBe('applied')
    expect(applied.reading.entries).toEqual([])
    expect(JSON.stringify(applied)).not.toContain('Zwiebelmayr')
    expect(applied.commit).toEqual({ state: 'pending', change: { kept: 1, dropped: 0, expired: 0 } })
    expect(inbox.deleted).toEqual([NAME])
    const committed = JSON.parse((await post(server, token, '/api/commit')).body) as AppState
    expect(committed.commit).toEqual({ state: 'done', hash: 'abc1234' })
    expect((await post(server, token, '/api/commit')).status).toBe(409)
  })

  it('ends the reading when the window closes, and not when it reloads', async () => {
    const { server, token } = await start({ graceMs: 80 })
    let ended: string | null = null
    void server.ended.then((why) => {
      ended = why
    })
    const open = () => new Promise<() => void>((resolve, reject) => {
      const req = request({
        host: '127.0.0.1',
        port: server.port,
        path: '/api/events',
        headers: { host: `127.0.0.1:${server.port}`, authorization: `Bearer ${token}` },
      }, (res) => {
        expect(res.headers['content-type']).toContain('text/event-stream')
        res.once('data', (chunk: Buffer) => {
          expect(chunk.toString('utf8')).toMatch(/^data: \{/)
          resolve(() => req.destroy())
        })
      })
      req.on('error', () => {})
      req.on('error', reject)
      req.end()
    })
    const first = await open()
    await server.opened
    first()
    // A reload: back within the grace.
    await new Promise((r) => setTimeout(r, 20))
    const second = await open()
    await new Promise((r) => setTimeout(r, 120))
    expect(ended).toBeNull()
    second()
    expect(await server.ended).toBe('window-closed')
  })

  it('ends on the window\'s close button, and when no window ever came', async () => {
    const { server, token } = await start()
    expect((await post(server, token, '/api/close')).status).toBe(204)
    expect(await server.ended).toBe('finished')
    const lonely = await start({ connectMs: 30 })
    expect(await lonely.server.ended).toBe('never-connected')
  })
})

describe('the window', () => {
  it('opens as an app window, in private mode, in its own profile, without extensions or translation, and reaches nothing but 127.0.0.1', () => {
    const args = chromeArgs('/tmp/profile', 'http://127.0.0.1:1/#t=x')
    expect(args).toContain('--proxy-server=http://127.0.0.1:9')
    expect(args).toContain('--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1')
    expect(args).toContain('--user-data-dir=/tmp/profile')
    expect(args).toContain('--app=http://127.0.0.1:1/#t=x')
    for (const flag of ['--incognito', '--disable-extensions', '--disable-sync', '--disable-breakpad', '--no-first-run']) expect(args).toContain(flag)
    expect(args.find((a) => a.startsWith('--disable-features='))).toContain('Translate')
  })

  it('finds Chrome where the environment says, and nothing where there is none', () => {
    expect(chromePath({ [CHROME_ENV]: process.execPath })).toBe(process.execPath)
    expect(chromePath({ [CHROME_ENV]: '/no/such/chrome' })).toBeNull()
  })
})

describe('the search of a profile', () => {
  const text = 'Die Suche findet den Entwurf zum Tierschutzgesetz nicht.'

  it('finds a text in UTF-8 and in UTF-16, and nothing where it is not', () => {
    const d = tempDir()
    mkdirSync(join(d, 'Default', 'Sessions'), { recursive: true })
    writeFileSync(join(d, 'Default', 'Sessions', 'Apps_1'), Buffer.concat([Buffer.from([0, 1, 2]), Buffer.from(text, 'utf16le')]))
    writeFileSync(join(d, 'Default', 'Cache'), `x${text}x`)
    writeFileSync(join(d, 'Default', 'Other'), 'nichts davon')
    const found = filesHolding([d], probesOf([text]))
    expect(found.scanned).toBe(3)
    expect(found.hits.sort()).toEqual([join(d, 'Default', 'Cache'), join(d, 'Default', 'Sessions', 'Apps_1')])
  })

  it('leaves out texts too short to tell, files older than the run, and the folders it is told to skip', () => {
    expect(probesOf(['kurz', 'x'.repeat(MIN_PROBE_CHARS - 1)])).toEqual([])
    const d = tempDir()
    writeFileSync(join(d, 'old'), text)
    mkdirSync(join(d, 'skip'))
    writeFileSync(join(d, 'skip', 'new'), text)
    expect(filesHolding([d], probesOf([text]), { since: Date.now() + 60_000 }).hits).toEqual([])
    expect(filesHolding([d], probesOf([text]), { skip: [join(d, 'skip')] }).hits).toEqual([join(d, 'old')])
  })
})
