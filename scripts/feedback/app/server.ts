/**
 * The reading app's server (03.12.2026): the built window, the site's font,
 * and an API over one reading (`../reading.ts`). What it lets through and
 * what every answer says: `guard.ts`.
 *
 * ONE STATE, SENT WHOLE. The window opens `/api/events` and gets the whole
 * state after every change: a proposal that arrives, a decision, the end.
 * A reading holds a month's entries, a few dozen at most, so the state is
 * small, and the window needs no logic to merge it.
 *
 * THE WINDOW'S STREAM IS ITS PULSE. When it is gone for longer than a
 * reload takes, the window was closed, and the reading ends: nothing that
 * was not carried out is carried out (`../reading.ts`, „why every decision
 * waits for the end"). On macOS Chrome keeps running without a window, so
 * the stream is the one sign that the window went.
 */
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { extname, join } from 'node:path'
import { hostAllowed, MAX_BODY_BYTES, SECURITY_HEADERS, tokenMatches, writeAllowed } from './guard'
import { StageRefused, type Reading } from '../reading'
import type { AppState, CommitState, EntriesChange, Staged } from '../types'

export type AppEnd = 'finished' | 'window-closed' | 'never-connected' | 'interrupted'

export interface AppServerDeps {
  reading: Reading
  branch: string
  trial: boolean
  /** What the entries file holds that HEAD does not; null when nothing. */
  pendingCommit: () => EntriesChange | null
  commit: () => { hash: string } | { why: string }
  /** The built window: `index.html` and `assets/`. */
  assetsDir: string
  /** The site's `public/fonts`, for the heading face. */
  fontsDir: string
  /** How long the window may be away (a reload) before the reading ends. */
  graceMs?: number
  /** How long the window may take to open at all. */
  connectMs?: number
}

export interface AppServer {
  port: number
  /** The address the window opens, with the token in the fragment. */
  url: string
  /** Resolves when the window has connected for the first time. */
  opened: Promise<void>
  /** Resolves once, with why the reading ended. */
  ended: Promise<AppEnd>
  /** What the window is shown. */
  state: () => AppState
  end: (why: AppEnd) => void
  close: () => Promise<void>
}

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
}
// A file name of the build, never a dot first: no `..`, no hidden file.
const ASSET_RE = /^\/assets\/[\w-][\w.-]*$/
const FONT_RE = /^\/fonts\/[\w-][\w.-]*\.woff2$/
const MAX_TEXT = 8000

class BadRequest extends Error {}

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > MAX_BODY_BYTES) {
        reject(new BadRequest('too large'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8')
        resolve(text ? JSON.parse(text) : {})
      } catch {
        reject(new BadRequest('no JSON'))
      }
    })
    req.on('error', reject)
  })
}

const isText = (v: unknown): v is string => typeof v === 'string' && v.length <= MAX_TEXT

function nameOf(body: unknown): string {
  const name = (body as { name?: unknown })?.name
  if (!isText(name)) throw new BadRequest('name')
  return name
}

function stagedOf(body: unknown): Staged | null {
  const s = (body as { staged?: unknown })?.staged
  if (s === null) return null
  const kind = (s as { kind?: unknown })?.kind
  if (kind === 'drop') return { kind }
  const text = (s as { text?: unknown })?.text
  if (kind === 'keep' && isText(text)) return { kind, text }
  throw new BadRequest('staged')
}

function namesOf(body: unknown): string[] | undefined {
  const names = (body as { names?: unknown })?.names
  if (names === undefined) return undefined
  if (!Array.isArray(names) || !names.every(isText)) throw new BadRequest('names')
  return names
}

export async function startAppServer(deps: AppServerDeps): Promise<AppServer> {
  const { reading } = deps
  const token = randomBytes(24).toString('base64url')
  let commit: CommitState = { state: 'not-yet' }
  let port = 0

  let resolveEnded!: (why: AppEnd) => void
  const ended = new Promise<AppEnd>((r) => {
    resolveEnded = r
  })
  let resolveOpened!: () => void
  const opened = new Promise<void>((r) => {
    resolveOpened = r
  })
  let over = false
  const end = (why: AppEnd) => {
    if (over) return
    over = true
    resolveEnded(why)
  }

  const state = (): AppState => ({ reading: reading.snapshot(), branch: deps.branch, trial: deps.trial, commit })

  const streams = new Set<ServerResponse>()
  let goneTimer: NodeJS.Timeout | null = null
  let connected = false
  let pending = false
  const broadcast = () => {
    if (pending) return
    pending = true
    setImmediate(() => {
      pending = false
      const frame = `data: ${JSON.stringify(state())}\n\n`
      for (const res of streams) res.write(frame)
    })
  }
  const unsubscribe = reading.subscribe(broadcast)
  const heartbeat = setInterval(() => {
    for (const res of streams) res.write(': \n\n')
  }, 15_000)
  const neverTimer = setTimeout(() => {
    if (!connected) end('never-connected')
  }, deps.connectMs ?? 60_000)

  function send(res: ServerResponse, status: number, body?: string | Buffer, type?: string): void {
    res.writeHead(status, { ...SECURITY_HEADERS, ...(type ? { 'content-type': type } : {}) })
    res.end(body)
  }
  const json = (res: ServerResponse, status: number, value: unknown) => send(res, status, JSON.stringify(value), 'application/json; charset=utf-8')

  function file(res: ServerResponse, path: string): void {
    let body: Buffer
    try {
      body = readFileSync(path)
    } catch {
      send(res, 404)
      return
    }
    send(res, 200, body, TYPES[extname(path)] ?? 'application/octet-stream')
  }

  function events(req: IncomingMessage, res: ServerResponse): void {
    res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': 'text/event-stream; charset=utf-8', connection: 'keep-alive' })
    connected = true
    resolveOpened()
    if (goneTimer) clearTimeout(goneTimer)
    goneTimer = null
    streams.add(res)
    res.write(`data: ${JSON.stringify(state())}\n\n`)
    req.on('close', () => {
      streams.delete(res)
      if (!streams.size && !over) goneTimer = setTimeout(() => end('window-closed'), deps.graceMs ?? 5000)
    })
  }

  async function api(req: IncomingMessage, res: ServerResponse, path: string): Promise<void> {
    if (!tokenMatches(req.headers.authorization, token)) return send(res, 401)
    if (req.method === 'GET' && path === '/api/state') return json(res, 200, state())
    if (req.method === 'GET' && path === '/api/events') return events(req, res)
    if (req.method !== 'POST') return send(res, 405)
    if (!writeAllowed(req.headers.origin, req.headers['content-type'], port)) return send(res, 403)
    const body = await readBody(req)
    switch (path) {
      case '/api/propose':
        await reading.propose(namesOf(body))
        return json(res, 200, state())
      case '/api/stage':
        reading.stage(nameOf(body), stagedOf(body))
        return json(res, 200, state())
      case '/api/check': {
        const text = (body as { text?: unknown }).text
        if (!isText(text)) throw new BadRequest('text')
        return json(res, 200, reading.check(nameOf(body), text))
      }
      case '/api/apply': {
        await reading.apply()
        const change = deps.pendingCommit()
        commit = change ? { state: 'pending', change } : { state: 'nothing' }
        broadcast()
        return json(res, 200, state())
      }
      case '/api/commit': {
        if (commit.state !== 'pending' && commit.state !== 'failed') return json(res, 409, state())
        const done = deps.commit()
        commit = 'hash' in done ? { state: 'done', hash: done.hash } : { state: 'failed', why: done.why }
        broadcast()
        return json(res, 200, state())
      }
      case '/api/close':
        send(res, 204)
        end('finished')
        return
      default:
        return send(res, 404)
    }
  }

  const server = createServer((req, res) => {
    if (!hostAllowed(req.headers.host, port)) return send(res, 421)
    const path = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
    if (path.startsWith('/api/')) {
      api(req, res, path).catch((err: unknown) => {
        if (res.headersSent) return
        if (err instanceof StageRefused) return json(res, 422, { refused: err.reason })
        if (err instanceof BadRequest) return send(res, 400)
        send(res, 500)
      })
      return
    }
    if (req.method !== 'GET') return send(res, 405)
    if (path === '/') return file(res, join(deps.assetsDir, 'index.html'))
    if (ASSET_RE.test(path)) return file(res, join(deps.assetsDir, path))
    if (FONT_RE.test(path)) return file(res, join(deps.fontsDir, path.slice('/fonts/'.length)))
    send(res, 404)
  })

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => resolve())
  })
  port = (server.address() as { port: number }).port

  return {
    port,
    url: `http://127.0.0.1:${port}/#t=${token}`,
    opened,
    ended,
    state,
    end,
    close: async () => {
      end('interrupted')
      unsubscribe()
      clearInterval(heartbeat)
      clearTimeout(neverTimer)
      if (goneTimer) clearTimeout(goneTimer)
      for (const res of streams) res.end()
      streams.clear()
      server.closeAllConnections()
      await new Promise<void>((resolve) => server.close(() => resolve()))
    },
  }
}
