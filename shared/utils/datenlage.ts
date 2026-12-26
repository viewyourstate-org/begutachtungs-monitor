/**
 * What each source publishes for each step of following a law, and what the
 * monitor reads of it: the Bund and the nine Länder, one cell per step
 * (14.11.2026). The monitor's own account, no page's: until 23.12.2026
 * `/datenlage` showed it, and since then the site says only what the ten
 * publish (`/vision`, `app/utils/visionBestand.ts`). What the monitor does
 * not read yet is a gap of ours to close, not a reader's to study.
 *
 * THREE USES. The lists' notice reads the states (`landsIncompleteFor`), so
 * a list says which Länder it does not hold in full. `pnpm corpus:datenlage
 * -- --todo` prints the cells the monitor does not read. And the count of
 * its own lists is held against them (`tests/datenlageRecord.test.ts`).
 *
 * Every missing piece says whose it is: each cell answers for the source
 * and for the monitor apart (`DatenlageCell`), and only a gap of the source
 * is the source's to close.
 *
 * Each cell is its two answers and one text: the words after the cell's
 * label and a colon (the label composed of both answers,
 * `datenlageCellLabel`). The text never says what the label says;
 * `tests/datenlage.test.ts` holds that for every cell. The states and the
 * Länder's texts are derived from `docs/research/laender-luecken.md`, which
 * says per gap whether the Land does not publish it or the monitor does not
 * read it. `docs/research/datenlage-pruefung.md` checked those states
 * against the Länder's own pages and the lists (14.11.2026); the cells it
 * corrected say so beside them. Where neither memo nor another measured
 * source settles a cell, it is `unknown` („nicht erhoben") — never a guess.
 *
 * The Bund's cells come from `docs/api-exploration.md` (§1 Parliament, §2
 * RIS Begut, §2c Textgegenüberstellung, §2d Vorblatt and Cellar, §3 the
 * chain) and from the explanations on /so-funktionierts as of 14.11.2026.
 *
 * A count of the monitor's own lists checks the states (since 03.12.2026,
 * `shared/data/datenlage.json`): `tests/datenlageRecord.test.ts` holds each
 * state a list count can decide against it. It decides none at „Abstimmung"
 * (05.12.2026): the lists carry no vote, so those cells rest on the readers'
 * caches and the memos their comments name.
 *
 * What the LAW prescribes is no step here (29.11.2026): `/rechtslage`
 * (`shared/utils/rechtslage.ts`).
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { LandCode } from '../types'
import { datenlageCell, type DatenlageCell, type DatenlageMark } from './datenlageCell'
import { LAND_CODES, LAND_NAME, type SourceCode } from './laender'
import type { CoverageRow } from './laenderCoverage'

/*
 * The cells were last held against the sources on 14.12.2026: the Länder's
 * states against their own pages and the monitor's lists
 * (`docs/research/datenlage-pruefung.md`, first on 14.11.2026, its
 * „Erhebung" on 04.12.2026; the step „Abstimmung" in every source on
 * 05.12.2026, `docs/research/landtagsregister.md`, „Abstimmungen"; every
 * cell of every source again on 14.12.2026, „Nachprüfung 14.12.2026"), the
 * Bund's as the site explained them. The comment beside a cell names the
 * reading it rests on.
 */

type DatenlageStep = CoverageRow | 'statementCount' | 'eu' | 'vote'

/** Every step by its name, in procedure order. „Abstimmung" is the plenary's vote on the item; a committee's may be named beside it and never makes the state. */
export const DATENLAGE_STEPS: Readonly<Record<DatenlageStep, string>> = {
  verordnungen: 'Verordnungen',
  archive: 'Archiv',
  tgu: 'Textgegenüberstellung',
  eu: 'EU-Bezug',
  frist: 'Frist',
  statements: 'Stellungnahmen',
  statementCount: 'Anzahl',
  way: 'Weg',
  vote: 'Abstimmung',
  texts: 'Texte',
  kundmachung: 'Kundmachung',
}
export const DATENLAGE_STEP_KEYS = Object.keys(DATENLAGE_STEPS) as readonly DatenlageStep[]

export interface DatenlageSource {
  key: SourceCode
  /** „Bund", „Tirol". */
  name: string
  cells: Record<DatenlageStep, DatenlageCell>
}

/* ------------------------------------------------------------------ */
/* The Länder                                                          */
/* ------------------------------------------------------------------ */

/** A cell as a mark and a text; `'derived'` third where the monitor works out itself what it does not read of a source that publishes it, or what that source leaves out. */
type StateAndText = readonly [DatenlageMark, string?, 'derived'?]

/* Texts several cells share, worded once. */
const R = {
  noStart: 'ohne Beginn',
  gone: 'Entwurf verschwindet mit Fristende',
  byTitle: 'Suche über den Titel',
  // Vorarlberg prints Word's tracked changes: one text in one column, what the draft adds in
  // one colour and what it deletes in another (a survey of eight documents of Steiermark and
  // Vorarlberg, 24.11.2026; Vorarlberg's also in the head of `vorarlberg.ts`). Steiermark
  // prints this and, more often, the Bund's two columns (14. and 23.12.2026). The monitor
  // reads Vorarlberg's since 13.12.2026, both of Steiermark's since 23.12.2026.
  oneTextColoured: 'ein Text in einer Spalte, die Änderungen farbig markiert',
  prose: 'meist im Fließtext',
  vbgProject: 'auf der Seite des Gesetzesvorhabens',
  notCounted: 'nicht gezählt',
  ownHeading: 'unter eigener Überschrift',
  vorblatt: 'im Vorblatt',
  afterFrist: 'nach Fristende',
} as const

/**
 * Each Land's mark and text per step. A „–" of the old table of the Länder
 * was the Land's gap where the memo says so (Niederösterreich without
 * archive, Wien deleting the draft) and `unknown` where nobody has
 * looked or could look (the Steiermark's way after the Begutachtung, read
 * on 16.12.2026; Burgenland's was read on 04.12.2026).
 * Where the Land publishes a step on a page the monitor does not read, the
 * Land publishes it and the monitor does not read it (`publishedNone`),
 * never a gap of the Land; only a tie the Land does not publish (which
 * Vorlage belongs to the draft) is the Land's, in the fill (11.12.2026,
 * `datenlageCell.ts`). Vorarlberg keeps closed drafts,
 * their way and their Stellungnahmen on the page of each Gesetzesvorhaben
 * (datenlage-pruefung.md, 14.11.2026).
 */
const LAND_STATE: Record<LandCode, Record<CoverageRow, StateAndText>> = {
  bgld: {
    // Count of 03.12.2026: 344 Verordnungsentwürfe in the periods XXVI–XXVIII; the running list
    // held two on 14.12.2026.
    verordnungen: ['published'],
    // Archive views from 2007 (Gesetze 3 pages, Verordnungen 5); 2006 answers „keine
    // abgeschlossenen Begutachtungen“ (14.12.2026).
    archive: ['published', 'seit 2007'],
    // No page names a start: 585 of 585 rows without one (count of 03.12.2026, the live list of
    // 14.12.2026).
    frist: ['partial', R.noStart],
    // The same line of the archive; the Regierungsvorlage the Land names nowhere
    // (datenlage-pruefung.md, 04.12.2026). RIS gives its number for the Landesgesetzblatt
    // the line names, and the monitor reads both since 26.12.2026 (`bgldKundmachung.ts`).
    way: ['partial', 'das Archiv nennt zu abgeschlossenen Entwürfen den Beschluss und das Gesetzblatt, die Vorlage nicht; deren Nummer liest der Monitor ab 2015 im RIS'],
    // The Land names it, and the monitor reads it since 26.12.2026: 1,099 of the archive's
    // 1,166 closed drafts carry the line (`pnpm harness:bgld-archive`), so „teilweise". Where
    // it is missing or names another draft's (8 of 714 in RIS), the title search answers:
    // `derived` beside it, so a list that needs the Kundmachung holds Burgenland (`landsIncompleteFor`).
    kundmachung: ['partial', 'das Archiv nennt zu abgeschlossenen Gesetzes- und Verordnungsentwürfen fast immer Beschluss und Gesetzblatt; wo die Angabe fehlt oder das genannte Gesetzblatt zu einem anderen Entwurf gehört, sucht der Monitor im RIS', 'derived'],
    // datenlage-pruefung.md, measured 14.11.2026: 6 of 130 Gesetzesentwürfe in the period of
    // GP XXVII (2019–2024) carry one, none of the 111 in the periods of GP XXVI and XXVIII.
    tgu: ['partialNone', 'selten beigelegt'],
    // The Landtag's documents rest on one item read (datenlage-pruefung.md, 04.12.2026).
    // The Landesgesetzblatt's text is linked and not compared yet (`LAND_LGBL_NOT_COMPARED`).
    texts: ['partialNone', 'das Archiv verlinkt das Gesetzblatt; Vorlage und beschlossenen Text führt der Landtag, ohne Verweis auf den Entwurf'],
    // Sample of 14.12.2026: the archive of 2024, its first page, links 37 Stellungnahmen under
    // Gesetzesentwürfe and 20 under Verordnungsentwürfe; the two running drafts none yet.
    statements: ['published', R.afterFrist],
  },
  // Not read since 24.12.2026 (`entwuerfe-ktn` in `closedSources.ts`): the drafts, their
  // documents and what became of them stand on www.ktn.gv.at alone, whose robots.txt excludes
  // programs and whose Impressum asks for a written permission. So „closed", each cell with
  // what the pages show people, as read until then; switched on again, the cells go back to
  // what the reader takes from them (the states of 14.12.2026).
  ktn: {
    // 30 drafts on the page of Verordnungsentwürfe on 14.12.2026.
    verordnungen: ['closed', 'auf einer eigenen Seite'],
    // 14.12.2026: the page of 2021 names the end of the Frist („Begutachtungsfrist:
    // 16.12.2021"; 23 of the 25 entries of the fixture of 23.10.2026); those of 2022 to 2026
    // name no date. Beginn on none.
    archive: ['closed', 'seit 2021; das Archiv nennt keinen Beginn, das Ende der Frist nur für 2021'],
    frist: ['closed', 'bei Gesetzesentwürfen nur, solange die Begutachtung läuft, und im Archiv von 2021; bei Verordnungen teils nur „vier Wochen ab Zustellung“'],
    // Read 14.12.2026: the archive's entries link no Vorlage; the Vorlagen and Beschlüsse pages
    // carry the Akt in their file names, which joins them.
    way: ['closed', 'Vorlagen und Beschlüsse stehen auf eigenen Seiten, ohne Verweis auf den Entwurf; die Geschäftszahl im Namen der Datei verbindet sie'],
    // Read 14.12.2026: no LGBl on the archive, Vorlagen or Beschlüsse pages, so the Land's gap
    // and no closed cell. The monitor matched the Beschluss's date with the LGBl's title
    // (`ktnKundmachung`) while it read the Beschlüsse.
    kundmachung: ['none', 'die Seiten zu den Entwürfen und Beschlüssen nennen das Gesetzblatt nicht; die Landesgesetze selbst stehen im RIS'],
    tgu: ['closed', 'rechts steht nur, was der Entwurf ändern soll, nicht der neue Wortlaut'],
    // 15.11.2026: that the Land publishes no committee text was never checked
    // (`LAND_COMMITTEE_TEXT`: `reportNotRead`).
    texts: ['closed', 'Vorlage; ob es einen Text des Ausschusses gibt, ist nicht erhoben, das Gesetz steht im RIS'],
    // The running page says they are published under the archive; the list of 56052 names
    // organisations (14.12.2026).
    statements: ['closed', R.afterFrist],
  },
  noe: {
    // Both running drafts on 14.12.2026 are Verordnungen; 2 in the count of 14.12.2026.
    verordnungen: ['published'],
    // Read 14.12.2026: the list holds the running drafts only, no archive or closed section;
    // the Land's own page says the drafts go to the Landtag after the Begutachtung.
    archive: ['none', R.gone],
    // Both draft pages of 14.12.2026 name the end only („Bürgerbegutachtung bis 31.12.2026“); 2
    // of 2 rows without a start (count of 14.12.2026).
    frist: ['partial', R.noStart],
    // The Landtag keeps the Vorlage a draft becomes, with its steps (Ltg.-1056/XX-2026, read
    // 14.12.2026); it names no draft, and the Land's page names no Vorlage. A tie the source
    // does not publish is its gap in the fill, „teilweise" (vision.md, 11.12.2026), as for the
    // Stellungnahmen below; no reader for the Landtag's register, so the monitor reads none.
    way: ['partialNone', 'das Land verknüpft den Entwurf nicht mit seiner Vorlage im Landtag'],
    // 14.12.2026: the Landtag's item of a Regierungsvorlage names its Kundmachung („Kundmachung
    // in LGBl. Nr. 52/2026", Ltg.-1056/XX-2026); the tie to the draft is what is missing, as
    // for the way, so „teilweise" as there.
    kundmachung: ['partialNone', 'die Vorlage im Landtag nennt das Gesetzblatt; mit dem Entwurf verknüpft das Land sie nicht'],
    // One read in the survey of 24.11.2026 (two more were offline by then): two columns,
    // „Geltende Fassung" and „Vorgeschlagene Fassung", the right one keeping the old words
    // struck through (13 strike rules, 625 struck characters, no colour). The Land keeps no
    // archive, so the document goes with the draft at the end of the Frist; on 04.12.2026
    // none of its five running drafts, all Verordnungsentwürfe, carried one. So „teilweise".
    tgu: ['partialNone', 'nicht jedem Entwurf beigelegt und nach Fristende vom Netz; zweispaltig, das Gestrichene steht durchgestrichen in der rechten Spalte'],
    // As the archive: the list of 14.12.2026 keeps no draft past its Frist, so no later text
    // can be tied to it.
    texts: ['none', R.gone],
    // datenlage-pruefung.md (14.11.2026): published at the Landtag, without the tie to the
    // draft: the Land's gap, in the fill (11.12.2026; „publishedNone" until then). And no
    // reader for the Landtag's register, in the frame (maintainer, 12.12.2026): its imprint
    // asks written permission for any reuse (landtagsregister.md, Niederösterreich), which
    // the monitor has not asked for.
    // Where they are, then the one obstacle, in the words of the cell „Weg" (04.12.2026),
    // so a first reader can place it; the draft page's own wording („beim Gegenstand, zu dem
    // der Entwurf dort wird", `NOE_STATEMENTS_ELSEWHERE`) does not carry in a cell. The Land's page says it
    // of Gesetzesentwürfe, which go on to the Landtag (datenlage-pruefung.md, 14.11.2026);
    // where Stellungnahmen to a Verordnungsentwurf stand is not checked.
    statements: ['partialNone', 'sie stehen auf der Website des Landtags; welche Vorlage dort zu welchem Entwurf gehört, sagt das Land nicht, und jede Weiterverwendung braucht nach dem Impressum des Landtags seine schriftliche Genehmigung'],
  },
  ooe: {
    // The running list whole, 8 Verordnungsentwürfe on 26.12.2026; that none names a start is the Frist's cell, as Burgenland's.
    verordnungen: ['published'],
    // Gesetzesentwürfe: 89 in the archive, the oldest with its Frist on 27.04.2020 (14.12.2026).
    // Verordnungsentwürfe: 148 in an archive of their own (190602.htm, a page per year), the
    // oldest with its Frist on 18.01.2017, read since 26.12.2026.
    archive: ['published', 'Gesetzesentwürfe seit 2020, Verordnungsentwürfe seit 2017'],
    // No Verordnungsentwurf names a start; 14 of the 148 archived ones, 13 of 2017 and one of
    // 2018, no Frist either (26.12.2026).
    frist: ['partial', 'Verordnungsentwürfe ohne Beginn, einige von 2017 und 2018 auch ohne Frist'],
    // The Landtag's page of each Gesetzesentwurf: 2025-16101 read on 14.12.2026 with Vorlage,
    // „Antrag angenommen“ and LGBl; of the 88 the live list holds, 83 kundgemacht, 3 in the
    // Landtag, 2 at the Vorlage.
    way: ['published'],
    // Gesetze: 83 of 91 closed from the Landtag's record (14.12.2026); Verordnungen: none
    // named, 112 of the 134 archived with a Frist found by their title (26.12.2026): `derived`
    // beside it, as Burgenland's.
    kundmachung: ['partial', 'für Gesetze vom Landtag genannt, für Verordnungen nicht; der Monitor sucht es dort über den Titel', 'derived'],
    // The rule of 14.12.2026 (vision.md): of the 61 amending Gesetzesentwürfe the monitor holds, 55
    // carry one; 6 do not, among them the Feuerwehrgesetz-Novelle 2023 (ooe-2023-16039, four
    // pages, none inside either). The figure beside the cell counts every Gesetzesentwurf.
    tgu: ['partial', 'nicht jedem ändernden Gesetzesentwurf beigelegt'],
    // Vorlage, committee report with the law text, LGBl: 2025-16101 read on 14.12.2026, the three
    // texts each a document of the Landtag's page.
    texts: ['published', 'Vorlage, Ausschuss, Gesetz'],
    // 2025-16101: 13 dated Stellungnahmen after the Vorlage; 2026-16124, its Frist over and no
    // Vorlage yet, none so far (14.12.2026), as the Land's own rule has it. Under none of the 156
    // Verordnungsentwürfe on its list and in its archive is one published (26.12.2026).
    statements: ['partial', 'zu Gesetzesentwürfen ab der Vorlage, zu Verordnungsentwürfen nicht'],
  },
  sbg: {
    // The register of Verordnungsentwürfe: 1.553 rows since 19.07.2004 (14.12.2026).
    verordnungen: ['published'],
    // The register of Gesetzesentwürfe: 842 rows since 20.07.2004 (14.12.2026).
    archive: ['published', 'seit 2004'],
    // The register's columns are Titel, Datum, Dokumente: 0 of 767 closed rows carry the end
    // (count of 14.12.2026, the register of 14.12.2026).
    frist: ['partial', 'solange sie läuft; bei abgeschlossenen nur noch der Beginn'],
    // Read 14.12.2026: neither lists nor register name a Vorlage or an LGBl; RIS's LgblAuth
    // names the Vorlage (Nr. 5/2026: Beilage 97), only once promulgated.
    // „Teilweise" since 23.12.2026: a few Vorlagen name the address of the draft's
    // Stellungnahmen (`salzburg.ts`, `…/pub/get/attachments/<the draft's number>`) in their
    // chapter on the Begutachtung, before the Kundmachung: in the XVII. GP six of the Vorlagen
    // held in the cache (datenlage-pruefung.md, „Nachprüfung 23.12.2026"). The monitor does not
    // read it and finds the Vorlage itself, so `derived` stands beside it as at Burgenland's
    // Kundmachung.
    way: ['partialNone', 'nur einzelne Regierungsvorlagen nennen die Adresse der Stellungnahmen zum Entwurf; der Monitor findet die Vorlage erst nach der Kundmachung, über das RIS', 'derived'],
    // Read 14.12.2026: no link to a Kundmachung in lists or register; decided from the text
    // (`resolveGesetz`, `resolveVerordnung`).
    kundmachung: ['derived', 'Suche im Landesgesetzblatt, aus dem Text entschieden'],
    // 93 of 239 Gesetzesentwürfe carry one; 35442 enacts the Energieeffizienzgesetz and amends
    // the S.EU-Rechtsvorschriften-Begleitgesetz without one, in its PDF either (14.12.2026).
    tgu: ['partial', 'nicht jedem ändernden Gesetzesentwurf beigelegt'],
    // The committee's report on LGBl. Nr. 5/2026 (Beilage 138) holds the motion only, no §
    // (14.12.2026).
    texts: ['partial', 'Vorlage, Gesetz; der Ausschussbericht trägt keinen Text'],
    // Published with the submitter's consent, organisations' too, after the Frist (the list's
    // own words); 35442: ten organisations' files (14.12.2026).
    statements: ['published', 'mit Zustimmung'],
  },
  stmk: {
    // datenlage-pruefung.md, read 14.11.2026: listed with Geschäftszahl, Frist and documents.
    verordnungen: ['publishedNone', 'das Land führt sie auf seiner „Plattform Landesrecht“ seit 2008; der Monitor liest nur das System des Landtags'],
    // datenlage-pruefung.md, read 14.11.2026: the Land's „Plattform Landesrecht" keeps
    // Gesetzesentwürfe from November 2000; June 2015 is where the monitor's reading starts.
    archive: ['publishedPart', 'das Land führt Gesetzesentwürfe seit November 2000; der Monitor liest die seit Juni 2015'],
    // The interface left the Frist out on 07.12.2026 and delivers it by 14.12.2026
    // (`datEvaluation` in 3 of 3 drafts read, one of the closed XVII. GP among them; the live
    // list then held every draft of the current period with its Frist, datenlage-pruefung.md,
    // „Nachprüfung 14.12.2026"). Start and end both.
    frist: ['published'],
    // datenlage-pruefung.md, „Erhebung 16.12.2026": the Begutachtung's answer names no Vorlage,
    // the Vorlage no Begutachtung, but the Vorlage carries the Begutachtung's Geschäftszahl with a
    // later Stück (Seveso-Betriebe Gesetz ABT03VD-413465/2024-7 → EZ 363/1 …-11; StKBBG/StKBFG-
    // Novelle 2026 ABT03VD-1957/2012-109 → EZ 1409/1 …-113), and the Beschluss stands under the
    // Vorlage's EZ (363/3, 1409/6). The tie is the monitor's, as Kärnten's (`stmkLandtag.ts`,
    // 17.12.2026): `derived`. Over all three periods the Akt holds for most but not all (the
    // Verfassungsdienst runs the Begutachtung under its own Akt), so the title is a second route:
    // 175 of 213 found. A list row without a Kundmachung of the title search takes the
    // Vorlage from the index, read in the background (`stmkListStages`); the Beschluss is read
    // on the draft's page only (`LAND_FOLLOWED_STATIONS`). Until then `partialNone` (RIS's
    // `Materialien`, only once promulgated: „Erhebung 04.12.2026" 1).
    way: ['derived', 'Vorlage und Beschluss, über Titel und Geschäftszahl: die Vorlage trägt oft die der Begutachtung mit einer späteren Nummer; die Listen zeigen die Vorlage, wo sie kein Gesetzblatt finden; den Beschluss zeigt nur die Seite des Entwurfs'],
    // Read 14.12.2026: the interface's draft answers carry no Gesetzblatt field (3 of 3);
    // matched by title. Since 17.12.2026 (`stmkLandtag.ts`, `lgblOfBeschluss`): where the chain
    // found the Landtag's Beschluss, the Landesgesetzblatt RIS dates to its day (`lawDecidedAt`:
    // RIS's BeschlussDatum, else the title's „Gesetz vom …"), as Kärnten's; on the draft's page
    // only (the Beschluss is read there). A list row keeps the title search's find; where it found
    // none, the Vorlage the chain found is the row's furthest stage.
    kundmachung: ['derived', 'wo der Monitor den Beschluss des Landtags kennt, am Beschlussdatum, das das RIS dem Gesetzblatt gibt; sonst über den Titel'],
    // Both forms seen: one text with the changes in colour (eight documents, 24.11.2026) and two
    // columns as the Bund's, the changes marked in yellow (two of 2025 and 2026, 14.12.2026).
    // The rule of 14.12.2026 (vision.md): 40 of the 176 Gesetzesentwürfe in the count of 14.12.2026
    // list no document titled as one; the Hundeabgabegesetz-Novelle of 2026
    // (stmk-659d60a8-5e85-4817-b362-1d23d5ebf61e) lists cover letter, Entwurf and Erläuterungen
    // only; it amends by instructions, and neither Entwurf nor Erläuterungen (three pages each)
    // hold a comparison in either form (15.12.2026). No figure beside the cell: a count of
    // documents titled as one misses the coloured form, which can sit inside the Entwurf.
    // Both read since 23.12.2026 (`landTguSteiermark.ts`, `landTguColour.ts`; `READ_TGU`).
    tgu: ['partial', `nicht jedem ändernden Gesetzesentwurf beigelegt; zweispaltig wie beim Bund oder ${R.oneTextColoured}`],
    // datenlage-pruefung.md, „Erhebung 16.12.2026": Vorlage (EZ 363/1, 1409/1) and
    // Landtagsbeschluss (Nr. 39, Nr. 477) each carry a Beilage „Gesetzestext" in Word; the
    // Landesgesetzblatt's text is in RIS (438 of 438, „Erhebung 04.12.2026" 2). Read since
    // 17.12.2026 (`docxText.ts`, `LAND_PLENUM_TEXT.stmk`): the Vorlage against the Beschluss's
    // text, 6 of 6 and 65 of 66 units unchanged in the two. The committee's „Bericht (§ 36
    // GeoLT)" (1409/3) was not opened: whether it carries the text is not known, so said, as
    // Kärnten's. The words as the Bund's row names its texts.
    texts: ['published', 'Vorlage, Landtag, Gesetz; Vorlage und Beschluss tragen den Gesetzestext als Word-Dokument; ob der Bericht des Ausschusses einen Text trägt, ist nicht erhoben'],
    // Every draft read lists them as Beilagen, 3 of 3 (14.12.2026); files that bundle several
    // stand apart (`statementBundles`): counted as files, never opened (14.12.2026).
    statements: ['publishedPart', 'Sammeldateien nur gezählt, nicht geöffnet'],
  },
  t: {
    // 16 datasets of the Landesregierung in the register, none with a Frist field (14.12.2026).
    verordnungen: ['partial', 'nur im Informationsregister, ohne Fristfeld'],
    // The list of 14.12.2026 holds one entry, and no archive page exists; a Gegenstand opens at
    // its address once its number is known. The Landtagsevidenz, where it stays, is shut to
    // programs since the Landtag's no of 15.12.2026 (`docs/decisions/foundations.md`). The list
    // is not read since 26.12.2026 (`gesetzentwuerfe-t` in `closedSources.ts`): the Land wants
    // an application first. No program is shut out of it, so „nicht gelesen" and not „closed".
    archive: ['partialPart', 'die Liste hält einen Gesetzesentwurf nur einige Wochen, und für ihre Weiterverwendung verlangt das Land einen Antrag; der Landtag führt ihn weiter, in seiner Landtagsevidenz, die er Programme nicht lesen lässt'],
    // 16 of 16 Verordnungsentwürfe without a Frist (count of 14.12.2026); a Gesetzesentwurf's
    // stands on the list alone, not read since 26.12.2026.
    frist: ['partialNone', 'Verordnungsentwürfe ohne Frist; die der Gesetzesentwürfe steht in der Liste, für deren Weiterverwendung das Land einen Antrag verlangt'],
    // 135/2026 read on 14.12.2026: Vorlage, „Annahme Ausschuss“, „Annahme Landtag“ and LGBl.
    // Nr. 39/2026 in its own fields. Only there, in the Landtagsevidenz: „closed" since the
    // Landtag's no of 15.12.2026 (vision.md, „What a program may not read").
    way: ['closed', 'die Landtagsevidenz führt beim Entwurf Vorlage, die Annahme in Ausschuss und Landtag und das Gesetzblatt; der Landtag lässt Programme sie nicht lesen'],
    // datenlage-pruefung.md, measured 14.11.2026: for its 17 Verordnungsentwürfe nobody
    // names it; the title search finds 3. The cell says how the monitor searches, beside the
    // count.
    // The Landtag's naming stands in the Landtagsevidenz, which the monitor no longer reads
    // (15.12.2026): for programs the Land names none, and the monitor finds it by the title
    // alone, as the Steiermark's (`matchLgbl`). `derived`, not `closed`: the monitor's own
    // claim keeps its mark (vision.md), and the words say where the Landtag names it.
    kundmachung: ['derived', 'für Gesetze nennt es nur die Landtagsevidenz, die der Landtag Programme nicht lesen lässt, für Verordnungen niemand; der Monitor sucht es zu den Entwürfen, die er liest, über den Titel'],
    // The rule of 14.12.2026 (vision.md): the amending draft 841/2026 (Sportförderungsgesetz, a new
    // Abschnitt and two §§ renumbered) carries none, in the Landtagsevidenz or inside its draft.
    // The documents of a Gesetzesentwurf stand only in the Landtagsevidenz: „closed" since the
    // Landtag's no of 15.12.2026.
    tgu: ['closed', 'nicht jedem ändernden Gesetzesentwurf beigelegt; die Dokumente der Gesetzesentwürfe stehen nur in der Landtagsevidenz, die der Landtag Programme nicht lesen lässt'],
    // 15.11.2026, the Landtag's 52 Gegenstände of the type Regierungsvorlage (cached
    // pages of `tirol.ts`): „Bericht und Antrag" with 38, „Gesetz nach Beschlussfassung
    // im Landtag" with 20. One report read: a page of reasoning, no law text
    // (docs/research/tirol-beschlusstext.md); eight by 12.12.2026, each so, and the report
    // is linked since (`tirol.ts`, `LAND_COMMITTEE_TEXT`). The text the Landtag passed is
    // read since 12.12.2026 (`LAND_PLENUM_TEXT`): Vorlage against it, 17 of 20 compared, the
    // two scans of 2025 said as „Nicht lesbar", one Vorlage without a unit the reader finds
    // (2026-9). The words as the Bund's row names its texts („Vorlage, Ausschuss, Nationalrat, Gesetz").
    // Not read since 15.12.2026: Vorlage and the text the Landtag passed stand only in the
    // Landtagsevidenz, which the Landtag does not let programs read; the Gesetzblatt stands in
    // RIS, and without the Vorlage there is nothing to hold it against.
    texts: ['closed', 'Vorlage und den Text, den der Landtag beschlossen hat, führt nur die Landtagsevidenz, die der Landtag Programme nicht lesen lässt; der Ausschussbericht trägt keinen Text, das Gesetzblatt steht im RIS'],
    // 135/2026 lists 16 Stellungnahmen, 841/2026 two (14.12.2026), in the Landtagsevidenz; the
    // Verordnungsentwürfe' stand in the Informationsregister, which the monitor reads. For
    // programs a part since the Landtag's no of 15.12.2026.
    statements: ['partial', 'die zu Verordnungsentwürfen im Informationsregister; die zu Gesetzesentwürfen in der Landtagsevidenz, die der Landtag Programme nicht lesen lässt'],
  },
  // datenlage-pruefung.md, read 14.11.2026 (and again the same day): the page the monitor
  // reads loses a draft at its Frist's end, but the Land keeps a page per Gesetzesvorhaben,
  // listed under „Laufende und kürzlich abgeschlossene Gesetzesvorhaben"
  // (vorarlberg.at/laufende-gesetzesvorhaben), with the draft, „Externe Stellungnahmen",
  // Regierungsvorlage, Gesetzesbeschluss and Landesgesetzblatt. How long „kürzlich"
  // lasts the Land does not say.
  vbg: {
    // datenlage-pruefung.md, „Erhebung 04.12.2026" 3: Raumplanungsgesetz § 6 Abs. 5–6 and
    // Gesetz über Naturschutz und Landschaftsentwicklung § 46a Abs. 2 require drafts of
    // Landesraumpläne and some Verordnungen to stand four weeks on the Veröffentlichungsportal
    // for comment; on 04.12.2026 none stood there (16 entries, all in the page), and an entry
    // leaves at its end (five central pages, read the same morning).
    verordnungen: ['partialNone', 'das Gesetz verlangt es für Landesraumpläne und einige Verordnungen des Naturschutzes, vier Wochen auf dem Veröffentlichungsportal; am 04.12.2026 stand keiner dort'],
    // The page „Laufende und kürzlich abgeschlossene Gesetzesvorhaben“ links about 21 closed
    // ones (14.12.2026).
    // Kept „kürzlich", for a span the Land does not state. On 23.12.2026 the list began with
    // LGBl. Nr. 29/2025 and held every law since; LGBl. Nr. 21/2025, once in Begutachtung, was
    // off it: one proven gap (vision.md, „What makes the fill"; vision-bestandsaufnahme.md).
    archive: ['partialNone', `das Land führt nur kürzlich abgeschlossene ${R.vbgProject} weiter; wie lange, sagt es nicht`],
    // 3 of 3 running entries name the end only (14.12.2026).
    frist: ['partial', R.noStart],
    // The Campingplatzgesetz's page: Regierungsvorlage 51/2026 and the Gesetzesbeschluss
    // (14.12.2026).
    way: ['publishedNone', `Vorlage und Beschluss stehen ${R.vbgProject}`],
    // The same page: LGBl. Nr. 34/2026 vom 10. Juli 2026 (14.12.2026).
    kundmachung: ['publishedNone', `das Gesetzblatt steht ${R.vbgProject}`],
    // Read since 13.12.2026, by its colours and rules (`landTguColour.ts`, `READ_TGU`); a § in
    // which a third colour marks another draft's changes is withheld and named on the page.
    tgu: ['published', R.oneTextColoured],
    // The same page: Vorlage and Beschluss as documents (14.12.2026).
    texts: ['publishedNone', `Vorlage und Beschluss stehen ${R.vbgProject}`],
    // „Externe Stellungnahmen“ on the project pages: the Campingplatzgesetz's and the
    // Vergabenachprüfungsgesetz's, four organisations (14.12.2026).
    statements: ['publishedNone', `die von Organisationen stehen ${R.vbgProject}; die von Privatpersonen nur mit Einwilligung`],
  },
  w: {
    // One Verordnungsentwurf (WWPG) on the page of 14.12.2026.
    verordnungen: ['published'],
    // The page: „bis zum Beschluss des Landtages bzw. maximal 1 Jahr“ (14.12.2026).
    archive: ['partial', 'mit dem Beschluss des Landtags vom Netz, höchstens nach einem Jahr'],
    // 5 of 5 entries with start and end (14.12.2026).
    frist: ['published'],
    // Read 14.12.2026: the page names no Vorlage and no Beschluss for any of its five entries.
    way: ['none', 'das Land nennt die Vorlage nicht, und der Entwurf geht vom Netz'],
    // Read 14.12.2026: the page names no LGBl; the title search found none for the three closed
    // entries (two Gesetzesentwürfe, one Verordnungsentwurf; count of 14.12.2026).
    kundmachung: ['derived', R.byTitle],
    // Inside the draft's PDF, two columns: 2026009 and 2026007 (14.12.2026).
    tgu: ['published'],
    // The page of 14.12.2026: „bis zum Beschluss des Landtages bzw. maximal 1 Jahr“, then the
    // draft goes.
    texts: ['none', 'der Entwurf geht mit dem Beschluss des Landtags vom Netz'],
    // 2026007: 25 files, 2026008: 7 (14.12.2026).
    statements: ['published'],
  },
}

/**
 * The two steps the old table of the Länder did not have. The count: „Wie
 * viele eingehen, zählt kein Land öffentlich" (/so-funktionierts #laender).
 * The EU relation: where each Land states it (/so-funktionierts #eu-recht).
 *
 * The evidence (14.12.2026, the rule in `docs/decisions/vision.md`, „What makes
 * the fill"): the count is printed by no page any check read, in no Land —
 * its „nicht veröffentlicht" rests on every list and draft page read that
 * day, each Land's. The EU relation, a sample each: Burgenland's Vorblatt of
 * the Heizungs- und Klimaanlagengesetz-Novelle 2024, Wien's of 2026009 and
 * 2026007, Salzburg's heading „Übereinstimmung mit dem EU-Recht" in 35442;
 * Oberösterreich's Abschnitt V and Steiermark's Folgenabschätzung (its
 * heading in 36 of 40 drafts of GP XXVIII, the other four say it in prose:
 * a form, no gap) as `landErlaeuterungen.ts` records them; Vorarlberg's
 * heading „4. EU-Recht" there too, not re-read on 14.12.2026 (its documents
 * lie under `/documents/`, which its robots.txt excludes); Kärnten, Tirol and
 * Niederösterreich below.
 */
const LAND_EXTRA: Record<LandCode, Record<'statementCount' | 'eu', StateAndText>> = {
  bgld: { statementCount: ['none', R.notCounted], eu: ['published', R.vorblatt] },
  // Kärnten and Tirol: the act from the prose's own sentence (`proseActSentences`) and from
  // the law text. `pnpm corpus:eu-laender -- --cached-only`, 13.12.2026 (cache of 04.11.2026):
  // Kärnten 5 of its 6 facts name the act (3 before), the sixth only a short name
  // („Whistleblowing-Richtlinie"), which the monitor resolves for no Land; Tirol 3 of 3, all
  // from the law text, no fact on the prose road.
  // Kärnten's stands in the draft's documents, which are not read since 24.12.2026.
  ktn: { statementCount: ['none', R.notCounted], eu: ['closed', R.prose] },
  // Niederösterreich: the law text since 13.12.2026 (`enactingLineOf`, its dated clause and its
  // Verordnungen's „…, verordnet:", also wrapped onto a line of its own): all 10 cached drafts
  // read, 0 before (docs/decisions/laender.md, measured figures). One law text names an act (the
  // Wolf directive, 2025/1237, in a Verordnung whose „EU-Konformität" reads as a no).
  noe: { statementCount: ['none', R.notCounted], eu: ['published', R.ownHeading] },
  ooe: { statementCount: ['none', R.notCounted], eu: ['published', 'in Abschnitt V und je Bestimmung'] },
  sbg: { statementCount: ['none', R.notCounted], eu: ['published', R.ownHeading] },
  stmk: { statementCount: ['none', R.notCounted], eu: ['published', 'in der Folgenabschätzung'] },
  // Tirol since 15.12.2026: a Gesetzesentwurf's documents stand only in the Landtagsevidenz,
  // which the Landtag does not let programs read; a Verordnungsentwurf's in the register.
  t: { statementCount: ['none', R.notCounted], eu: ['partial', `${R.prose}; lesbar nur in den Dokumenten der Verordnungsentwürfe, die der Gesetzesentwürfe stehen in der Landtagsevidenz, die der Landtag Programme nicht lesen lässt`] },
  vbg: { statementCount: ['none', R.notCounted], eu: ['published', R.ownHeading] },
  w: { statementCount: ['none', R.notCounted], eu: ['published', R.vorblatt] },
}

/**
 * „Abstimmung" (05.12.2026): whether the Land publishes how the Landtag
 * voted on the Beschluss, by Klub, and whether the monitor reads it. The
 * draft pages say the same per Beschluss (`LAND_VOTE_GAP_DE` in
 * `shared/utils/laender.ts`), and by the same evidence: a vote the monitor
 * does not find is a gap of the Land only with proof that the Land
 * publishes none, which no Land has given (`docs/decisions/laender.md`, „A
 * Landtag's vote"). So where the Landtag's protocols are the only place
 * left, the cell names them as not read, never the Land's gap. The lists carry no vote, so the
 * count of the lists decides none of these (`tests/datenlageRecord.test.ts`).
 */
const LAND_VOTE: Record<LandCode, StateAndText> = {
  // landtagsregister.md, Burgenland: a Gegenstand's timeline ends in „Beschluss —
  // Abstimmungsergebnis: angenommen (dafür: …)" (one Initiativantrag read, 22 - 2004). The
  // monitor reads nothing of the Landtag's register.
  bgld: ['publishedNone', 'das Register des Landtags nennt beim Beschluss das Abstimmungsergebnis und wer dafür stimmte; gelesen an einem Initiativantrag'],
  // `LAND_VOTE_GAP_DE.ktn`: the Verfassungsdienst's pages give the Beschluss with its sitting
  // and no vote (35 of 35, 2021 and 2026). The Landtag's protocols stand on www.ktn.gv.at,
  // whose robots.txt reads „User-agent: *" / „Disallow: /" (read 05.12.2026,
  // landtagsregister.md, „Abstimmungen"): shut to programs, so „closed", not „unknown".
  ktn: ['closed', 'die Protokolle des Landtags stehen auf den Seiten des Landes, deren robots.txt Programme ausschließt; ob sie die Abstimmung nennen, ist nicht gelesen. Die Seiten des Verfassungsdienstes nennen den Beschluss ohne Abstimmung'],
  // landtagsregister.md, „Abstimmungen" (05.12.2026): a Regierungsvorlage's page ends in
  // „Behandlung und Beschluss – n. Landtagssitzung", linked to the sitting's page, which
  // gives „Abstimmung" for every item: „Antrag einstimmig angenommen" (Ltg.-1056/XX and
  // Ltg.-992/XX), „Antrag angenommen : Zustimmung ÖVP, FPÖ, SPÖ, NEOS, Ablehnung GRÜNE".
  // Not read by the monitor. `way`: the Land does not link a draft to its Vorlage there.
  noe: ['publishedNone', 'die Seite der Sitzung im Register des Landtags nennt bei jedem Punkt die Abstimmung: „einstimmig angenommen“ oder die Klubs dafür und dagegen; gelesen an zwei Gesetzen. Den Entwurf verknüpft das Land nicht mit seiner Vorlage dort'],
  // `oberoesterreich.ts` (the vote after „Antrag angenommen"); docs/decisions/laender.md,
  // „Landtag votes read": 81 of 81 Beschlüsse in the cache, 64 naming the Klubs, 17
  // „mehrstimmig" alone. „Veröffentlicht": that the 17 lack the Klubs is the record's; the
  // Wortprotokolle are not read, so it is no proof that the Land publishes them nowhere.
  ooe: ['published', 'im Verzeichnis des Landtags nach „Antrag angenommen“, meist mit den Klubs'],
  // `salzburgLandtag.ts` (`voteOf`): from the committee's report, which RIS links at the law,
  // so only once it is promulgated (as „Weg"); 53 of 54 reports read, 6 of 374 laws with a
  // linked Vorlage link no report (`LAND_VOTE_GAP_DE`). Deputies without a Klub are named as the
  // report names them (`checkedVote`, since 08.12.2026; until then cut).
  sbg: ['published', 'aus dem Bericht des Ausschusses, den das RIS nach der Kundmachung beim Gesetz verlinkt: „einstimmig“ oder mit den Klubs'],
  // Since 17.12.2026 read (`stmkVoteOf`): the head of the Landtag's Beschluss in PALLAST, which
  // the chain finds under the Vorlage's EZ (`stmkLandtag.ts`), gives the vote — „Der Beschluss
  // wurde einstimmig angenommen." (EZ 363/3), „… mehrheitlich (mit den Stimmen von FPÖ und ÖVP)
  // angenommen." per part of the law where the Landtag voted the parts apart (EZ 1409/6). On the
  // draft's page only, as the Beschluss. Until then „publishedNone": landtagsregister.md,
  // „Abstimmungen" (05.12.2026), the stenographic protocol gives it too.
  stmk: ['published', 'im Beschluss des Landtags in PALLAST: „einstimmig“ oder mit den Klubs, die zustimmen, bei getrennter Abstimmung je Teil des Gesetzes; der Monitor liest sie, wo er den Beschluss zum Entwurf findet'],
  // `tirol.ts` (`tirolCommitteeVote`): the Landtagsevidenz gives the vote in the committee's
  // row only, 22 of 26 Gesetzesvorlagen in the cache; its plenary rows carry none (0 of 20).
  // The step is the plenary's vote, so the committee's is no part of it; the draft page shows
  // it in a row of its own. The Evidenz holds „sämtliche dazugehörige Protokolle"
  // (landtagsregister.md, Tirol) on lte.tirol.gv.at, whose robots.txt reads „Disallow: /":
  // „closed", as Kärnten (the branch's review, 05.12.2026; „partial" until then). Since the
  // Landtag's no of 15.12.2026 the monitor reads none of it, the committee's row included.
  t: ['closed', 'die Landtagsevidenz nennt beim Gegenstand die Abstimmung im Ausschuss, die im Plenum allenfalls in den Protokollen dort; der Landtag lässt Programme sie nicht lesen'],
  // landtagsregister.md, „Abstimmungen" (05.12.2026): the protocol of the sitting of
  // 07.06.2023, the newest in the LIS, gives the vote in second and third reading with the
  // Klubs: „Das sind sämtliche Abgeordneten, mit Ausnahme der Abgeordneten der FPÖ, und damit
  // ist die Beilage 74/2023 in zweiter Lesung mehrheitlich angenommen". The LIS items give
  // „Status: Angenommen" and no vote; protocols after June 2023 are not in the LIS.
  vbg: ['publishedNone', 'das Protokoll der Sitzung nennt die Abstimmung in zweiter und dritter Lesung, mit den Klubs, die nicht zustimmen; gelesen an einer Sitzung von 2023, neuere Protokolle führt das Verzeichnis des Landtags nicht'],
  // landtagsregister.md, Wien: a Beschlussantrag in the Infodat carries „Erledigung" and a
  // comment with the parties' voting. Not read; and the draft leaves the web with the
  // Beschluss (`way`, `texts`), so nothing would tie the vote to it.
  w: ['publishedNone', 'die Infodat hält das Stimmverhalten der Fraktionen in einem Kommentar fest, gesehen an einem Beschlussantrag; der Entwurf geht mit dem Beschluss vom Netz'],
}

const cellOf = ([mark, text, derived]: StateAndText): DatenlageCell => {
  const cell = datenlageCell(mark, text)
  return derived && (cell.source === 'published' || cell.source === 'partial') ? { ...cell, derived: true } : cell
}

function landSource(land: LandCode): DatenlageSource {
  const steps = { ...LAND_STATE[land], ...LAND_EXTRA[land], vote: LAND_VOTE[land] }
  const cells = Object.fromEntries(Object.entries(steps).map(([step, cell]) => [step, cellOf(cell)])) as Record<DatenlageStep, DatenlageCell>
  return { key: land, name: LAND_NAME[land], cells }
}

/* ------------------------------------------------------------------ */
/* The Bund                                                            */
/* ------------------------------------------------------------------ */

const BUND: DatenlageSource = {
  key: 'bund',
  name: 'Bund',
  cells: {
    // api-exploration §2: 3.012 of 4.574 records are Verordnungen; 3.033 of 4.627 in the corpus
    // of 28.11.2026 (14.12.2026).
    verordnungen: { source: 'published', monitor: 'all', text: 'im RIS' },
    // api-exploration §2: closed consultations are retained, practical coverage from ~2004: the
    // oldest regular records end in December 2003 and January 2004 (14.12.2026).
    archive: { source: 'published', monitor: 'all', text: 'seit etwa 2004' },
    // api-exploration §2c; so-funktionierts #gegenueberstellung.
    // The rule of 14.12.2026 (vision.md): of the 116 amending drafts of GP XXVIII that stand in RIS
    // without a Ministerialentwurf (mostly Verordnungen), 93 carry one; 23 do not, among them the
    // Bäderhygienegesetz (BEGUT_B171591E_…, draft, Erläuterungen and cover letter only) and
    // Ausbildungsordnungen. The Ministerialentwürfe: the figure beside the cell.
    tgu: { source: 'partial', monitor: 'all', text: 'zu den meisten ändernden Entwürfen; im RIS teils nur als Bild, der Monitor liest dann das PDF' },
    // api-exploration §2d; so-funktionierts #eu-recht. All 47 drafts of GP XXVIII marked
    // „umsetzung" (14.12.2026): the act from the law text in 37, from the Vorblatt in none.
    eu: { source: 'published', monitor: 'all', text: 'im Vorblatt, in festen Sätzen; den Akt nennt meist erst der Gesetzestext' },
    // api-exploration §2 (Beginn/Ende in RIS) and §1 (list 81). 1 of 4.627 records in the corpus
    // of 28.11.2026 carries neither date: BEGUT_COO_2026_100_2_364137, a Novelle of the
    // Flughafen-Bodenabfertigungsgesetz (14.12.2026). One proven gap: „teilweise" (vision.md).
    frist: { source: 'partial', monitor: 'all', text: 'einem Eintrag im RIS fehlen Beginn und Ende' },
    // so-funktionierts #ohne-stellungnahmen.
    // Verordnungen: RIS's Begut record has no field for Stellungnahmen, and no other source
    // lists them (any of the 3.033 Verordnungen of the corpus, 14.12.2026).
    statements: { source: 'partial', monitor: 'all', text: 'zu Gesetzesentwürfen, beim Parlament; zu Verordnungen gibt es keine öffentliche Liste' },
    // api-exploration §1 (list 81, statement count); so-funktionierts #ohne-stellungnahmen.
    // Verordnungen: no source counts them; list 81's column 13 counts the Ministerialentwürfe'
    // only (14.12.2026).
    statementCount: { source: 'partial', monitor: 'all', text: 'zu Gesetzesentwürfen; Stellungnahmen zu Verordnungen zählt niemand' },
    // api-exploration §1 (stages, preconst) and §3. `partial` since datenlage-pruefung.md
    // (14.11.2026): two known gaps of the source, and „veröffentlicht“ has none by the rule (vision.md).
    // A merged draft without the link: 44/ME and 93/ME (parliament.md); in the multi-draft
    // Vorlagen of the cache every draft carries it (14.12.2026), so „manchmal".
    way: { source: 'partial', monitor: 'all', text: 'ein Entwurf, der als Antrag weitergeht, trägt keinen Verweis; von zusammengeführten Entwürfen verknüpft das Parlament manchmal nur einen mit der Vorlage' },
    // api-exploration §1 (statements.documents); so-funktionierts #vergleich.
    // api-exploration §1 „How the clubs voted" and List 101 (the third reading, `content.vote`),
    // „The Bundesrat's decision and its vote" (`findBundesratDecisions`) and „The movers of an
    // Abänderungsantrag" (`amendmentMoverClubsOf`), 05.12.2026. Where upstream has no club
    // list it ships its own word („Einstimmig", „Namentliche Abstimmung"). A treaty's Genehmigung
    // and the vote on a refusing report are stages of the Verlauf (`plenaryDecision.ts`,
    // 26.12.2026), and so is the committee's vote on the item in its report's record
    // (`committeeVote.ts`; until then this said the reports carried none, read off their empty
    // `vote` field). The plenary's vote on an Abänderungsantrag is a stage too („angenommen
    // Dafür: …, dagegen: …"), as is a bill's refusal in the second reading; no reader takes
    // them, so the monitor reads a part.
    vote: { source: 'published', monitor: 'part', text: 'die dritte Lesung im Nationalrat, bei Staatsverträgen die Genehmigung, und der Beschluss des Bundesrats, nach Klubs oder als „einstimmig“, dazu die Abstimmung im Ausschuss und die Klubs hinter einem angenommenen Abänderungsantrag; wie über einen Abänderungsantrag abgestimmt wurde, liest der Monitor nicht' },
    // Every station's text where it changed: 129 d.B. and 12/ME read on 14.12.2026 (Gesetzestext,
    // „Geändert im Ausschuss", „Geändert im Plenum"), the BGBl from RIS.
    texts: { source: 'published', monitor: 'all', text: 'Vorlage, Ausschuss, Nationalrat, Gesetz' },
    // api-exploration §3 (bgbllinks); so-funktionierts, step „bundesgesetzblatt-ii".
    // Verordnungen: RIS's Begut record has no BGBl field, and Parliament names none
    // (14.12.2026); the monitor's search finds 263 of 304 (the figure).
    kundmachung: { source: 'partial', monitor: 'all', text: 'für Gesetze vom Parlament genannt, für Verordnungen von keiner Quelle; der Monitor sucht sie über Titel, Ministerium und Datum' },
  },
}

/** Every source in one order: the levels top down, then the Länder alphabetically. */
export const DATENLAGE_SOURCES: readonly DatenlageSource[] = [BUND, ...LAND_CODES.map(landSource)]
