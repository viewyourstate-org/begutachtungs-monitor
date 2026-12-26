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
  the page would claim „no draft in Begutachtung" without proof.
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
  - Rejected: a provisional page under title and Fassung, whose address would
    change once the number comes, with the draft twice in the feed.

## From the draft to the Landesgesetzblatt

- **A text is compared with a Landesgesetzblatt only where that one is
  certain** (`LandStage.certainBy`; the ways: `LandKundmachungCertainty`).
  Held against the wrong law, a comparison reports a whole draft rewritten.
- **A scanned text is „Nicht lesbar", and nothing takes its place**
  (maintainer; `isOcrPage`). A scanner's invisible text recognition showed 21
  of 30 units changed for misread letters. The gap names the scan; falling
  back to the Kundmachung would mix in the editing for publication. Asked only
  of the text a Landtag passed: elsewhere it is not measured.
- **„Ohne Begutachtung" stands at a Land's law only on full evidence, so far
  for Salzburg alone** (`STATEMENT_LANDS`; the evidence: `classifyLandLaw`).
  At every other Land it is „nicht feststellbar" with the reason: its register
  keeps drafts too briefly to prove that none existed, or the Landtag
  documents are not read for this question. Rejected for Burgenland, whose
  register does not carry Salzburg's key: 1 of 25 laws read by hand as „none"
  was wrong.

## The Landtag

- **A Landtag's vote stands in the record's words, and where the monitor has
  none, the row says why** (`landVoteGapDe`). „Nicht veröffentlicht" needs
  proof that the Land publishes no vote, which no Land has given: till then
  the gap is the monitor's. A committee's vote is a row of its own, never the
  plenary's.
- **Only the forms read are passed, never half a vote** (`stmkVoteOf`,
  `checkedVote`, the readers under `antraege/`). In a vote with any word the
  reader does not know, no Klub stands; a motion's state it does not know is
  `unknown`, never „erledigt" because the period ended. A register's running
  text, such as a committee's reason, is not passed: it can name a person
  (`legal.md`).

## The Textgegenüberstellung

- **Precision before coverage.** A § is shown only where RIS confirms its
  text in force on the document's date, or where it is new; where its new text
  is not in the draft's own Gesetzestext it is withheld. A Land's
  Textgegenüberstellung confirms text, it never supplies it, as the Bund's
  annex does. What is withheld is counted with its reason. Noise of the
  extraction is answered in the Land's reader, never by loosening a threshold
  (`landTguService.ts`, `landTguGuard.ts`).
- **A division heading at the start of a §'s new text is shown without a
  Vermerk, though nothing holds it** (maintainer;
  `LawDiffUnit.leadingDivision`). The draft's reader leaves quoted division
  headings out, and the § was withheld for its heading alone.

## Reading a Land's PDFs

At the functions of `draftPdfLaw.ts` and `landTgu.ts`, each with the document
that showed it; which of a Land's files is the draft: `texts/read.ts`.

## Erläuterungen and the Begründungsvergleich

At the functions of `landExplanations.ts`, `landExplanationsRead.ts` and
`landReasoningService.ts`; the rule they serve: `comparison.md`, „The
Begründungen".

## What a Landesgesetzblatt changed

At the heads of `landKonsLaws.ts`, `landLawChanges.ts` and
`landLawChangesService.ts`.

## Land by Land

What is read of a Land, what is not and why stands at the head of its file in
`server/utils/laender/`, in `shared/utils/closedSources.ts` and in
`shared/utils/laenderCoverage.ts`; whether a source may be read at all:
`foundations.md`. An entry below is a decision of the maintainer.

### Burgenland

Also `bgldKundmachung.ts`. From when a draft is held against its
Landesgesetzblatt: `LAND_LGBL_NOT_COMPARED` in `shared/utils/laender.ts`.

### Kärnten

Its Textgegenüberstellung: `landTguKaernten.ts`, `landTguKaerntenWording.ts`.

### Niederösterreich

- **Read: the drafts, only while their Begutachtung runs,** since the Land
  keeps no archive. Its Impressum demands a written permission without
  exception; the reading goes on while the request is open (maintainer; the
  terms of that exception: `foundations.md`).

### Oberösterreich

Its committee's report carries the law text: `LAND_COMMITTEE_TEXT` in
`shared/utils/laender.ts`.

### Salzburg

- **Not read:** the register of motions (`/lpi` on the same host), until the
  maintainer has decided.

### Steiermark

Its way through the Landtag, by a join of the monitor's own:
`stmkLandtag.ts`, `stmkPastStore.ts`.

- **A pure miss is a state of our search, no gap** (maintainer): „Keine
  gefunden." with how the monitor searches, without a lead word
  (`STMK_CHAIN_GAP_DE`). A read not in yet is „Gerade nicht abrufbar", a join
  that decides nothing „Nicht lesbar".
- **The law texts of Vorlage and Beschluss are Word documents** (maintainer;
  `text/docxText.ts`). Only the body is read: the properties name the
  authors. A document whose paragraphs Word numbers itself is refused whole,
  because without its „1." an instruction pairs with the wrong one.

### Tirol

What is read once the Land agrees: the head of `tirol.ts`.

### Vorarlberg

The condition its documents are fetched under: `foundations.md`.

### Wien

Its Textgegenüberstellung stands in the draft's PDF: `readWien` in
`landTguService.ts`.

## Rejected alternatives

- **A weekly drift alarm for the Länder.** It would fetch nine sites from a
  runner, which a Land's site does not reliably answer. In its place:
  `landGuard.ts` with its baseline in each round, and
  `tests/landTguGolden.test.ts` on every push.
