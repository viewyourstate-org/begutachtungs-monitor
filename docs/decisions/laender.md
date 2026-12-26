---
paths:
  - "server/utils/laender/**"
  - "server/api/laender/**"
  - "app/components/land/**"
  - "app/utils/{landLaw,landReasons,landUnchecked,landWithheld}.ts"
  - "shared/utils/{laender,laenderCoverage,closedSources,landRecent,pageNumbers}.ts"
  - "scripts/harness/land*.ts"
---

# The Länder

The nine Länder: their drafts, Textgegenüberstellungen, Erläuterungen,
Landtage and Landesgesetzblätter. First the rules that hold for all nine,
then each Land on its own.

Elsewhere: when a source may be read, and what a block means
(`foundations.md`); licences, and whom a page names (`legal.md`); the draft
check shared with the Bund (`draft-check.md`); rows, counts and filters, the
Landtag motions' among them (`lists.md`); what breaks silently (`watch.md`).
How a reader works: its header in `server/utils/laender/`. All areas:
`docs/decisions.md`.

## What a page says of a Land

- **A Land whose drafts are not read is a state of its own, never an outage**
  (maintainer; `LAND_DRAFTS_CLOSED`, `LandNotReadError`). No request goes
  out, the state is `outOfScope`, and the sentence opens „Nicht im Monitor"
  with the reason. No place says „Gerade nicht abrufbar", offers to try again
  or counts the Land as having none open. A draft's address answers 404 with
  the reason and the way to the Land's list, never „not found". The Land's
  laws still come from RIS; whether one had a Begutachtung is then „nicht
  feststellbar", never „ohne Begutachtung".
- **A Land whose Gesetzesentwürfe alone are not read answers with the rest,
  and says what is missing beside it** (maintainer; `LAND_LAW_DRAFTS_CLOSED`,
  today Tirol). In a list over a period it is `ok`, its Verordnungsentwürfe
  and laws are rows, and list, feed and calendar name the gap once. Where only
  a running draft or a law counts (homepage, `/laender`, „Frist läuft", the
  newest laws) it is `outOfScope`: its Verordnungsentwürfe name no Frist.
  None of its laws is called one without a draft. Rejected: closing Tirol
  whole, although the Verordnungsentwürfe stand under CC BY 4.0; and
  `outOfScope` beside rows, which every caller reads as „no rows".
- **A sentence about all nine Länder leaves out by name each Land it is not
  true of** (`laenderReadDe`, `EXCEPT_CLOSED_DE`, `laenderListedDe`).
- **What was read of a closed Land leaves every store and every harness too**
  (`isClosedLandKey`, `isLandDraftClosed`). A store keeps a draft's fact until
  a new reading replaces it, and of a closed Land none comes; a harness leaves
  the Land out also from copies saved before.
- **A Land that failed says whose failure it was** (maintainer; `gate.ts`).
  Where the reader recognised the list and an entry on it could not be read
  (`LandEntryError`), the sentence opens „Nicht lesbar". Every other failure
  is „Gerade nicht abrufbar", a page without the list's heading among them:
  a maintenance page served with HTTP 200 is the Land's gap, not ours. The
  check sits in the reader, not in the Uptime probe: a probe that compares
  counts needs state between runs and cannot tell an honest zero from a
  broken one. Either way the Land carries no count, never a zero.
- **A Land's running list is empty only where the page shows no trace of an
  entry.** A Frist or a draft's link on it with no draft read throws, else
  the page would claim „no draft in Begutachtung" without proof. Burgenland's
  archive views are not held to it: one throw would sink the whole archive.
- **An entry a Land's list names without the number a draft is carried under
  is named beside the Land's rows, not read as a failure** (maintainer;
  `LandSourceState.withoutNumber`, `shared/utils/landWithoutNumber.ts`; so
  far only Tirol's list). As a failure, one such entry took the whole Land
  offline. It has no row and no page, and is named by title and Frist wherever
  the Land's rows or count stand; no sentence there says that none is open.
  - „Nicht im Monitor", not „Nicht veröffentlicht": carrying a draft under
    its number is our rule, and the number may well exist.
  - Under a filter the Land's list cannot answer (a station, „Setzt EU-Recht
    um") the entry is named with „nicht bekannt", never dropped.
  - Only an entry with no link at all is taken so (`hasNoLink`); a link that
    leads elsewhere is a new markup and fails. The price: if Tirol dropped
    every link at once, no alarm would fire.
  - Rejected: a provisional page under title and Fassung, whose address would
    change once the number comes, with the draft twice in the feed.

## From the draft to the Landesgesetzblatt

- **A text is compared with a Landesgesetzblatt only where that one is
  certain** (`LandStage.certainBy`): named by the Land; confirmed by the
  texts; the title search's one candidate with nothing in the texts against
  it; or the one law RIS dates to the Landtag's Beschluss whose title holds
  the draft's or the Vorlage's words. Held against the wrong law, a comparison
  reports a whole draft rewritten.
- **A scanned text is „Nicht lesbar", and nothing takes its place**
  (maintainer; `isOcrPage`). A scanner's invisible text recognition showed 21
  of 30 units changed for misread letters. The gap names the scan; falling
  back to the Kundmachung would mix in the editing for publication. Asked only
  of the text a Landtag passed: elsewhere it is not measured.
- **„Ohne Begutachtung" stands at a Land's law only on full evidence, and so
  far for Salzburg alone** (`classifyLandLaw`, which holds the order of the
  questions): the Vorlage read whole without the heading „Ergebnis(se) des
  Begutachtungsverfahrens", or the Initiativantrag read whole without the word
  „Begutachtung"; no draft with a similar title; no committee report that
  names one except to say there was none. Anything less is „nicht
  feststellbar" with its reason.
- **Every other Land says „nicht feststellbar", and why:** its register keeps
  drafts too briefly to prove that none existed, or the Landtag documents are
  not read for this question. Rejected for Burgenland, whose register does
  not carry Salzburg's key: 1 of 25 laws read by hand as „none" was wrong.

## The Landtag

- **A Landtag's vote stands in the record's words, and where the monitor has
  none, the row says why** (`landVoteGapDe`). The lead word follows the
  evidence: „Nicht im Monitor" where the monitor does not read the place the
  vote is published, „Nicht lesbar" where it read the document that carries
  the vote and found none, „Nicht veröffentlicht" only with proof that the
  Land publishes no vote, which no Land has given. A committee's vote is a
  row of its own, never the plenary's.
- **Only the forms read are passed, never half a vote.** In Steiermark every
  sentence of the Beschluss's head must be a known form, with Klubs of the
  Landtag and no name (`stmkVoteOf`); else there is no vote. In Salzburg a
  vote with any word that is no vote word, no Klub and no name of a deputy
  without a Klub reads „Mehrstimmig" alone (`checkedVote`). When a deputy is
  named at all: `legal.md`.
- **A motion's state passes only in the forms read, as a vote does.** An
  adjournment is „Im Ausschuss vertagt", without the committee's reason. A
  word the reader does not know stands verbatim with the state `unknown`,
  never as „erledigt" because the period ended. The steps of an Abänderungs-
  or Zusatzantrag set no outcome of the motion.
- **A Klub has one name on the site, whatever a register writes**
  (`klubNameOf`): „VP" and „ÖVP" stood as two in one line. A spelling is
  mapped only once it has been read in a register; a vote's words stay the
  record's own.

## The Textgegenüberstellung

- **Precision before coverage.** A § is shown only where RIS confirms its
  text in force on the document's date (at least 0.98 of the words) or where
  it is new; the rest is withheld and counted with its reason. A § printed
  unchanged and whole must also hold every word of RIS's law text
  (`cutShort`), else a § cut short in both columns reads „unverändert".
- **Known limit of that check:** one misread number, word or citation in a
  stretch both columns share passes in three of four one-column cases and one
  of four two-column ones. Asking changed §§ for every word of RIS too
  (`coverOfRis`) was measured twice and refuses sound §§ over RIS's notes,
  tables and spacing.
- **A Land's Textgegenüberstellung confirms text, it never supplies it,** as
  the Bund's annex does. Where the new text is not in the draft's own
  Gesetzestext the § is withheld, said as the monitor's own finding, by the
  Bund's thresholds. Extraction noise is answered in the Land's reader, never
  by loosening them.
- **„Entfallen" only where the draft says so:** an empty right column can be
  text the reader missed. The one-column forms of Oberösterreich, Tirol and
  Vorarlberg are not asked, because they strike the text visibly: every
  removal read there was real, and a third of them in forms `draftDeletes`
  cannot read.
- **What a draft's instructions change and the comparison does not print is
  withheld as `unprinted`** (`unprintedInstructed`), never dropped. Only for
  a law the comparison holds: one it has nothing of may be printed under a
  new name. A missing Textgegenüberstellung is „Nicht im Monitor" with what
  was searched, never „Nicht veröffentlicht" on titles alone.
- **A division heading at the start of a §'s new text is shown without a
  Vermerk, though nothing holds it** (maintainer;
  `LawDiffUnit.leadingDivision`). The draft's reader leaves quoted division
  headings out, and the § was withheld for its heading alone.
- **A document a Land files as the draft but that is not one is not read as
  the draft;** the page says so. Among several files the content decides, not
  the title (`draftByContent`, at most eight; how far a file may be opened:
  `legal.md`). Kärnten and Tirol list the Vorlage's Erläuterungen in the
  draft's record; they are not the draft's (`draftExplanationsDocument`).

## Reading a Land's PDFs

- **What looks like structure and is text:** „§ 8." alone on a line after one
  that runs on is the end of a citation (`RUNS_ON_RE`; testing the number's
  order failed on contents lists). „des I. Teiles" and „I. Dienstklasse" are
  no division headings. A line under „§ N" that closes with a full stop,
  colon or semicolon is the §'s first line, not its title
  (`isFirstTextLine`).
- **A sub-instruction of any depth belongs to its instruction**
  („15.1.1.", „26a.1.", „2.1 Abs"; `SUB_INSTRUCTION`). „2. 3.Teil Z 16
  lautet:" is instruction 2.
- **RIS's text has traps too:** bold and italic tags split words
  (`comparableWords` drops them), and its notes on Landesgesetzblätter are
  not the law's wording.
- **An omission is read as the Land prints it:** „…" and „[…]" everywhere,
  a bare „(1) (2)" or „1. 2." for Salzburg only.

## Erläuterungen and the Begründungsvergleich

- **A repeated short line is page furniture only at the same place of three
  pages.** Any short line met three times dropped „Zu Abs 1:" and „werden.".
- **„Zu Z n:" heads an instruction in most documents.** It is a Ziffer of the
  § above only where every such heading stands under one titled by § alone
  (`ziffernOfParagraphs`, decided per document). „Zu Abs …" under a § entry
  belongs to it; „§§ a bis b" names every § of the range.
- **In a package of laws a Begründung stands only at its own law's §.** One
  with no known law attaches nowhere and is listed at the end, „Ohne
  Zuordnung zu einem Gesetz".
- **The Begründungsvergleich joins by the instruction's own §, never through
  a payload's citations** (`groupedHead`, `joinOwnParagraph`). A heading that
  runs on into prose joins nothing: a Vorlage answers the Stellungnahmen
  there. A change whose Begründung could not be attached is said to be
  unread, where any Begründung was compared.

## What a Landesgesetzblatt changed

- **A Land law's changed laws come from RIS's consolidated Landesrecht,
  filtered by the Landesgesetzblatt** (`Kundmachungsorgannummer`), never from
  a title or an Artikel heading: declined names and Sammelnovellen would
  need guessing.
- **An Artikel is matched to a law only where each is the other's one
  candidate** (`instructionLawsOf`); two candidates, or none, stay
  `lawUnmatched`.
- **Three things look like a change of the § and are none, so it is
  withheld:** a renumbered § (`lgblRenumberedParagraphs`; RIS files two
  different paragraphs under one number), a „lautet:" wording RIS's version
  lacks (`lautetMissing`; Wien LGBl. Nr. 45/2020 lets one expire, and the page
  showed the law's own words as removed), and a repealed § without an earlier
  version in RIS (`unpaired`). Rejected: following a renumbered § through its
  old number's history, a second history read for a handful of laws.
- **A law repealed as a whole is stated once, with the number of its §§**
  (`lgblRepealedLaws`), and only where RIS and a sentence of the
  Landesgesetzblatt both say so: RIS alone records repeals the
  Landesgesetzblatt does not name.
- **Within 60 days of its Kundmachung an unconsolidated Landesgesetzblatt is
  „Im RIS noch nicht eingearbeitet"** (`LAND_CONSOLIDATION_DAYS`), and the
  answer is not cached; „Nicht veröffentlicht" only after.
- **RIS keeps a §'s heading outside its text,** so headings are compared too;
  by text alone a changed heading read „unverändert".

## Land by Land

The state of the sources on 26.12.2026; `closedSources.ts` and
`laenderCoverage.ts` hold today's. The reasons stand in `foundations.md`, „What
is not read stands in one list, `shared/utils/closedSources.ts`"; a „Not read"
line here and its row there change together. A draft the Land took down answers
410 with the Land's reason (Niederösterreich, Vorarlberg, Wien).

### Burgenland

- **Read:** every draft since 2007 and the Landtag's register of motions. The
  Land names no start of a Begutachtung, so a draft stands in the period of
  its Frist's end.
- **An abbreviated submitter is written out only where the meaning is certain**
  (`BGLD_SUBMITTERS`), and the full name must still pass the privacy
  classifier. An unclear one stays „Ohne Namen".
- **Where the archive's line on what became of a draft cannot be resolved, the
  draft's stage is `unknown`, never „no Kundmachung"** (`bgldKundmachung.ts`).
  The Land adds lines months after the Kundmachung, so a draft without one
  keeps the title search.
- **Only what a source names is a station here.** The shared rule that a
  Kundmachung implies a Vorlage does not hold: some drafts came to the
  Landtag as an Initiativantrag, and a Verordnung passes no Landtag. What RIS
  files as a law was passed by the Landtag, whatever the line says. The day
  of a law's Beschluss is RIS's; some lines misstate it.
- **RIS holds no Burgenland Landesgesetzblatt before 2015:** the page shows
  the Land's number and file and names what is missing.
- **Entwurf → Landesgesetzblatt is not offered yet, and the page says so**
  (`LAND_LGBL_NOT_COMPARED`): the reader does not know the form RIS files
  Burgenland's Landesgesetzblätter in well enough. The entry goes once at most
  one pair in 20, read by eye against both documents, shows a false mark. The
  harness compares them already; the last figures stand at the head of
  `scripts/harness/bgldArchive.ts`.

### Kärnten

- **Closed since 24.12.2026:** the host's `robots.txt` excludes programs and
  the Land's Impressum demands a written permission. Drafts, Vorlagen and
  Beschlüsse all stand on that host. The rules below hold again once the Land
  allows it.
- **Its Textgegenüberstellung prints the Novelle's instructions, not the new
  text** (`landTguKaernten.ts`). A § is shown where the document prints it
  whole or by whole Absätze. Finer instructions are carried out by the Bund's
  engine, and only where it reads and performs every one on the §; anything
  else is withheld as `wording`, never guessed (`landTguKaerntenWording.ts`,
  where several refusals close an error found by hand).
- **Every changed Kärnten § carries „nicht geprüft"** (`withoutDraftRules`):
  no second text holds the result.
- **The reader's own heads decide whole §§ and Absätze, not the Bund's
  grammar,** which would show one § wrong and withhold two right ones.

### Niederösterreich

- **Read: the drafts, only while their Begutachtung runs,** since the Land
  keeps no archive. Its Impressum demands a written permission without
  exception; the reading goes on while the request is open (maintainer; the
  terms of that exception: `foundations.md`).
- **Not read:** the Landtag's register of motions, for which the Landtag
  demands a written permission. Textgegenüberstellungen: as for Burgenland,
  no reader is built.

### Oberösterreich

- **Read:** the Gesetzesentwürfe since 2020 with every step, from the
  Landtag's own record, which names the Landesgesetzblatt; its known
  Kundmachungen are the oracle the title search was measured on. The
  Verordnungsentwürfe on the Land's page, whose Kundmachung the monitor finds
  itself. The register of motions.
- **Not read:** the archive of Verordnungsentwürfe closed since September
  2017.
- **The committee's report carries the law text,** so the Vorlage is held
  against it (`LAND_COMMITTEE_TEXT`).

### Salzburg

- **Read:** the running lists and the register, which holds every draft since
  July 2004 but only the day it began; the Frist stands on the running list
  alone. Its unanswered `robots.txt`: `foundations.md`.
- **Not read:** the register of motions (`/lpi` on the same host), until the
  maintainer has decided.

### Steiermark

- **Steiermark is read through PALLAST's REST interface, never its web
  pages,** which answer 403; the operator named the interface as the way (auf
  Anfrage). A dropped connection is tried again, because the resets come from
  the Land's network; an HTTP answer never is (pace and pause:
  `foundations.md`). The search names no count and will not; asked without
  `pageSize` and `first` it answers a period whole.
- **Read:** the Gesetzesentwürfe since June 2015 and the motions. The Landtag
  receives no Verordnungsentwürfe, and the Land's Plattform Landesrecht
  forbids use without consent.
- **A Beilage that bundles several Stellungnahmen is counted as a file,**
  never as a submitter, never opened (`statementBundles`).
- **Steiermark is followed through its Landtag on a draft's page, by a join
  of our own** (`stmkVorlageOf`): no document names another. Two routes look
  for the Vorlage: the same title, first after the Begutachtung began, and
  the same Akt in the Geschäftszahl. One route, or both alike, is a find; two
  different Vorlagen are none, and the page names both. Neither route may go:
  the Akt alone missed a tenth and was once wrong, since departments file the
  Vorlage under another Akt, and the title alone misses renamed laws. The
  Stück does not follow time, and PALLAST's flag `indOnlyLaws` drops real law
  Vorlagen.
- **The Beschluss is found under the Vorlage's EZ, the Landesgesetzblatt by
  the Beschluss's day.** An EZ also holds the Entschließungsanträge moved on
  it, so the title must not be foreign. The Vorlage's Erläuterungen stand at
  the Vorlage, credited to the Landtag, not among the draft's documents,
  whose credit is the Land's.
- **A pure miss is a state of our search, no gap** (maintainer): „Keine
  gefunden." with how the monitor searches, without a lead word
  (`STMK_CHAIN_GAP_DE`). A read not in yet is „Gerade nicht abrufbar", a join
  that decides nothing „Nicht lesbar".
- **The join never runs inside a request.** It needs about 500 reads at
  PALLAST's pace, some 85 minutes, filled in the background and kept on disk
  (`stmkLandtagIndexOf`). A list row takes the Vorlage from it only after the
  title search found no Kundmachung: earlier, it would take the draft out of
  that search. The Beschluss is read on the draft's page alone.
- **The law texts of Vorlage and Beschluss are Word documents** (maintainer;
  `text/docxText.ts`). Only the body is read: the properties name the
  authors. A document whose paragraphs Word numbers itself is refused whole,
  because without its „1." an instruction pairs with the wrong one.
- **The prewarm asks for the running drafts' comparisons,** which take half a
  minute cold. Every Land's are fresh for 20 hours, not a day, so that the
  nightly run finds something to refresh.

### Tirol

- **Read: the Landesregierung's Verordnungsentwürfe, from data.gv.at**
  (CC BY 4.0). They name no Frist, and none is guessed from the documents.
  The register's traffic ordinances of the Bezirkshauptmannschaften are no
  Landesrecht.
- **Not read: the Land's list of Gesetzesentwürfe,** since 26.12.2026: its
  terms demand an application before reuse, and the consent is not there. A
  Gesetzesentwurf's address answers 404 with the reason and the way to the
  Land.
- **Not read: the Landtagsevidenz.** The Landtag does not allow programs to
  read it (15.12.2026).
- **Once the Land agrees, Tirol is read from the Land's list alone; the
  Landtagsevidenz stays linked, never read.** A draft is then the list's
  entry, and the title search finds its Landesgesetzblatt; no Landtag stage,
  no documents, no vote. The rows for documents and Stellungnahmen link the
  draft's page there and say why (`tirolLandtagPage`), and no section blames
  a reading that never happened. The record's parser stays for the day the
  Landtag allows it.

### Vorarlberg

- **Read:** the page of the running Begutachtungen (Gesetze only) and the
  register of motions. The Land allows fetching a document only while a
  public page of its own links it (`foundations.md`).
- **Not read yet:** the page per Gesetzesvorhaben with Vorlage, Beschluss and
  Landesgesetzblatt, and Verordnungsentwürfe, whose place was never checked.

### Wien

- **Read:** one page with the running and the lapsed drafts, kept until the
  Landtag's Beschluss, at most a year. Wien names no Kundmachung; the title
  search finds it.
- **Not read:** the Infodat with the motions. The city's Impressum demands
  consent and exempts its „offiziellen, kostenlosen Informationen"; whether
  the Infodat is among them is open.
- **The Textgegenüberstellung stands at the end of the draft's PDF,** not in
  a file of its own.

## Rejected alternatives

- **The Landtag item RIS links as a law's first text** (Wien,
  Niederösterreich). Read as law text 3 of 10 and 0 of 10 (10.11.2026).
- **A weekly drift alarm for the Länder.** It would fetch nine sites from a
  runner, which a Land's site does not reliably answer. In its place:
  `landGuard.ts` with its baseline in each round, and
  `tests/landTguGolden.test.ts` on every push.
