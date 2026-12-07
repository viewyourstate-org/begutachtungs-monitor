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
 * THE FRIST OUTLIVES A NEW READ (07.12.2026): until 25.11.2026 the drafts
 * were read from PALLAST's web pages, which name the Frist; the REST
 * interface read since does not (`steiermark.ts`). A draft read again keeps
 * the Frist the file holds when the new read has none — a closed period's
 * Frist does not move, and without it the draft's page would lose a fact
 * it showed.
 */
import type { LandConsultation } from '#shared/types'
import { createFactStore, type FactStore } from '../cache/factStore'
import { stmkNumber, type StmkPeriod } from './steiermark'

/**
 * Bump with any change to what `parseStmkDraft` says of a draft — its
 * kind (`draftKindOfTitle`), its documents and their links
 * (`documentLink`), what counts as a Stellungnahme, the id. Not bumped for
 * the move to the REST interface (07.12.2026): the id, the title, the day
 * filed and the documents' names and links read the same, and the Frist a
 * stored draft holds is kept (see the module's head).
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
    const fresh = await read(ref)
    const fact = fresh.deadline === null && held?.fact?.id === id && held.fact.deadline ? { ...fresh, deadline: held.fact.deadline } : fresh
    file.entries[ref] = { fingerprint: id, readAt: new Date(now()).toISOString(), fact }
    await store.save(period.key, file)
    out.push(fact)
  }
  return out
}
