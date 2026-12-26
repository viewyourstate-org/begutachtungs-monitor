/**
 * What every Landtag's reader of motions shares (19.12.2026,
 * `docs/research/umsetzungsplan-landtag-initiativantraege.md`).
 *
 * A reader is pure over its pages: it is handed a fetch (`AntragFetch`),
 * so its tests run on the copies saved under
 * `tests/fixtures/landtag-antraege/<land>/` and the server hands it the
 * paced upstream client (`antraegeService.ts`). It throws `LandSourceError`
 * where the page is not the register's list, `LandEntryError` where it is
 * and an entry on it cannot be read (`../gate`), never returns an empty
 * list without proof that the register holds none.
 *
 * Deliberately free of Nitro globals.
 */
import type { LandAntrag, LandCode, LandLawRoute } from '#shared/types'
import { klubNameOf } from '#shared/utils/clubs'
import { LAND_PERIODS, landPeriodWindow, landPeriodsOf, type LandPeriodCalendars } from '#shared/utils/periodCalendar'
import { decodeEntities } from '../../parliament/htmlText'
import { landDate } from '../draftKind'

export interface AntragFetchInit {
  method?: 'GET' | 'POST'
  /** JSON-encoded where it is an object. */
  body?: unknown
  /** Sent form-encoded instead of `body` (Burgenland's page turn, 19.12.2026). */
  form?: URLSearchParams
  accept?: string
}

/** The one way a reader asks its Land: text for HTML and JSON, bytes for a document. */
export interface AntragFetch {
  text(url: string, init?: AntragFetchInit): Promise<string>
}

/**
 * A motion as a reader returns it: what the lists and the page are handed
 * (`LandAntrag`), and what only the server and the measurement use. The
 * service hands on the `LandAntrag` alone (`publicAntrag`), so no reader's
 * working fields reach a client.
 */
export interface LandAntragRead extends LandAntrag {
  /** The motion's text as filed (PDF, DOCX), for the measurement only, never shown. */
  textUrl: string | null
  /** The text the Landtag passed, where the register links it, for the measurement only. */
  decidedTextUrl: string | null
  /**
   * Keys a law's RIS route may name for this motion beyond its `id`
   * (19.12.2026, `LandAntragReader.routeKeys`): Burgenland's committee
   * report, „report:xxii:2770". Absent where the reader has none.
   */
  joinKeys?: string[]
}

/** The motion as the lists and its page are handed it: the reader's working fields left out. */
export function publicAntrag({ textUrl: _text, decidedTextUrl: _decided, joinKeys: _keys, ...antrag }: LandAntragRead): LandAntrag {
  return antrag
}

/**
 * One Landtag period as the service asks a reader for it: the calendar's
 * number and days (`LAND_PERIODS`, `landPeriodWindow`), `to` null while it
 * runs. A reader finds the same period in its register by the number.
 */
export interface AntragPeriod {
  id: number
  from: string
  to: string | null
}

/** What a reader read of one period. */
export interface AntragPeriodRead {
  items: LandAntragRead[]
  /**
   * Null where the period was read whole. Else the day from which it was:
   * the motions brought in before it stand in the register only in a form
   * the reader does not read (Burgenland's older page form, 19.12.2026),
   * ISO. The service says so for a window that reaches before it.
   */
  completeFrom: string | null
}

export interface LandAntragReader {
  land: LandCode
  /**
   * The first Landtag period the reader follows, by the calendar's number:
   * the earliest its fixtures and tests cover. The service asks no period
   * before it and says „Nicht im Monitor" for a window that reaches there.
   */
  floor: number
  /**
   * Every motion that carries a draft law the register holds for one
   * Landtag period, whole (`completeFrom` where it could not be). The
   * service cuts by `date`. Throws `LandSourceError` where the register
   * does not offer the period.
   */
  read(fetch: AntragFetch, period: AntragPeriod): Promise<AntragPeriodRead>
  /**
   * The calendar's periods a motion's id can belong to, by its shape (a
   * period or a year in it), so that a motion's page reads no other; null
   * where the id names none (Wien's `detvid`): then every period followed.
   */
  periodsOfId?(id: string): number[] | null
  /**
   * The motion's `id` a law's RIS route names (`LandLawRoute`, `routeOf`),
   * or null where the route cannot be tied to one without guessing. The
   * join of a motion to the law it became (`antraegeService.ts`). The law's
   * dates are given because a route may name a number that restarts each
   * period (Steiermark's „EZ 1409/1"): `decidedAt` the Landtag's Beschluss,
   * `date` the Kundmachung, ISO, '' where unknown.
   */
  idOfRoute(route: LandLawRoute, law: { decidedAt: string; date: string }): string | null
  /**
   * Keys the route names that a motion carries in `LandAntragRead.joinKeys`
   * (19.12.2026): where RIS's number is not the motion's own but another
   * item's of the same procedure (Burgenland's committee report). The
   * service ties a law to the one motion that shares a key, never to two.
   */
  routeKeys?(route: LandLawRoute, law: { decidedAt: string; date: string }): string[]
}

/** Whether two spans of days overlap, both ends inclusive, `to` null open-ended: the one boundary of the motions' reads. */
export function spansOverlap(a: { from: string; to: string | null }, b: { from: string; to: string | null }): boolean {
  return (a.to === null || a.to >= b.from) && (b.to === null || a.from <= b.to)
}

/** A period of the Land's calendar as a reader is asked for it; null where the calendar does not hold it. */
export function antragPeriod(land: LandCode, id: number, calendars: LandPeriodCalendars = LAND_PERIODS): AntragPeriod | null {
  const w = landPeriodWindow(land, id, calendars)
  return w ? { id, ...w } : null
}

/**
 * The Landtag periods a window overlaps that a reader follows (from its
 * `floor`), newest first, and `floorFrom`: the floor period's first day
 * where the window reaches before it (else null), the day before which the
 * monitor does not follow the Land's motions.
 */
export function antragPeriodsIn(
  land: LandCode,
  floor: number,
  window: { from: string; to: string | null },
  calendars: LandPeriodCalendars = LAND_PERIODS,
): { periods: AntragPeriod[]; floorFrom: string | null } {
  const periods = landPeriodsOf(land, calendars)
    .filter((p) => p.id >= floor)
    .map((p) => antragPeriod(land, p.id, calendars)!)
    .filter((p) => spansOverlap(p, window))
  const first = antragPeriod(land, floor, calendars)
  return { periods, floorFrom: first && window.from < first.from ? first.from : null }
}

/** The calendar's periods that overlap a calendar year: where a number that carries only its year may stand. */
export function antragPeriodsOfYear(land: LandCode, year: number, calendars: LandPeriodCalendars = LAND_PERIODS): number[] {
  return antragPeriodsIn(land, 0, { from: `${year}-01-01`, to: `${year}-12-31` }, calendars).periods.map((p) => p.id)
}

/** A key both sides build alike: lower case, the period as its Roman numeral alone. */
export function joinKeyOf(kind: string, period: string, number: string): string {
  return `${kind}:${period.replace(/\.?\s*(?:GP)?\s*$/i, '').trim().toLowerCase()}:${number.trim().toLowerCase()}`
}

/**
 * Whether a motion's title says it carries a draft law (19.12.2026): a
 * title that opens with the law („Gesetz, mit dem …", „Landesgesetz über
 * …", „… Gesetz vom …") or names a law as what is changed or enacted. A
 * reader whose register flags law motions itself uses that flag first;
 * this is the fallback, and it under-claims: a motion „betreffend
 * Novellierung des … Gesetzes" asks the Landesregierung to act and is no
 * draft law.
 */
export function isLawMotionTitle(title: string): boolean {
  const t = title.replace(/\s+/g, ' ').trim()
  if (/^(?:Entwurf (?:eines|einer) )?(?:Landes(?:verfassungs)?gesetz|Gesetz|Verfassungsgesetz)\b/i.test(t)) return true
  return /\b(?:Gesetz|Landesgesetz|Landesverfassungsgesetz)(?:es)?,? (?:vom [^,]{0,40},? )?(?:mit dem|über|zur|betreffend die Änderung)\b/.test(t) && !/^(?:Antrag|Resolution|Entschließung)\b/i.test(t)
}

/** A register's key → an `id`: lower case, every run of other signs one hyphen. */
export function antragIdOf(...parts: (string | number)[]): string {
  return parts.join('-').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

/** A stretch of a register's HTML as one line of text: tags dropped, entities decoded, every run of space one. */
export function htmlText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
}

/** A day the page writes in parts (day, month, year) → ISO; null where there is no such day (`landDate`). */
export function isoDay(d: string, m: string, y: string): string | null {
  return landDate(`${d}.${m}.${y}`)
}

/** The Klubs a register names, each under the site's one name (`klubNameOf`), deduplicated, in German collation; null for none. */
export function clubsOf(names: readonly string[]): string[] | null {
  const out = [...new Set(names.map((n) => klubNameOf(n.trim())).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'))
  return out.length ? out : null
}
