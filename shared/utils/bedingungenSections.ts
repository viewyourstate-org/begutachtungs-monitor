/**
 * Whether `/zahlen` shows its section „Nach Ministerium" (30.11.2026,
 * maintainer's decision).
 *
 * The page went live without it. The four sections above it count the
 * period and name no single body; the two tables of this one name thirteen,
 * each with its figures. Every ministry is sent its row first and has two
 * weeks to report an error before the row is public, so a body named here
 * does not learn of its figures from the page, and an error is corrected
 * before readers meet it. The mail names the day the section appears; it
 * appears that day whatever is answered, so the notice is no request for a
 * sign-off (`docs/decisions/framing.md`, „A section of `/zahlen` that names
 * bodies").
 * Set on 16.12.2026, the day the mails of 30.11.2026 named, after every
 * reported error had been checked at the document.
 *
 * A SWITCH SET BY HAND, NEVER A DATE. A reported error has to be checked at
 * the document and may change the record first; a section that appeared by
 * the calendar would appear unattended. Setting it to `true` is the whole
 * change: the section, the clause „auch je Ministerium" in the page's
 * description and on `/daten` follow, and `tests/bedingungen.test.ts` names
 * what has to be true before.
 *
 * WHAT IT DOES NOT HIDE. The record (`shared/data/bedingungen.json`) keeps
 * the rows, so they stand in the public repository and in the page's script;
 * the switch decides what a reader of the page sees. The nine Vorlagen
 * tabled before the end of the Frist keep their ministry in the folded list
 * of `#vorlage`, as every row of a draft on the site names its sender.
 *
 * A module of its own, without the record: `daten.ts` reads it too, and the
 * header and every page under „Daten" import that.
 */
import { formatDateDe } from './format'

export const MINISTRIES_SECTION_LIVE: boolean = true

/**
 * The page's questions in the order of its sections, for its description
 * (`bedingungenDescriptionDe`) and `/daten`'s line (`daten.ts`): one
 * wording, so the two cannot drift, and here, without the record, for the
 * same reason as the switch. The time in Parliament since 06.12.2026, after
 * the Begutachtung it stands behind on the page; what became of the drafts
 * since 17.12.2026, after the Vorlage's account.
 */
export const BEDINGUNGEN_QUESTIONS_DE =
  'Gab es eine Begutachtung, wie viel Zeit blieb Gesetzen ohne sie im Parlament, wie lang war die Begutachtungsfrist, kam die Regierungsvorlage vor ihrem Ende, sagt sie, was sie übernommen hat, und was wurde aus den Entwürfen'

/** „, auch je Ministerium": the clause a description of `/zahlen` carries while the section stands on the page. */
export function alsoByMinistryDe(live: boolean = MINISTRIES_SECTION_LIVE): string {
  return live ? ', auch je Ministerium' : ''
}

/**
 * A MINISTRY'S PREVIEW OF ITS OWN ROW (30.11.2026, maintainer's decision):
 * `/zahlen?vorschau=<key>#ministerien` renders the section with the one row
 * the key stands for, so a ministry checks its figures in the form they will
 * appear in, and sees no other ministry's row before that ministry has had
 * its two weeks. The address stands in the mail to the ministry and is
 * linked nowhere; with a key in it the page asks search engines to leave it
 * out.
 *
 * THE KEYS ARE NO SECRET AND PROTECT NOTHING. The rows stand in the record
 * beside this file, in the same public repository. A key only keeps one
 * ministry's address from becoming another's by changing a word in it, which
 * a readable name („bmf") would invite. So they stand here, in the open, and
 * not in the server's configuration, where they would be one more thing to
 * operate and would hide nothing the repository does not show.
 *
 * Once the switch is set, a key does nothing: the address a ministry was
 * sent opens the whole section, for good, and the keys and the note below
 * can go.
 */
export const MINISTRY_PREVIEW_KEYS: Readonly<Record<string, string>> = Object.fromEntries([
  ['3kcu5bwe', 'BKA'],
  ['t864ur3w', 'BMASGPK'],
  ['7sw6mgxm', 'BMB'],
  ['7q87h9kd', 'BMF'],
  ['b736kvzp', 'BMFWF'],
  ['q3bcsjem', 'BMI'],
  ['np5vbzfq', 'BMIMI'],
  ['yc2dhdg7', 'BMJ'],
  ['m4mn3axs', 'BMLUK'],
  ['f8znxa94', 'BMLV'],
  ['duapy8wa', 'BMWET'],
  ['ezma5uv3', 'BMWKMS'],
  ['4c68fexp', 'BMEIF'],
])

/** The query parameter that carries a key: `/zahlen?vorschau=<key>`; a Klub's key too (`previewKlubOf`). */
export const MINISTRY_PREVIEW_PARAM = 'vorschau'

/**
 * The ministry code a `vorschau` value stands for, or null: for an unknown
 * value, a repeated parameter, and always once the section is live.
 */
export function previewMinistryOf(value: unknown, live: boolean = MINISTRIES_SECTION_LIVE): string | null {
  if (live || typeof value !== 'string') return null
  // An own key only: „constructor" is a property of every object.
  if (!Object.prototype.hasOwnProperty.call(MINISTRY_PREVIEW_KEYS, value)) return null
  return MINISTRY_PREVIEW_KEYS[value] ?? null
}

/**
 * The two days the mails to the ministries name. Copy, never a trigger: the
 * section appears when the switch is set by hand (above).
 */
export const MINISTRIES_HINTS_UNTIL = '2026-12-14'
export const MINISTRIES_ANNOUNCED_FOR = '2026-12-16'

/**
 * The note above a ministry's preview, its first word set in medium as a
 * gap sentence's lead word is. `ministry` is the record's full name, which
 * takes „das": a Bundesministerium, the Bundeskanzleramt, a Büro
 * (`tests/bedingungen.test.ts` holds every name to that).
 */
export function previewNoteDe(ministry: string): { lead: string; rest: string } {
  return {
    lead: 'Vorschau',
    rest: `für das ${ministry}, noch nicht veröffentlicht. Ab ${formatDateDe(MINISTRIES_ANNOUNCED_FOR)} stehen hier alle Ministerien, nach dem Namen geordnet. Fehler bitte bis ${formatDateDe(MINISTRIES_HINTS_UNTIL)} melden.`,
  }
}

/**
 * Whether `/zahlen` shows its two figures by Klub (05.12.2026): the Anträge
 * in the Nationalrat by the Klubs that moved them, the figure that names
 * Klubs (`docs/decisions/framing.md`, „A Klub is named where the source
 * names it"). Held back as the ministries' section is, for the same reason:
 * a body named with its figures does not learn of them from the page, and an
 * error it reports is checked at the document and corrected in the record
 * first. A SWITCH SET BY HAND, NEVER A DATE, as `MINISTRIES_SECTION_LIVE`:
 * setting it to `true` is the whole change, and the clause „auch nach
 * Klubs" in the page's description and on `/daten` follows. So must
 * `docs/decisions/legal.md`, whose `/zahlen` entry names the Klubs' figure
 * „once that section is live": by hand, in the same change. The record keeps
 * the rows either way; the switch decides what a reader of the page sees.
 */
export const KLUBS_SECTION_LIVE: boolean = false

/** „, auch nach Klubs": the clause a description of `/zahlen` carries while the Klubs' figure stands on the page. */
export function alsoByKlubDe(live: boolean = KLUBS_SECTION_LIVE): string {
  return live ? ', auch nach Klubs' : ''
}

/**
 * A KLUB'S PREVIEW OF ITS OWN ROWS (05.12.2026), the ministries' preview for
 * the Klubs: `/zahlen?vorschau=<key>` renders the figure with the rows that
 * name that Klub. One parameter serves both: a key is a ministry's or a
 * Klub's, never both (`tests/bedingungen.test.ts`). The keys stand in the
 * open for the reason the ministries' do (above): the rows stand in the
 * record beside this file, and a key only keeps one Klub's address from
 * becoming another's by changing a word in it. Once the switch is set, a key
 * does nothing. One key per Klub of GP XXVIII, by the names the vote records
 * write (`KLUB_NAMES`).
 */
export const KLUB_PREVIEW_KEYS: Readonly<Record<string, string>> = Object.fromEntries([
  ['g9ep4r4o', 'ÖVP'],
  ['rvinqgpo', 'SPÖ'],
  ['73q3xlwj', 'FPÖ'],
  ['xaj7hp6f', 'NEOS'],
  ['mdjnav88', 'GRÜNE'],
])

/**
 * The Klub a `vorschau` value stands for, or null: for an unknown value
 * (a ministry's key included), a repeated parameter, and always once the
 * figure is live.
 */
export function previewKlubOf(value: unknown, live: boolean = KLUBS_SECTION_LIVE): string | null {
  if (live || typeof value !== 'string') return null
  // An own key only: „constructor" is a property of every object.
  if (!Object.prototype.hasOwnProperty.call(KLUB_PREVIEW_KEYS, value)) return null
  return KLUB_PREVIEW_KEYS[value] ?? null
}

/**
 * The two days the mails to the Klubs will name, set by the maintainer;
 * null until then, and the note says neither. Copy, never a trigger: the
 * figure appears when the switch is set by hand.
 */
export const KLUBS_HINTS_UNTIL: string | null = null
export const KLUBS_ANNOUNCED_FOR: string | null = null

/**
 * The note above a Klub's preview, its first word set in medium as a gap
 * sentence's lead word is: „Vorschau für die Zeilen mit ÖVP, noch nicht
 * veröffentlicht." and, once both days are set, the ministries' two
 * sentences. The days are parameters so a test can read the sentence with
 * them; the page passes none.
 */
export function previewKlubNoteDe(
  klub: string,
  announcedFor: string | null = KLUBS_ANNOUNCED_FOR,
  hintsUntil: string | null = KLUBS_HINTS_UNTIL,
): { lead: string; rest: string } {
  const days = announcedFor && hintsUntil
    ? ` Ab ${formatDateDe(announcedFor)} stehen hier alle Klubs, nach dem Namen geordnet. Fehler bitte bis ${formatDateDe(hintsUntil)} melden.`
    : ''
  return { lead: 'Vorschau', rest: `für die Zeilen mit ${klub}, noch nicht veröffentlicht.${days}` }
}
