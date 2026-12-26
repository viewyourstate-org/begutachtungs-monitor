/**
 * What became of Burgenland's closed drafts, from the Land's own line under
 * each (`BgldOutcome`) and RIS's index of its Landesgesetzblatt (26.12.2026).
 *
 * PURE MODULE: the archive's entries and the index come in; the reader in
 * `sources.ts` fetches and caches.
 *
 * THE LAND'S LINE STANDS, BUT NOT BLINDLY. Over the 714 drafts whose named
 * Landesgesetzblatt RIS holds, eight lines name another draft's
 * (`pnpm harness:bgld-archive`): five the number beside the right one, with
 * the right day („LGBl. Nr. 110/2024", the Landesbetreuungsgesetz, for the
 * Wohnbauförderungsgesetz's 100/2024), three an earlier or later one of the
 * same matter. So each line is held against its rivals by how the titles
 * fit (`betterThanNamed`); a tie is the Land's. Where line and search
 * disagree (14 drafts) the texts were the judge (`containedIn`): the rule
 * decides each as they do, and the one they leave open, two
 * Tourismusverordnungen of one day, stays the Land's.
 *
 * What a line replaced becomes is the monitor's finding (`via: 'suche'`),
 * and the page says which number the Land names (`LandStage.named`).
 */
import type { LandEnacted, LandLandtag, LandLawRoute, LandProcedureStep, LandStage } from '#shared/types'
import type { BgldEntry, BgldOutcome } from './burgenland'
import { landDate } from './draftKind'
import { isLawEntry, risLawRecord, routeOf } from './landLaws'
import { lawDecidedAt, lgblWords, matchLgbl, MONTHS, type LgblEntry } from './lgblSearch'

/** What the reader lays onto a closed draft that carries the line. */
export interface BgldStand {
  stage: LandStage
  /** Absent where the line was replaced: then nothing but the search's find is known. */
  enacted?: LandEnacted
  procedure: LandProcedureStep[] | null
  landtag: LandLandtag | null
}

const DAY_IN_TITLE_RE = new RegExp(`\\bvom\\s+(\\d{1,2})\\.\\s*(${MONTHS})\\s+(\\d{4})`, 'iu')

/** The day a Landesgesetzblatt was decided on: a law's Beschluss, else the day its title opens with („Verordnung … vom 6. Mai 2025, mit der …"). */
export function bgldDecidedAt(e: LgblEntry): string | null {
  const law = lawDecidedAt(e)
  if (law) return law
  const m = DAY_IN_TITLE_RE.exec(e.titel.split(/,|\smit (?:der|dem|welcher)\s/u)[0]!)
  return m ? landDate(`${m[1]}. ${m[2]} ${m[3]}`) : null
}

const amends = (title: string) => /\bgeändert\b|\bNovelle\b|\bÄnderung\b/.test(title)
/** The years a title names, without the day it was decided on. */
const yearsOf = (title: string) => new Set(title.replace(new RegExp(DAY_IN_TITLE_RE, 'giu'), ' ').match(/\b(?:19|20)\d\d\b/g) ?? [])

/** Whether a Landesgesetzblatt is about the draft's matter: at least half of the draft's distinctive words stand in its title. */
function sameMatter(draftTitle: string, lgblTitle: string): boolean {
  const words = lgblWords(draftTitle)
  const other = lgblWords(lgblTitle)
  return words.size > 0 && [...words].filter((w) => other.has(w)).length / words.size >= 0.5
}

/**
 * How a Landesgesetzblatt's title fits a draft's, in three questions, the
 * weightiest first: is it about the draft's matter; is it an amendment
 * where the draft is one, and a new law where the draft is that; does it
 * name the draft's year („für das Jahr 2024"). A draft that names no year
 * fits any.
 */
function titleFit(draftTitle: string, lgblTitle: string): number {
  const years = yearsOf(draftTitle)
  const named = yearsOf(lgblTitle)
  return (sameMatter(draftTitle, lgblTitle) ? 4 : 0) +
    (amends(draftTitle) === amends(lgblTitle) ? 2 : 0) +
    (!years.size || [...years].some((y) => named.has(y)) ? 1 : 0)
}

/**
 * The Landesgesetzblatt whose title fits better than the one the Land
 * names; null where none does, and the Land's line stands. The rivals: the
 * title search's find and, where the one named is about another matter,
 * those decided on the day the Land names. That day alone, without the
 * other matter, replaced two right lines by a neighbour of the same day.
 */
function betterThanNamed(title: string, named: LgblEntry, hit: LgblEntry | null, sameDay: readonly LgblEntry[]): LgblEntry | null {
  let best: LgblEntry | null = null
  let fit = titleFit(title, named.titel)
  for (const rival of [...(hit ? [hit] : []), ...(sameMatter(title, named.titel) ? [] : sameDay)]) {
    const f = titleFit(title, rival.titel)
    if (f > fit && sameMatter(title, rival.titel)) {
      best = rival
      fit = f
    }
  }
  return best
}

/** The stage of a draft whose Landesgesetzblatt is known: RIS's day and address where RIS holds it, else the Land's own file. */
function stageOf(nr: string, ris: LgblEntry | null, url: string | null): LandStage {
  return { station: 'bgbl', label: 'Kundgemacht', detail: nr, date: ris?.datum ?? null, url: ris?.url ?? url }
}

/**
 * The day of the Beschluss. RIS's for a law: seven of the 306 lines misstate
 * it. A Verordnung's stands in its title only, which can be wrong too
 * (LGBl. Nr. 10/2024 is dated a year early): where title and line differ,
 * three of 408, the later one that is not after the Kundmachung.
 */
function decidedAtOf(outcome: BgldOutcome, ris: LgblEntry | null): string {
  const inRis = ris && bgldDecidedAt(ris)
  if (!ris || !inRis) return outcome.decidedAt
  if (isLawEntry(ris) || outcome.decidedAt > ris.datum) return inRis
  return inRis > outcome.decidedAt ? inRis : outcome.decidedAt
}

/** What RIS and the line say about how the draft was enacted. */
function enactedOf(outcome: BgldOutcome, ris: LgblEntry | null): Omit<BgldStand, 'stage'> {
  const decidedAt = decidedAtOf(outcome, ris)
  const from = ris ? 'ris' as const : 'land' as const
  if (outcome.organ !== 'landtag') return { enacted: { from, by: outcome.organ, decidedAt, route: null }, procedure: null, landtag: null }
  const route: LandLawRoute | null = ris?.meta ? routeOf('bgld', ris.meta) : null
  const record = risLawRecord({ route, decidedAt, nr: outcome.nr, date: ris?.datum ?? null, url: ris?.url ?? outcome.url }, ris?.meta ?? null)
  return { enacted: { from, by: 'landtag', decidedAt, route }, ...record }
}

/**
 * Per closed draft that carries the line, its stand. `index` null: RIS could
 * not be read; then a draft whose Landesgesetzblatt RIS should hold is
 * absent here, and the reader says it could not be read. A line in a form
 * not read is absent the same way (`unread`).
 */
export function bgldStands(entries: readonly BgldEntry[], index: readonly LgblEntry[], today: string): Record<string, BgldStand> {
  const byNr = new Map(index.map((e) => [e.nr, e]))
  const byDay = new Map<string, LgblEntry[]>()
  for (const e of index) {
    const day = bgldDecidedAt(e)
    if (day) byDay.set(day, [...(byDay.get(day) ?? []), e])
  }
  const found = matchLgbl(entries.map((e) => e.draft), index, today)
  const stands: Record<string, BgldStand> = {}
  for (const { draft, outcome } of entries) {
    if (!outcome || outcome === 'unread') continue
    const ris = byNr.get(outcome.nr) ?? null
    const search = found.get(draft.id)
    const hit = search?.state === 'gefunden' && search.stage.detail ? byNr.get(search.stage.detail) ?? null : null
    const law = draft.kind === 'gesetz'
    const sameDay = (byDay.get(outcome.decidedAt) ?? []).filter((e) => isLawEntry(e) === law)
    const better = ris ? betterThanNamed(draft.title, ris, hit, sameDay) : null
    stands[draft.id] = better
      ? { stage: { ...stageOf(better.nr, better, null), via: 'suche', named: outcome.nr }, procedure: null, landtag: null }
      : { stage: stageOf(outcome.nr, ris, outcome.url), ...enactedOf(outcome, ris) }
  }
  return stands
}
