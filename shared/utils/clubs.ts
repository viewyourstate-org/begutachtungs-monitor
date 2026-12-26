/**
 * Parliament's club codes (`frak_code`, `vote.result[].code`) and the names
 * the vote record itself carries for them (`vote.result[].text`), read on
 * every GP-XXVIII law of the Vorlagen' pages: this period and the one before.
 *
 * The clubs of earlier periods since 15.11.2026, each read off a vote record
 * of its time and written as Parliament writes it there: B „BZÖ" (300 d.B.
 * XXIII, 2200 d.B. XXIV), T „STRONACH" (2200 d.B. XXIV, 100 d.B. XXV), P
 * „PILZ" (100 d.B. XXVI), J „JETZT" (560 d.B. XXVI); L „Liberales Forum"
 * from the speakers' tables (below). Code „A" stands on
 * members without a club (13 presenters of Petitionen) and in no vote
 * record; it stays out of this table, and a speech's Klub cell reads it
 * „ohne Klub" (`WITHOUT_KLUB_LETTER`). It is the Bundesrat's „OF"
 * („ohne Fraktion"): list 101 writes „OF" for the presenters with `frak_code`
 * „A" of PET-BR 23, 24 and 40, and the Bundesrat's „mehrstimmig (dafür: V,
 * G, tlw. A; …)" puts „A" where its club lists put „OF". No Klub either
 * way, so not in this table; a vote line keeps them apart
 * (`KlubVote.withoutKlub`, 05.12.2026).
 *
 * One table for every reader of a club code — an Antrag's movers
 * (`moverClubsOf`), an adopted Abänderungsantrag's (`amendmentMoverClubsOf`,
 * 05.12.2026), the members who hand in a Petition (`anliegenView`) and the
 * vote lines of an Anliegen's steps and the Bundesrat's decisions
 * (`readClubVote`, 13.12.2026), where a name written out stays as it stands.
 * A code the table does not know is left out by its readers rather than
 * shown as a bare letter.
 *
 * Pure module: both runtimes and vitest read it.
 */
import { LAND_NAME } from './laender'

export const CLUB_NAMES: Readonly<Record<string, string>> = {
  V: 'ÖVP',
  S: 'SPÖ',
  F: 'FPÖ',
  N: 'NEOS',
  G: 'GRÜNE',
  B: 'BZÖ',
  T: 'STRONACH',
  P: 'PILZ',
  J: 'JETZT',
  // Liberales Forum (08.12.2026): in the speakers' tables of its time,
  // „(L)" (15 speeches in the caches, first readings and plenary), and in
  // the vote lines of the Anliegen of GP XX and XXI („dagegen: F, L, GRÜNE",
  // 13.12.2026). No law's vote record in the caches carries the code, so the
  // name is the Klub's own, written out, not an abbreviation of ours.
  L: 'Liberales Forum',
}

/**
 * The Bundesrat's Land codes, as its speakers' tables write them after the
 * club („(V/W)", „(F/St)"; read 08.12.2026 over the caches: B, K, N, O, S,
 * St, T, V, W), by the names the site gives the Länder (`LAND_NAME`).
 */
export const BUNDESRAT_LAND_NAMES: Readonly<Record<string, string>> = {
  B: LAND_NAME.bgld,
  K: LAND_NAME.ktn,
  N: LAND_NAME.noe,
  O: LAND_NAME.ooe,
  S: LAND_NAME.sbg,
  St: LAND_NAME.stmk,
  T: LAND_NAME.t,
  V: LAND_NAME.vbg,
  W: LAND_NAME.w,
}

/** The Klubs by the names the vote records write them (`CLUB_NAMES`'s values). */
export const KLUB_NAMES: ReadonlySet<string> = new Set(Object.values(CLUB_NAMES))

/**
 * „OF" („ohne Fraktion"): the Bundesrat's members without a Klub, as its
 * vote lines of GP XXVII write them (166 times on 162 records, always on one
 * side only; none in XXVIII). No Klub, so never in a Klub list: a vote keeps
 * the side they voted on (`KlubVote.withoutKlub`, maintainer's decision
 * 05.12.2026). The letter code of the same members is „A" — the Bundesrat's
 * „mehrstimmig (dafür: V, G, tlw. A; …)" and the presenters of PET-BR 23,
 * 24 and 40, whose `frak_code` „A" list 101 writes „OF".
 */
export const WITHOUT_KLUB_CODE = 'OF'

/**
 * „A": the same members' letter code (above), and the code of the speakers'
 * tables for everyone who speaks without a Klub — members who left theirs,
 * and on the Regierungsbank non-party ministers, the President of the
 * Rechnungshof and the Volksanwältinnen und Volksanwälte (963 speeches in
 * the caches, 08.12.2026; „OF" none). Read as „ohne Klub" in a speech's
 * Klub cell (`speakerAffiliationDe`), as „OF" is.
 */
export const WITHOUT_KLUB_LETTER = 'A'

/**
 * Other spellings a Landtag's register of motions prints for a Klub, each to
 * the name the site gives it (`CLUB_NAMES`), so that one Klub is never two.
 * Only spellings read in a register: Vorarlberg's „VP" (beside „ÖVP" in the
 * same line, „VP; FPÖ; ÖVP"), „Die Grünen" (Vorarlberg, Salzburg) and
 * „Grüne" (Steiermark). A vote's words stay the record's own
 * (`docs/decisions/laender.md`).
 */
const KLUB_SPELLINGS: ReadonlyMap<string, string> = new Map([
  ['VP', 'ÖVP'],
  ['Die Grünen', 'GRÜNE'],
  ['Grüne', 'GRÜNE'],
])

/** A Klub as a Landtag's register writes it → the site's name for it; any other name as it stands. */
export function klubNameOf(name: string): string {
  return KLUB_SPELLINGS.get(name) ?? name
}

/** Klub names in German collation: FPÖ, GRÜNE, NEOS, ÖVP, SPÖ. */
export function sortKlubs(klubs: readonly string[]): string[] {
  return [...klubs].sort((a, b) => a.localeCompare(b, 'de'))
}

/**
 * A set of Klubs' name, the key it is ordered and matched by: „NEOS, ÖVP,
 * SPÖ" (`/zahlen`'s rows of movers, and since 17.12.2026 the Bund's list's
 * „Eingebracht von"). Sort it first (`sortKlubs`).
 */
export function klubsKey(klubs: readonly string[]): string {
  return klubs.join(', ')
}

/** The verb of a mover's act, in a row's note (`MOVERS_DE.movedBy` on `/zahlen`, the Bund's list). */
export const MOVED_BY_DE = 'eingebracht von'

/** The verb before one committee: „eingebracht vom Justizausschuss". */
const MOVED_BY_ONE_DE = 'eingebracht vom'

/**
 * A committee's motion by its mover, never a Klub: the committee its record
 * names, „eingebracht vom Budgetausschuss", or „eingebracht von einem
 * Ausschuss" where the record does not say which. The Bund's list's row
 * (`committeeMoverDe`) and the detail page's byline (`itemBylineDe`, which
 * adds „des Nationalrates" and starts the sentence) read it.
 */
export function committeeMovedByDe(committee: string | null | undefined): string {
  return committee ? `${MOVED_BY_ONE_DE} ${committee}` : `${MOVED_BY_DE} einem Ausschuss`
}

/** A group's name: „GRÜNE", „GRÜNE und ÖVP", „NEOS, ÖVP und SPÖ" — the record's order, German collation. */
export function klubsDe(klubs: readonly string[]): string {
  if (klubs.length <= 1) return klubs[0] ?? ''
  return `${klubs.slice(0, -1).join(', ')} und ${klubs[klubs.length - 1]}`
}

/**
 * Who moved a motion of deputies, as its detail page's byline under the
 * title: „Eingebracht von Abgeordneten von NEOS, ÖVP und SPÖ" — a Bund
 * Antrag (`itemBylineDe`) and a Landtag's motion (`LandAntragPage`, 20.12.2026)
 * in one wording. Without Klubs „Eingebracht von Abgeordneten". Never a
 * deputy's name (`docs/decisions/legal.md`).
 */
export function deputiesBylineDe(klubs: readonly string[] | null | undefined): string {
  return klubs?.length ? `Eingebracht von Abgeordneten von ${klubsDe(klubs)}` : 'Eingebracht von Abgeordneten'
}

/**
 * A group's Klubs by their act: „eingebracht von NEOS, ÖVP und SPÖ"
 * (`/zahlen`'s fold of laws, 06.12.2026; an Initiativantrag's row on the
 * Bund's list, 17.12.2026). A bare name read as who passed the law. Null
 * for a row without Klubs (a committee's motion, the Bundesrat's): its
 * kind word already says who moved it.
 */
export function moversNoteDe(klubs: readonly string[]): string | null {
  return klubs.length ? `${MOVED_BY_DE} ${klubsDe(klubs)}` : null
}
