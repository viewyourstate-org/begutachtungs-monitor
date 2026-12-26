/**
 * What became of an Initiativantrag's text after it was moved (18.12.2026,
 * maintainer's decision; `docs/decisions/lists.md`, „Gesetzestext seit der Einbringung").
 *
 * THE FACT. The Antrag's text as moved („Gesetzestext (Arbeitsdokument
 * ParlDion)") against the latest text of it Parliament or RIS holds — the
 * Kundmachung, else the Plenarfassung, else the Ausschussfassung — counted
 * by `summarizeDiff`, as the comparison on the Antrag's page counts it. And
 * per step where the new units came from: the committee (Antragsfassung →
 * Ausschussfassung) and the Nationalrat (Ausschussfassung → Plenarfassung,
 * or Antragsfassung → Plenarfassung where the committee published no
 * changed text). Every count comes out of `getRootLawDiff`
 * (`server/utils/diff/lawDiffService.ts`), the function the page's
 * comparison returns; this module only decides, from its answers, what the
 * row may say.
 *
 * WHERE IT LIVES. A file per period, read by the server alone, written by `pnpm
 * corpus:antrag-fuellung -- --gp <GP> --write` into
 * `shared/data/antrag-nach-einbringung.json` and committed (maintainer,
 * 18.12.2026): a cold period is some 500 requests to Parliament and RIS,
 * too many for a request, and a closed period's numbers never move. An
 * Antrag decided or promulgated after the file's day has no entry; since
 * 22.12.2026 `/api/antraege` counts it live with the script's own code
 * (`server/utils/parliament/antragAfterMovingLive.ts`), and where that
 * count did not come in time the list says so (`afterMovingGapNotes`).
 *
 * WHAT IT CANNOT TELL. A count of new units says nothing about whether an
 * insertion is a new rule or a technical one
 * (`docs/research/abaenderungsantraege-ohne-begutachtung.md`, 5.8); the row
 * gives the numbers and the comparison on the page the text. No count
 * separates the two either. Read by hand on 18.12.2026, GP XXVIII: of 18
 * Anträge with five or more new units about 15 are mostly new rules; of five
 * with one or two, three insert a rule; the 188 of 14/A are one pay rise.
 */
import type { AntragKind } from '../types'
import { isNovelleUnits } from './changeShare'

/** The stations after the Antrag, in their order. */
export type AfterMovingStation = 'ausschuss' | 'plenum' | 'bgbl'

/** One step's comparison as the script hands it over: compared, or why not. */
export type AfterMovingOutcome =
  | {
    kind: 'compared'
    stats: { total: number; unchanged: number; changed: number; editorial: number; inserted: number; removed: number }
    /** Units of the laws only the left side carries (`lawsOnlyInFrom`), and how many laws. */
    lawsOnlyInFrom: { laws: number; units: number }
    /** Laws only the right side carries (`lawsOnlyInTo`): named, not compared. */
    lawsOnlyInTo: number
    /** The ids of the compared units, for the noun (`isNovelleUnits`). */
    unitIds: readonly string[]
  }
  /** The station does not exist: no changed text published, not promulgated. */
  | { kind: 'absent'; reason: string }
  /** The station exists and its text is no comparable document (PDF only). */
  | { kind: 'pdf'; reason: string }
  /** Both texts read, the comparison refused them. */
  | { kind: 'unreadable'; reason: string }
  /** The call threw: a source did not answer. Never written to the file. */
  | { kind: 'error'; reason: string }

/** The fact for one Antrag, as the file keeps it. */
export type AfterMoving =
  | {
    kind: 'compared'
    /** The station the text as moved was compared with: the latest one compared. */
    to: AfterMovingStation
    /** Units as moved: every unit of the left side, the laws only it carries included. */
    unitsMoved: number
    /** Units of the later text the comparison holds. */
    unitsNow: number
    /** „neu", „geändert" without the editorial ones, „redaktionell", „entfallen" — the pills' counts. */
    inserted: number
    changed: number
    editorial: number
    removed: number
    /** Laws of the Antrag the later text no longer carries. */
    lawsDropped: number
    /** Laws only the later text carries: named on the page, not compared. */
    lawsAdded: number
    /** New units per step: the committee's and the Nationalrat's. */
    insertedBy: { ausschuss: number; plenum: number }
    /** What the comparison calls a unit: a Novelle's „Änderungsanweisungen", else „Paragraphen". */
    unit: 'anweisung' | 'paragraph'
  }
  /** No later text exists yet: Parliament published no changed text and there is no Kundmachung. */
  | { kind: 'noLaterText' }
  /** The comparison could not be made; `reason` is the service's own sentence, with its lead word. */
  | { kind: 'gap'; reason: string }

/**
 * The periods the file holds. Kept here rather than read off the file, which
 * only the server reads (`server/utils/parliament/antragAfterMovingFile.ts`):
 * imported by a page, its 130 KB went to every reader's browser for the one
 * sentence that names the periods. `tests/antragAfterMoving.test.ts` holds
 * the two equal, and the script warns when it writes a period not listed.
 */
export const AFTER_MOVING_PERIODS: readonly string[] = ['XXVI', 'XXVII', 'XXVIII']

/** One kind's run of a period: its day and the facts by the motion's number. */
export interface AfterMovingRun {
  measured: string
  entries: Readonly<Record<string, AfterMoving>>
}

/**
 * The file: per period one run per kind of motion (22.12.2026), the
 * Initiativanträge by their number („497" for 497/A), the committee's
 * motions by their d.B. number (`--ausschuss`), each with the day of its
 * own run: counting one kind again only to date both alike would be a
 * thousand requests to Parliament for figures days old. A kind not counted
 * for a period is absent.
 */
export type AfterMovingPeriod = Partial<Record<AntragKind, AfterMovingRun>>

/**
 * The day the period's count runs through for every row it holds: the
 * earliest of its runs' days, so a credit line or a gap sentence never
 * dates a count later than one of its rows was taken.
 */
export function afterMovingMeasuredOf(period: AfterMovingPeriod | undefined): string | null {
  const days = Object.values(period ?? {}).map((run) => run.measured).sort()
  return days[0] ?? null
}

/**
 * The fact from the steps' comparisons (`at`: the text as moved against
 * each later station; `committeeToPlenary`: Ausschussfassung →
 * Plenarfassung, where both exist). Null where a source failed: nothing is
 * written then, and the next run asks again.
 *
 * The latest station compared carries the counts; a later one that exists
 * and could not be compared turns the whole answer into its gap, since the
 * counts would then stop short of the text in force. Where no later
 * station exists at all, the text as moved is the latest text there is.
 */
export function afterMovingOf(
  at: Readonly<Record<AfterMovingStation, AfterMovingOutcome>>,
  committeeToPlenary: AfterMovingOutcome | null,
): AfterMoving | null {
  const stations: AfterMovingStation[] = ['bgbl', 'plenum', 'ausschuss']
  if (stations.some((s) => at[s].kind === 'error') || committeeToPlenary?.kind === 'error') return null
  // `absent` is the LATER station missing; the Antrag's own text missing
  // beside a later one comes as `unreadable` with the service's sentence.
  if (stations.every((s) => at[s].kind === 'absent')) return { kind: 'noLaterText' }
  const latest = stations.find((s) => at[s].kind !== 'absent')!
  const o = at[latest]
  if (o.kind !== 'compared') return { kind: 'gap', reason: o.reason }
  const s = o.stats
  const committee = at.ausschuss.kind === 'compared' ? at.ausschuss.stats.inserted : 0
  let plenum = 0
  if (at.plenum.kind === 'compared') {
    if (at.ausschuss.kind === 'absent') plenum = at.plenum.stats.inserted
    else if (committeeToPlenary?.kind === 'compared') plenum = committeeToPlenary.stats.inserted
  }
  return {
    kind: 'compared',
    to: latest,
    unitsMoved: s.total - s.inserted + o.lawsOnlyInFrom.units,
    unitsNow: s.total - s.removed,
    inserted: s.inserted,
    changed: s.changed - s.editorial,
    editorial: s.editorial,
    removed: s.removed,
    lawsDropped: o.lawsOnlyInFrom.laws,
    lawsAdded: o.lawsOnlyInTo,
    insertedBy: { ausschuss: committee, plenum },
    unit: isNovelleUnits(o.unitIds.map((id) => ({ id }))) ? 'anweisung' : 'paragraph',
  }
}

/** The values of the list's select „Gesetzestext seit der Einbringung" (`?nachher=`). */
export type AfterMovingFilter = '' | 'neu' | 'geaendert' | 'unveraendert'

/**
 * Which value an Antrag's fact answers, or null where it answers none:
 * no later text yet, a gap, no entry. „neu" where a unit was inserted;
 * „geaendert" where none was and the text changed otherwise (a word, an
 * editorial change, a unit or a law dropped); „unveraendert" where the
 * later text carries every unit as moved, word for word, and nothing more.
 */
export function afterMovingClassOf(f: AfterMoving | null | undefined): Exclude<AfterMovingFilter, ''> | null {
  if (!f || f.kind !== 'compared') return null
  if (f.inserted > 0) return 'neu'
  if (f.changed + f.editorial + f.removed + f.lawsDropped + f.lawsAdded > 0) return 'geaendert'
  return 'unveraendert'
}
