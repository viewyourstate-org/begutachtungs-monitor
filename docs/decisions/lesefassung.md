---
paths:
  - "server/utils/kons/**"
  - "shared/utils/{explanationKey,unitWord,scheduleNumber,annexOutcomes}.ts"
  - "app/components/compare/{LesefassungDisclosure,AnnexLawEnd}.vue"
  - "app/utils/{lesefassung,annexGroups}.ts"
  - "scripts/harness/{kons,konsJudge}.ts"
  - "scripts/lib/{konsDraftPath,konsGoldenKeys}.ts"
---

# The consolidated reading (Lesefassung)

The consolidated reading: the engine that applies a draft's Anweisungen and
the oracle that holds the result against the ministry's annex, with their
measured figures and rejected alternatives. The annex's readers are in
`docs/decisions/annex.md`, the draft check in `docs/decisions/draft-check.md`.
What an entry holds, and the other areas: `docs/decisions.md`.

## What is shown

- **A § of our own consolidated text is shown only where the engine did not
  refuse, the result is plausible, and the ministry's own Textgegenüberstellung
  confirms it.** A wrongly applied instruction publishes a law text that does
  not exist, the worst error this tool can make; and a missing refusal says
  nothing about correctness (§12.12).
- **Refusing beats coverage.** An instruction is never applied in part; every
  target is resolved before any is written (§12.12).
- **Its name is „Ganzer Paragraph in der vorgeschlagenen Fassung (nicht
  amtlich)"** (19.11.2026), on the fold and in every sentence about it: the
  word of the column above it, which the ministries print over that column
  too; „Ganzer" says what differs from the column, which prints extracts.
  A name the reader meets in one place has to hold wherever it is repeated
  (`LesefassungDisclosure.vue`). Inside the fold it is „dieser Text", and
  „Lesefassung" stays a word of the code and the docs: a lawyer's term the
  reader has met nowhere on the page.
- **Silence is not „unchanged".** Every list of shown §§ carries its balance
  („gezeigt N von M"). A refused § stays in the denominator, and our own load
  ceilings are named as ours, never as an engine refusal (§12.12a).
- **The § a new § is inserted beside is not a § the draft changes**
  (03.12.2026, `anchorParagraphs` in `kons/konsGate.ts`). „Nach § 505 wird
  folgender § 506 samt Überschrift angefügt" changes § 506; § 505 only says
  where it goes. It is fetched, since the insertion needs it, and loaded on
  top of the § budget; it is not counted and has no outcome. Counted, every
  such anchor stood for a change the draft does not make: „Ganzer Paragraph
  … nicht gezeigt: … keine Änderung, an der sich unser Ergebnis prüfen
  ließe" (116/ME XXVIII, EO § 505), the whole § „in der vorgeschlagenen
  Fassung" as RIS has it (EO § 74a), or, where the Beilage does not print
  it, a § the draft „also changes" at the end of its law. Only where the
  line brings a unit into being (`createdParagraphs`): „In § 17 wird nach
  der Paragraphenbezeichnung die Absatzbezeichnung „(1)" eingefügt"
  (107/ME) reads as a § inserted and writes into § 17. Not an insertion
  inside the § („Nach § 5 Abs. 2 …"), a § placed by its number, an
  `append`, a refused line, or an anchor another line changes. The
  Beilage's own print of such a § stays „unverändert" in the annex section:
  the ministry prints it as the place. Measured over the 168
  Ministerialentwürfe of GP XXVIII (built server, accounting before and
  after): 162 §§ out of the count (4,852 → 4,690), „anhang-schweigt" 185 →
  39, §§ at the end of a law 218 → 69, three more „nicht gefunden" (see
  „A heading between two §§" in `docs/decisions/annex.md`); no annex mark
  moved on either path.
- **„Confirmed" is a finding, never the default,** and unchecked is not
  checked-and-wrong. Withheld text is emptied on the server (§12.13).
- **Real states answer, outages throw.** A timeout is never cached as a fact
  about a draft („no annex", „law not found") (§12.12a, §12.13).
- **„anhang-fremd" is mostly ours, not the ministries'** (census of
  19./20.11.2026: of 232, 152 were our reader, check or lookup). The site
  says nothing about a ministry's text that this does not prove per case.
- **The Lesefassung's only load ceiling is the § budget** (19.11.2026).
  `nicht-geladen` says „mehr Paragraphen, als wir für eine Seite laden",
  so it may stand only where the draft's §§ exceed the budget. Prüfstand
  check `obergrenze`.
- **A § contradicted by the annex is shown where the draft's own
  Gesetzestext settles every place** (20.11.2026, `kons/draftWitness.ts`;
  started on the maintainer's word). The second reading is the draft's PDF
  in the same RIS record, printed from the ministry's own document; RIS's
  HTML is rendered from the XML the engine reads and is no witness.
  Parliament's copy is not read. Such a § carries both wordings at the § as
  a list of places („wie wir sie lesen") and is never counted as confirmed.
  What a place must meet, the measurement and the rejected designs: the
  module's doc comment.
- **One outcome stands at one block** (19.11.2026): where a unit is printed
  as two blocks (a table of contents with § symbols, a schedule in two
  parts), at the one that prints most of it, the later on a tie; the other
  says nothing, not even „nicht gefunden" (`placeAtParagraphs`; Prüfstand
  check `doppelt`).
- **A § of the Lesefassung names the annex law it was checked against, in a
  single Novelle too** (19.11.2026, `annexLawOf` in `kons/consolidate.ts`).
  Two law ends that meet at one group are merged, never one set over the
  other.

## The standing text

- **A § whose standing text RIS now files in a later BGBl's version says
  so at the §** (20.11.2026; `superseded` in `standingOnDay`,
  `laterAmendment` in `consolidate`). The page says one sentence: inside
  the fold under the RIS link (which shows the later text), and beside a
  withheld §'s reason. The sentence reports
  RIS's record, never „rückwirkend geändert": RIS dates such versions back
  to the law's first day or files an Inkrafttretens-§ from its earliest
  date, and what took effect when only the BGBl says. It is not a gap
  sentence (no lead word, no `GapNote`): nothing is missing. A failed
  issue-date lookup drops only the date from the sentence, never the law.
- **A label RIS returns two documents under names neither** (14.12.2026,
  `fileByLabel` and `KonsLawAtDate.shared` in `ris/konsLaw.ts`). The read
  of a law on a day kept „the first RIS returns" per label, and the
  Lesefassung, the annex check and the § names took its text. Over the
  6,679 point-in-time answers of the harness cache, at least 79 labels of
  41 laws carry two or more documents (counted within one answer page; a
  label whose documents fall on two pages is not counted):
  transitional Artikel of several Novellen,
  each filed as „Art. 1" of the law (the Bankwesengesetz 23 of them), two
  versions of a § in force on one day (ASVG § 615 on 10.08.2004, the
  CBCR-Veröffentlichungsgesetz § 18 on the day one ends and the next
  begins), a „Art. 10 § 2" of two Novellen. None is a § inside a schedule:
  the Sparkassengesetz's Anlage is one document (entry „A § of a schedule
  is refused and named"). Now such a label is no key of `paragraphs` and
  stands in `shared`; one document returned twice stays one. The
  Lesefassung withholds the § with a cause of its own, `nummer-zweifach`
  („Das RIS führt unter dieser Nummer für diesen Tag zwei verschiedene
  Texte; welchen der Entwurf ändert, lässt sich nicht sagen.", wording by
  the maintainer, funnel group `geltend`), without fetching it and before
  the engine's word, which would blame the instruction. A shared schedule
  counts among the law's schedules, so a bare „des Anhangs" stays
  unresolved where one of two is shared. The annex check leaves the §
  unchecked with `REASON_SHARED_LABEL`, not as a § RIS lacks, and before
  it would read the law's history for it; a bare „§ N" whose „Art. M § N"
  is shared is filed as shared, and a shared label counts when it decides
  whether a bare key names one Artikel's § at all. The § names have none
  for it. Keeping both apart was not chosen: nothing in the label tells
  which one an instruction means. Both annex paths unchanged: no draft of
  the measured window addresses such a label.

## The engine

- **Parser vocabulary grows only from lines measured in the corpus,** never
  on suspicion (§12.12). BGBl citations never lose their Teil: 84/2001 is a
  different law in Teil I and Teil III (§12.11).
- **A unit deletion is carried out only where every noun its verb governs
  belongs to the address** (19.11.2026). Any other noun names a part of the
  unit („die Zeilen betreffend …", „die Überschrift"), and the line is
  refused rather than carried out on the whole unit, which the
  consolidation would then report as repealed. Fail-closed: an unseen noun
  is refused, never read. Details: `partStruck` and `partBeforeVerb` in
  `kons/novao.ts`.
- **A mark a clause sets is carried by an operation, or the clause is
  refused** (13.12.2026, `unaccounted` in `kons/novao.ts`). „ein Beistrich
  gesetzt" names its object without quotation marks, and a reading built on
  the quotations passed it by: the Wortfolge went in without its comma, and
  „ein Punkt gesetzt. Das nachfolgende Wort ‚oder' entfällt." inserted
  „oder". Over the 97,093 distinct instruction lines of the harness cache,
  55 now carry the comma and 12 are refused that ran without it.
- **An address keeps every level it names** (13.12.2026, `LIT_RE` and
  `siblingsAfter` in `kons/novao.ts`): „lit. 7" is the Litera 7, not the
  Absatz above it („§ 18 Abs. 2 lit. 7 lautet:" had replaced the whole
  Absatz, Kärntner Bauproduktegesetz). A Litera the law does not have is
  refused. In a list of §§ a figure behind such a Litera may be a Litera
  or a §: „§§ 25 lit. 1, 26 und 27" is read as Literae, and the count of
  §§ (next entry) takes 26 and 27 as §§ and refuses the line.
- **Every § an address names is carried by an operation, or the clause is
  refused** (13.12.2026, `unaccounted` in `kons/novao.ts`). The §§ are
  counted a second time off the words, by the reader the gate uses, and a §
  no operation carries refuses the clause. „In den §§ 35 Abs 1 lit e, 37
  Abs 2 lit o, 44 Abs 1 und 46 Abs 1 wird jeweils …" (Sbg. LGBl.
  Nr. 85/2024) had run on § 35 alone, because the list readers knew „Abs."
  and „lit." only with their dots; the grammar now reads the Länder's
  dotless spelling as the dotted one, and a join glued to a number („§ 38und
  in § 40", Energie-Control-Gesetz) as two words, outside quotations
  (`spellDesignators`). Not counted: what follows a schedule („Anlage zu
  § 21"), a § in brackets („(§ 22 neu)"), a clause on the table of
  contents. Over the 97,093 distinct instruction lines of the harness
  cache, 73 moved: 32 are read whole that ran on part of their places or
  on a wrong one, 8 are read that were refused, 29 are refused, whole or
  in part, that ran on part of their §§ or on a wrong place, and 4 changed
  only their reason.
- **A clause behind the verb with a § of its own is a clause of its own**
  (13.12.2026, `splitParagraphClauses` in `kons/novao.ts`). „In § 39
  Abs. 1, § 55a Abs. 1 und § 68a Abs. 1 wird jeweils das Wort ‚A' durch
  ‚B' und in § 39 Abs. 1 die Wendung ‚C' durch ‚D' ersetzt" was one
  clause: the address took every § of the line, and every replacement
  went to every place, ‚C' into §§ 55a and 68a. `splitPlaces` cut only
  places without a § („in Z 1"). The line is cut behind its verb at every
  „, / und / sowie in § …" that follows an operand; a piece without a verb
  takes the one in front and the participle that closes the line. Only
  where every piece is whole: a replacement with its „durch" and two
  operands, an insertion with two operands. Where pieces share one („wird
  das Wort ‚A' und in § 6 Abs. 4 die Wortfolge ‚B' jeweils durch ‚C'
  ersetzt"), the line is refused, and so is one whose later piece carries
  only the new text („… im § 21 Abs. 1 durch ‚B' sowie im § 29 Abs. 5 …
  jeweils durch ‚C' ersetzt"), which was read in its first piece alone.
  Over the 97,093 lines of the harness cache, 56 moved: 40 lines
  that applied every replacement everywhere now give each its own places
  (33 such lines before, none now), 3 are read that were refused, 4 are
  still refused for another reason in one piece, and 9 refused lines
  changed only their reason.
- **Every quoted operand of a phrase operation is used, or the clause is
  refused** (13.12.2026, `unaccounted` in `kons/novao.ts`). A clause
  that named two marks („der Punkt durch einen Strichpunkt") was read as
  that swap alone, and every quoted replacement beside it dropped: „die
  Wortfolge ‚der Ausweiskarte' durch die Wortfolge ‚dem Ausweis' und der
  Punkt am Ende durch einen Strichpunkt ersetzt" kept the old Wortfolge.
  Now a quotation of the head that no operation carries refuses the
  clause; an anchor („nach dem Wort ‚…'") and the payload of a unit
  operation are not counted. Until 14.12.2026 each quotation was held
  against the texts the operations carry, never against the operation
  whole: its address and its field names hold „5", „Abs" and an „und", and
  „das Wort ‚und' am Ende der Z 3 und der Punkt am Ende der Z 4 … durch
  einen Strichpunkt ersetzt", read as the Punkt of Z 3 alone, had passed
  (13 lines of the harness cache, „§ 96 Z 1" ending in „." for „und").
  Since then it is held against what the reading built the operations
  from (next entry). And a
  mark with a word is one operand (`joinMarkAndWord`): „der Punkt durch
  einen Beistrich und das Wort ‚oder'" is „, oder", „durch einen Beistrich
  und das Wort ‚Gemeindecode'" keeps its comma. Over the 97,093 lines of
  the harness cache, 41 moved: 6 are read with mark and word, 33 are
  refused, whole or in a clause, that had dropped a quoted operand, and 2
  changed inside a line refused already.
- **What a clause names is held against what its reading used, in one
  check** (14.12.2026, `unaccounted` and `Took` in `kons/novao.ts`). The
  three entries above were three guards, each re-reading the line its own
  way, and each new reading path needed a patch in one of them. Now each
  branch that builds a phrase operation records what it built it from:
  the quotations by their place in the line, a mark named in words („ein
  Beistrich gesetzt") by where its name stands. A set mark no branch took,
  and a quotation no branch took (anchors, marks and spacing alone, and
  every quotation of a unit operation aside), refuse the clause with the
  reasons of before. The §§ of the address stay held by value against the
  operations' places: the address readers rewrite the text they read
  (`parseAddressList`, `unitsBehindTheParagraph`) and cannot say which
  words they used without being rewritten themselves. Stricter than
  before: a second mark set beside one carried (it passed on the first
  one's text), and a quotation whose text stood inside an operation's text
  by accident („;" inside the Strichpunkt replaced). Over the 97,093 lines
  of the harness cache, none moved: on every clause the old comparison of
  texts and the new record agree; with the record switched off, 24,751
  lines lose their quotations and 76 their mark, so the cache reaches both.
- **`splitPlaces` and `splitParagraphClauses` stay two functions**
  (14.12.2026, `kons/novao.ts`). They share how they find the verb, but
  cut at different places, put a different head in front of each piece and
  handle a piece without its operands differently; one function would need
  a switch at each of these points.
- **A verb glued to a number is two words, „Art 5" is „Art. 5", and a
  division or a Punkt the model has no level for refuses its address**
  (13.12.2026, `spellDesignators`, `DIVISION_IN_UNIT_RE` and `SUBUNIT_WORD`
  in `kons/novao.ts`). „In § 116b Abs. 1wird", „§ 2 Z 2lautet:", „der
  Anlage 1wird" had an Absatz, a Ziffer or an Anlage „1wird" as their
  place; no designation carries more than two letters after its number, so
  the join and the finite verbs are read apart, behind „38" as behind
  „38a", outside quotations. The
  Länder's „Art 44 Abs 4 lautet:" was no address and is read as „Art. 44".
  What that opened was held against the readings it reached: „Der III.,
  IV. und V. Abschnitt … in Art 1 werden … ersetzt" would have replaced the
  whole Artikel, and „am Ende des Punktes 1 der Anlage 1" the end of the
  Anlage. A division named in front of the unit it lies in („… Abschnitt
  … in Art 1") and a numbered Punkt are refused. Over the 97,093 lines of
  the harness cache, 53 moved: 17 read their place for the glued word, 17
  are read that were refused (14 Artikel), 10 are refused that were read
  on a wrong place or in part (four Salzburg correction notices that
  replaced a whole §, four headings or titles of a division read as a §, an
  Anlage or an Artikel, the Punkt line, one line read in part), and 9
  changed only their reason.
- **A numbered Punkt of a schedule with a unit below it refuses its
  address** (14.12.2026, `punktAboveUnit` in `kons/novao.ts`). „In
  Anlage 1 Punkt 3.1. Abs. 2 wird …" was read as Anlage 1 Abs. 2, „In
  Anhang 3 Punkt 7 lit. a" as lit. a of the Anhang, „In Punkt 5.1.1. des
  Anhangs wird im fünften Satz" as the fifth sentence of the whole Anhang:
  the Punkt fell away and the change landed elsewhere in the schedule. An
  Absatz, Ziffer, Litera or sentence behind a numbered Punkt, with a
  schedule in the address, refuses it and names the Punkt. A numbered
  Punkt with nothing below it stays read on the whole schedule, where a
  phrase must be found exactly once; the punctuation mark „der Punkt"
  carries no number and stays an operand. Over the 97,093 lines of the
  harness cache, 39 moved: 12 are refused that were read on a wrong place,
  27 refused already now name the Punkt.
- **„jeweils" on a place of a schedule the model has no level for is
  refused** (14.12.2026, `placeEverywhere` in `kons/novao.ts`). „In Anlage 4
  wird in den Punkten IV.2.1. und V.2.1 jeweils das Wort ‚persönliche' durch
  … ersetzt", „In der Anlage 1 wird in der Tabelle in den Zeilen betreffend
  die Lehrberufe … jeweils …", „In Anlage 2 Kapitel 3.1 und 3.2 wird
  jeweils …" act on the whole schedule, or on the unit the place stands in,
  and „jeweils" on one place is every occurrence in it: the change ran
  outside the place the line names. A phrase operation on a schedule that
  the reading made a „jeweils" one (every occurrence, or once in each unit)
  is refused where its clause names a numbered Punkt, an Abschnitt or
  Unterabschnitt, a Teil, a Kapitel, a Fußnote, a Tabelle, a Zeile, a
  Spalte, a Nummer, a Buchstabe or a Muster, and the reason names the first
  of them. The „jeweils" has to distribute: outside the quotations and not
  „jeweils geltend" or „in der jeweils … Fassung"; a „jeweils" quoted in the
  old text set the flag without naming any place. Without „jeweils" the
  phrase must be found once in the unit, and such lines stay read. Over the
  97,093 lines of the harness cache, against 13.12.2026, 93 carry the
  refusal: 90 were read with every occurrence or once per unit across the
  schedule or the unit, 2 keep a clause without „jeweils" read, 1 read in
  part is refused whole. A clause
  that also names §§ („In den § 17 Abs. 3, § 20 … und im Anhang 5 Punkt 5
  entfällt jeweils …") is refused whole, as a clause is. Left open: „in der
  jeweils richtigen grammatikalischen Form" counts as a distributing
  „jeweils" (keeping a § replacement of that kind refused here would need
  the grammatical-form refusal to read more spellings, a rule of its own).
- **A Ziffer with a dotted number refuses its clause** (14.12.2026,
  `dottedZiffer` in `kons/novao.ts`). „Anlage 1 Z 1.10.6 lautet:" was read
  as Anlage 1 Z 1, the number cut at its first dot, and the new text
  replaced the whole first Ziffer. The standing text carries no such unit:
  RIS prints „1.3.6." in a schedule as the bold opening of an Absatz's text
  (BDG 1979, Anlage 1), and the tree files only a plain number as a
  Ziffer. So a dotted Ziffer in a clause, up to the operand's noun, refuses
  it and is named, in a § („§ 64a Abs. 3 Z 2.1 lautet:") as in a schedule,
  as the address, as the anchor of a mark („am Ende der Z 3.5.9") and as the
  place of a new unit („folgende Z 1.4.13"). A dotted Ziffer with a § in
  brackets behind it is a correction notice's own numbering („Im Art II
  Z 12.2 (§ 34 Abs 2) hat es … zu lauten", Salzburg) and stays read on the
  §. Over the 97,093 lines of the harness cache, 744 moved: 573 are refused
  that were read on a wrong place (555 in schedules, mostly the Dienstrecht's
  Anlage 1; 18 in §§), 8 read in part are refused whole, and 163 refused
  already now name the Ziffer. A dotted number among plain siblings („Z 1
  und 1.3", „Z 1, 2.1 und 3") and the spellings „Ziff." and „Ziffern" refuse
  as well; over the cache that moved 2 refused lines' reason („am Ende der
  Ziffern 3.16. und 3.17."), and no read one. Not built: reading „Z 2.1"
  whole where a §'s RIS list carries „2.1." as an item of its own.
- **A schedule's designation is read whole, in the spelling
  `scheduleNumber` reads** (14.12.2026, `SCHEDULE_NUMBER` and
  `SCHEDULE_LETTERED_RE` in `kons/novao.ts`). Only digits and a Roman
  numeral were read, up to the first dot, and a letter fell away whole:
  „Anlage 1.7 (Lehrplan der Höheren Lehranstalt für Flugtechnik)" was
  Anlage 1, and „Anlage E lautet:" was „Anlage", which the applier takes as
  a law's only schedule. Now „Anlage 1.7", „Anhang IV.2", „Anlage E",
  „Anlage A6", „Anlage A/m1", „Anlage B.2" and „Anhang VIIIc" are the
  designation, in the address, in a list of siblings („Anlage A und B")
  and in the gate's word reader (`scheduleList`: a run „Anlagen A bis D und
  G" names its ends and „G"; a letter with a number apart names the bare
  word). What that buys is a refusal, not an application: RIS files these
  schedules with digits only („Anl. 1/07", „Anl. 1/m1" for „Anlage A/m1",
  „Anl. 2A"), the tree's id is the number in front of the slash
  (`UNIT_ID_RE` in `lawtext/konsTree.ts`), and a lettered or dotted key
  meets no unit: the instruction fails as not in the standing text, where
  the cut number met the first of several „Anl. 1/x" and the letter the
  law's only schedule. The gate locks the cut form beside the whole one
  (entry below). A designation that opens with a letter is read by case: a
  capital alone or followed by a figure, a dot or a slash, or a Roman
  numeral with one small letter; the words behind the noun („Anlage zu
  § 3", „Anlage Art. II", „Anhang GRUPPE A") and the Ziffer of „In der
  Anlage Z 1" stay out. Refused: a letter with a number apart from it
  („Anlage C 4", „Anlage L 2"), whose joined form no reading here can be
  sure of; a figure with two dots („Anlage 2.3.1"), which `scheduleNumber`
  would key as 2.3; a figure with a slash (next entries). Over the 97,093
  lines of the harness cache, 1,615 moved: 1,562 now name the schedule
  whole instead of a bare or cut one (1,197 lettered, 365 dotted), and so
  fail where they applied to another part; 34 are refused that were read on
  a bare „Anlage" or a cut number; 6 read in part keep their state with
  the designation; 13 refused already changed their reason. A run of
  letters („Anlage A bis C") is refused, and so is a deletion of lettered
  siblings, which the deletion reader takes for a part of the unit.
- **A schedule numbered with a slash is refused and named** (14.12.2026,
  `slashedSchedule` in `kons/novao.ts`). „In Anlage 1/PTS, Abschnitt IV,
  wird der Z 3 folgender Schlussteil angefügt", „In Anhang I/2018 wird die
  bisherige Zeile ‚Quarz' … ersetzt": `PARA_RE` cut the number at the
  slash, and RIS files such schedules as „Anl. 1/PTS", every part under the
  one number, so the cut number met the first of them. Kept whole it would
  meet none. The clause is refused, up to the operand's noun. Over the
  97,093 lines of the harness cache, 38 moved: 16 are refused that were read
  on the cut number (the Grenzwerteverordnung's „Anhang I/2018", „Anhang
  III/2020 … Z 7", the Polytechnische Schule's „Anlage 1/PTS"), 22 refused
  already now name the schedule. A lettered designation with a slash
  („Anlage A/m1") is read as written and meets nothing.
- **The gate locks a schedule read whole together with what the cut
  reading locked** (14.12.2026, `lockedForms` in `kons/konsGate.ts`). A
  designation read whole („Anlage 1.7", „Anhang IV.2", „Anlage A") meets no
  unit of the stock, because RIS files such schedules „Anl. 1/07", „Anl.
  1/A" (key „Anl. 1") or as a law's only „Anl."; locked alone, a refused or
  failed instruction on it left shown clean what the cut reading had
  locked, on 2,049 lines of the harness cache. `refusedUnits` now locks
  each schedule with the number in front of its dot or slash, or the bare
  word for a letter. Over the 97,093 lines, the lock each line takes (its
  refused lock, or its operations' if they fail) is at least main's on all
  but 6, which locked § 2 for „Artikel II Z 2.2. der Anlage" and now lock
  the schedule.
- **A place between two quoted lines is refused and named** (14.12.2026,
  `BETWEEN_QUOTED_RE` in `kons/novao.ts`). „In der Anlage 1 unter Punkt 2.
  ‚…' entfällt zwischen den Zeilen ‚Flurazepam' und ‚Halazepam' die Zeile
  ‚GHB'" was read as four deletions, the Punkt's title and both lines
  around the place among them; „Im Anhang IV.2. wird zwischen den Zeilen
  ‚…' und ‚…' die Zeile ‚…' eingefügt" as a new Absatz behind the whole
  Anhang. No reading takes the place between two quotations, so the clause
  is refused. Over the 97,093 lines of the harness cache, 38 moved: 5 are
  refused that were read so, 33 refused already now name the place.
- **A unit is looked up by its number, its kind and its Artikel; a number
  several units carry names none of them unless the run says which**
  (14.12.2026, `ofAddress` and `sharedNumber` in `kons/lawApply.ts`). The
  lookup took the first unit in the stock under the number. RIS gives an
  Artikel and a § the same bare id („Art. 1" beside „§ 1." in the
  Preisgesetz 1992, the Lebensmittelbewirtschaftungsgesetz 1997, the
  Versorgungssicherungsgesetz and the Abschlussprüfer-Aufsichtsgesetz),
  every part of a schedule it files in parts the id of the whole (the AHS
  Lehrpläne' „Anl. 1/m1", „Anl. 1/sp"), and the Sparkassengesetz holds the
  §§ of its „Anlage zu § 24" beside its own, which the address loses. Over
  the kons bench on 83691fdd, 32 lookups in 5 laws took the first:
  „Artikel 1 samt Überschrift entfällt" repealed § 1 of the
  Abschlussprüfer-Aufsichtsgesetz, „Art. II § 1 Abs. 1 lautet" replaced
  Absatz 1 of Artikel I. The annex paths and Kärnten never took it: their
  shared numbers are all settled by the run. Now an address that names an
  Artikel takes only an Artikel, one that names a § only a §, also where a
  single unit carries the number („Artikel 1 entfällt" with only a § 1 is
  refused); a unit whose label names no kind is taken by neither, and the
  bench holds none. „Art. II § 1" takes no § filed under another Artikel,
  and is refused where Artikel II stands whole in the stock. Where several
  remain and the run does not tell, the lookup is refused as „Einheit nicht
  eindeutig", with the number and how often it stands. Bench, before →
  after: identical 4,610 → 4,611, own deviation 39 → 38
  (Abschlussprüfer-Aufsichtsgesetz § 1), applied 8,604 → 8,607, nothing
  identical lost; 4 Artikel-II lines carried out on their § instead of
  Artikel I (not rated: the bench skips a number two labels share) and one
  line of the Sparkassengesetz refused that had changed the law's § 1. In
  the census „Nicht im geltenden Text" 268 → 264 and „Textstelle nicht
  gefunden" 115 → 111, „Einheit nicht eindeutig" 5 new. Annex paths, drift
  check and Kärnten unchanged. A schedule the grammar names with a slash
  („Anlage 1/PTS") is refused before the lookup, and so are the dotted
  Ziffern („Z 1.2.4") of the Beamten-Dienstrechtsgesetz's split Anlage 1.
  Keeping RIS's whole label („1/m1") as the tree's key was not chosen: the
  key is shared with the page and the consolidation's stock, and the
  grammar does not read such a designation yet.
- **A § of a schedule is refused and named** (14.12.2026,
  `paragraphOfSchedule` in `kons/novao.ts`). The Sparkassengesetz's „Anlage
  zu § 24" (the Prüfungsordnung für Sparkassen) has §§ 1 to 11 of its own.
  „In § 1 Abs. 2 der Anlage zu § 24 wird …", „Dem § 9 der Anlage zu § 24
  wird folgender Abs. 5 angefügt" were read on the law's own § 1 or § 9: a
  single „der Anlage" behind a § was part of no address
  (`withoutScheduleOwner` reads only a list of Anlagen). „In der Anlage zu
  § 24 wird in § 9 Abs. 1, 2 und 3 …" was read on Absätze 1 to 3 of the
  whole Anlage. Reading the § into the address was not chosen: the
  standing text has no key for it. RIS files the Anlage as one document
  („Anl. 1"), its §§ inside it, and the tree reads them as one run of
  Absätze. So a § followed by „der Anlage …", „des Anhangs …" or „der
  Beilage …", with only the units below it between (Absatz, Ziffer,
  Litera, a sentence, an Einleitungsteil, „Abs. 1 und 2"), and a schedule
  followed by „in § N", refuse the clause up to the operand's noun, with
  the § and the schedule named. A § and a schedule coordinated („In § 4
  sowie der Anlage", „In der Anlage 2 und in § 5 Abs. 3") are two places
  and stay read as before; the first version of the rule refused them, and
  none occurs in the cache. Over the 97,093 lines of the
  harness cache, 30 moved: 25 are refused that were read on a wrong place
  (21 of the Sparkassengesetz, 3 of Salzburg's „§ 4 Abs 2 der Anlage", one
  „In Anlage 1 wird in § 68-Ü" of a Prüfungsordnung), 5 refused already now
  name the §. Bench, before → after: identical 4,611
  → 4,611, own deviation unchanged, applied 8,607 → 8,603, nothing
  identical lost. The 4 applied lines that are lost had changed the law's
  own §§ 2, 3 and 9 (BGBl. I Nr. 6/2026), and „Einheit nicht eindeutig"
  (5) is gone from the census. Annex paths, drift check and Kärnten
  unchanged. The tree filed the Anlage under its first § until the next
  entry.
- **A schedule made of §§ keeps its own designation, and its §§ are no
  units an address reaches** (14.12.2026, `section` in
  `lawtext/konsTree.ts`, `schedulesOfParagraphs` in `kons/novao.ts`). The
  tree took the first `gldsym` of a document as its marker, so the
  Sparkassengesetz's „Anlage zu § 24", RIS's „Anl. 1", stood in the stock
  as a second „§ 1." beside the law's own: a line on the law's § 1 was
  refused as „Einheit nicht eindeutig", a lookup of the Anlage missed it,
  the page's `unitsByKey` held both under „1" and gave one the other's
  text, and its §§ 1 to 11 were one run of Absätze with every number
  repeated, where a number that stands once („Abs. 3 der Anlage") would
  have been found. Of the 681 schedule documents in the harness cache it
  is the only one with §§ (two versions). Now a schedule keeps the
  designation RIS files it under, and each § inside is a `schluss` node
  with the id „paragraph", its § designation as marker and its Absätze
  below: no address names a `schluss`, so nothing lands in it by § or
  Absatz number, while a phrase looked for in the whole Anlage finds its
  words in the order RIS prints them. Reading those §§ as addressable
  units was not chosen: a line names them only together with the
  schedule, and such lines are refused (entry above, and „A § named in a
  clause on a schedule …" below); what the schedule itself still takes is
  in the entry „A schedule made of §§ takes no addition …". A refused line
  „§ 1 Abs. 2 der Anlage zu § 24 …" now locks the Anlage as well as § 1:
  under „§ 1." the Anlage had been locked only where the line's § was § 1.
  A Beilage locks as an Anlage: „Beilage 3" keyed the law's § 3.
  Over the 38,978 cached RIS documents, the trees of the two Anlage
  versions differ and no other; their comparison text is word for word as
  before, and the display text gains the designations „§ 2." to „§ 11.",
  which the run of Absätze had dropped. Over the 97,093 cached lines, 25
  locks gain the Anlage (the Sparkassengesetz's lines and Salzburg's „§ 4
  Abs 2 der Anlage"), none loses one. Bench, before → after: checked
  5,877 → 5,878 (the Anlage, counted under „Anlage"), identical 4,611 →
  4,611, own deviation 66 → 66, applied 8,603 → 8,603. Both annex paths,
  the drift check, Kärnten and the line dump unchanged: no draft of the
  measured window shows the Anlage.
- **The units of the § a schedule belongs to are the owner's, not the
  schedule's** (14.12.2026, `OWNER_UNITS`, `BRACKETED_OWNER_RE` and
  `unclearScheduleOwner` in `kons/novao.ts`). A schedule's units are read
  from its whole address („Z 1 lit. d des Anhangs"), so the owner's came
  along: „Die Anlage zu § 30 Abs. 1 Z 4 entfällt"
  (Hochschul-Qualitätssicherungsgesetz) was the deletion of Z 4 of the
  Anlage, not of the Anlage; „Die Z 8 und 9 der Anlage zu § 5 Abs. 1
  lauten:" gained an Absatz 1; „Die Anlage 2 (zu § 94 Z 2) wird wie folgt
  geändert" (EStG 1988) was a container on Z 2; „Der Anlage 2 zu § 8 Abs. 2
  wird folgende Anlage 3 zu § 10d Abs. 2 angefügt"
  (WFA-Grundsatz-Verordnung) placed an Absatz 2 behind Absatz 2 of
  Anlage 2. Now an Absatz (also spelled „Absatz") right behind the
  schedule's owner opens the owner's reference, which runs on through a
  Ziffer and a Litera („zu § 4 Abs. 4 Z 2 lit. b", as RIS heads an EStG
  schedule). The owner is „zu", „zum", „zur" or „Zu" § M or Art. N, with
  an article or without („zu den §§ 4 und 5", „zu dem § 4"), an Artikel
  with its § among them („zu Artikel I § 43", „zu Artikel I, § 30": read
  as § 43 of the law's Artikel I before, on main too, and now dropped, so
  the line reads on the schedule), and since the second round (entry „A
  Ziffer right behind the owner …") also „gemäß", „nach", „laut" and
  „lt." § M: „Anlage 2 lt. § 13 Abs. 2
  lautet:" was read as Absatz 2, „Die Anlage gemäß § 12 lautet" lost its
  whole reading under the rule of the § named in a clause; only right
  behind the schedule's noun and designation, so „nach § 11 Abs. 3"
  elsewhere stays an anchor. A bracket right behind the schedule that
  names a § is dropped whole, a title in front of the owner or not („(zu
  § 94 Z 2)", „(Prüfungsordnung, zu § 5 Abs. 1)", „(nach § 213)", „(Zu
  § 29 Abs. 8)"): kept as „(zu § 5)" it was read as the law's § 5 behind a
  list of schedules („Die Anlagen 1 und 2 (zu § 5) entfallen" deleted § 5,
  on main too). Those units leave the address, the anchor and the new
  unit's announcement; the units in front of „der Anlage" stay the
  schedule's. A Ziffer right behind an unbracketed owner is decided against
  the standing text (entry „A Ziffer right behind the owner …"). Refused as
  „Bezug einer Anlage nicht gelesen", where the owner's end is not clear:
  an owner that goes on past its units („zu § 30 Abs. 1 und 2", „zu § 5
  Abs. 1 zweiter Satz", „zu Art. 3 Abs. 2 und Art. 5", „zu § 5 Abs. 1 Z 3
  lit. a und b"); an owner of several §§ with units among them („zu §§ 3
  und 4 Abs. 2", which deleted the law's § 3 and § 4 Abs. 2, on main too);
  an owner that goes on with a further § and no unit between („zu § 4 und
  § 5", „zu § 4 Z 3 und § 71 Abs. 1": „Die Anlage zu § 4 und § 5 entfällt"
  deleted the law's § 5, on main too), while „sowie § 5" and „und in § 5"
  stay a place beside the schedule; an owner ending in a Ziffer with a
  Litera named later in the clause („In der Anlage zu § 8 Abs. 2 Z 3 wird
  folgende lit. c angefügt", which would have put a Litera at the end of
  the whole Anlage); a part named right behind the owner, with a comma or
  without („In der Anlage zu § 88 Abs. 2, Zwischenberichtsschema für
  Kreditinstitute Passiva werden Z 6 und 7 … ersetzt", Börsegesetz 1989;
  „Z 7, 8 und 12 der Anlage 2 zu Artikel I § 43, Teil 1 Passiva lauten:",
  Bankwesengesetz; „In der Anlage zu § 20e Pkt. I Z 1 …"), which without
  the owner would have been read on the whole schedule, where a part's
  Ziffern stand twice — a law's abbreviation behind the owner („zu § 38
  VBG", „zu Art. 2 InvFG 2011") is the owner's and no part; and an owner
  behind a schedule the grammar reads no place for, a Beilage or a plural
  in any case („In der Beilage zu § 4 Abs. 2 Z 1 wird …" and „In den
  Anhängen zu § 5 …" were read on the law's §, on main too), not where it
  is the unit a line announces („folgende Anlagen II bis IV zu Art.
  II"). The figures that follow are of the first round;
  over the 97,093 lines of the harness cache, 21 moved: 19 read
  lines lose the owner's units and are read on the schedule, the unit in
  front of „der Anlage" or the new Anlage 3, 2 refused already change their
  reason; none is newly read or newly refused. Two locks move: the
  Börsegesetz line no longer locks its owner § 88, which it does not
  change, and one refused line of the Hochschulgesetz 2005 now locks its
  owner § 74a beside the Anlage (its address no longer reads, and the
  word reader names both). Kons bench, both annex paths, the drift check
  and Kärnten unchanged. The bench reaches none of the moved lines: it
  reads the Bundesgesetzblätter since 24.10.2024, and all 21 stand in
  Ministerialentwürfe, all but one of them older. That one is the
  Abgabenänderungsgesetz 2026: „In Z 13 lit. e der Anlage 1 (zu § 10
  Abs. 2 UStG) tritt an die Stelle …" was refused for an Absatz 2 the
  Anlage lacks and is now carried out. Over the page's Lesefassung of every
  draft of both annex paths, this is the one change: the Anlage stays
  withheld, its cause moves from `verweigert` to `anhang-fremd`.
- **A § named in a clause on a schedule is refused** (14.12.2026,
  `SCHEDULE_CLAUSE_PARAGRAPH_RE` in `kons/novao.ts`). „In der Anlage 1
  entfällt § 5", „13. In der Anlage 1 lautet § 5 Abs 1:" (a line of the
  cache), „In der Anlage zu § 24 wird nach § 4 folgender § 5 eingefügt:",
  „Der Anlage zu § 24 wird folgender § 12 angefügt:": the § behind the
  verb, as the anchor or as the new unit fell away, and the schedule was
  the place. Since a schedule made of §§ is found under its own
  designation, the deletion took the whole Anlage, and the new § stood
  behind it as a § of the law. Refused like the § in front of „der
  Anlage", with the schedule and the § named; every schedule's owner is
  taken out first, so „folgende Anlage 3 zu § 10d" and „Anlage 2 zu
  Artikel I § 43" name no §. A § coordinated as a place of its own („und
  in § 5", „sowie § 5", „, § 5") stays read, as does a quoted one.
- **A schedule made of §§ takes no addition and no place below it, and no
  § of the law is placed behind a schedule** (14.12.2026, `scheduleRefusal`
  in `kons/lawApply.ts`). Its §§ are blocks no address reaches, so an
  Absatz, a Ziffer, a § or a sentence added to it, a mark set at its end
  („am Ende der Punkt durch einen Strichpunkt ersetzt"), a renumbering and
  every place below the whole schedule would land in its last inner § or
  behind it. They are refused as „Anlage aus Paragraphen"; the whole
  schedule replaced or deleted, and a phrase found by its words, are
  taken. An insertion of a § behind any schedule that announces no
  schedule is refused as „Paragraph hinter einer Anlage nicht gelesen":
  „In der Anlage 1 wird nach § 11 folgender § 12 eingefügt" had put a
  § 12 of the law behind the Anlage.
- **A Ziffer right behind the owner is decided against the standing
  text** (14.12.2026, `ownerZ` in `kons/novao.ts`, `ownerOrSchedule` in
  `kons/lawApply.ts`). „Anlage zu § 4 Z 3" may name the schedule of
  § 4 Z 3 — RIS heads ElWOG 2010's Anlage II „(zu § 4 Z 3 und § 71
  Abs. 1)" — or Z 3 of the schedule of § 4: „Anlage zu § 39b Z 6 lautet:"
  with „6. …" behind it (Bankwesengesetz). The line cannot tell, so the
  grammar carries the owner beside the Ziffer, and the applier asks the
  schedule: where its RIS heading names „§ M Z N" and it has no such
  Ziffer, the line addresses the whole schedule; where it has the Ziffer
  and the heading does not name it, the schedule's Ziffer, as read before;
  both or neither are refused as „Ziffer hinter „zu § M" nicht
  zuzuordnen". The owner is a § or an Artikel („zu Art. 3 Z 2"), the
  Ziffer spelled „Z" or „Z.". The decided address is what the run counts
  as touched and what the Prüfstand's guard charges (`ApplyResult.decided`
  in `kons/lawApply.ts`, `guardParagraph` in `kons/applyGuard.ts`): charged
  with the open Ziffer 3, „Die Anlage II zu § 4 Z 3 lautet:" read
  correctly on the whole Anlage was flagged for words no operand
  explained. The grammar refuses as „Bezug einer Anlage nicht gelesen" an
  open Ziffer behind a list of schedules („Anlage 1 und 2 zu § 4 Z 3" read
  Anlage 1 alone), and one behind which the clause, or a later clause of
  the line, names a unit of its own — a Ziffer, a Litera, an Absatz, a
  sentence, the Überschrift, a Bezeichnung: „In der Anlage II zu § 4 Z 3
  entfällt die Z 2" lost its Z 2, and with the Ziffer decided as the
  owner's deleted the whole Anlage; on main „In der Anlage zu § 4 Z 3
  entfällt die Z 5" deleted Z 3. That refuses the Bankwesengesetz's two
  „In Anlage 1 zu § 22 Z 1 lit. j (Z 3 lit. b) wird der Punkt am Ende …
  ersetzt und folgende lit. k (lit. c) angefügt", whose schedule the cache
  does not hold. Each of the other cached lines whose schedule the cache holds
  keeps its reading, word for word and reason for reason: the
  Sanierungs- und Abwicklungsgesetz's „Anlage zu § 9 Z 16", „zu § 21
  Z 14" and „zu § 27 Z 4" (headings „Anlage zu § 9" and so on), the five
  Bankwesengesetz lines on „Anlage zu § 39b" (heading „Anlage", „zu
  § 39b"), and the Landesvertragslehrpersonengesetz's „in der Anlage zu § 8
  Z 4" (heading „Anlage zu § 8"). The Bankwesengesetz's „Anlage 1 zu § 22"
  and „Anlage 2 zu § 22" of a 2013 draft are not in the cache.
  The second round's rules (this entry, the two above it and the owner's
  prepositions, brackets and refusals in „The units of the § a schedule
  belongs to …"), measured together against the first round: of the
  97,093 lines of the harness cache, 36 moved. 14 only carry the open
  Ziffer; 2 are read on the whole schedule that were read on an owner's
  Absatz („Der Anhang (Zu § 29 Abs. 8) wird wie folgt geändert", „Anlage 2
  lt. § 13 Abs. 2 lautet:"); 3 are refused that were read on a wrong place
  („13. In der Anlage 1 lautet § 5 Abs 1:", „In der Anlage lautet (§1)
  Z 1:", and a line „… entfallen die kursiven Fundstellenangaben …" read
  in part as the deletion of the whole Anlage 1); 17 refused already
  change their reason. Against main, 56 moved: 14 carry the open Ziffer,
  21 are read on the place the line names instead of an owner's unit,
  3 are refused as above, 18 change their reason. A lookup the applier
  makes before the operation (`quietly`) records no unit as touched: the
  first measurement had the Prüfstand's guard read „Die Anlage lautet:"
  of the Versorgungssicherungsgesetz as touching an unchanged Anlage.
  Kons bench, both annex paths, the drift check and Kärnten unchanged
  against the first round, and the page's Lesefassung of every draft of
  both annex paths too. The third round (open Ziffer refused with a unit
  behind it or behind a list, the decided address for the guard, owners
  with an article, an Artikel's §, a further § or a part, the plurals),
  against the second: of the 97,093 cached lines, 27 moved. 12 are
  refused that were read on a wrong place — the two Bankwesengesetz
  „Anlage 1 zu § 22" lines above, six „Anlage 2 zu Artikel I § 43, Teil 1
  …" lines read as the law's § 43, two „Anlage zu § 20e Pkt. I Z 1" lines
  read without the Punkt, two „Formblatt …" lines read on the whole
  Anlage 2; one, „Die Anlage 1 und 2 zu Artikel I, § 30 entfällt", no
  longer deletes the law's § 30; 14 refused already change their reason.
  Against main, 81 moved: 12 carry the open Ziffer, 22 are read on the
  place the line names, 15 are refused that were read on a wrong place,
  32 change their reason. Kons bench: one line of a Bundesgesetzblatt,
  „In der Anlage zu § 20e Pkt. I Z 1 …", is refused that failed as not in
  the standing text; identical, own deviations and applied unchanged. Both
  annex paths, the drift check, Kärnten and the page's Lesefassung of
  every draft of both annex paths unchanged.
- **A range of sentences is the run it names, or the clause is refused**
  (13.12.2026, `sentenceRange` in `kons/novao.ts`). „dritter bis fünfter
  Satz" was read as the fifth sentence alone: „§ 28 Abs. 1 dritter bis
  fünfter Satz entfallen" deleted one sentence of three (Klagenfurter and
  Villacher Stadtrecht, Kärnten 1739/2019), „§ 25 Abs. 3 erster bis
  vierter Satz lauten:" replaced the fourth with four. A range from an
  ordinal or a number is read from its first sentence, as many as it
  counts; „drittletzter bis letzter" is the last three, as „die letzten
  drei Sätze" is. A range to „letzter" from the front, and a sentence „bis
  zum Doppelpunkt", are refused. Over the 97,093 lines of the harness
  cache, 25 ranges are read whole that ran on one sentence, and 4 are
  refused that did.
- **The Artikel a line creates are counted and withheld under their own
  number, and new text that opens an Artikel as a unit is refused**
  (20.11.2026, `ARTICLE_IN_PAYLOAD` in `kons/lawApply.ts`). Carrying such
  lines out needs a payload reader for Artikel and is not built: two drafts
  of the corpus amend an Artikel law.
- **A schedule is keyed by its own number, a Roman one in Arabic**
  (19.11.2026), on the engine's side and the page's
  (`shared/utils/scheduleNumber.ts`): „Anhang XIV" is „Anl. 14", because
  RIS files every schedule so. The bare „Anl." means a law's only schedule,
  and the page gives it to a numbered block only where the annex prints one
  schedule for that law.

## Units and their words

- **One reader decides an annex row's unit, for the oracle and the page**
  (20.11.2026). The oracle files a row under its § and the page finds the
  outcome for a § block through the same functions in
  `shared/utils/explanationKey.ts`: `explanationParaId` for a § („§ 5.",
  „§. 39."), `articleUnitId` with `articleUnitLaws` for a law whose units
  are Artikel (the B-VG). A form one side learns goes into the shared
  reader, never into a pattern of one side. The schedule key is still
  built twice (`unitKey` on the server, `annexUnitId` on the page, both
  through `scheduleNumber`) and agrees by lowercasing.
- **A sentence about a unit takes the unit's word** (20.11.2026):
  „Paragraph", or „Artikel" in a law whose units are Artikel
  (`shared/utils/unitWord.ts`). The word is passed in, not replaced by a
  neutral one. Which unit a block is comes from `articleUnitLaws` alone and
  is handed down by the placement (`ParaPlacement.unit`, `LawEnd.unit`); no
  sentence reads it off a designation. Without a unit every sentence says
  „Paragraph" (/genauigkeit). A sentence about the whole draft takes the
  plural over the annex's laws: „Paragraphen", „Artikel", or „Paragraphen
  und Artikel" where the draft carries both. The list at the end of a law
  writes „Art. 94". Left in Paragraphen: the Begründung's summary at a
  law's end (passages are keyed by § alone) and the § comparison.

## The oracle

- **„(Anm. N)", „Beachte für folgende Bestimmung" and a dated version label
  are no text on either side** (19./20.11.2026); the standing-text reader
  (`lawtext/konsTree.ts`) and the annex gate move together, or the annex
  check loses §§. The checks themselves (the comparison form, checks 1 to
  6, what each cannot see) are documented at their functions in
  `kons/tguOracle.ts`.
- **A repeal is a result like any other, and the annex can contradict it**
  (19.11.2026, `annexKeepsUnit` in `kons/consolidate.ts`; Prüfstand check
  `entfällt-stehend`). The page prints no line at a repeal, so a wrong one
  would stand silent.
- **Guard, oracle and the Lesefassung's display go past the matrix
  ceiling** (19./20.11.2026, `beyondCeiling`; the oracle's checks
  21.11.2026, `MAX_LINEAR_CELLS` in `diff/wordDiff.ts`); 166 §§ had been withheld for
  their length alone. Past 30 million token pairs the oracle contradicts
  („Wortdiff zu groß für den Abgleich") rather than confirm without a
  check. The annex rows and the Länder's comparison keep the ceiling until
  measured.

## The instruments

- **The Prüfstand holds the designations as well as the words**
  (19.11.2026, `markerSequence` in `scripts/harness/kons.ts`). „identisch"
  compares `plainText`, which carries no „(2)", „3." or „b)"; the page
  shows them. A confirmed § whose designations differ from the RIS text is
  to stay at 0.
- **What the instruments cannot prove:** the annex oracle and fault injection
  do not show the output is free of error. Only the BGBl test bench (RIS
  after entry into force) has ground truth (§12.12c). The 60 Gazettes of
  the bench are its tuning corpus; the 140 before them were 304 of 308
  identical.

## Measured figures

| What | Value | Sample, date |
|---|---|---|
| Engine against RIS after entry into force: identical | 81.0 % (1,454 of 1,794) | 60 BGBl · 19.11.2026 (§12.12) |
| Engine's own deviations | 1.1 % (20); 0.5 % (7 of 1,469) among unrefused §§ | same |
| Unrefused but not the law in force | 0.9 % (13 of 1,469) | same |
| Annex-confirmed §§ against the enacted text | what the gate shows, both paths: 430 of 431 identical, 0 deviating (table 114 of 116 confirmed, PDF 318 of 320; the rest incomplete) | 19.11.2026 (§12.12c) |
| Fault injection: known error classes caught | ≥ 95 % each | 26.10.2026 (§12.12c) |
| Fault injection, one word, figure or place in a printed stretch (word dropped, added, swapped, figure, citation, two Ziffern swapped) | 99.3–100 % on both paths; § heading 99.9 % (PDF) and 100 % (table) | GP XXVIII · 19.11.2026 |
| The same where no changed row prints anything (word dropped / added / figure changed) | 99.0 / 99.7 / 99.6 % (PDF), 99.5 / 99.9 / 99.7 % (table), floored | GP XXVIII · 19.11.2026 |
| A struck Absatz put back under its old number (fault class Zurück) | 45 of 45 (PDF), 25 of 25 (table) | GP XXVIII · 19.11.2026 |
| A word dropped from the result where the word classes do not go (classes Rand-weg, Mehrfach-weg) | 3,576 of 4,263 (83.9 %), not floored, a blind spot of its own on the page | GP XXVIII, `faultInjection.ts` · 23.11.2026 |
| Changed §§ with an outcome on the page | all 4,798 in 164 drafts (ME), 1,518 in 222 without Gegenstand; no invariant violated. The JSON of an `accounting.ts` run is the per-draft record | GP XXVIII · 19.11.2026 (§12.12c) |
| Of those shown | 2,773 (ME, 20.11.2026); 636 without Gegenstand (19.11.2026) | same |

## Rejected alternatives

- **„Ganzer Paragraph danach"** (30.09. to 19.11.2026). „danach" meant
  „after the change above" only under one; on `/genauigkeit` and in the gap
  sentences it read as „the next paragraph". „So würde der ganze Paragraph
  lauten" was understood but tied to nothing on the page.
- **The Erläuterungen as a second verification signal.** 71 % of their quotes
  appear in neither text (§12.12b).
- **More tolerance when matching against the annex** (ignoring commas and
  brackets, a counted check): masks real contradictions (§12.12).
- **A word balance as check 6** (19.11.2026): it caught every unprinted word
  fault but withdrew about 44 sound confirmations as noise (group titles,
  abbreviations spelt two ways, rows paired differently). Check 3 in place
  catches 99.0–99.9 % of the same faults with none.
- **Showing repealed §§ as „entfällt" in the reading version,** or the
  reading version as a section of its own: a duplicate of the line above
  (§12.12, §12.12a).
- **Skipping §§ the annex is silent on to save load budget.** Coverage fell:
  instructions need their anchor §§ (§12.12a).
- **Loading §§ that contain tables.** Cells would be read as paragraphs
  (§12.12).
- **A product check of the Ziffer and Litera sequence of a shown §.** It
  would withdraw 3 (order rule) or 38 (gap rule) of 612 shown §§, all
  correct, and catch none (21.11.2026). The bench fails on designations
  that are not the law's instead.
- **A word census of RIS's § XML against the tree as an invariant.** Over
  4,000 documents it flags 2,991 (21.11.2026).
