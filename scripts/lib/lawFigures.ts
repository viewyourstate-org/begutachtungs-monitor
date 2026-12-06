/**
 * The two figures of `/zahlen` made of the period's laws one by one
 * (05.12.2026): how long the laws „ohne Begutachtung" were in Parliament, and
 * which Klubs moved the laws that came as an Antrag. Pure: the
 * classification script (`scripts/corpus/ohneBegutachtung.ts`) writes the
 * per-law file `<GP>-laws.json` and prints these figures from it so they can
 * be read row by row; the record (`scripts/corpus/bedingungenRecord.ts`)
 * reads the same file and keeps them. One definition for both, so the
 * printout a person reads is the record the page shows.
 *
 * NOTHING IS CLASSIFIED HERE. The class and the carrying item of each law are
 * the production classification's (`server/utils/ris/skippedLaws.ts`); the
 * days are the sources'. Nothing drops silently: a law „ohne Begutachtung"
 * without both days stands in `unread` with its reason, an Antrag law whose
 * Klubs cannot all be named in `unnamed`, and the sums are asserted.
 */
import type { BundesratMotionVariant } from '../../shared/types'
import type { LawRoute } from '../../shared/utils/bedingungen'
import type {
  BedingungenGesetzeRecord,
  BedingungenLawRef,
  BedingungenMoverGroup,
  BedingungenMoverLaw,
  BedingungenParliamentTimeRow,
  BedingungenParliamentTimeUnread,
  LawItemRoute,
  LawUnknownReason,
} from '../../shared/utils/bedingungenGesetze'
import { KLUB_NAMES } from '../../shared/utils/clubs'
import { spanInDays } from '../../shared/utils/format'
import type { UnknownReason } from '../../server/utils/ris/skippedLaws'

/* The shared copy of the reasons may not fall behind the classification's. */
const _reasonsAgree: [UnknownReason] extends [LawUnknownReason] ? ([LawUnknownReason] extends [UnknownReason] ? true : never) : never = true
void _reasonsAgree

/** One law of the period as the classification script read it: a row of `<GP>-laws.json`. */
export interface LawDetail {
  /** „I 150/2024" (`bgblIKey`). */
  key: string
  /** „BGBl. I Nr. 150/2024". */
  nummer: string
  kurztitel: string | null
  /** RIS's Titel, the fallback of the title where RIS has no Kurztitel. */
  titel: string | null
  /** The day of the Kundmachung, ISO. */
  datum: string
  route: LawItemRoute
  /**
   * The carrying item, of the period; null for `none-item`. `variant`: who
   * moved a motion of the Bundesrat (list 101's `GABR`, `GABR13`), on that
   * route alone.
   */
  item: { citation: string; inr: number; ityp: 'I' | 'A'; title: string; variant?: BundesratMotionVariant } | null
  class: { kind: LawRoute; via?: string; reason?: string }
  /** The carrying item's Einlangen, list 101's date; null where the list has none. */
  arrivedOn: string | null
  /** The Nationalrat's Beschluss as RIS records it on the Kundmachung (`DatumNationalrat`). */
  datumNationalrat: string | null
  /**
   * The same day as Parliament's record of the carrying item has it
   * (`findHouseDecisionDate`); null where it has none. A record that cannot
   * be read stops the run that writes this file (`ohneBegutachtung.ts`).
   */
  parlamentBeschluss: string | null
  /**
   * For an Antrag: the movers' Klubs (`moverClubsOf`), upstream order; null
   * where one of them cannot be named. Absent on every other route.
   */
  moverClubs?: string[] | null
}

/** The per-law file: the read days of the lists and of RIS, which the totals carry too. */
export interface LawsFile {
  gp: string
  listsReadOn: string
  bgblReadOn: string
  laws: LawDetail[]
}

function fail(message: string): never {
  throw new Error(message)
}

/** The title a list shows: RIS's Kurztitel, else the carrying item's title, else RIS's Titel. */
function titleOf(law: LawDetail): string {
  return (law.kurztitel?.trim() || law.item?.title.trim() || law.titel?.trim() || law.nummer)
}

/* A motion of the Bundesrat without its variant would be named the Bundesrat's own, which a third's is not (`BundesratMotionVariant`). */
function refOf(law: LawDetail): BedingungenLawRef {
  if (!law.item || law.route === 'none-item') fail(`${law.nummer}: kein tragender Gegenstand`)
  const variant = law.item.variant
  if ((law.route === 'bundesratsantrag') !== (variant !== undefined)) fail(`${law.nummer}: ${law.route} ${variant === undefined ? 'ohne' : 'mit'} Antragsteller des Bundesrates`)
  return { nummer: law.nummer, title: titleOf(law), route: law.route, citation: law.item.citation, inr: law.item.inr, ...(variant ? { variant } : {}) }
}

/* A median of known days: the mean of the two middle ones for an even count, as the Frist's. */
function median(sorted: readonly number[]): number {
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

/**
 * The time in Parliament of every law „ohne Begutachtung": from its carrying
 * item's Einlangen to the Nationalrat's Beschluss. RIS's day first;
 * Parliament's only where RIS has none; two different days are a
 * contradiction, said as such and never resolved by picking one. A length
 * below 0 stops the count: it would be a misread day, not a fact.
 *
 * ONE BIN PER WHOLE WEEK, from 0 to the longest (06.12.2026, decided in the
 * build, for the maintainer's review): no open last bin, since the histogram draws every column one
 * week wide (`HistogramChart`, „no open class"). Until then the bins ended
 * in „9 Wochen und mehr".
 *
 * `decision` compares the two sources' Beschluss over every law of the
 * period, not only these: the check that lets RIS's day stand for both.
 */
export function parliamentTimeOf(laws: readonly LawDetail[]): BedingungenGesetzeRecord['parliamentTime'] {
  const none = laws.filter((l) => l.class.kind === 'none')
  const bothDays = laws.filter((l) => l.datumNationalrat && l.parlamentBeschluss)
  const rows: BedingungenParliamentTimeRow[] = []
  const unread: BedingungenParliamentTimeUnread[] = []
  for (const law of none) {
    const ref = refOf(law)
    const ris = law.datumNationalrat
    const parlament = law.parlamentBeschluss
    const gap = (reason: BedingungenParliamentTimeUnread['reason']) => unread.push({ ...ref, reason, arrivedOn: law.arrivedOn, ris, parlament })
    if (ris && parlament && ris !== parlament) {
      gap('dates-differ')
      continue
    }
    if (!law.arrivedOn) {
      gap('no-arrival')
      continue
    }
    const decidedOn = ris ?? parlament
    if (!decidedOn) {
      gap('no-decision')
      continue
    }
    const days = spanInDays(law.arrivedOn, decidedOn)
    if (days === null) fail(`${law.nummer}: ${law.arrivedOn} bis ${decidedOn} ist kein lesbarer Abstand`)
    if (days < 0) fail(`${law.nummer}: Beschluss ${decidedOn} vor dem Einlangen ${law.arrivedOn} – nachlesen, nicht abschneiden`)
    rows.push({ ...ref, arrivedOn: law.arrivedOn, decidedOn, decidedFrom: ris ? 'ris' : 'parlament', days })
  }
  if (rows.length + unread.length !== none.length) fail(`Zeit im Parlament: ${rows.length} + ${unread.length} ≠ ${none.length} Gesetze ohne Begutachtung`)
  if (!rows.length) fail('Zeit im Parlament: kein Gesetz mit beiden Tagen')

  const days = rows.map((r) => r.days).sort((a, b) => a - b)
  const weeks = Array.from({ length: Math.floor(days[days.length - 1]! / 7) + 1 }, () => 0)
  for (const n of days) weeks[Math.floor(n / 7)]!++
  return {
    laws: none.length,
    weeks,
    medianDays: median(days),
    minDays: days[0]!,
    maxDays: days[days.length - 1]!,
    rows,
    unread,
    decision: {
      both: bothDays.length,
      same: bothDays.filter((l) => l.datumNationalrat === l.parlamentBeschluss).length,
    },
  }
}

/** Klub names in German collation: FPÖ, GRÜNE, NEOS, ÖVP, SPÖ. */
export function sortKlubs(klubs: readonly string[]): string[] {
  return [...klubs].sort((a, b) => a.localeCompare(b, 'de'))
}

/** A group's name, the key it is ordered by: „NEOS, ÖVP, SPÖ". */
export function klubsKey(klubs: readonly string[]): string {
  return klubs.join(', ')
}

function moverLawOf(law: LawDetail): BedingungenMoverLaw {
  const reason = law.class.kind === 'unknown' ? (law.class.reason as LawUnknownReason | undefined) : undefined
  return { ...refOf(law), kind: law.class.kind, ...(reason ? { reason } : {}) }
}

/**
 * The laws by who moved them. An Antrag law goes to the group of its
 * movers' Klubs, as a set (the order the record lists them in is no
 * statement), or to `unnamed`; a committee's or the Bundesrat's motion to a
 * list of its own, since Parliament records no Klubs for them. Groups are
 * ordered by their name, never by size or outcome. Every Klub is one the
 * vote records name (`KLUB_NAMES`).
 */
export function moversOf(laws: readonly LawDetail[]): BedingungenGesetzeRecord['movers'] {
  const antrag = laws.filter((l) => l.route === 'antrag')
  const byKey = new Map<string, BedingungenMoverGroup>()
  const unnamed: BedingungenMoverLaw[] = []
  for (const law of antrag) {
    if (law.moverClubs === undefined) fail(`${law.nummer}: Antrag ohne gelesene Klubs`)
    if (law.moverClubs === null || !law.moverClubs.length) {
      unnamed.push(moverLawOf(law))
      continue
    }
    for (const k of law.moverClubs) if (!KLUB_NAMES.has(k)) fail(`${law.nummer}: „${k}" ist kein Klub aus KLUB_NAMES`)
    const klubs = sortKlubs([...new Set(law.moverClubs)])
    const key = klubsKey(klubs)
    const group = byKey.get(key) ?? { klubs, laws: [] }
    group.laws.push(moverLawOf(law))
    byKey.set(key, group)
  }
  const groups = [...byKey.values()].sort((a, b) => klubsKey(a.klubs).localeCompare(klubsKey(b.klubs), 'de'))
  const grouped = groups.reduce((n, g) => n + g.laws.length, 0)
  if (grouped + unnamed.length !== antrag.length) fail(`Anträge nach Klubs: ${grouped} + ${unnamed.length} ≠ ${antrag.length} Gesetze aus einem Antrag`)
  const seen = new Set<string>()
  for (const l of [...groups.flatMap((g) => g.laws), ...unnamed]) {
    if (seen.has(l.nummer)) fail(`${l.nummer}: steht in zwei Gruppen`)
    seen.add(l.nummer)
  }
  return {
    antragLaws: antrag.length,
    groups,
    unnamed,
    ausschussantrag: laws.filter((l) => l.route === 'ausschussantrag').map(moverLawOf),
    bundesratsantrag: laws.filter((l) => l.route === 'bundesratsantrag').map(moverLawOf),
  }
}
