/**
 * The drafts of Steiermark's closed Landtag periods on disk, one file per
 * period (`<stateDir>/stmk-perioden/<period>.json`), through the store the
 * maps use (`cache/factStore.ts`).
 *
 * WHY (30.11.2026): they were held in memory, so every restart read some
 * 170 pages of PALLAST again, and the refusals of 18. and 19.11. came five
 * to seven minutes after a restart. A draft of a closed period does not
 * move, so it is read once and the next process only asks for the lists.
 *
 * WHAT IS KEPT: the draft as the list shows it (title, dates, the names and
 * links of its documents). No Stellungnahme: they are read with the draft's
 * own page and never stored.
 *
 * READ AGAIN after 90 to 179 days, the day fixed by the draft's id, so a
 * document PALLAST withdraws does not stay linked for good and no day asks
 * for all of them at once.
 *
 * AND THE LANDTAG'S DOCUMENTS (17.12.2026, the second store below): every
 * Begutachtung's Geschäftszahl and every law's Vorlage the chain reads
 * (`stmkLandtag.ts`), a closed period's for good. Apart from the drafts'
 * file: that one the lists read, and a reader version bumped there would
 * take Steiermark off the lists for the half hour of reading it again.
 */
import type { LandConsultation } from '#shared/types'
import { createFactStore, type FactStore } from '../cache/factStore'
import { stmkNumber, type StmkPeriod } from './steiermark'
import type { StmkBeschluss, StmkEntwurf, StmkLandtagRow, StmkVorlage } from './stmkLandtag'

/**
 * Bump with any change to what `parseStmkDraft` says of a draft — its
 * kind (`draftKindOfTitle`), its documents and their links
 * (`documentLink`), what counts as a Stellungnahme, the id.
 */
export const STMK_PAST_READER_VERSION = 1

const DAY_MS = 24 * 60 * 60 * 1000

export const stmkPastStore = createFactStore<LandConsultation>({
  subdir: 'stmk-perioden',
  shape: 1,
  readerVersion: STMK_PAST_READER_VERSION,
  label: 'stmk-perioden',
  keyPattern: /^\d{2}$/,
})

/** How long a stored draft is trusted: 90 days and up to 89 more, spread by its id. */
export function stmkPastMaxAgeMs(ref: string): number {
  return (90 + (Number.parseInt(ref.slice(0, 8), 16) || 0) % 90) * DAY_MS
}

/**
 * A closed period's drafts in the list's order: those stored and still
 * trusted as they are, the rest through `read`, each saved as it arrives,
 * so a read a block breaks off goes on where it stopped. A draft the list
 * no longer holds leaves the file — but an empty list clears nothing.
 */
export async function stmkPastDrafts(
  refs: readonly string[],
  period: StmkPeriod,
  read: (ref: string) => Promise<LandConsultation>,
  store: FactStore<LandConsultation> = stmkPastStore,
  now: () => number = Date.now,
): Promise<LandConsultation[]> {
  const file = (await store.load(period.key)) ?? store.empty()
  const listed = new Set(refs)
  const kept = Object.entries(file.entries).filter(([ref]) => listed.has(ref))
  if (refs.length && kept.length < Object.keys(file.entries).length) {
    file.entries = Object.fromEntries(kept)
    await store.save(period.key, file)
  }
  const out: LandConsultation[] = []
  for (const ref of refs) {
    const id = `stmk-${stmkNumber(ref, period)}`
    const held = file.entries[ref]
    const readAt = held ? Date.parse(held.readAt) : Number.NaN
    if (held?.fact?.id === id && Array.isArray(held.fact.documents) && readAt <= now() && now() - readAt < stmkPastMaxAgeMs(ref)) {
      out.push(held.fact)
      continue
    }
    const fact = await read(ref)
    file.entries[ref] = { fingerprint: id, readAt: new Date(now()).toISOString(), fact }
    await store.save(period.key, file)
    out.push(fact)
  }
  return out
}

/* ------------------------------------------------------------------ *
 * The Landtag's documents (17.12.2026)
 * ------------------------------------------------------------------ */

/**
 * Bump with any change to what `stmkLandtag.ts` reads off a search row or
 * off a Begutachtung's, a Vorlage's or a Beschluss's answer
 * (`stmkLandtagRowsOf`, `parseStmkEntwurf`, `parseStmkVorlage`,
 * `parseStmkBeschluss`).
 */
// 2: a Vorlage's Erläuterungen (17.12.2026).
export const STMK_LANDTAG_READER_VERSION = 2

/** What is kept: a period's search for one type, or one document as the chain reads it — no name of a person, no vote. */
export type StmkLandtagFact = StmkLandtagRow[] | StmkEntwurf | StmkVorlage | StmkBeschluss

/**
 * What the chain reads of the Landtag, on disk, one file per period
 * (`<stateDir>/stmk-landtag/<period>.json`, the current period's
 * `aktuell.json`): a closed period's two searches under
 * `suche-<TYPE>`, each Begutachtung's Geschäftszahl under
 * `entwurf-<uuid>`, each Vorlage and Beschluss under its UUID. A closed
 * period's for good: its Landtag files nothing more, and a reader version
 * bumped reads it all again. The current period's documents for
 * `STMK_CURRENT_MAX_AGE_MS`; its searches are never kept here — they grow.
 * Read once, about 500 requests at PALLAST's pace, in the background
 * (`stmkLandtagIndex` in `sources.ts`), each fact saved as it arrives, so
 * a fill a restart or a block breaks off goes on where it stopped.
 */
export const stmkLandtagStore = createFactStore<StmkLandtagFact>({
  subdir: 'stmk-landtag',
  shape: 1,
  readerVersion: STMK_LANDTAG_READER_VERSION,
  label: 'stmk-landtag',
  keyPattern: /^(?:\d{2}|aktuell)$/,
})

/** How long a document of the current period is trusted: a week, so a Beilage added later is seen. */
export const STMK_CURRENT_MAX_AGE_MS = 7 * DAY_MS

/** One write at a time per file: two reads at once would each save the file without the other's entry. */
const queues = new Map<string, Promise<unknown>>()

/**
 * A fact under `key`: the stored one where it is still trusted (a closed
 * period's always, the current's for `STMK_CURRENT_MAX_AGE_MS`), else
 * `read`, saved as it arrives. A failed read throws and stores nothing.
 */
export function stmkPastLandtag<F extends StmkLandtagFact>(
  period: StmkPeriod,
  key: string,
  read: () => Promise<F>,
  store: FactStore<StmkLandtagFact> = stmkLandtagStore,
  now: () => number = Date.now,
): Promise<F> {
  const file = period.key || 'aktuell'
  const run = async (): Promise<F> => {
    const held = (await store.load(file))?.entries[key]
    const age = held ? now() - Date.parse(held.readAt) : Number.NaN
    if (held && held.fingerprint === key && (period.key || (age >= 0 && age < STMK_CURRENT_MAX_AGE_MS))) return held.fact as F
    const fact = await read()
    const saved = (await store.load(file)) ?? store.empty()
    saved.entries[key] = { fingerprint: key, readAt: new Date(now()).toISOString(), fact }
    await store.save(file, saved)
    return fact
  }
  const next = (queues.get(file) ?? Promise.resolve()).then(run, run)
  queues.set(file, next.catch(() => undefined))
  return next
}
