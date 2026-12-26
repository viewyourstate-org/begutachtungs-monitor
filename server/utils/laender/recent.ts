/**
 * The Länder's newest Kundmachungen, for „Zuletzt Gesetz geworden" on
 * `/laender` (30.10.2026, until 10.12.2026 on the homepage). Which drafts qualify, and the order:
 * `shared/utils/landRecent.ts`. Until 16.11.2026 also the Landtag decisions
 * not yet promulgated, read over the running period, for „Beschlossen, noch
 * nicht kundgemacht"; that list left the homepage and its half went with it.
 *
 * Read over the same window `/entwuerfe` lists the Länder in
 * (`readLaenderInWindow`), so a row here is a row behind the section's link,
 * with the same verdicts laid on. That read answers in 4 s warm and carries
 * 400 KB (30.10.2026) — not something the homepage may wait for or ship.
 * So the few rows are cut here and kept for a list's lifetime.
 */
import type { DashboardLaender, LandConsultation, LandSourceState } from '#shared/types'
import { gpWindow } from '#shared/utils/gp'
import { LAND_LAW_DRAFTS_CLOSED } from '#shared/utils/laender'
import { isEnactedLandLaw, newestPerLand } from '#shared/utils/landRecent'
import { landsNotWhole } from '#shared/utils/landUnreadEntries'
import { DERIVED_CACHE } from '../cache/base'
import { keepIncompleteFor, type Gathered } from '../cache/gathered'
import { LIST_STALE_S, UPSTREAM_LIST_TTL_S } from '../cache/ttl'
import { staleWithin } from '../cache/stale'
import { readLaenderInWindow } from './sources'
import { onCurrentVerdicts, type VerdictsRead } from './verdicts'

/** A Land that could not be read is retried after this, not after the list's TTL. */
const INCOMPLETE_TTL_MS = 5 * 60 * 1000

/** A row renders without its documents (`viewOfLand`); they were half the payload. */
const rowOnly = (d: LandConsultation): LandConsultation => ({ ...d, documents: [] })

/**
 * A Land's state for a list that holds Gesetze alone (`isEnactedLandLaw`):
 * one whose Gesetzesentwürfe are not read answers with its Verordnungen, and
 * of its laws nothing is known (Tirol, 26.12.2026). An archive of
 * Verordnungsentwürfe that did not read leaves no law out.
 */
function forLawsAlone({ unreadEntries, ...s }: LandSourceState): LandSourceState {
  if (LAND_LAW_DRAFTS_CLOSED.includes(s.land)) return { ...s, state: 'outOfScope' }
  const ofLaws = unreadEntries?.filter((e) => e.archiveOf !== 'verordnung')
  return { ...s, ...(ofLaws?.length ? { unreadEntries: ofLaws } : {}) }
}

/**
 * `enactedGp` is the period the Bund's half of „Zuletzt Gesetz geworden"
 * speaks about — the running one, or the one before while the running one
 * has promulgated nothing.
 */
const recentLandStations = defineCachedFunction(
  async (enactedGp: string): Promise<Gathered<DashboardLaender> & { verdicts?: VerdictsRead }> => {
    const window = gpWindow(enactedGp)
    const read = window ? await readLaenderInWindow(window, 'closed') : { items: [], sources: [], verdicts: {} }
    const sources = read.sources.map(forLawsAlone)
    return {
      value: {
        gp: enactedGp,
        enacted: newestPerLand(read.items.filter(isEnactedLandLaw)).map(rowOnly),
        sources,
      },
      // A Land that is not read is no gap a retry could close; a page of one that did not read is.
      complete: !landsNotWhole(sources.filter((s) => s.state !== 'outOfScope')).length,
      verdicts: read.verdicts,
    }
  },
  {
    // One period in the key since 16.11.2026 (two before, for the decided
    // half): an older entry is never read again.
    name: 'dashboard-laender',
    base: DERIVED_CACHE,
    getKey: (enactedGp: string) => enactedGp,
    // Complete: served up to three hours old while it rebuilds. With a Land
    // unreadable: its own short window, never stale past it. Refused once a
    // Land's Kundmachungen are decided otherwise than the rows say.
    ...staleWithin(UPSTREAM_LIST_TTL_S, LIST_STALE_S, onCurrentVerdicts(keepIncompleteFor(INCOMPLETE_TTL_MS))),
  },
)

export async function getRecentLandStations(enactedGp: string): Promise<DashboardLaender> {
  return (await recentLandStations(enactedGp)).value
}
