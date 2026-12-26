/**
 * The Regierungsvorlagen RIS publishes (`Applikation=RegV`), joined to the
 * items Parliament lists (10.12.2026). Pure; the reads are in
 * `regvSearchService.ts`.
 *
 * WHY A JOIN AT ALL: a RegV record carries no d.B. number, only the
 * government's long title (`Titel`; its `Kurztitel` is only sometimes the
 * short name), the day the Ministerrat decided it (`Beschlussdatum`) and the
 * ministry. RIS's full text finds the Vorlage; the monitor's page is
 * Parliament's item.
 *
 * ONLY AN EXACT TITLE, never a similar one (`parliament.md`, „Never link a
 * chain by short title"; a positive from a constructed join is shown only
 * where it is exact). In two steps, each by the long title as both sides
 * print it:
 *
 *  1. **The law it became.** A federal law's record in the
 *     Bundesgesetzblatt carries the long title and names its Vorlage
 *     (`BgblRecord.regierungsvorlagen`). Measured 10.12.2026 on GP XXVIII:
 *     75 of the 198 RegV records, 405 d.B. among them.
 *  2. **Parliament's own record of the item**, for the rest: its
 *     `description` is the long title. Only items of the period's list 101
 *     of type RV or RVS that arrived within `ARRIVAL_WINDOW_DAYS` after the
 *     Ministerrat, and only where exactly one has that title.
 *
 * A record neither step joins has no page here and is no row: the search
 * counts it and says so (`BegutSearchResponse.vorlagenUnjoined`). Both steps
 * together joined 186 of the 198 (10.12.2026); six of the other twelve are
 * Verordnungen of the Bundesregierung, which have no page.
 */
import type { BgblRecord } from '../ris/bgblJoin'
import type { RisDocumentFormats } from '#shared/types'

/** One Regierungsvorlage as RIS lists it. */
export interface RegvRecord {
  id: string
  /** The long title (RIS's `Titel`). */
  title: string
  /** The Ministerrat's decision (`RegV.Beschlussdatum`), ISO; null where RIS gives none. */
  decidedOn: string | null
  /** Its documents, by RIS's names: the Gesetzestext, then the „Material". */
  documents: { label: string; formats: RisDocumentFormats }[]
}

/** The fields of a list-101 row the second step reads. */
export interface VorlageCandidate {
  inr: number
  doktyp: string
  /** Einlangen, ISO (`yyyy-mm-dd`, a time may follow). */
  date: string
}

/** How long after the Ministerrat a Vorlage is looked for in Parliament's list. */
export const ARRIVAL_WINDOW_DAYS = 120

/** A title as both sides print it, for an exact comparison: spacing, quotation marks and case aside. */
export function normalizeTitle(title: string | null | undefined): string {
  return (title ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[„“”"]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/**
 * Step 1: the RegV records whose long title is exactly that of one law of
 * the period, and whose law names exactly one Vorlage. RegV id → `inr`.
 */
export function joinByLaw(records: readonly RegvRecord[], laws: readonly BgblRecord[]): Map<string, number> {
  const vorlagenOf = new Map<string, Set<number>>()
  for (const law of laws) {
    const key = normalizeTitle(law.titel)
    if (!key) continue
    const set = vorlagenOf.get(key) ?? new Set<number>()
    for (const inr of law.regierungsvorlagen) set.add(inr)
    vorlagenOf.set(key, set)
  }
  const out = new Map<string, number>()
  for (const r of records) {
    const set = vorlagenOf.get(normalizeTitle(r.title))
    if (set?.size === 1) out.set(r.id, [...set][0]!)
  }
  return out
}

const DAY_MS = 86_400_000

/**
 * Step 2's candidates for one record: the period's Vorlagen and treaties
 * that arrived in Parliament on or after the Ministerrat's day and within
 * the window, and that no other record took. None where RIS gives no day.
 */
export function candidatesFor(record: RegvRecord, rows: readonly VorlageCandidate[], taken: ReadonlySet<number>): VorlageCandidate[] {
  if (!record.decidedOn) return []
  const from = Date.parse(record.decidedOn)
  const to = from + ARRIVAL_WINDOW_DAYS * DAY_MS
  return rows.filter((row) => {
    if (row.doktyp !== 'RV' && row.doktyp !== 'RVS') return false
    if (taken.has(row.inr)) return false
    const at = Date.parse(row.date.slice(0, 10))
    return at >= from && at <= to
  })
}

/**
 * Step 2's decision: the one candidate whose record carries the title.
 * Null where none does, or more than one (never a guess between two).
 */
export function pickByDescription(
  record: RegvRecord,
  descriptions: readonly { inr: number; description: string | null | undefined }[],
): number | null {
  const key = normalizeTitle(record.title)
  const hits = descriptions.filter((d) => normalizeTitle(d.description) === key)
  return hits.length === 1 ? hits[0]!.inr : null
}

/** The fields of a RegV record this module reads; RIS's JSON is generated from XML and not contractual, so every one may be missing. */
interface RegvRef {
  Data?: {
    Metadaten?: {
      Technisch?: { ID?: unknown }
      Bundesrecht?: { Titel?: unknown; Kurztitel?: unknown; RegV?: { Beschlussdatum?: unknown } }
    }
    Dokumentliste?: { ContentReference?: RegvContent | RegvContent[] }
  }
}
interface RegvContent {
  ContentType?: unknown
  Name?: unknown
  Urls?: { ContentUrl?: RegvUrl | RegvUrl[] }
}
interface RegvUrl { DataType?: unknown; Url?: unknown }

const asList = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v])

/**
 * A RegV record from RIS's JSON: its id, title, day and documents. Null
 * where it carries no id. The main document is a law's „Gesetzestext"; a
 * treaty's or a Verordnung's keeps RIS's own name, „Hauptdokument"
 * (`tests/fixtures/ris-regv-mittleres-management.json`). Attachments (a
 * treaty's texts in its languages) are not read for a place.
 */
export function regvRecordOf(ref: unknown): RegvRecord | null {
  const data = (ref as RegvRef | null)?.Data
  const meta = data?.Metadaten
  const id = String(meta?.Technisch?.ID ?? '')
  if (!id) return null
  // `Titel` is the long title; `Kurztitel` is the same in 134 of the 198
  // records of GP XXVIII and the short name in the other 64
  // („Klimagesetz"), measured 10.12.2026.
  const title = String(meta?.Bundesrecht?.Titel ?? meta?.Bundesrecht?.Kurztitel ?? '').trim()
  const isLaw = /^Bundes(verfassungs)?gesetz\b/.test(title)
  const documents = asList(data?.Dokumentliste?.ContentReference)
    .filter((c) => c.ContentType === 'MainDocument' || c.ContentType === 'Material')
    .map((c) => {
      const urls = asList(c.Urls?.ContentUrl)
      const url = (type: string) => {
        const found = urls.find((u) => u.DataType === type)?.Url
        return typeof found === 'string' ? found : null
      }
      return {
        label: c.ContentType === 'MainDocument' ? (isLaw ? 'Gesetzestext' : 'Hauptdokument') : String(c.Name ?? ''),
        formats: { xml: url('Xml'), html: url('Html'), pdf: url('Pdf') },
      }
    })
  const decided = meta?.Bundesrecht?.RegV?.Beschlussdatum
  return { id, title, decidedOn: decided ? String(decided) : null, documents }
}

/**
 * Where a Vorlage the search found leads (10.12.2026): the row it stands
 * as, no page of the monitor at all, or a page that cannot be told just now.
 *
 * Two kinds of „no row", and the page says them apart (CLAUDE.md, „Say what
 * cannot be shown"): `unjoined` is a Vorlage the complete join leaves
 * without a page — six of the twelve in GP XXVIII are Verordnungen of the
 * Bundesregierung —, „Nicht im Monitor". `unplaced` is one whose page the
 * reads of this moment cannot tell: the index did not answer or left it
 * undecided, or the row it would lead to (a draft's, a law's) could not be
 * read — „Gerade nicht abrufbar". Counting the second as the first turned a
 * slow index after a deploy into a claim about the monitor's reach.
 *
 * `entryOf` gives the row for a joined item: the entry, `'unplaced'` where
 * the reads that decide it did not answer, null where the item is no row
 * of the list's (not a Vorlage or a treaty).
 */
export function placeVorlagen<R extends { id: string }, E>(
  records: readonly R[],
  index: { inrOf: Readonly<Record<string, number>>; unsettled: readonly string[] } | null,
  entryOf: (inr: number) => E | 'unplaced' | null,
): { placed: { record: R; entry: E }[]; unjoined: number; unplaced: number } {
  const placed: { record: R; entry: E }[] = []
  let unjoined = 0
  let unplaced = 0
  const unsettled = new Set(index?.unsettled ?? [])
  for (const record of records) {
    const inr = index?.inrOf[record.id]
    if (inr === undefined) {
      if (index === null || unsettled.has(record.id)) unplaced++
      else unjoined++
      continue
    }
    const entry = entryOf(inr)
    if (entry === 'unplaced') unplaced++
    else if (entry === null) unjoined++
    else placed.push({ record, entry })
  }
  return { placed, unjoined, unplaced }
}
