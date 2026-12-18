/**
 * What became of the period's Ministerialentwürfe, on one day (17.12.2026):
 * `/zahlen`'s section „Was aus den Entwürfen wurde". Each draft stands once,
 * at the furthest station its chain reached, the Begutachtung split by
 * whether its Frist still runs and, once over, whether another draft's
 * Regierungsvorlage names it. What it counts and why it has a record of
 * its own: `docs/decisions/framing.md`, „What became of the drafts".
 *
 * THE FIGURES ARE NEVER TYPED HERE. They come from the dated record
 * `shared/data/bedingungen-stationen.json`, written by
 * `scripts/corpus/bedingungenStationen.ts` from the site's own list of
 * drafts (`/api/drafts`), which classifies through `stationenRecordOf`
 * below. The record is not `bedingungen.json`: that one is the count of
 * 28.11.2026 the ministries were sent, and stays as it was sent.
 *
 * A PLAIN FACT, NO YARDSTICK, NO EFFECT. Where a draft stands says nothing
 * about what its Stellungnahmen achieved; no class is a verdict, and the
 * classes are in the order of the procedure, never by size.
 *
 * Pure module: the script and vitest run the same classification.
 */
import type { DraftChain, DraftStation, DraftSummary, DraftsResponse } from '../types'
import RECORD from '../data/bedingungen-stationen.json'
import { meterRows, periodDe, type MeterRow } from './bedingungen'
import { DRAFT_STATION_ORDER } from './draftStations'
import { formatDateDe, formatNumberDe, spanInDays } from './format'
import { gapDe } from './gaps'
import { RV_LATENCY_CONTEXT_DAYS } from './rvLatency'

/**
 * The classes in the order of the procedure: the stations of
 * `DRAFT_STATION_ORDER`, the Begutachtung split in three — its Frist still
 * running (`running`), over without a Regierungsvorlage found
 * (`noVorlage`), or over and named in another draft's Vorlage (`named`,
 * `DraftChain.namedInRvCitation`; maintainer, 17.12.2026: a class of its
 * own, between „bisher keine" and a Vorlage, as on the draft's page).
 */
export type StationClass = 'running' | 'noVorlage' | 'named' | Exclude<DraftStation, 'begutachtung'>

export const STATION_CLASSES: readonly StationClass[] = DRAFT_STATION_ORDER.flatMap((s): StationClass[] =>
  s === 'begutachtung' ? ['running', 'noVorlage', 'named'] : [s],
)

export interface BedingungenStationenRecord {
  gp: string
  /** The day the list was read. */
  countedOn: string
  /** Every Ministerialentwurf of the period the list held, each once. */
  drafts: number
  classes: Record<StationClass, number>
  /** The `named` class: the drafts another draft's Regierungsvorlage names (`DraftChain.namedInRvCitation`), by citation. */
  namedInRv: string[]
  /**
   * Of `noVorlage`: the drafts whose Frist ended at most `recentDays` before
   * `countedOn`, by citation — the window in which a Vorlage usually still
   * comes (`RV_LATENCY_CONTEXT_DAYS`). Context, never a yardstick.
   */
  noVorlageRecent: string[]
  /** That window in days, as it stood on the day of the count. */
  recentDays: number
  /** Of `bgbl`: the drafts whose text became law through an Antrag (`DraftChain.motionCitation`), by citation. */
  viaAntrag: string[]
}

export const BEDINGUNGEN_STATIONEN: BedingungenStationenRecord = RECORD as BedingungenStationenRecord

/* ------------------------------------------------------------------ */
/* The classification                                                  */
/* ------------------------------------------------------------------ */

type CountedDraft = Pick<DraftSummary, 'gp' | 'citation' | 'active' | 'deadline'> & { chain?: DraftChain | null }

/**
 * A draft's class: its chain's station; at the Begutachtung, whether its
 * Frist still runs, and once over, whether another draft's Vorlage names
 * it. Without a chain there is no class: a list answered without the
 * station map carries none, and such a draft must never count as „Bisher
 * keine Regierungsvorlage" (`stationenRecordOf` refuses it).
 */
export function stationClassOf(item: CountedDraft): StationClass {
  const chain = item.chain
  if (!chain) throw new Error(`${item.citation}: kein Stand des Verfahrens (chain fehlt)`)
  if (chain.station !== 'begutachtung') return chain.station
  if (item.active) return 'running'
  return chain.namedInRvCitation ? 'named' : 'noVorlage'
}

/**
 * The list's answer as far as the count reads it (`DraftsResponse`). An
 * older answer lacks `routesCheckedThrough` (read as null, as the type
 * says) and `namedInRvAvailable` (read as not read: the script accepts such
 * a saved answer only with `--named-index-checked`).
 */
export type StationenSource = Pick<DraftsResponse, 'gp' | 'chainCoverage' | 'stationsAvailable' | 'routesCheckedThrough' | 'namedInRvAvailable'> & {
  items: readonly CountedDraft[]
}

/**
 * The record of one list answer, or an error naming why it cannot be one.
 * It stops when the answer cannot carry the classes:
 *
 * - the period's links to the Vorlagen are not readable (`chainCoverage`
 *   not `linked`), or the station map was not (`stationsAvailable` not
 *   true: the rows then carry no chain, and „Bisher keine" would be
 *   everything);
 * - the match of the Antrag routes did not finish (`routesCheckedThrough`
 *   names a day): a draft whose text went through an Antrag after that day
 *   would stand at „Bisher keine";
 * - the „genannt" index was not read (`namedInRvAvailable` not true): its
 *   drafts would stand at „Bisher keine";
 * - a row is of another period, or has no chain;
 * - a row at `parlament` has no Beschluss (`decidedAt`): the class says
 *   „Im Nationalrat beschlossen", and a Vorlage sent back to committee
 *   stands there without one;
 * - a row at `bgbl` is a treaty's (`treaty`): the site calls its
 *   Kundmachung „Kundgemacht", never „Gesetz geworden";
 * - a draft at „Bisher keine" has no Fristende to place it in the window.
 *
 * Nothing is guessed: a draft without a chain is not „at the Begutachtung".
 */
export function stationenRecordOf(source: StationenSource, countedOn: string): BedingungenStationenRecord {
  if (source.chainCoverage !== 'linked') {
    throw new Error(`Die Verknüpfung der Entwürfe mit den Vorlagen ist nicht lesbar (chainCoverage: ${source.chainCoverage}).`)
  }
  if (source.stationsAvailable !== true) {
    throw new Error(`Die Stationskarte war nicht lesbar (stationsAvailable: ${String(source.stationsAvailable)}).`)
  }
  if (source.routesCheckedThrough) {
    throw new Error(`Die Suche nach Anträgen, die den Text eines Entwurfs tragen, reicht nur bis ${formatDateDe(source.routesCheckedThrough)} (routesCheckedThrough: ${source.routesCheckedThrough}).`)
  }
  if (source.namedInRvAvailable !== true) {
    throw new Error(`Der Index der in einer anderen Vorlage genannten Entwürfe war nicht gelesen (namedInRvAvailable: ${String(source.namedInRvAvailable)}).`)
  }
  const foreign = source.items.filter((i) => i.gp !== source.gp)
  if (foreign.length) throw new Error(`Entwürfe einer anderen Periode: ${foreign.map((i) => `${i.gp}/${i.citation}`).join(', ')}`)
  const chainless = source.items.filter((i) => !i.chain)
  if (chainless.length) {
    throw new Error(`${chainless.length} Entwürfe ohne Stand des Verfahrens (die Stationskarte fehlte?): ${chainless.map((i) => i.citation).join(', ')}`)
  }
  const undecided = source.items.filter((i) => i.chain?.station === 'parlament' && !i.chain.decidedAt)
  if (undecided.length) {
    throw new Error(`Im Parlament ohne Beschluss des Nationalrates (decidedAt fehlt): ${undecided.map((i) => i.citation).join(', ')}`)
  }
  const treaties = source.items.filter((i) => i.chain?.station === 'bgbl' && i.chain.treaty)
  if (treaties.length) {
    throw new Error(`Kundgemacht als Staatsvertrag, nicht als Gesetz (treaty): ${treaties.map((i) => i.citation).join(', ')}`)
  }

  const classes = Object.fromEntries(STATION_CLASSES.map((c) => [c, 0])) as Record<StationClass, number>
  const namedInRv: string[] = []
  const noVorlageRecent: string[] = []
  const viaAntrag: string[] = []
  for (const item of source.items) {
    const c = stationClassOf(item)
    classes[c]++
    if (c === 'named') namedInRv.push(item.citation)
    if (c === 'noVorlage') {
      const since = spanInDays(item.deadline, countedOn)
      if (since === null) throw new Error(`${item.citation}: Begutachtung vorbei, aber kein lesbares Fristende.`)
      if (since >= 0 && since <= RV_LATENCY_CONTEXT_DAYS) noVorlageRecent.push(item.citation)
    }
    if (c === 'bgbl' && item.chain?.motionCitation) viaAntrag.push(item.citation)
  }
  const byNumber = (a: string, b: string) => a.localeCompare(b, 'de', { numeric: true })
  return assertStationenRecord({
    gp: source.gp,
    countedOn,
    drafts: source.items.length,
    classes,
    namedInRv: namedInRv.sort(byNumber),
    noVorlageRecent: noVorlageRecent.sort(byNumber),
    recentDays: RV_LATENCY_CONTEXT_DAYS,
    viaAntrag: viaAntrag.sort(byNumber),
  })
}

/**
 * A record whose figures cannot stand together throws, so no hand edit
 * passes silently: classes adding up to MORE than `drafts` (a rest below
 * the whole is said as a gap instead, `stationenRestGapDe`), and a part
 * named apart that its class cannot hold. Run by the script on what it
 * writes, and by the page's readers on what they lay out.
 */
export function assertStationenRecord(r: BedingungenStationenRecord): BedingungenStationenRecord {
  const sum = STATION_CLASSES.reduce((n, c) => n + (r.classes[c] ?? 0), 0)
  if (sum > r.drafts) throw new Error(`Die Klassen zählen ${sum} Entwürfe, der Datensatz hält ${r.drafts}.`)
  if (r.namedInRv.length !== (r.classes.named ?? 0)) throw new Error(`„genannt“ zählt ${r.classes.named ?? 0}, nennt aber ${r.namedInRv.length} Entwürfe.`)
  if (r.noVorlageRecent.length > (r.classes.noVorlage ?? 0)) throw new Error(`Mehr Entwürfe mit jüngerem Fristende (${r.noVorlageRecent.length}) als „Bisher keine“ (${r.classes.noVorlage ?? 0}).`)
  if (r.viaAntrag.length > (r.classes.bgbl ?? 0)) throw new Error(`Mehr Entwürfe über einen Antrag (${r.viaAntrag.length}) als „Gesetz geworden“ (${r.classes.bgbl ?? 0}).`)
  return r
}

/* ------------------------------------------------------------------ */
/* Words                                                               */
/* ------------------------------------------------------------------ */

/** The section's anchor on `/zahlen`. */
export const STATIONEN_ANCHOR = 'entwuerfe'

export const STATIONEN_HEADING_DE = 'Was aus den Entwürfen wurde'

/**
 * Each class by the step it names. „Bisher keine Regierungsvorlage",
 * „Regierungsvorlage liegt vor" and „Im Nationalrat beschlossen" are a
 * draft's row word for word (`app/utils/entryView.ts`); „Gesetz geworden"
 * is the headline of a draft's page (`procedureStatusDe`), where the row
 * says „Kundgemacht" beside the Fundstelle. „genannt" is the row's „In 298
 * d.B. genannt" (`namedInRvShortDe`) without its citation, which a class
 * of several drafts has no single one of. „Begutachtung läuft" is the
 * class's own: the row says what a reader can do there, „Stellungnahme
 * möglich".
 */
export const STATION_CLASS_DE: Record<StationClass, string> = {
  running: 'Begutachtung läuft',
  noVorlage: 'Bisher keine Regierungsvorlage',
  named: 'In der Regierungsvorlage eines anderen Entwurfs genannt',
  rv: 'Regierungsvorlage liegt vor',
  parlament: 'Im Nationalrat beschlossen',
  bgbl: 'Gesetz geworden',
}

/** „Wo die 172 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode am 17.12.2026 standen. …": the section's lead. */
export function stationenIntroDe(r: BedingungenStationenRecord = BEDINGUNGEN_STATIONEN): string {
  return `Wo die ${formatNumberDe(r.drafts)} Ministerialentwürfe der ${periodDe(r)} am ${formatDateDe(r.countedOn)} standen. Jeder Entwurf steht einmal, bei dem Schritt, den er zuletzt erreicht hat.`
}

/**
 * The window of `noVorlageRecent` in months, rounded as the draft's page
 * rounds the same window („9 von 10 Vorlagen binnen 6 Monaten",
 * `rvWaitScale`; the definition of „genannt", `terms.ts`).
 */
function recentMonths(r: BedingungenStationenRecord): number {
  return Math.round(r.recentDays / 30.44)
}

/**
 * The quiet line under a class: the part of it the record names apart;
 * none at 0. Under „Bisher keine" the drafts whose Frist ended inside the
 * window a Vorlage usually still comes in (maintainer, 17.12.2026):
 * context, no mark, no yardstick.
 */
export function stationClassNoteDe(c: StationClass, r: BedingungenStationenRecord = BEDINGUNGEN_STATIONEN): string | undefined {
  if (c === 'noVorlage' && r.noVorlageRecent.length) {
    return `davon ${formatNumberDe(r.noVorlageRecent.length)} mit Fristende in den letzten ${recentMonths(r)} Monaten`
  }
  if (c === 'bgbl' && r.viaAntrag.length) {
    return `davon ${formatNumberDe(r.viaAntrag.length)} über einen Antrag`
  }
  return undefined
}

/** The classes as rows of one whole, shares by largest remainder (`meterRows`), in the order of the procedure. */
export function stationMeters(r: BedingungenStationenRecord = BEDINGUNGEN_STATIONEN): MeterRow[] {
  assertStationenRecord(r)
  return meterRows(
    STATION_CLASSES.map((key) => {
      const note = stationClassNoteDe(key, r)
      return { key, label: STATION_CLASS_DE[key], part: r.classes[key] ?? 0, ...(note ? { note } : {}) }
    }),
    r.drafts,
  )
}

/**
 * The drafts no class holds, as a gap sentence; null when the classes add
 * up to the whole, as the script ensures. A guard, so a record edited by
 * hand cannot leave a rest the bar silently leaves out; classes adding up
 * to more than the whole throw (`assertStationenRecord`).
 */
export function stationenRestGapDe(r: BedingungenStationenRecord = BEDINGUNGEN_STATIONEN): string | null {
  assertStationenRecord(r)
  const rest = r.drafts - STATION_CLASSES.reduce((n, c) => n + (r.classes[c] ?? 0), 0)
  if (rest === 0) return null
  return gapDe('unreadable', `Bei ${formatNumberDe(rest)} ${rest === 1 ? 'Entwurf ist' : 'Entwürfen ist'} nicht festgestellt, welchen Schritt ${rest === 1 ? 'er' : 'sie'} erreicht ${rest === 1 ? 'hat' : 'haben'}.`)
}

/**
 * The Bund's list (`BUND_DRAFTS_PATH`) filtered to a class, as the query the
 * list reads (`draftFiltersFromQuery`): the period's Gesetzesentwürfe at
 * the class's station, at the Begutachtung with „Stellungnahme möglich" or
 * not. The list holds the Gesetzesentwürfe RIS alone publishes too: they
 * stand at the Begutachtung, or at the Bundesgesetzblatt once promulgated
 * (`risStationWants`). A query, not an address, so the caller resolves it
 * under the site's own path.
 *
 * „BISHER KEINE REGIERUNGSVORLAGE" HAS NO LINK (17.12.2026), and the reason
 * is the filter's make-up, not time passing: its nearest filter, the closed
 * Begutachtungen, holds by construction the Gesetzesentwürfe only RIS
 * publishes (four on the counting day, all closed) and the drafts another
 * draft's Vorlage names, so on the counting day itself the label said 20
 * and the list showed 25. A link that opens another number than its label
 * states is worse than none. „genannt" has none either: no filter selects
 * it.
 */
export function stationListQuery(c: StationClass, gp: string = BEDINGUNGEN_STATIONEN.gp): { norm: 'gesetz'; begutachtung: 'mit'; gp: string; station: DraftStation; status?: 'open' | 'closed' } | null {
  if (c === 'running') return { norm: 'gesetz', begutachtung: 'mit', gp, station: 'begutachtung', status: 'open' }
  if (c === 'noVorlage' || c === 'named') return null
  return { norm: 'gesetz', begutachtung: 'mit', gp, station: c }
}
