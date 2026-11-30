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
 * sign-off (`docs/decisions/framing.md`, „The page `/zahlen`").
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
export const MINISTRIES_SECTION_LIVE: boolean = false

/** „, auch je Ministerium": the clause a description of `/zahlen` carries while the section stands on the page. */
export function alsoByMinistryDe(live: boolean = MINISTRIES_SECTION_LIVE): string {
  return live ? ', auch je Ministerium' : ''
}
