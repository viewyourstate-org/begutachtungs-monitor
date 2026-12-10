/**
 * A door (16.11.2026): a row that leads to a list and says what is open
 * behind it, in the words of that list (`DoorRow`). The homepage's doors
 * stood here until 10.12.2026, grouped by level under „Jetzt mitreden";
 * the homepage now has a row per level (`app/utils/home.ts`), and the
 * doors it led with stand on the levels' pages (`app/utils/levelPages.ts`):
 * „Stellung nehmen im Parlament" under the Bund's drafts, a row per Land
 * under „Nach Land".
 *
 * THE RULES OF A DOOR'S COUNT (docs/decisions/lists.md):
 * - shown only once its source answered; while it is on its way the page's
 *   loading words (`blockStateLine`), after a failure a gap sentence
 *   („Gerade nicht abrufbar: …"), never a zero and never silence;
 * - a true zero is said in words, and the row still links to its list;
 * - the number is the one the linked list states for the same set, derived
 *   by the function that list derives it with. Where no such function gives
 *   one number, the door says that it is possible, in words without a number
 *   (`parlamentDoorAnswer`, below).
 *
 * The answers below are the lists' own counts, read once more by the
 * levels' previews (`anliegenPreview`, `fensterPreview`, `eciPreview`).
 *
 * Pure module: no Nuxt auto-imports, so vitest reads it as it is.
 */
import type { AnliegenListResponse, DashboardSecondRound, EuBuergerinitiativenResponse, EuFensterResponse } from '#shared/types'
import { countLabelDe, formatNumberDe } from '#shared/utils/format'
import { gapDe } from '#shared/utils/gaps'
import { anliegenOpenCount, anliegenUnreadDe } from './anliegenView'
import type { HalfState } from './draftFilters'
import { EU_ECI_LIST_DE, euEciListView } from './euEciList'
import { EU_FENSTER_DE, euFensterView } from './euFenster'
import { blockStateLine } from './lateBlocks'

/* ------------------------------------------------------------------ */
/* What a door says about what is open                                 */
/* ------------------------------------------------------------------ */

/**
 * A source's answer, as the door reads it: what is open in words (null
 * where its notes are all it can say — the Anliegen while a kind is
 * unread), and the notes the target list shows
 * beside the same count. `unread`: the answer came and says the source
 * could not be read — a failure, never a zero. `open`: something is open
 * behind the door today, so the row may show its status as the list's blue
 * chip („you can do something here"); a „Derzeit kein …" stays plain text.
 */
export type DoorAnswer = { text: string | null; notes: string[]; open: boolean } | 'unread'

/**
 * Where a door stands, for the row: on its way, failed (a gap sentence),
 * or answered.
 */
export type DoorStatus =
  | { kind: 'loading'; text: string }
  | { kind: 'failed'; text: string }
  | { kind: 'answered'; text: string | null; notes: string[]; open: boolean }

/**
 * The door's gap sentence: „Gerade nicht abrufbar: die offenen Fristen der
 * Kommission." `subject`: what is counted, as the subject of the loading
 * sentence („Die offenen Fristen der Kommission werden noch geladen."),
 * with its comma where it is a clause.
 */
export function doorFailedDe(door: { subject: string }): string {
  const subject = door.subject.replace(/,$/, '')
  return gapDe('unavailable', `${subject.charAt(0).toLowerCase()}${subject.slice(1)}.`)
}

/**
 * The row's status from the block's state (`halfState`) and the answer
 * read through the door's own function below. `off` never reaches a door:
 * every door is always asked.
 */
export function doorStatus(door: { subject: string }, state: HalfState, answer: DoorAnswer | null): DoorStatus {
  if (state === 'failed' || answer === 'unread') return { kind: 'failed', text: doorFailedDe(door) }
  if (state !== 'ready' || !answer) {
    return { kind: 'loading', text: blockStateLine(door.subject, 'plural', 'loading') ?? '' }
  }
  return { kind: 'answered', text: answer.text, notes: answer.notes, open: answer.open }
}

/**
 * Stellung nehmen im Parlament — „Derzeit möglich", NO FIGURE, where some
 * are open (16.11.2026). The list behind the door
 * (`/bund/entwuerfe?status=open&station=parlament`) states no single number for this
 * set: its count line splits it by kind (`draftCountLabel`), a Vorlage that
 * carries a Ministerialentwurf stands there as that Ministerialentwurf, and
 * the rows at „Parlament" stand under the next tab. A figure here would be
 * one the linked page never prints. So the row says in words that a
 * Stellungnahme is possible — an empty right side read as a row still
 * loading — and the zero, the same on both sides, in words too.
 *
 * Vorlagen whose record could not be read (`unread`, 05.12.2026) get the
 * Anliegen door's gap sentence, and while there are any the zero is not
 * said: an absence needs its proof.
 */
export function parlamentDoorAnswer(r: Pick<DashboardSecondRound, 'items' | 'unread'>): DoorAnswer {
  const notes = r.unread ? [gapDe('unavailable', `ob eine Stellungnahme möglich ist, bei ${countLabelDe(r.unread, 'Vorlage', 'Vorlagen')}.`)] : []
  if (r.items.length) return { text: 'Derzeit möglich', notes, open: true }
  return { text: notes.length ? null : 'Derzeit zu keiner Vorlage möglich', notes, open: false }
}

/**
 * Anliegen: the list's own „N offen" (`anliegenCountLineDe`, counted by
 * `anliegenOpenCount`), with the list's gap sentences for a kind whose list
 * did not arrive and for rows whose participation was not read. No „keines
 * offen" while either is so: an absence needs its proof.
 */
export function anliegenDoorAnswer(r: AnliegenListResponse): DoorAnswer {
  const { open, unknown, unreadKinds } = anliegenOpenCount(r)
  const notes = [
    ...anliegenUnreadDe(unreadKinds, 'alle'),
    ...(unknown ? [gapDe('unreadable', `ob Unterstützung und Stellungnahme möglich sind, bei ${formatNumberDe(unknown)} Anliegen.`)] : []),
  ]
  if (open) return { text: `${formatNumberDe(open)} offen`, notes, open: true }
  return { text: notes.length ? null : 'Derzeit kein Anliegen offen', notes, open: false }
}

/**
 * The Commission's feedback windows: the list's count line on its first tab
 * („Alle", `euFensterView`, `EU_FENSTER_DE.count`), and its note where the
 * page cap cut what was read. A portal that could not be read is a failure.
 */
export function fensterDoorAnswer(r: EuFensterResponse): DoorAnswer {
  const view = euFensterView(r)
  if (!view.tabs) return 'unread'
  const notes = view.cut ? [gapDe('outOfScope', view.cut)] : []
  return { text: view.counts.alle ? EU_FENSTER_DE.count(view.counts.alle) : 'Derzeit keine offene Frist', notes, open: view.counts.alle > 0 }
}

/** The Citizens' Initiatives in collection: the list's count line (`euEciListView`, `EU_ECI_LIST_DE.count`). */
export function eciDoorAnswer(r: EuBuergerinitiativenResponse): DoorAnswer {
  const view = euEciListView(r)
  if (!view.rows) return 'unread'
  return { text: view.rows.length ? EU_ECI_LIST_DE.count(view.rows.length) : 'Derzeit keine Initiative in der Sammlung', notes: [], open: view.rows.length > 0 }
}
