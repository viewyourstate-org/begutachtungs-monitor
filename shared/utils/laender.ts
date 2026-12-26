/**
 * The Länder the monitor reads, and the reader's choice among them
 * (22.10.2026).
 *
 * The choice is one value with two carriers: `?quellen=bund,sbg` in the URL, so a
 * shared link shows the same list, and a cookie, so the server renders the
 * list already chosen and nothing jumps after hydration. The URL wins where
 * it is given.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import { isClosedSource } from './closedSources'
import { listDe } from './draftList/listDe'
import { gapDe, type GapKind } from './gaps'
import { landPagePath } from './pagePaths'
import type { DraftStation, LandCode, LandConsultation, LandDraftKind, LandLandtag, LandStageGap, LandTextStation } from '../types'

/**
 * How long RIS's consolidation may trail a Landesgesetzblatt's Kundmachung
 * before „noch nicht eingearbeitet" stops being the likely reading — the
 * list's facts (`landFassungFacts`) and the § comparison
 * (`landLawChangesService.ts`) by one number.
 */
export const LAND_CONSOLIDATION_DAYS = 60

/** Display order — the order the chips stand in: alphabetical, as the Länder are listed everywhere. */
export const LAND_CODES: readonly LandCode[] = ['bgld', 'ktn', 'noe', 'ooe', 'sbg', 'stmk', 't', 'vbg', 'w']

/**
 * The Länder whose RIS records say whether a law came into the Landtag as a
 * Regierungsvorlage or as an Antrag (`routeOf` in
 * `server/utils/laender/landLaws.ts`, the survey of 10.11.2026): Salzburg,
 * Burgenland, Vorarlberg and Steiermark both ways, Oberösterreich until
 * 2024, Wien Anträge only. Kärnten, Niederösterreich and Tirol name neither
 * (measured 18.12.2026, `docs/research/landtag-initiativantraege.md`).
 */
export const LAND_ROUTE_IN_RIS: readonly LandCode[] = ['bgld', 'ooe', 'sbg', 'stmk', 'vbg', 'w']

export const LAND_NAME: Record<LandCode, string> = {
  bgld: 'Burgenland',
  ktn: 'Kärnten',
  noe: 'Niederösterreich',
  ooe: 'Oberösterreich',
  sbg: 'Salzburg',
  stmk: 'Steiermark',
  t: 'Tirol',
  vbg: 'Vorarlberg',
  w: 'Wien',
}

/** The usual short forms, for a head too narrow for the names (`VisionZehnKopf`). */
export const LAND_SHORT: Record<LandCode, string> = {
  bgld: 'Bgld', ktn: 'Ktn', noe: 'NÖ', ooe: 'OÖ', sbg: 'Sbg', stmk: 'Stmk', t: 'Tirol', vbg: 'Vbg', w: 'Wien',
}

/**
 * The Länder whose drafts are not read (`closedSources.ts`, 24.12.2026):
 * each stands in the lists by its state and its reason alone
 * (`landDraftsClosedDe`), and its laws come from RIS all the same.
 */
export const LAND_DRAFTS_CLOSED: readonly LandCode[] = LAND_CODES.filter((land) => isClosedSource(`entwuerfe-${land}`))

/**
 * The Länder whose Gesetzesentwürfe alone are not read (Tirol since
 * 26.12.2026): its Verordnungsentwürfe come from a source of their own and
 * go on. So the Land reads wherever a list holds both, with a sentence on
 * what is missing beside its rows, and is not read where only a running
 * draft counts: the Verordnungen carry no Frist (`fristUnknown`).
 */
export const LAND_LAW_DRAFTS_CLOSED: readonly LandCode[] = isClosedSource('gesetzentwuerfe-t') ? ['t'] : []

/** The Länder of either kind: what a page may not say of a Land whose Gesetzesentwürfe it does not have. */
export const LAND_DRAFTS_MISSING: readonly LandCode[] = LAND_CODES.filter((land) => LAND_DRAFTS_CLOSED.includes(land) || LAND_LAW_DRAFTS_CLOSED.includes(land))

/**
 * What is missing of a Land whose drafts are not read, and why: the words
 * after „Nicht im Monitor", without the full stop, since the way to the
 * Land's own list may follow (`landLookUpParts`). The reason names the Land
 * again, since other gaps can stand between the two (`mergeGaps.ts`).
 */
export function landDraftsClosedDe(land: LandCode): string {
  if (LAND_LAW_DRAFTS_CLOSED.includes(land)) {
    return `Gesetzesentwürfe aus ${LAND_NAME[land]}. Das Land ${LAND_NAME[land]} verlangt für die Weiterverwendung einen Antrag, und seine Zustimmung steht noch aus`
  }
  return `Entwürfe aus ${LAND_NAME[land]}. Die Website des Landes ${LAND_NAME[land]} ist für Programme gesperrt`
}

/** The same as a finished sentence, for a page or a feed that adds no way to the Land's list. */
export const landDraftsClosedGapDe = (land: LandCode): string => gapDe('outOfScope', `${landDraftsClosedDe(land)}.`)

/** That sentence for every Land of either kind, in display order. */
export const LAND_DRAFTS_MISSING_GAPS_DE: readonly string[] = LAND_DRAFTS_MISSING.map(landDraftsClosedGapDe)

/** The state of a Land no answer speaks of: not read where its drafts are not, else not to be had just now, never as none open. */
export function unansweredLandState(land: LandCode): 'unavailable' | 'outOfScope' {
  return LAND_DRAFTS_CLOSED.includes(land) ? 'outOfScope' : 'unavailable'
}

/** „ außer Kärnten und Tirol", behind „der Länder" in a sentence on what the monitor found or did not find in the Länder's drafts; empty where all nine are read. A Land with its Verordnungen alone is left out too: the sentences speak of all its drafts. */
export const EXCEPT_CLOSED_DE = LAND_DRAFTS_MISSING.length ? ` außer ${listDe(LAND_DRAFTS_MISSING.map((land) => LAND_NAME[land]))}` : ''

/** The Länder whose drafts are read, as the pages speak of them together: „der neun Länder", with one that is not read named as left out. */
export function laenderReadDe(grammaticalCase: 'gen' | 'dat'): string {
  const [nine, some] = grammaticalCase === 'gen' ? ['der neun Länder', 'der Länder'] : ['den neun Ländern', 'den Ländern']
  return EXCEPT_CLOSED_DE ? `${some}${EXCEPT_CLOSED_DE}` : nine
}

/**
 * The Länder as a list of their drafts speaks of them: „der Länder außer
 * Kärnten, aus Tirol nur die Verordnungsentwürfe". Elsewhere a Land whose
 * Gesetzesentwürfe are not read is left out by name (`laenderReadDe`); here
 * its Verordnungsentwürfe stand among the rows.
 */
export function laenderListedDe(): string {
  if (!LAND_LAW_DRAFTS_CLOSED.length) return laenderReadDe('gen')
  const namesOf = (lands: readonly LandCode[]) => listDe(lands.map((land) => LAND_NAME[land]))
  return `${LAND_DRAFTS_CLOSED.length ? `der Länder außer ${namesOf(LAND_DRAFTS_CLOSED)}` : 'der neun Länder'}, aus ${namesOf(LAND_LAW_DRAFTS_CLOSED)} nur die Verordnungsentwürfe`
}

/** The host a Land's documents come from, as the document list names it. */
export const LAND_HOST: Record<LandCode, string> = {
  bgld: 'bgld.gv.at',
  ktn: 'ktn.gv.at',
  noe: 'noe.gv.at',
  ooe: 'land-oberoesterreich.gv.at',
  sbg: 'service.salzburg.gv.at',
  // The Landtag's PALLAST: the Land files its drafts there (`steiermark.ts`).
  stmk: 'pallast2.stmk.gv.at',
  t: 'tirol.gv.at',
  vbg: 'vorarlberg.at',
  w: 'wien.gv.at',
}

/** The Land's path segment under `/laender/` — its name, as a reader types it. */
export const LAND_SLUG: Record<LandCode, string> = {
  bgld: 'burgenland',
  ktn: 'kaernten',
  noe: 'niederoesterreich',
  ooe: 'oberoesterreich',
  sbg: 'salzburg',
  stmk: 'steiermark',
  t: 'tirol',
  vbg: 'vorarlberg',
  w: 'wien',
}

/** The monitor's page of a Land's draft, from its id (`sbg-35442`): `/laender/salzburg/entwuerfe/35442`. */
export function landDraftPath(land: LandCode, id: string): string {
  return landPagePath(LAND_SLUG[land], 'entwurf', id.slice(id.indexOf('-') + 1))
}

/** A Landesgesetz's own page: `/laender/salzburg/gesetze/2026/57`. */
export function landLawPath(land: LandCode, law: { year: number; number: number }): string {
  return landPagePath(LAND_SLUG[land], 'gesetz', law.year, law.number)
}

/** A law's name for a row or a heading: RIS's Kurztitel without the separators it leaves at the end („…; Erlassung; "), else the title. */
export function landLawName(law: { shortTitle: string | null; title: string }): string {
  return law.shortTitle?.replace(/[;,\s]+$/, '') || law.title
}

/**
 * Where the lists' drafts come from: the Bund (Parliament's list and RIS),
 * and each Land the monitor reads. A list's sources are fixed by its page
 * since 10.12.2026 (the lists are by level); the codes name a feed's source
 * and an old link's choice (`SOURCE_PARAM`).
 */
export type SourceCode = 'bund' | LandCode

/** Display order: the Bund first, then the Länder. */
export const SOURCE_CODES: readonly SourceCode[] = ['bund', ...LAND_CODES]

export const SOURCE_NAME: Record<SourceCode, string> = { bund: 'Bund', ...LAND_NAME }

/** A source as an address or an anchor names it: the Land's slug, `bund` for the Bund. */
export function sourceSlug(source: SourceCode): string {
  return source === 'bund' ? 'bund' : LAND_SLUG[source]
}

/**
 * The URL parameter that carried a choice of sources (22.10.2026). Nothing
 * on the site chooses sources any more (10.12.2026: the lists are by level,
 * and the homepage's Länder chips and their cookie went); an old link that
 * names some is sent on to the level they name (`listPathOfSources`).
 */
export const SOURCE_PARAM = 'quellen'

/**
 * `"bund,sbg"` → the known codes in display order, unknown ones dropped.
 * Null for a missing value or one that names no known source.
 */
export function parseSourceList(value: string | null | undefined): SourceCode[] | null {
  if (value === null || value === undefined) return null
  const wanted = new Set(value.split(',').map((v) => v.trim().toLowerCase()))
  const codes = SOURCE_CODES.filter((code) => wanted.has(code))
  return codes.length ? codes : null
}

/**
 * The short name a Land's title ends with, as the row's title: „Verordnung
 * der Salzburger Landesregierung, mit der pensionsrechtliche Bestimmungen
 * erlassen werden (Pensionsverordnung 2027)" → „Pensionsverordnung 2027".
 * The way RIS rows show their Kurztitel; the whole title stays on hover.
 * Null where the title names none — then it stands whole.
 */
export function landShortTitle(title: string): string | null {
  const name = /\(([^()]{4,80})\)\s*$/.exec(title)?.[1]?.trim()
  return name && /^\p{Lu}/u.test(name) && !/^Anlage\b/.test(name) ? name : null
}

/**
 * The keys of a Land draft page's lazy requests (23.10.2026), as the Bund's
 * (`lawDiffKey`): each comparison reads its own answer, and „Was das Land begründet" reads the
 * Erläuterungen the Textgegenüberstellung shows at its §§, from one request.
 * Without a key Nuxt keys a fetch by its call site — two components asked
 * twice for one document, and one component in four comparisons shared one
 * answer meant for one of them.
 */
export function landDiffKey(land: LandCode, number: string, from: LandTextStation, to: LandTextStation): string {
  return `land-diff:${land}:${number}:${from}>${to}`
}

export function landReasoningKey(land: LandCode, number: string): string {
  return `land-reasoning:${land}:${number}`
}

export function landExplanationsKey(land: LandCode, number: string): string {
  return `land-erlaeuterungen:${land}:${number}`
}

/**
 * The name a group of a Land's comparison carries (23.10.2026). The law text
 * names itself by its promulgation title — „Gesetz vom ………………, mit dem das
 * Salzburger Raumordnungsgesetz 2009 geändert wird" in the draft and the
 * Vorlage, „11. Gesetz vom 4. Februar 2026, mit dem …" in the
 * Landesgesetzblatt — so one law stood under three names in three
 * comparisons, two of them with blanks. Without the date, its blanks and the
 * Landesgesetzblatt's running number it is the title the draft carries.
 */
export function landLawGroupTitle(title: string): string {
  return title
    .replace(/^\d+\.\s+(?=(?:Landes)?(?:verfassungs)?(?:Gesetz|Verordnung|Kundmachung))/iu, '')
    .replace(/\s+vom\s+(?:[.…_\s]{3,}|\d{1,2}\.\s*\p{L}+\s+\d{4})(?=\s*,|\s+(?:über|zur|zum|betreffend|mit|des|der)\b)/u, '')
    .trim()
}

/**
 * What each Land says about publishing the Stellungnahmen it receives, in
 * its own terms; null where its page says nothing (Wien). Vorarlberg's rule
 * read 14.11.2026 (docs/research/datenlage-pruefung.md).
 */
const LAND_PUBLICATION_NOTE: Record<LandCode, string | null> = {
  bgld: 'Das Land veröffentlicht Stellungnahmen bei den abgeschlossenen Begutachtungen.',
  noe: 'Das Land veröffentlicht die Stellungnahmen auf der Website des NÖ Landtags; die von Privatpersonen mit Namen nur nach deren ausdrücklicher Zustimmung.',
  stmk: 'Das Land veröffentlicht die eingelangten Stellungnahmen beim Entwurf im Landtag.',
  vbg: 'Das Land veröffentlicht die Stellungnahmen auf seiner Website; die von Privatpersonen nur mit deren Einwilligung.',
  ktn: 'Das Land veröffentlicht die Stellungnahmen nach dem Ende der Begutachtung; die von Privatpersonen nur mit deren Einwilligung, die von Organisationen und öffentlichen Stellen auch ohne.',
  ooe: 'Das Land veröffentlicht die Stellungnahmen, sobald die Regierungsvorlage vorliegt; die von Privatpersonen nur mit deren Einwilligung.',
  sbg: 'Das Land veröffentlicht eine Stellungnahme nur mit Zustimmung derer, die sie einreichen.',
  t: 'Das Land veröffentlicht die eingelangten Stellungnahmen beim Gegenstand im Landtag.',
  w: null,
}
/** Where a Verordnungsentwurf's stand elsewhere or nowhere: Tirol's live in the IFG-Informationsregister, not in the Landtag's records; under none of Oberösterreich's 156 on 26.12.2026 did the Land publish any. */
const LAND_PUBLICATION_NOTE_VERORDNUNG: Partial<Record<LandCode, string>> = {
  t: 'Das Land veröffentlicht die Stellungnahmen im Informationsregister beim Entwurf.',
  ooe: 'Bei Verordnungsentwürfen hat das Land bisher keine Stellungnahmen veröffentlicht.',
}

export function landPublicationNote(land: LandCode, kind: LandDraftKind | undefined): string | null {
  return (kind === 'verordnung' ? LAND_PUBLICATION_NOTE_VERORDNUNG[land] : undefined) ?? LAND_PUBLICATION_NOTE[land]
}

/* The stations a Land's drafts can reach here. Oberösterreich's Landtag
 * records every step after the Begutachtung (`ooeStageOf`), Kärnten's pages
 * the Vorlage and the Beschluss (`ktnChainOf`). Steiermark's chain
 * (`stmkChainOf`, 17.12.2026): its index, filled in the background, gives a
 * list row without a Kundmachung the Vorlage (`stmkListStages`); the
 * Beschluss is read on the draft's page only, so no row stands under
 * „Parlament", and the Kundmachung stays the title search's. For the other
 * Länder the monitor finds the Kundmachung itself (`matchLgbl`) and nothing in
 * between — Tirol among them since 15.12.2026, when the reading of its
 * Landtag's record ended (the Landtag does not let programs read its
 * Landtagsevidenz, `server/utils/laender/tirol.ts`) — so under
 * „Regierungsvorlage" or „Parlament" alone they have no rows to give, and
 * the chip says why. Niederösterreich's page shows a draft only while its
 * Begutachtung runs (30.10.2026): nothing of it reaches a later station here.
 * Vorarlberg's page per Gesetzesvorhaben gives Vorlage, Beschluss and
 * Landesgesetzblatt under the draft (`vbgVorhaben.ts`, 26.12.2026). Shared by `/entwuerfe` and the homepage's boxes since
 * 30.10.2026, so a chip cannot be open in one and dashed in the other. */
export const LAND_FOLLOWED_STATIONS: Record<LandCode, readonly DraftStation[] | 'all'> = {
  bgld: ['begutachtung', 'bgbl'],
  ktn: 'all',
  noe: ['begutachtung'],
  ooe: 'all',
  sbg: ['begutachtung', 'bgbl'],
  stmk: ['begutachtung', 'rv', 'bgbl'],
  t: ['begutachtung', 'bgbl'],
  vbg: 'all',
  w: ['begutachtung', 'bgbl'],
}

/**
 * What a Land's committee leaves the monitor to compare the Vorlage with
 * (15.11.2026), for every Land whose Vorlage text the monitor reads:
 *
 *  - `inReport` — the committee's report carries the law text as the
 *    committee passed it (Oberösterreich): the page compares the Vorlage
 *    with the report.
 *  - `reportWithoutText` — the report is read and carries no law text
 *    (Salzburg, `texts/salzburgLandtag.ts`).
 *  - `reportNotRead` — the monitor reads no report of this Land. Tirol's
 *    Landtag lists a „Bericht und Antrag" with most of its Vorlagen
 *    (`tirol.ts` sets `report: null`); Kärnten's has no register, and
 *    whether it publishes its committees' reports is not checked
 *    (docs/research/landtagsregister.md, „Kärnten"); Vorarlberg's page per
 *    Gesetzesvorhaben names none. Never „the Land
 *    publishes none" without proof.
 *
 * Anywhere but `inReport` the page compares the Vorlage with the text the
 * Landtag passed, where the monitor reads it (`LAND_PLENUM_TEXT`), else
 * with the Kundmachung. One map for the pair `texts/stations.ts` builds and
 * the comparison's „Methode" (`MethodLandVergleich`). A Land absent from it
 * has no Vorlage text the monitor reads; should one reach the „Methode", it
 * says the weakest, `reportNotRead` (`landCommitteeSentenceDe`).
 */
export type LandCommitteeText = 'inReport' | 'reportWithoutText' | 'reportNotRead'

export const LAND_COMMITTEE_TEXT: Partial<Record<LandCode, LandCommitteeText>> = {
  ktn: 'reportNotRead',
  ooe: 'inReport',
  sbg: 'reportWithoutText',
  // The committee's „Bericht (§ 36 GeoLT)" stands under the Vorlage's EZ (1409/3); whether it
  // carries the law text is not read (17.12.2026): the Vorlage is held against the Beschluss's text.
  stmk: 'reportNotRead',
  // Eight „Bericht und Antrag“ of 2025–2026 read on 12.12.2026: a page of reasoning each, no law text.
  // Without effect since 15.12.2026, when the reading of Tirol's record ended (`LAND_PLENUM_TEXT`, `t`).
  t: 'reportWithoutText',
  vbg: 'reportNotRead',
}

/**
 * Whether the monitor reads the text a Landtag passed (12.12.2026): the
 * plenary's own text, before the editing for the Kundmachung — the station
 * `plenum`, named „Plenarfassung" as the Bund's (`LAW_STATION_LABEL`). Where
 * it does, and the plenary's step of a draft's record links that text
 * (`station: 'parlament'`), the page compares the Vorlage with it instead
 * of with the Kundmachung, which carries the editing for publication too
 * (`texts/stations.ts`); the „Methode" says which (`landCommitteeSentenceDe`).
 * A Land joins by its entry, once its reader links the text at that step.
 *
 *  - `t` — the Landtag's record lists „Gesetz nach Beschlussfassung im
 *    Landtag am …" with 20 of the 25 Vorlagen of 2025–2026 that carry a
 *    Regierungsvorlage document (15.11.2026). Measured against the
 *    Vorlage over the cached records (12.12.2026): 17 of 20 compared, 5 of
 *    944 units changed; 14 of these records against the Kundmachung: 20
 *    changed, 2 new, 14 removed. The two scans read as pages without text
 *    and are said as „Nicht lesbar" (`isOcrPage`, `withoutOcr` in
 *    `server/utils/laender/texts/read.ts`). Without effect since
 *    15.12.2026: nothing reads Tirol's record any more, so no step links
 *    the text (`server/utils/laender/tirol.ts`); kept, with the record's
 *    parser, for the day the Landtag allows programs to read it.
 *  - `ktn` — Kärnten's pages publish the Landtag's Beschlüsse and the step
 *    links them (`kaernten.ts`); not measured as a text, not read as one.
 *  - `stmk` — each Landtagsbeschluss in PALLAST carries the law as passed,
 *    a Beilage „Gesetzestext" in Word, and the chain links it at the
 *    plenary's step (`stmkLandtag.ts`, 17.12.2026). Read in both fixtures
 *    of 16. and 17.12.2026: EZ 363 (Beschluss Nr. 39, the Vorlage's file
 *    byte for byte: 6 of 6 units unchanged) and EZ 1409 (Nr. 477: 65 of 66
 *    unchanged, one editorial, a „§" the Vorlage had left out in § 33).
 *  - `vbg` — the „Gesetzesbeschluss" on the Land's page per Gesetzesvorhaben
 *    (`vbgVorhaben.ts`, 26.12.2026). Read in two: 51/2026 and 34/2025, all
 *    65 units as in the Vorlage.
 */
export const LAND_PLENUM_TEXT: Record<LandCode, boolean> = {
  bgld: false,
  ktn: false,
  noe: false,
  ooe: false,
  sbg: false,
  stmk: true,
  t: true,
  vbg: true,
  w: false,
}

/**
 * Whether the Landtag's texts the monitor reads come as Word documents
 * (17.12.2026): Steiermark's Vorlagen and Beschlüsse carry their law text
 * as .docx only (`server/utils/text/docxText.ts`); every other Land's are
 * PDF.
 */
export const LAND_WORD_TEXT: Record<LandCode, boolean> = {
  bgld: false,
  ktn: false,
  noe: false,
  ooe: false,
  sbg: false,
  stmk: true,
  t: false,
  vbg: false,
  w: false,
}

/**
 * Where the „Methode" of a Land's comparison says the texts come from
 * (`MethodLandVergleich`): the committee's report only where the monitor
 * reads it (`LAND_COMMITTEE_TEXT`: `inReport`, `reportWithoutText`), the
 * text the Landtag passed only where it reads that (`LAND_PLENUM_TEXT`),
 * Word only where the Landtag's texts come so (`LAND_WORD_TEXT`).
 */
export function landTextSourcesDe(land: LandCode): string {
  const committee = LAND_COMMITTEE_TEXT[land]
  const texts = [
    'Regierungsvorlage',
    ...(committee === 'inReport' || committee === 'reportWithoutText' ? ['Ausschussbericht'] : []),
    ...(LAND_PLENUM_TEXT[land] ? ['den Text, den der Landtag beschlossen hat,'] : []),
  ]
  const landtag = texts.length > 1 ? `${texts.slice(0, -1).join(', ')} und ${texts.at(-1)}` : texts[0]
  const format = LAND_WORD_TEXT[land] ? 'PDF oder Word' : 'PDF'
  return `Den Entwurf lesen wir aus dem PDF des Landes, ${landtag} aus den Dokumenten (${format}), die Landtag oder Land veröffentlichen, das kundgemachte Gesetz aus dem Landesgesetzblatt im Rechtsinformationssystem.`
}

/** What the Vorlage is held against where the committee's text is not, and the text the Landtag passed is not read either. */
const AGAINST_KUNDMACHUNG_DE = 'Wir vergleichen die Regierungsvorlage mit dem kundgemachten Gesetz; darin steckt dann auch die redaktionelle Bearbeitung für die Kundmachung.'

/** What the Vorlage is held against where the monitor reads the text the Landtag passed (`LAND_PLENUM_TEXT`). */
const AGAINST_PLENUM_DE = 'Wir vergleichen die Regierungsvorlage mit dem Text, den der Landtag beschlossen hat (Plenarfassung); darin stecken die Änderungen von Ausschuss und Landtag, die redaktionelle Bearbeitung für die Kundmachung noch nicht.'

/** The „Methode"'s sentence on the committee, one per state: a new state cannot fall through. */
export const LAND_COMMITTEE_SENTENCE_DE: Record<LandCommitteeText, string> = {
  inReport: 'Was der Ausschuss geändert hat, zeigen wir aus seinem Bericht: Er enthält den Gesetzestext.',
  reportWithoutText: `Was der Ausschuss geändert hat, zeigen wir hier nicht: Sein Bericht enthält den Gesetzestext nicht. ${AGAINST_KUNDMACHUNG_DE}`,
  reportNotRead: `Was der Ausschuss geändert hat, zeigen wir hier nicht: Den Bericht des Ausschusses lesen wir für dieses Land noch nicht. ${AGAINST_KUNDMACHUNG_DE}`,
}

/** The same, where the Vorlage is held against the text the Landtag passed: the committee's changes are in it, only not apart. */
export const LAND_PLENUM_SENTENCE_DE: Record<Exclude<LandCommitteeText, 'inReport'>, string> = {
  reportWithoutText: `Was der Ausschuss geändert hat, zeigen wir nicht gesondert: Sein Bericht enthält den Gesetzestext nicht. ${AGAINST_PLENUM_DE}`,
  reportNotRead: `Was der Ausschuss geändert hat, zeigen wir nicht gesondert: Den Bericht des Ausschusses lesen wir für dieses Land noch nicht. ${AGAINST_PLENUM_DE}`,
}

/** Which text the page holds the Vorlage against after it: the committee's, the Landtag's or the Kundmachung. */
export type LandtagPair = 'ausschuss' | 'plenum' | 'lgbl'

/**
 * The pair the page offers from the Vorlage on (`texts/stations.ts`
 * offers at most one): which text the Vorlage is held against, null where
 * none is offered yet (a draft still in the Landtag). One answer for the
 * rail's Landtag row (`landStations`) and the „Methode"
 * (`landCommitteeSentenceDe`).
 */
export function landtagPairOf(comparisons: readonly (readonly [LandTextStation, LandTextStation])[]): LandtagPair | null {
  const offers = (to: LandtagPair) => comparisons.some(([a, b]) => a === 'rv' && b === to)
  return offers('ausschuss') ? 'ausschuss' : offers('plenum') ? 'plenum' : offers('lgbl') ? 'lgbl' : null
}

/**
 * The „Methode"'s sentence for a Land. `against`: the text the page holds
 * the Vorlage against (`landtagPairOf`). Where none is offered yet, the
 * Land's configured path: the text the Landtag passed where the monitor
 * reads it (`LAND_PLENUM_TEXT`), else the committee's state alone.
 */
export function landCommitteeSentenceDe(land: LandCode, against: LandtagPair | null = null): string {
  const state = LAND_COMMITTEE_TEXT[land] ?? 'reportNotRead'
  const toPlenum = against ? against === 'plenum' : LAND_PLENUM_TEXT[land]
  return state !== 'inReport' && toPlenum ? LAND_PLENUM_SENTENCE_DE[state] : LAND_COMMITTEE_SENTENCE_DE[state]
}

/** Each Landtag as its sentences name it, with the article: „Wie der Kärntner Landtag abgestimmt hat". */
export const LAND_LANDTAG_DE: Record<LandCode, string> = {
  bgld: 'der Burgenländische Landtag',
  ktn: 'der Kärntner Landtag',
  noe: 'der NÖ Landtag',
  ooe: 'der Oö. Landtag',
  sbg: 'der Salzburger Landtag',
  stmk: 'der Landtag Steiermark',
  t: 'der Tiroler Landtag',
  vbg: 'der Vorarlberger Landtag',
  w: 'der Wiener Landtag',
}

/**
 * On what a Landesgesetzblatt the monitor found by a Landtag's Beschluss
 * rests (`LandStage.certainBy: 'beschluss'`), said under it on the draft's
 * page, per Land, since whose record gives the Beschluss differs (17.12.2026):
 *  - `ktn` — the Land's own pages record the Beschluss (`ktnKundmachung`),
 *    and the draft's title is the one searched.
 *  - `stmk` — the monitor found the Beschluss itself, in the Landtag's
 *    PALLAST (`stmkLandtag.ts`), and searched under the Vorlage's title
 *    (`lgblOfBeschluss`).
 */
const LGBL_BY_BESCHLUSS_DE: Partial<Record<LandCode, string>> = {
  ktn: 'Vom Monitor im Rechtsinformationssystem gefunden: das einzige Landesgesetzblatt, das mit dem Datum des Landtagsbeschlusses, den das Land verzeichnet, und unter dem Titel des Entwurfs kundgemacht wurde.',
  stmk: 'Vom Monitor im Rechtsinformationssystem gefunden: das einzige Landesgesetzblatt, das mit dem Datum des Landtagsbeschlusses, den der Monitor im Landtag Steiermark gefunden hat, und unter dem Titel der Regierungsvorlage kundgemacht wurde.',
}

/** The note under a Landesgesetzblatt found by the Beschluss's day (`LGBL_BY_BESCHLUSS_DE`); null for a Land that finds none so. */
export function lgblByBeschlussDe(land: LandCode): string | null {
  return LGBL_BY_BESCHLUSS_DE[land] ?? null
}

/**
 * Why a Landtag's Beschluss stands without its vote (05.12.2026): the row
 * stays and says so, never silence (`docs/decisions/framing.md`, „A Klub is
 * named where the source names it"). The lead word by evidence
 * (`docs/decisions/laender.md`, „A Landtag's vote"): „Nicht im Monitor"
 * where the monitor does not read the place the vote is published — the
 * Landtag's protocols —, „Nicht lesbar" where it read the document that
 * carries it and found none, „Nicht veröffentlicht" only with proof that
 * the Land publishes no vote, which no Land has given.
 *
 *  - `ooe` — the Landtag's record gives the vote after „Antrag angenommen"
 *    (81 of 81 Beschlüsse in the cache); a step with nothing after it
 *    leaves only the Wortprotokolle, not read.
 *  - `ktn` — the Verfassungsdienst's pages the monitor reads list the
 *    Beschluss with its sitting and no vote (35 of 35, 2021 and 2026).
 *  - `t` — the Landtagsevidenz gives the vote in the committee's row only;
 *    its plenary rows and „Annahme Landtag" carry none (20 of 20).
 *  - `sbgUnread` / `sbgNoReport` — Salzburg's vote is read from the
 *    committee's report: one the monitor read without finding it, or a law
 *    whose report RIS does not link (6 of 374 laws with a linked Vorlage).
 *  - `stmk` — the vote is read from the head of the Beschluss the monitor
 *    found in PALLAST (`stmkVoteOf`, 17.12.2026); a Beschluss stands on the
 *    draft's page only once read, so a missing vote is one in a form not read.
 *  - `ris` — a record of RIS's fields (a Landesgesetz without a draft,
 *    `LandLawPage`; a draft of Burgenland, `LandEnacted`): RIS gives the day
 *    of the Beschluss and no vote.
 */
const LAND_VOTE_GAP_DE = {
  ooe: gapDe('outOfScope', 'Eine Abstimmung nennt das Verzeichnis des Oö. Landtags bei diesem Beschluss nicht, und seine Wortprotokolle liest der Monitor nicht.'),
  ktn: gapDe('outOfScope', 'Wie der Kärntner Landtag abgestimmt hat, liest der Monitor nicht. Die Seiten des Landes, aus denen er den Beschluss kennt, nennen ihn ohne Abstimmung.'),
  t: gapDe('outOfScope', 'Wie der Tiroler Landtag im Plenum abgestimmt hat, liest der Monitor nicht. Die Seite des Landtags zum Gegenstand nennt die Abstimmung nur im Ausschuss.'),
  // Where Tirol's committee decision is not written out, or in a form not read, the page shows no committee vote and says nothing of one.
  tNoCommittee: gapDe('outOfScope', 'Wie der Tiroler Landtag im Plenum abgestimmt hat, liest der Monitor nicht.'),
  sbgUnread: gapDe('unreadable', 'Wie der Salzburger Landtag abgestimmt hat, las der Monitor aus dem Bericht des Ausschusses nicht heraus.'),
  sbgFailed: gapDe('unavailable', 'Den Bericht des Ausschusses, aus dem der Monitor die Abstimmung des Salzburger Landtags liest, konnte er nicht laden.'),
  stmk: gapDe('unreadable', 'Wie der Landtag Steiermark abgestimmt hat, las der Monitor aus dem Beschluss nicht heraus.'),
  sbgNoReport: gapDe('outOfScope', 'Wie der Salzburger Landtag abgestimmt hat, liest der Monitor aus dem Bericht des Ausschusses; einen solchen verknüpft das Rechtsinformationssystem bei diesem Gesetz nicht.'),
  ris: (landtag: string) => gapDe('outOfScope', `Wie ${landtag} abgestimmt hat, liest der Monitor bei diesem Gesetz nicht: Das Rechtsinformationssystem nennt nur den Tag des Beschlusses.`),
  other: (landtag: string) => gapDe('outOfScope', `Wie ${landtag} abgestimmt hat, liest der Monitor nicht.`),
} as const

/**
 * The sentence for a Beschluss without its vote (`LAND_VOTE_GAP_DE`), from
 * the Land's own record or from RIS's fields (`fromRis`), and for Salzburg
 * from the report where RIS links one.
 */
export function landVoteGapDe(land: LandCode, landtag: Pick<LandLandtag, 'report' | 'reportRead' | 'committeeVote' | 'decision'>, fromRis: boolean): string {
  const g = LAND_VOTE_GAP_DE
  if (land === 'sbg') {
    // Read without a vote, not loaded, or never tried (a law page from RIS alone).
    if (landtag.reportRead === true) return g.sbgUnread
    if (landtag.reportRead === false) return g.sbgFailed
    return landtag.report?.url ? g.ris(LAND_LANDTAG_DE[land]) : g.sbgNoReport
  }
  // RIS's day, where it gives one; without it the sentence names no source that gives the day.
  if (fromRis) return landtag.decision?.date ? g.ris(LAND_LANDTAG_DE[land]) : g.other(LAND_LANDTAG_DE[land])
  if (land === 't') return landtag.committeeVote ? g.t : g.tNoCommittee
  if (land === 'ooe' || land === 'ktn' || land === 'stmk') return g[land]
  return g.other(LAND_LANDTAG_DE[land])
}

/**
 * The Länder that name the Landesgesetzblatt under a closed draft
 * themselves (Burgenland since 26.12.2026, `bgldKundmachung.ts`;
 * Oberösterreich under its laws, never under a Verordnung). What the title
 * search finds for a draft without the line is said as that, never as a Land
 * that assigns none. Vorarlberg names it too, and none of its drafts is
 * searched for (`LandReader.stagesKnown`).
 */
export const LAND_NAMES_LGBL: readonly LandCode[] = ['bgld', 'ooe']

/**
 * The Länder whose Landesgesetzblatt is known for a draft and not held
 * against it yet: too many pairs still show as changed what both documents
 * print. Burgenland's are read on both sides, all 205 of them; what is left
 * are two texts of one § that `diffAtSamePlace` does not pair, a table's
 * header, a word broken in a cell, and a passage the draft prints without a
 * §. A Land leaves this list once at most one pair in 20, read by eye against
 * both documents, shows a false mark (26.12.2026: two in each of two samples
 * of 20). The page says that nothing is compared; the harness still compares
 * them (`scripts/harness/bgldArchive.ts --details`).
 */
export const LAND_LGBL_NOT_COMPARED: readonly LandCode[] = ['bgld']

/** Why a Land has no rows at any of these stations; null where it can have some. */
export function landStationsReason(land: LandCode, stations: readonly DraftStation[]): string | null {
  const followed = LAND_FOLLOWED_STATIONS[land]
  if (!stations.length || followed === 'all' || stations.some((s) => followed.includes(s))) return null
  return followed.includes('bgbl')
    ? gapDe('outOfScope', 'was zwischen Begutachtung und Kundmachung mit diesen Länder-Entwürfen geschieht')
    : gapDe('outOfScope', 'diese Länder-Entwürfe, sobald ihre Begutachtung endet')
}

/**
 * Whose gap it is that nobody can say how far a draft came although its Land
 * answered (`LandConsultation.stageGap`), and why; without a `why` the rail
 * and the list say it alone. Without a `stageGap` a source failed: „Gerade
 * nicht abrufbar" (`landStageGapKind`).
 */
export const LAND_STAGE_GAP_DE: Readonly<Record<LandStageGap, { kind: GapKind; why: string | null }>> = {
  noLaw: { kind: 'notPublished', why: 'Das Land führt das Vorhaben als abgeschlossen und nennt kein Landesgesetzblatt.' },
  noPage: { kind: 'notPublished', why: 'Das Land zeigt den weiteren Weg auf der Seite des Gesetzesvorhabens, und auf der Liste dieser Seiten steht der Entwurf noch nicht.' },
  unreadable: { kind: 'unreadable', why: 'Die Seite des Gesetzesvorhabens widerspricht sich oder führt ein Dokument, dessen Bezeichnung der Monitor nicht kennt.' },
  pageUnread: { kind: 'unreadable', why: null },
}
export const landStageGapKind = (gap: LandStageGap | undefined): GapKind => (gap ? LAND_STAGE_GAP_DE[gap].kind : 'unavailable')

/** The number of a Landesgesetzblatt in „LGBl. Nr. 57/2026", however the source spells the rest. */
export function lgblParts(nr: string): { year: number; number: number } | null {
  const m = /Nr\.\s*(\d{1,4})\/(\d{4})\b/.exec(nr)
  return m ? { year: Number(m[2]), number: Number(m[1]) } : null
}

/** The Landesgesetzblatt a stage is, by its number; null at any other station and where the record gives no number. */
export function stageLgbl(stage: LandConsultation['stage']): { nr: string; year: number; number: number } | null {
  if (!stage || stage === 'unknown' || stage.station !== 'bgbl' || !stage.detail) return null
  const parts = lgblParts(stage.detail)
  return parts && { nr: stage.detail, ...parts }
}

/** What a sentence about a draft's laws reads: the first's stage, the others'. */
type DraftLaws = Pick<LandConsultation, 'stage' | 'furtherLaws'>

/** Words for a further law of a draft (`furtherLaws`), apart from the logic, so a second language can replace them. */
const FURTHER_LAW_DE = {
  numbered: (nr: string) => `ein weiteres Gesetz: ${nr}`,
  notYet: 'ein weiteres Gesetz aus dem Entwurf ist noch nicht kundgemacht',
  open: 'ein weiteres Gesetz aus dem Entwurf',
} as const

/** The numbers of a draft's laws, the first one's before the others'; empty where the first has none. */
function lgblNumbers(d: DraftLaws): string[] {
  const first = stageLgbl(d.stage)
  return first ? [first, ...(d.furtherLaws ?? []).flatMap((l) => stageLgbl(l.stage) ?? [])].map((l) => l.nr) : []
}

/** Whether a stage names more than one Landesgesetzblatt: beside two numbers no day stands, which would be the first one's alone. */
export const severalLgbl = (d: DraftLaws): boolean => lgblNumbers(d).length > 1

/** The stage's own detail; at the Landesgesetzblatt with every number the draft's laws have: „LGBl. Nr. 44/2025 und Nr. 73/2025". */
export function stageLawsDe(d: DraftLaws): string | null {
  const numbers = lgblNumbers(d)
  if (numbers.length) return listDe(numbers.map((nr, i) => (i ? nr.replace(/^LGBl\. (?=Nr\.)/, '') : nr)))
  return d.stage && d.stage !== 'unknown' ? d.stage.detail : null
}

/**
 * What is left to say of a draft's further laws, whatever station the first
 * reached: a number that does not stand beside the first one's, or that one
 * is not kundgemacht yet. The latter takes proof: where a source failed or
 * the stage is unknown, the law is named and nothing said of it.
 */
export function furtherLawsDe(d: DraftLaws): string | null {
  const beside = stageLgbl(d.stage) !== null
  const said = (d.furtherLaws ?? []).flatMap((l) => {
    const lgbl = stageLgbl(l.stage)
    if (lgbl) return beside ? [] : [FURTHER_LAW_DE.numbered(lgbl.nr)]
    return [l.stage === 'unknown' || l.lgblSearch === 'nicht-abrufbar' ? FURTHER_LAW_DE.open : FURTHER_LAW_DE.notYet]
  })
  return [...new Set(said)].join('; ') || null
}

/** A row's detail at a station: every law of the draft in one line. */
export function stageDetailDe(d: DraftLaws): string | null {
  return [stageLawsDe(d), furtherLawsDe(d)].filter(Boolean).join('; ') || null
}

/**
 * Who put a Land's draft out, as a row names it where a Bund draft names
 * its Ministerium: the Land — or its Landtag, where a committee sent its own
 * Antrag out for comment (`LandConsultation.runBy`, 30.10.2026).
 */
export function landPublisherDe(d: { land: LandCode; runBy?: 'landtag' }): string {
  return `${d.runBy === 'landtag' ? 'Landtag' : 'Land'} ${LAND_NAME[d.land]}`
}
