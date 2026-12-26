/**
 * List 101 — Verhandlungsgegenstände: the Vorlagen row mapper.
 *
 * PURE MODULE — no Nuxt auto-imports, only relative imports,
 * so vitest can execute the module directly.
 *
 * Row indices: docs/api-exploration.md, „List 101".
 */
import { parseFristsort } from './dates'
import { absolutizeUrl, PARLIAMENT_BASE, stripHtmlToText } from './htmlText'
import { asNumber, asString } from './rowCells'
import { sortKlubs } from '../../../shared/utils/clubs'
import { topicsOfListCell } from './topics'

// ---------------------------------------------------------------------------
// List 101 — Verhandlungsgegenstände (36 columns, 0-based)
// 0 gp · 2 inr · 6 title · 7 citation ("254 d.B.") · 8 dateSort yyyymmdd ·
// 10 status ('1' = Einlangen im Nationalrat, '2' = in Behandlung,
//    '3' = zurückverwiesen an den Ausschuss, '5' = erledigt; read live
//    23.09.2026 — the first and third were unknown until then) ·
// 11 DOKTYP ('RV', 'BUA', 'RVS', …) ·
// 14 path to the item's page ·
// 22 THEMEN, the topics as a JSON string (`topicsOfListCell`, 15.12.2026)
//
// `Status` is the cheap half of "does this Vorlage still take
// Stellungnahmen": it agreed with the detail JSON's `statementsstate` on
// 117 of 117 GP-XXVIII Vorlagen (2026-09-15).
// It is used to NARROW the candidates, never to make the claim — the flag
// itself is read per item before anything is shown.
// ---------------------------------------------------------------------------

/** One row of list 101, as much of it as the second-round section needs. */
export interface VorlageRow {
  gp: string
  inr: number
  citation: string
  title: string
  /** Einlangen, ISO; '' when upstream has no sortable date. */
  date: string
  /** Upstream's `STATUS`; '1' and '2' both mean the Nationalrat still has
   *  the text (the vocabulary is above). */
  status: string
  parliamentUrl: string
  /** Parliament's topics (column 22): absent unknown, `[]` not tagged yet (`topicsOfListCell`). */
  topics?: string[]
}

/** Column 22 of list 101: `THEMEN`. */
export const THEMEN_COLUMN = 22

export function mapVorlageRow(row: unknown[]): VorlageRow {
  const gp = asString(row[0])
  const inr = asNumber(row[2])
  const own = `/gegenstand/${gp}/I/${inr}`
  return {
    gp,
    inr,
    citation: asString(row[7]),
    title: stripHtmlToText(asString(row[6])),
    // DATUMSORT is the same yyyymmdd shape as list 81's Fristsort — the
    // display column next to it is dd.mm.yyyy and stays unread.
    date: parseFristsort(row[8] as number | string | null | undefined) ?? '',
    status: asString(row[10]),
    // Upstream's own path where it passes the guard, else the one its
    // three keys spell — the row keeps a page either way.
    parliamentUrl: absolutizeUrl(asString(row[14]) || own) ?? `${PARLIAMENT_BASE}${own}`,
    ...withTopics(topicsOfListCell(row[THEMEN_COLUMN])),
  }
}

/** The key only where the topics are known, so unknown stays an absent key. */
function withTopics(topics: string[] | undefined): { topics?: string[] } {
  return topics ? { topics } : {}
}

/** Column 11 of list 101: the document type (`DOKTYP`) — „RV", „BUA", … */
export const DOKTYP_COLUMN = 11

/**
 * The document types of `I` the period's item list reads (14.11.2026): the
 * Regierungsvorlage, the committee's motion, the Bundesrat's motions, the
 * treaty and the Bundesrat's Einspruch. Ausschussberichte (`AUB`) and the
 * rest of the Verhandlungsgegenstände stay out — `{ GP_CODE }` alone is
 * 76,000 rows.
 */
export const ITEM_DOKTYPES = ['RV', 'BUA', 'GABR', 'GABR13', 'RVS', 'EBR'] as const
export type ItemDoktyp = (typeof ITEM_DOKTYPES)[number]

/** One row of the period's item list: the Vorlage row and its document type. */
export interface ItemRow extends VorlageRow {
  doktyp: ItemDoktyp
  /** Column 17, `VHG`: the type in finer grain — „RVS15" for an
   *  Art.-15a-Vereinbarung among the treaties (`DOKTYP` „RVS", whose others
   *  read „RVS"; 2 of 26 in GP XXVIII, 24 of 105 in XXVII). '' where empty. */
  vhg: string
  /**
   * Whether the third reading carried (column 31, as on an Antrag's row,
   * `AntragListRow.voteCarried`). Read for a committee's motion
   * (22.12.2026, `/api/antraege`): 22 of GP XXVIII's 23 carried `1`, the
   * one sent back to its committee none. False where the column is empty.
   */
  voteCarried: boolean
}

/** Column 17 of list 101: `VHG` (`ItemRow.vhg`). */
export const VHG_COLUMN = 17

/**
 * The `DOKTYP` of the first row outside `allowed`, or null where every row
 * is inside — the check that the narrowing gripped. The API ignores a filter
 * key it does not know, and an answer that ignored `DOKTYP` is every Bericht
 * of the period; it is refused before it is cached. A row that is no array
 * answers as `'?'`.
 */
export function foreignDoktype(rows: readonly unknown[], allowed: readonly string[]): string | null {
  for (const row of rows) {
    const doktyp = Array.isArray(row) ? row[DOKTYP_COLUMN] : undefined
    if (typeof doktyp !== 'string' || !allowed.includes(doktyp)) return typeof doktyp === 'string' ? doktyp : '?'
  }
  return null
}

/** One row of the item list; call only on rows `foreignDoktype` passed. */
export function mapItemRow(row: unknown[]): ItemRow {
  return { ...mapVorlageRow(row), doktyp: row[DOKTYP_COLUMN] as ItemDoktyp, vhg: asString(row[VHG_COLUMN]), voteCarried: votedFor(row) }
}

/**
 * The Klubs list 101 appends to an Antrag's Betreff — „ORF-Gesetz, Änderung
 * (ÖVP, SPÖ, NEOS)" (read 09.11.2026: every one of GP XXVIII's 183
 * selbständigen Anträge ends in such a list, no Vorlage does). Known codes
 * only, so a title that really ends in parentheses („… (EU)") keeps them.
 */
const CLUB_SUFFIX = /\s*\(((?:ÖVP|SPÖ|FPÖ|NEOS|GRÜNE|JETZT|PILZ|STRONACH|BZÖ|LIF)(?:,\s*(?:ÖVP|SPÖ|FPÖ|NEOS|GRÜNE|JETZT|PILZ|STRONACH|BZÖ|LIF))*)\)\s*$/

/**
 * The suffix's words by the names the site gives the Klubs (`CLUB_NAMES`,
 * the vote records' own): the same, except the Liberales Forum, whose
 * suffix reads „LIF".
 */
const SUFFIX_KLUB_NAME: Readonly<Record<string, string>> = { LIF: 'Liberales Forum' }

/** An Antrag's Betreff without the Klubs list 101 appends (also read by `scripts/corpus/begutachtungSkipped.ts`). */
export function withoutClubs(title: string): string {
  return title.replace(CLUB_SUFFIX, '')
}

/**
 * The Klubs whose members moved an Antrag, read off the suffix list 101
 * appends to its Betreff (17.12.2026, maintainer's decision: the list's rows
 * name their movers). A set, each Klub once, in German collation („NEOS,
 * ÖVP, SPÖ" for „(ÖVP, SPÖ, NEOS)", `sortKlubs`), as `/zahlen` groups the
 * movers of the record's „Eingebracht von" (`moverClubsOf`); measured
 * against those records on 17.12.2026: the same set on 183 of 183 Anträge of
 * GP XXVIII and on 895 of 895 of GP XXVII (records cached 14.11.2026). Null
 * where the Betreff ends in no such list: the row then names no Klub.
 */
export function clubsOfBetreff(title: string): string[] | null {
  const m = CLUB_SUFFIX.exec(title)
  if (!m?.[1]) return null
  const names = m[1].split(',').map((code) => SUFFIX_KLUB_NAME[code.trim()] ?? code.trim())
  return sortKlubs([...new Set(names)])
}

/**
 * One Antrag row of list 101 — the Vorlage mapper, with the movers' Klubs
 * taken off the title and kept apart (`moverClubs`). Off the title because
 * the title check against list 81 (`findPrecedingDraft`) was calibrated on
 * titles without them, and party names there would only LOWER the
 * similarity — the direction in which a row says „ohne Begutachtung" too
 * readily. Kept apart since 17.12.2026: the row names who brought it in.
 */
export function mapAntragRow(row: unknown[]): AntragListRow {
  const v = mapVorlageRow(row)
  return {
    ...v,
    title: withoutClubs(v.title),
    parliamentUrl: absolutizeUrl(asString(row[14])) ?? `${PARLIAMENT_BASE}/gegenstand/${v.gp}/A/${v.inr}`,
    voteCarried: votedFor(row),
    moverClubs: clubsOfBetreff(v.title),
  }
}

/** Column 31 of list 101: the third-reading vote, `1` where it carried (`docs/api-exploration.md`, „List 101"). */
export const VOTE_COLUMN = 31

/** Whether a row's third reading carried (`VOTE_COLUMN`). */
function votedFor(row: unknown[]): boolean {
  return row[VOTE_COLUMN] === '1' || row[VOTE_COLUMN] === 1
}

/**
 * An Antrag row: the Vorlage row, whether its third reading carried
 * (14.11.2026, `/api/antraege`) and who moved it (17.12.2026). Of the vote
 * only the result, never the clubs' votes beside it. `voteCarried` is false
 * where the column is empty: no vote yet, or none ever.
 */
export interface AntragListRow extends VorlageRow {
  voteCarried: boolean
  /** The movers' Klubs as a set, from the Betreff's suffix (`clubsOfBetreff`); null where it carries none. */
  moverClubs: string[] | null
}
