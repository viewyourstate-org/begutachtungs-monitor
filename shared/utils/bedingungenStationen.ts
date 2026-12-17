/**
 * What became of the period's Ministerialentwürfe, on one day (17.12.2026):
 * `/zahlen`'s section „Was aus den Entwürfen wurde". Each draft stands once,
 * at the furthest station its chain reached, the Begutachtung split by
 * whether its Frist still runs. What it counts and why it has a record of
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
import type { ChainCoverage, DraftChain, DraftStation, DraftSummary } from '../types'
import RECORD from '../data/bedingungen-stationen.json'
import { meterRows, periodDe, type MeterRow } from './bedingungen'
import { DRAFT_STATION_ORDER } from './draftStations'
import { formatDateDe, formatNumberDe } from './format'
import { gapDe } from './gaps'

/**
 * The classes in the order of the procedure: the stations of
 * `DRAFT_STATION_ORDER`, the Begutachtung split in two — its Frist still
 * running (`running`), or over without a Regierungsvorlage found
 * (`noVorlage`).
 */
export type StationClass = 'running' | 'noVorlage' | Exclude<DraftStation, 'begutachtung'>

export const STATION_CLASSES: readonly StationClass[] = DRAFT_STATION_ORDER.flatMap((s): StationClass[] =>
  s === 'begutachtung' ? ['running', 'noVorlage'] : [s],
)

export interface BedingungenStationenRecord {
  gp: string
  /** The day the list was read. */
  countedOn: string
  /** Every Ministerialentwurf of the period the list held, each once. */
  drafts: number
  classes: Record<StationClass, number>
  /** Of `noVorlage`: the drafts another draft's Regierungsvorlage names (`DraftChain.namedInRvCitation`), by citation. */
  namedInRv: string[]
  /** Of `bgbl`: the drafts whose text became law through an Antrag (`DraftChain.motionCitation`), by citation. */
  viaAntrag: string[]
}

export const BEDINGUNGEN_STATIONEN: BedingungenStationenRecord = RECORD as BedingungenStationenRecord

/* ------------------------------------------------------------------ */
/* The classification                                                  */
/* ------------------------------------------------------------------ */

type CountedDraft = Pick<DraftSummary, 'gp' | 'citation' | 'active'> & { chain?: DraftChain | null }

/**
 * A draft's class: its chain's station; at the Begutachtung, whether its
 * Frist still runs. Without a chain there is no class: a list answered
 * without the station map carries none, and such a draft must never count
 * as „Bisher keine Regierungsvorlage" (`stationenRecordOf` refuses it).
 */
export function stationClassOf(item: CountedDraft): StationClass {
  const chain = item.chain
  if (!chain) throw new Error(`${item.citation}: kein Stand des Verfahrens (chain fehlt)`)
  if (chain.station !== 'begutachtung') return chain.station
  return item.active ? 'running' : 'noVorlage'
}

/** The list's answer as far as the count reads it (`DraftsResponse`). */
export interface StationenSource {
  gp: string
  total: number
  chainCoverage: ChainCoverage
  items: readonly CountedDraft[]
}

/**
 * The record of one list answer, or an error naming why it cannot be one:
 * the period's links to the Vorlagen not readable (`chainCoverage` not
 * `linked`), an answer cut short (`items` ≠ `total`), a row of another
 * period, a row without a chain. Nothing is guessed: a draft without a
 * chain is not „at the Begutachtung".
 */
export function stationenRecordOf(source: StationenSource, countedOn: string): BedingungenStationenRecord {
  if (source.chainCoverage !== 'linked') {
    throw new Error(`Die Verknüpfung der Entwürfe mit den Vorlagen ist nicht lesbar (chainCoverage: ${source.chainCoverage}).`)
  }
  if (source.items.length !== source.total) {
    throw new Error(`Die Antwort hält ${source.items.length} von ${source.total} Entwürfen.`)
  }
  const foreign = source.items.filter((i) => i.gp !== source.gp)
  if (foreign.length) throw new Error(`Entwürfe einer anderen Periode: ${foreign.map((i) => `${i.gp}/${i.citation}`).join(', ')}`)
  const chainless = source.items.filter((i) => !i.chain)
  if (chainless.length) {
    throw new Error(`${chainless.length} Entwürfe ohne Stand des Verfahrens (die Stationskarte fehlte?): ${chainless.map((i) => i.citation).join(', ')}`)
  }

  const classes = Object.fromEntries(STATION_CLASSES.map((c) => [c, 0])) as Record<StationClass, number>
  const namedInRv: string[] = []
  const viaAntrag: string[] = []
  for (const item of source.items) {
    const c = stationClassOf(item)
    classes[c]++
    if (c === 'noVorlage' && item.chain?.namedInRvCitation) namedInRv.push(item.citation)
    if (c === 'bgbl' && item.chain?.motionCitation) viaAntrag.push(item.citation)
  }
  const byNumber = (a: string, b: string) => a.localeCompare(b, 'de', { numeric: true })
  return { gp: source.gp, countedOn, drafts: source.items.length, classes, namedInRv: namedInRv.sort(byNumber), viaAntrag: viaAntrag.sort(byNumber) }
}

/* ------------------------------------------------------------------ */
/* Words                                                               */
/* ------------------------------------------------------------------ */

/** The section's anchor on `/zahlen`. */
export const STATIONEN_ANCHOR = 'entwuerfe'

export const STATIONEN_HEADING_DE = 'Was aus den Entwürfen wurde'

/** Each class by the step it names, in the words of a draft's row. */
export const STATION_CLASS_DE: Record<StationClass, string> = {
  running: 'Begutachtung läuft',
  noVorlage: 'Bisher keine Regierungsvorlage',
  rv: 'Regierungsvorlage liegt vor',
  parlament: 'Im Nationalrat beschlossen',
  bgbl: 'Gesetz geworden',
}

/** „Wo die 172 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode am 17.12.2026 standen. …": the section's lead. */
export function stationenIntroDe(r: BedingungenStationenRecord = BEDINGUNGEN_STATIONEN): string {
  return `Wo die ${formatNumberDe(r.drafts)} Ministerialentwürfe der ${periodDe(r)} am ${formatDateDe(r.countedOn)} standen. Jeder Entwurf steht einmal, bei dem Schritt, den er zuletzt erreicht hat.`
}

/** The quiet line under a class: the part of it the record names apart; none at 0. */
export function stationClassNoteDe(c: StationClass, r: BedingungenStationenRecord = BEDINGUNGEN_STATIONEN): string | undefined {
  if (c === 'noVorlage' && r.namedInRv.length) {
    return `davon ${formatNumberDe(r.namedInRv.length)} in der Regierungsvorlage eines anderen Entwurfs genannt`
  }
  if (c === 'bgbl' && r.viaAntrag.length) {
    return `davon ${formatNumberDe(r.viaAntrag.length)} über einen Antrag statt einer Regierungsvorlage`
  }
  return undefined
}

/** The classes as rows of one whole, shares by largest remainder (`meterRows`), in the order of the procedure. */
export function stationMeters(r: BedingungenStationenRecord = BEDINGUNGEN_STATIONEN): MeterRow[] {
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
 * hand cannot leave a rest the bar silently leaves out.
 */
export function stationenRestGapDe(r: BedingungenStationenRecord = BEDINGUNGEN_STATIONEN): string | null {
  const rest = r.drafts - STATION_CLASSES.reduce((n, c) => n + (r.classes[c] ?? 0), 0)
  if (rest <= 0) return null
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
 * „BISHER KEINE REGIERUNGSVORLAGE" HAS NO LINK (17.12.2026): its nearest
 * filter, the closed Begutachtungen, also holds the four Gesetzesentwürfe
 * only RIS publishes, all closed, so the label said 21 and the list showed
 * 25. A link that opens another number than its label states is worse than
 * none.
 */
export function stationListQuery(c: StationClass, gp: string = BEDINGUNGEN_STATIONEN.gp): { art: 'gesetz'; gp: string; station: DraftStation; status?: 'open' | 'closed' } | null {
  if (c === 'running') return { art: 'gesetz', gp, station: 'begutachtung', status: 'open' }
  if (c === 'noVorlage') return null
  return { art: 'gesetz', gp, station: c }
}
