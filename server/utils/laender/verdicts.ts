/**
 * The draft page's decision about a title search's find, for the lists
 * (23.10.2026).
 *
 * The page decides a Kundmachung by text (`texts/kundmachung.ts`): it
 * confirms the find, puts another Landesgesetzblatt in its place, or refutes
 * it. The lists read the title search alone (`lgblAssignment`), so a draft the
 * page calls „keine Kundmachung gefunden" stood in the list as „Kundgemacht"
 * — sbg-32570 as LGBl. Nr. 30/2026, whose Regierungsvorlage holds 13,5 % of
 * it — and one the page assigns to LGBl. Nr. 115/2022 as LGBl. Nr. 40/2024.
 *
 * THE BUND'S STATION MAP, FOR THE LÄNDER (`parliament/stationMap.ts`): one
 * decision per draft costs a draft PDF and up to five Vorlagen, so it must
 * never be paid while a list waits. The map holds the decisions of one Land
 * for one period's window, built in the background one at a time; the
 * list waits for it at most `VERDICT_BUDGET_MS` and otherwise answers as
 * before — with the title search, which is what the list said until now and
 * never worse than that. Each decision is the page's own cached one
 * (`resolveKundmachung`, a week), so the map and the page cannot disagree,
 * and a map rebuilt after six hours asks only for what expired.
 *
 * A map in which a decision failed, or rests on a failed read, is kept ten
 * minutes (`Gathered.complete`); such a decision refutes nothing
 * (`texts/kundmachung.ts`).
 *
 * WHOEVER KEEPS THE DRAFTS keeps with them which decisions they rest on
 * (`VerdictsRead`), and drops them once those are others (`onCurrentVerdicts`,
 * 26.12.2026). A list asks again with every request; the EU map, the
 * Bund-zu-Land map and the newest laws on `/laender` hold their answer for
 * hours. Assembled after a restart, before Salzburg's decisions were in, the
 * EU map kept the bare title search, and an act's page called sbg-35707
 * „Kundgemacht" by another draft's Landesgesetzblatt.
 *
 * By what was decided, not for a time: a map given up every minute until the
 * decisions are in is assembled anew by whoever comes next, and each
 * assembly waits the budget below, longer than a draft's page waits for the
 * map (1 s). It would have been without its related drafts for as long as
 * the decisions take, minutes after a restart.
 */
import { createHash } from 'node:crypto'
import type { LandCode, LandConsultation, LandStage } from '#shared/types'
import { DERIVED_CACHE } from '../cache/base'
import { keepIncompleteFor, type Gathered } from '../cache/gathered'
import { staleWithin } from '../cache/stale'
import { DAY_SCALE_TTL_S, DAY_STALE_S } from '../cache/ttl'
import { withinBudget } from '../http/budget'
import { mapWithConcurrency } from '../pool'
import { createSlots } from '../upstream/slots'
import { RESOLVED, resolveKundmachung, type KundmachungVerdict } from './texts/kundmachung'

/** What the page decided, as much of it as a list row shows. */
export type ListVerdict =
  | { kind: 'widerlegt' }
  | { kind: 'entschieden'; stage: Required<Pick<LandStage, 'detail' | 'certainBy'>> & Pick<LandStage, 'date' | 'url' | 'searched'> }

/** The page's decision in the list's terms; null where it decided nothing. */
export function listVerdictOf(resolved: KundmachungVerdict, stage: LandStage): ListVerdict | null {
  if (resolved === null) return null
  if (resolved === 'widerlegt') return { kind: 'widerlegt' }
  return {
    kind: 'entschieden',
    stage: {
      detail: resolved.record.nr,
      date: resolved.record.datum ?? stage.date,
      url: resolved.record.url ?? stage.url,
      certainBy: resolved.certainBy,
      ...(resolved.searched ? { searched: resolved.searched } : {}),
    },
  }
}

/**
 * A draft with the decision laid on: refuted, the find goes and the draft
 * says which one the search had; decided, the stage names the decided
 * Landesgesetzblatt. The one rule for the page (`readLandDraft`) and the
 * lists.
 */
export function withVerdict(d: LandConsultation, v: ListVerdict | null | undefined): LandConsultation {
  const s = d.stage
  if (!v || !s || s === 'unknown' || !s.detail) return d
  if (v.kind === 'widerlegt') return { ...d, stage: undefined, lgblSearch: 'widerlegt', lgblRefuted: s.detail }
  return { ...d, stage: { ...s, ...v.stage } }
}

/** Whether the page decides this draft's find by text — the drafts the map holds. */
export function decidedByText(land: LandCode, d: LandConsultation): boolean {
  const s = d.stage
  return !d.active && !!s && s !== 'unknown' && s.via === 'suche' && !!s.detail && (RESOLVED[land]?.includes(d.kind) ?? false)
}

/**
 * One decision at a time: each reads PDFs, which pdf.js parses on the event
 * loop, and a Regierungsvorlage may weigh up to 30 MB. Measured under the
 * prewarm's sequence with the production heap (384 MB, 23.10.2026): the
 * build lifted the heap's peak from 212 to 315 MB; one at a time keeps two
 * large Vorlagen from being parsed at once, at the price of a slower build
 * nobody waits for.
 *
 * And one at a time ACROSS the builds (26.10.2026). Every period's list
 * starts the map of its own window — nine periods have one (`gpWindow`),
 * and Salzburg's register reaches back to 2004 — and each Land decided by
 * text builds its own, so a reader stepping through the period chooser set
 * as many builds deciding side by side, each parsing its Vorlagen:
 * `CONCURRENCY` held every build to one decision, and nothing held the
 * builds to one another. The slot below is the process's: builds take turns
 * decision by decision, so a short one is not stuck behind a long one. A
 * draft's own page decides without it — that is the read a reader waits for.
 */
const CONCURRENCY = 1
const DECIDING = createSlots(1)
const INCOMPLETE_MAP_TTL_MS = 10 * 60 * 1000
/** How long a list waits for the map before it answers with the title search. */
const VERDICT_BUDGET_MS = 2_000

/** One Land's decisions in one window. */
interface LandVerdicts extends Gathered<Record<string, ListVerdict>> {
  /** The decisions as one string: the same where a rebuild decided the same. */
  version: string
}

const mapKeyOf = (land: LandCode, windowKey: string) => `${land}-${windowKey}`

/**
 * What the last build of each map decided, and how many have ended. In the
 * process, like the caches it speaks about (`DERIVED_CACHE`); two Länder
 * and the periods' windows, so a few dozen entries at most.
 */
const built = new Map<string, { version: string; builds: number }>()
const buildsOf = (key: string) => built.get(key)?.builds ?? 0

/**
 * The decisions for one Land's drafts in one window. Keyed by Land and
 * window, not by the drafts handed in: a draft new since the build waits
 * for the next one (six hours) and shows the title search meanwhile. So a
 * map built while drafts of the Land were missing (`whole` false) counts as
 * incomplete: they would wait as long.
 */
const landVerdictMap = defineCachedFunction(
  async (land: LandCode, windowKey: string, drafts: readonly LandConsultation[], whole: boolean): Promise<LandVerdicts> => {
    const reads = await mapWithConcurrency(drafts, CONCURRENCY, async (d) => {
      const stage = d.stage as LandStage
      const release = await DECIDING.acquire()
      const resolved = await resolveKundmachung(land, d).catch(() => null).finally(release)
      if (!resolved) return { id: d.id, verdict: null, complete: false }
      // As the page applies it: a refutation needs every read anyway, and a
      // decision whose side reads failed (the committee's report) stands.
      return { id: d.id, verdict: listVerdictOf(resolved.value, stage), complete: resolved.complete }
    })
    const value: Record<string, ListVerdict> = {}
    for (const r of reads) if (r.verdict) value[r.id] = r.verdict
    const version = createHash('sha256').update(JSON.stringify(value)).digest('hex')
    const key = mapKeyOf(land, windowKey)
    built.set(key, { version, builds: buildsOf(key) + 1 })
    return { value, version, complete: whole && reads.every((r) => r.complete) }
  },
  {
    name: 'land-verdicts',
    base: DERIVED_CACHE,
    getKey: mapKeyOf,
    // Bounded since 12.11.2026: a complete map up to a day old, one with a
    // gap only for its ten minutes — Nitro's plain SWR served both at any age.
    ...staleWithin(DAY_SCALE_TTL_S, DAY_STALE_S, keepIncompleteFor(INCOMPLETE_MAP_TTL_MS)),
  },
)

/**
 * The decisions a list laid on its drafts, by map: its version, or null
 * where the map was not there in time, and how many builds of it had ended
 * when the list asked.
 */
export type VerdictsRead = Record<string, { version: string | null; builds: number }>

/**
 * Whether drafts read with these decisions still say what a list would say
 * now: laid on, until a build ends with others (one lost to a failed read
 * among them); missed, until a build ends.
 */
function verdictsStand(read: VerdictsRead): boolean {
  return Object.entries(read).every(([key, { version, builds }]) =>
    (version === null ? builds === buildsOf(key) : version === built.get(key)?.version))
}

/** The entry `keepIncompleteFor` reads, with the decisions beside its value. */
type KeptEntry = Parameters<ReturnType<typeof keepIncompleteFor>>[0] & { value?: { verdicts?: VerdictsRead } }

/**
 * `validate` for a cached answer built from the lists' drafts: refused once
 * the decisions it rests on are others, else as `inner` says. A refusal and
 * not an expiry, which Nitro would serve once more (`rebuildMark`).
 */
export function onCurrentVerdicts(inner: (entry: KeptEntry) => boolean): (entry: KeptEntry) => boolean {
  return (entry) => verdictsStand(entry.value?.verdicts ?? {}) && inner(entry)
}

/**
 * The lists' drafts with the page's decisions laid on, where the map is
 * there in time, and which decisions those were. Never waits longer than
 * the budget, never fails the list.
 * `notWhole` are the Länder whose drafts are not all in `items`
 * (`landsNotWhole`).
 */
export async function withListVerdicts(items: readonly LandConsultation[], windowKey: string, notWhole: readonly LandCode[]): Promise<{ items: LandConsultation[]; verdicts: VerdictsRead }> {
  const byLand = new Map<LandCode, LandConsultation[]>()
  for (const d of items) {
    if (!decidedByText(d.land, d)) continue
    byLand.set(d.land, [...(byLand.get(d.land) ?? []), d])
  }
  const maps = new Map<LandCode, LandVerdicts | null>()
  const verdicts: VerdictsRead = {}
  await Promise.all([...byLand].map(async ([land, drafts]) => {
    const key = mapKeyOf(land, windowKey)
    // Counted before the wait: a build that ends while this answer is still being put together is one it does not have.
    const builds = buildsOf(key)
    const map = await withinBudget(landVerdictMap(land, windowKey, drafts, !notWhole.includes(land)), VERDICT_BUDGET_MS)
    maps.set(land, map)
    verdicts[key] = { version: map?.version ?? null, builds }
  }))
  return { items: items.map((d) => withVerdict(d, maps.get(d.land)?.value[d.id])), verdicts }
}
