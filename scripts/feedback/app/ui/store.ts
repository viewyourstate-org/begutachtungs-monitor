/**
 * The window's state, one module for every component (03.12.2026): what
 * the server last sent, the drafts typed but not yet kept, the view, and
 * the one notice a refused action leaves. A month's reading is a few
 * dozen entries; a store library would add more than it holds.
 *
 * Drafts live here and nowhere else: not in the browser's storage, and on
 * the server only when a decision keeps them.
 */
import { reactive, ref, watch } from 'vue'
import { Refused, readView, writeView, type View } from './api'
import { T } from './text'
import type { AppState, ReadingEntry } from '../../types'

export const state = ref<AppState | null>(null)
/** The stream to the server broke and is not back yet. */
export const lost = ref(false)
/** What the last action could not do, in words; empty when it went through. */
export const notice = ref('')
/** Typed text per entry name, until a decision keeps it. */
export const drafts = reactive(new Map<string, string>())

const initial = readView()
export const view = ref<View>(initial.view)
/** The entry „Durchgehen" shows, by its number. */
export const current = ref(initial.entry)
watch([view, current], () => writeView(view.value, current.value))

/** Runs a call to the server; its answer is the new state, its refusal the notice. */
export async function act(call: () => Promise<AppState | undefined>): Promise<boolean> {
  notice.value = ''
  try {
    const next = await call()
    if (next) state.value = next
    return true
  } catch (err) {
    notice.value = err instanceof Refused ? T.refused(err.reason) : T.failed(err instanceof Error ? err.message : String(err))
    return false
  }
}

/** The text an entry's editor starts from: a draft, else what is kept, else the model's proposal. */
export function draftOf(entry: ReadingEntry): string {
  const typed = drafts.get(entry.name)
  if (typed !== undefined) return typed
  if (entry.staged?.kind === 'keep') return entry.staged.text
  return entry.proposal.state === 'ready' ? entry.proposal.text : ''
}
