/**
 * The window's side of the reading app's server (03.12.2026): the token,
 * the calls, the stream of states, and the view kept in the address.
 *
 * The token stands in the fragment of the address Chrome was opened with
 * (`../guard.ts`). It stays there, so a reload finds it again; the window
 * has no address bar, and its private profile keeps no history.
 */
import type { AppState, RewriteWarning, Staged, StageRefusal } from '../../types'

export type View = 'uebersicht' | 'durchgehen' | 'abschliessen'
const VIEWS: readonly View[] = ['uebersicht', 'durchgehen', 'abschliessen']

const params = new URLSearchParams(location.hash.slice(1))
const token = params.get('t') ?? ''

/** The view and the entry the address names, so a reload stays where it was. */
export function readView(): { view: View; entry: number } {
  const view = params.get('ansicht') as View | null
  return { view: view && VIEWS.includes(view) ? view : 'uebersicht', entry: Number(params.get('eintrag')) || 1 }
}

export function writeView(view: View, entry: number): void {
  const next = new URLSearchParams({ t: token, ansicht: view, ...(view === 'durchgehen' ? { eintrag: String(entry) } : {}) })
  history.replaceState(null, '', `#${next.toString()}`)
}

/** A decision the reading did not take (`StageRefused` on the server). */
export class Refused extends Error {
  constructor(readonly reason: StageRefusal) {
    super(reason)
  }
}

async function post<T>(path: string, body: unknown = {}): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (res.status === 422) throw new Refused(((await res.json()) as { refused: StageRefusal }).refused)
  if (!res.ok) throw new Error(`Antwort ${res.status}`)
  return (res.status === 204 ? undefined : await res.json()) as T
}

export const api = {
  propose: (names?: string[]) => post<AppState>('/api/propose', names ? { names } : {}),
  stage: (name: string, staged: Staged | null) => post<AppState>('/api/stage', { name, staged }),
  check: (name: string, text: string) => post<{ text: string; warnings: RewriteWarning[] }>('/api/check', { name, text }),
  apply: () => post<AppState>('/api/apply'),
  commit: () => post<AppState>('/api/commit'),
  close: () => post<undefined>('/api/close'),
}

/**
 * The whole state after every change. When the stream breaks it is opened
 * again after a second; `onLost` says it broke, so the window can say so
 * until it is back.
 */
export async function follow(onState: (s: AppState) => void, onLost: () => void): Promise<never> {
  for (;;) {
    try {
      const res = await fetch('/api/events', { headers: { authorization: `Bearer ${token}` } })
      if (!res.ok || !res.body) throw new Error(`Antwort ${res.status}`)
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      let buffer = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += value
        let end = buffer.indexOf('\n\n')
        while (end >= 0) {
          const data = buffer.slice(0, end).split('\n').filter((l) => l.startsWith('data: ')).map((l) => l.slice(6)).join('\n')
          buffer = buffer.slice(end + 2)
          if (data) onState(JSON.parse(data) as AppState)
          end = buffer.indexOf('\n\n')
        }
      }
    } catch {
      // Opened again below.
    }
    onLost()
    await new Promise((r) => setTimeout(r, 1000))
  }
}
