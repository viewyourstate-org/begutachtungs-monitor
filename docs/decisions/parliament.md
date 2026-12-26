---
paths:
  - "server/utils/{parliament,ris}/**"
  - "server/api/{antraege.get.ts,ohne-begutachtung.get.ts,staatsvertraege.get.ts}"
  - "server/api/{genannt,ris-map,stations,drafts}/**"
  - "shared/utils/{motionPath,antragPathTable,budgetExempt,miterledigung,citations,secondRound,promulgation,rvLatency,draftStations,risConsultations}.ts"
  - "scripts/corpus/**"
  - "data/**"
  - "server/api/{ris-drafts,verfahren,bgbl,stellungnahmen}/**"
---

# Following a Bund law through Parliament and RIS

Following a Bund law: „ohne Begutachtung", the joins between Parliament and
RIS, and how Parliament's items are read. What an entry holds, and the other
areas: `docs/decisions.md`.

## Ohne Begutachtung

- **„Ohne Begutachtung" is said only on evidence, and never as a reproach.**
  A procedural fact per law, no total beside the list's count, no ranking
  or filter by Ressort (a Ressort filter over these rows would be that
  ranking). Doubt says nothing: a missing, late or failed read is silence,
  never „keine".
- **Bund, four classes in this order:** consulted (a draft's stage record
  links the Vorlage, a chain reached it, or the Antrag table names the
  Antrag), exempt (the budget procedure: `shared/utils/budgetExempt.ts` and
  titles that start with „Bundesfinanz(rahmen)gesetz"), unknown (part of a
  consulted draft's text in the Antrag, a plausible draft by title, a check
  that did not run, no Gegenstand, the law's own Erläuterungen or Antrag
  text mentioning a Begutachtung), none. Only none says „ohne
  Begutachtung"; a law whose Nationalrat committee itself invited written
  Stellungnahmen is „Ausschussbegutachtung", never both. A period whose
  drafts are not linked to Vorlagen carries no such rows at all.
- **For an Initiativantrag, a draft that went its own way is no plausible
  draft by title, where the wording check covered the pair** (10.12.2026,
  conditions 13.12.2026; `wentElsewhere`, `wordingClears`,
  `precedingDraftOf` in `server/utils/ris/skippedLaws.ts`). Three things
  together: the draft's own stage record links a Vorlage of its own, none
  of the law's, and its chain reached a Kundmachung other than the law's;
  the wording check read the Gesetzestext of both the Antrag and the draft
  and could judge them; and no passage of `SHARED_PASSAGE` words stands in
  both. Then the title match is not evidence. 561/A, the
  Dienstrechts-Novelle 2025, stood as „nicht feststellbar" against 64/ME,
  the DokuG-Novelle 2025, on „Novelle 2025" alone; its longest passage
  with the draft is six words. A draft whose Vorlage did not become law
  stays a candidate: 2962/A carries the title of 171/ME, whose 1435 d.B.
  was never promulgated. A draft whose record links no Vorlage stays one
  too, and so does every draft the check did not read beside the Antrag:
  a draft that exists only as a PDF (40/ME XXVII against 1113/A and
  967/A), or an Antrag whose text was not read. 459/A XXVIII keeps its
  doubt against 43/ME: the two share 58 words in a row, while the share
  (12.5 %) stays below the floor. What the check read stands in
  `shared/data/antrag-wording.json`, written from the join's cached texts
  by `pnpm corpus:antrag-wording` (not as a third export of
  `antragPathTable.ts`, whose reports of 05.12.2026 were not kept); a pair
  it does not hold keeps its doubt, so an Antrag of the running period
  newer than the last run keeps it until the next. Only for an
  Initiativantrag. A Regierungsvorlage and a committee's motion of a
  closed period have no wording check, and the title is their only one:
  across both periods the rule would have moved 30 of them, 29 to „ohne
  Begutachtung", among them 939 d.B. XXVII, which holds 30 % of a draft's
  text (below, „A consulted draft under another title"). So 405 d.B.
  (BGBl. I Nr. 22/2026) stays „nicht feststellbar" against 23/ME although
  23/ME is 129 d.B. Measured 13.12.2026 with `pnpm
  corpus:ohne-begutachtung` before and after on the same cache: XXVII 42,
  XXVIII 4 laws from „nicht feststellbar" to „ohne Begutachtung", XXVI
  none, every one read before the commit; the rule without the two
  conditions moved 103. In each, the doubted draft had become its own
  Vorlage and an earlier law, and the longest shared passage is an
  amendment formula of at most 15 words, but one: 3158/A XXVII shares 41
  words of the points table in Anlage B with 195/ME, and as much with
  1528 d.B., the law in force it amends; what it changes (A1 for A2 in
  § 12d, displaced persons) stands in neither. One more of XXVII (3655/A)
  stays „nicht feststellbar", now because its own documents mention a
  Begutachtung. 416/A XXVIII keeps its doubt: its draft (2/ME) reached the
  very law the Antrag carries.
- **The source's reach is said as structural, never as „gerade"
  (15.11.2026).** The Bundesgesetzblatt in RIS begins 01.01.2004
  (`BGBL_AUTH_FROM`, one constant; answers carry it as `coversFrom`). A
  period that ended before it answers `gap: 'beforeSource'` (XIV–XXI); one
  that began before it (XXII) keeps its rows and says the laws promulgated
  earlier are missing; an Initiativantrag of a period before it says its
  Kundmachung cannot be checked (`periodAgainstSource`, `lawsReachNoteDe`,
  `antragGapNotes`).
- **A mention silences.** Every HTML document of the carrying Gegenstand
  except Gesetzestext and Textgegenüberstellung is read; „Begutacht…"
  anywhere in it makes the law „nicht feststellbar" (no row under „Ohne
  Entwurf", no count there; a row under „Alle Arten" only, lists.md; the
  page says so). Read like the committee check: same round, same budget, an
  unreadable document is a check that did not run and the law is no row
  under any option (`lawRowsOf`).
  It errs towards silence: 607/A mentions another law's Begutachtung.
- **The rail out of that station says it in shape too, never alone:** pale =
  not walked (a known „ohne Begutachtung"), pale and dashed = not known
  („nicht feststellbar"), ink = walked; the words and a screen-reader word
  („nicht erreicht", „unbekannt") carry the fact.
- **Said once, as the first station of the card.** Pale (the rail's
  hollow, grey state, no warning colour) where none took place or none can
  be told; an ordinary station where one took place. Never a sentence above
  the card beside it.

## Joins

- **A positive from a constructed join (title similarity) may be shown with a
  link to check it. A negative never goes into a headline, a list column or a
  filter:** at 85–92 % coverage one row in twelve would be wrong, in the
  direction that sounds like an accusation. Applies to BGBl II and to the
  Länder (§12.32, §12.43).
- **Whether a RIS record has a Gegenstand is decided by the RIS↔ME join;**
  the title classifier only labels. Errors must fall on the harmless side:
  call a Verordnung a law, never take a law's Parliament page away (§12.16).
- **The RIS↔ME join weighs the end of the Frist highest and never trusts its
  start alone.** Parliament and RIS share no identifier, so a draft is
  matched to its RIS record by dates, ministry and title. The end date is
  equal in 336 of 337 true pairs; the start lags by 1 to 14 days in 28 %,
  because RIS publishes first; dates and ministry together are not unique.
  A change to a weight, a band or the title normalisation keeps the
  regression on both periods green (`tests/risJoin.test.ts`) or raises
  `RULE_VERSION` and regenerates `data/ris-me-map-gp27.json`, whose diff is
  read row by row: every changed RIS id is a claim.
- **The RIS Begut list is read whole or the shortfall is said** (18.11.2026).
  The list sorts by the Frist end, and records that share a day stand in no
  fixed order between two page requests: where such a day straddles a page
  boundary, one record comes twice and another not at all. A repeat is the
  sign. Its day is asked for whole (`InBegutachtungAm`) and added; what then
  still falls short of RIS's own count is logged. `begutCollector`
  (`ris/risRecord.ts`) is the one implementation, for the server and the
  scripts. Sorting by another column does not help: `Kurztitel` and
  `EinbringendeStelle` tie far more.
- **A draft without a RIS record is a state the page shows, not an error.**
  The twelve of GP XXVII are an upstream gap (the BMK's transport section
  between March 2020 and April 2021, and two drafts of the BMEIA).
- **Where RIS and Parliament state different deadlines for the same draft,
  the draft stays matched and the difference is shown** (84/ME XXVII: one
  month apart, start, ministry and title equal).
- **Never link a chain by short title** (§12.21). Laws in BGBl I are ordered
  by BGBl number, not by decision date (§12.23).
- **In the BGBl II join a shared name ranks before the title score**
  (14.11.2026, `bgblJoin.isNamed`): a Kundmachung that shares the draft's
  Kurztitel or Abkürzung, and is of the same kind (both amend or neither),
  is preferred over a higher-scoring one without it — an amendment always
  names the Verordnung it amends, and `cont` scores it higher than the
  Verordnung itself. A description („Änderung der …") and a running number
  („37. MBA-Verordnung") are no names. The witness only orders candidates
  above `BGBL_ACCEPT`; it admits none. This is not linking by short title
  across a chain: the witness decides only among candidates the window, the
  Ressort and the threshold already admit.
- **A Länder § comparison runs only against a promulgation the Land itself
  names,** never against our own title search, even with one candidate: it
  fails when the right promulgation lies outside the window (§12.44).
- **A draft's text that came as a motion is matched as the laws arrive**
  (04.12.2026, `routePathsService.ts`, `routeMatch.ts`). Two routes skip
  the Regierungsvorlage and no pointer links either to the draft: the
  Initiativantrag and the committee's own motion under § 27 GOG-NR (`BUA`,
  filed under its Ausschussbericht). For the running period, every law RIS
  keys by such a motion is held against the drafts without a Vorlage by
  wording (`lawtext/textMatch.ts`, the script's measure and formulae);
  closed periods read the measured table (`antragPathTable.ts`), which
  stays the floor under the live match. A committee's motion is named as
  „Ausschussantrag" wherever the route is named, and is no row of the
  option „als Initiativantrag eingebracht". Before, the table was measured
  by hand: 123/ME XXVIII read „Bisher keine Regierungsvorlage" for seven
  weeks after 1162/A was promulgated, and 129/ME (→ 684 d.B.) was not
  matched at all. Where the live match did not finish, the page says how
  far the table reaches („Gerade nicht abrufbar: der Abgleich …",
  `motionCheckDe`): the table holds Initiativanträge only, so the
  sentence names the period's committee motions as unchecked whatever
  their day. A law after the table's day, and a law a committee's motion
  alone carried, is no row of „ohne Begutachtung" until it ran. A
  document that fails for good (4xx, too large, refused) is named per
  item instead of holding the whole match open: the draft's page says
  „Nicht lesbar: der Gesetzestext dieses Entwurfs …" (`motionUnreadableDe`),
  a motion's law is no row of „ohne Begutachtung". A report number RIS
  keys a law by, which list 101 holds as no `BUA`, is read on its own
  record (05.12.2026, `reportVerdict`). Only a measured kind is no motion
  and no gap (`REPORT_KINDS_NO_MOTION`: `AUB`, the Budgetausschuss's report
  on a Bericht); a `BUA` newer than the list, a kind not measured, a record
  without a kind or of another item, and a read that may answer later keep
  the match open, the unexpected ones with a line in the log. A record that
  fails for good is named per item, as a motion's document is. The
  Budgetausschuss's reports on the Bundesrechnungsabschluss (`AUB`, 208 and 610 d.B. XXVIII)
  had held every match of the period open since the deploy of 04.12.2026,
  and with it the three laws a committee's motion alone carried
  (14, 175 and 554 d.B.) out of „ohne Begutachtung". The match holds every
  draft against a motion, as the script does: a motion whose best draft
  became a Vorlage is the route of none (`routeMatch.ts`).
- **The texts are compared without the frame of an amendment, and a route
  needs a shared provision** (05.12.2026, `lawtext/textMatch.ts`). Every
  Novelle opens with its title, „Der Nationalrat hat beschlossen" and per
  Artikel the law's name with its BGBl. citation, „wird wie folgt
  geändert"; two Novellen to one law share that and nothing else, and for a
  short motion it was most of the text. Seventeen motions of XXVII and
  XXVIII stood as „a part of a consulted text" on the frame alone (none
  shares a passage of more than 36 words with its draft once it is cut),
  and their laws said nothing in „ohne Begutachtung". The frame is cut
  before shingling (`withoutAmendmentFrame`); a title ends in „hat
  beschlossen" or „wolle beschließen" (a motion's, and some drafts'). „Belegt" is a share of 0,55
  of the shorter text (the gap the data shows without the frame, 0,49 →
  0,59; it was 0,6) **and** a passage of 50 words both share word for
  word (`SHARED_PASSAGE`): a law passed every year on one template, the
  IFI-Beitragsgesetz, reaches 0,6 of last year's text in its sentences
  alone, never such a passage but once (below). The best-scoring draft that
  is „belegt" carries the route, so a better-scoring template sibling
  without a passage does not hide it. Two Novellen to such a law
  stay a doubt (0,25 to „belegt"): the wording shows the same sentences,
  and the weakest state it supports is that a part may have been consulted.
- **One motion can carry several drafts** (05.12.2026, `carriedDrafts` in
  `routeMatch.ts`, `alsoCarries` in the script): every draft that is
  „belegt" in it on its own and whose text stands apart from the drafts it
  already carries (they share less than `FLOOR_SHARE`). The Gewaltschutzgesetz
  2019 (970/A XXVI) carries 155, 158 and 159/ME, 2586/A XXVII the
  Tierschutz and the Tiertransport draft; until then only the best-scoring
  draft got the route, and 158/ME, the „Drittes Gewaltschutzgesetz" itself,
  read „Bisher keine Regierungsvorlage". Two versions of one text share far
  more than the floor, so a draft sent out again takes no route beside its
  predecessor. The script that writes the closed periods' table judges
  with the server's own functions (`candidatesOf`, `carriedDrafts`), so the
  rule stands once; switching to them changed no row of the three periods'
  reports. The motion's page names every draft, each linked
  (`carriedDraftsDe`): the drafts it carries whole in one sentence, those it
  holds a part of in another, so a part never weakens what is said of a
  whole one; its „Methode" says how much of each stands in it
  (`MethodEntwurfZuordnung`); a draft's „Methode" names the other drafts
  its motion carries whole, in place of „weitere Änderungen"
  (`DraftDetail.motionAlsoCarries`). A committee's motion whose parent
  carries several links the lowest-numbered as the parent's evidence
  (`draftCarriedBy`).
- **The calibration is re-measured every week**
  (`.github/workflows/route-calibration.yml`, `scripts/lib/routeCalibration.ts`),
  on the running period's fresh lists and records; only the texts are kept
  across weeks, since a draft's record names its Vorlage only once that is
  filed. The script judges with the server's rules, not a threshold of its
  own, against every draft held against every Vorlage its record does not
  name (some 15.000 pairs in XXVIII). Until 05.12.2026 a sample of shifted
  pairs set a threshold of three times the worst of them; the list's order
  changed overnight, the sample did too, and an issue opened on its luck
  (#26). An issue opens where fewer than 95 % of the documented draft →
  Vorlage pairs reach `FLOOR_SHARE`, fewer than 85 % reach „belegt"
  (measured 92–94 %), or a foreign pair would read as a route — because a
  broken measure reads exactly like a draft no motion carried, and a false
  route is a claim. A foreign pair that shares a passage of 50 words shares
  a provision and is set aside, by name; where it also reaches „belegt" it
  is the alarm's to name and a person's to judge (287/ME against 891 d.B.
  XXVII, two IFI-Beitragsgesetze whose sentence on the report to the
  Nationalrat runs to 57 words); a pair judged to share a provision goes
  into `JUDGED_PAIRS`, so the issue can close and fire on the next one. False pairs over the floor are listed in
  the report as the doubts they cause.
- **„In 298 d.B. genannt": a draft Parliament links to no Vorlage, whose
  title the Erläuterungen of another draft's Vorlage name** (14.11.2026,
  `server/utils/parliament/namedInRv.ts`). Parliament's links are not the
  complete list of what became of a draft: a ministry can fold one draft
  into the Vorlage of another, which Parliament then links to that one
  only (44/ME XXVIII in 298 d.B., linked to 54/ME). A positive from a
  constructed join, so shown with the sentence that carries it and a link
  to the document. All six conditions or no state:
  1. closed, no linked Vorlage, the period's links exist
     (`mayClaimOutcome`), no Initiativantrag route (`motionPath`, whole or
     in part), no same-title successor;
  2. a title core — normalised, without a leading „Bundes(verfassungs)gesetz
     zur/über …/mit dem" and a trailing „, Änderung"/„-Novelle …" — of at
     least 25 characters that is not a list of laws ending in „u.a.";
  3. the core verbatim on word boundaries inside one paragraph of the
     Erläuterungen of a Vorlage of the same period not linked to the draft
     (a group named „Erläuterungen", else one that carries them under
     another name, „Vorblatt, WFA, Erläuterungen");
  4. that Vorlage came after the Frist and at most `RV_LATENCY_CONTEXT_DAYS`
     (180) later;
  5. exactly one Vorlage in that window names it — a PDF-only Erläuterung
     in the window is read to rule out the second witness, and one that
     cannot be read refuses the state;
  6. the sentence is a witness: it does not call the draft a pending
     „Entwurf"/„Begutachtung" before naming it, and where the title amends
     a law (the core is the law's name) it says the Vorlage takes the text
     up („aufgenommen", „übernommen", „einbezogen", „integriert", …).
  A partially built index claims nothing; the draft then says what it said
  before. The state is its own: no § comparison, no Parlament or
  Bundesgesetzblatt station on the draft's bar (hollow, they would read as
  still ahead of this draft while the Vorlage went on without it), and the
  base rates keep counting Parliament's links only.

## Parliament's items and how they are read

- **The debates in plenary and the Parlamentskorrespondenz are read from
  the record the server already reads** (08.12.2026,
  `docs/research/debatte-um-entwuerfe.md` §7, decisions A1 and B2;
  `server/utils/parliament/debates.ts`, `correspondence.ts`). No request of
  their own (but each article's section heading, next entry):
  `enactmentOfItem` reads both off the Vorlage's or Antrag's
  record into `EnactmentInfo.debates` and `.articles`, so they reach a
  Ministerialentwurf's page through its Vorlage and every Vorlage, Antrag,
  motion and treaty; the Anliegen read them off their own record
  (`anliegen.md`). The speeches: every speakers' table („Wortmeldungen in
  der Debatte", `reden`) in „Plenarberatungen NR", „Plenarberatungen BR"
  and „Erste Lesung NR", one debate per table, its sitting read off the
  protocol references, the sitting's agenda from the stage „Auf der
  Tagesordnung" before it (the agenda document, else the sitting's page,
  only of the debate's own sitting); a table in a committee's phase is not
  read. Where
  no table of the phase covers a sitting, the stage „N. Sitzung: Debatte"
  with its protocol pages (`fsth`, the Bundesrat's) stands as a debate
  without speeches. Decided per stage, not per phase (08.12.2026, review):
  the Bundesrat lists one sitting both ways, and that stays one debate,
  read from the table; a „Debatte" stage of another sitting beside a table
  is a debate of its own, where the rule per phase dropped it without a
  word (0 of 3,249 phases in the caches that day, so nothing shown
  changed); one whose references name no sitting is not read beside a
  table. A row of a table that is no array is no speech, in Parliament's
  record and in the Anliegen's reduced one alike (`rowsOf`): kept as an
  empty row it read back as a blank speech. A
  speaker is named only where the cell is exactly one link to
  `/person/<n>` (`speakerOf`); the Klub (and the Bundesrat's Land) is read
  off the cell's end, the Wortmeldungsart taken as written (also
  „Regierungsbank Staatssektretär", sic). Members of the government keep
  their office as the record abbreviates it in the name („BM Dr. …"). Each
  article is placed at the step it reports on (`assignArticles`): the phase
  of the Verlauf that lists it, else an arrival's title („Neu im …",
  „Vorlagen:") the arrival, else the first of „Bundesrat", „Nationalrat",
  „…ausschuss" in the title that step where the record has it — a
  committee „des Bundesrates" („EU-Ausschuss des Bundesrates: …") the
  Bundesrat's, not the Nationalrat's committee (08.12.2026, review) —, else the
  day where it falls in exactly one step's span, else no step (the page
  lists it apart). `additional` is false on every link in the caches and
  is not read. Links are held to Parliament's paths (`/aktuelles/pk/`,
  `/dokument/…/NRSITZ|BRSITZ/`, `/aktuelles/mediathek/`, `/person/`).
  Licences: the Parlamentskorrespondenz CC BY 4.0 with its text, the
  Stenographische Protokolle free works, the history page (speech lists)
  CC BY 4.0; the Mediathek's videos have no open licence and are linked
  only. Nothing is counted per person or per Klub.
- **An article shows the heading of its section about the item**
  (maintainer, 22.12.2026; `articleSections.ts`, `articleSectionsService.ts`).
  An article that covers several items is titled after the first, so on
  343/ME XXVII the MTD law's step listed „Nationalrat: Verschärfung des
  Qualzuchtverbots …", Parliament's placing right and the link leading to
  the MTD section. The server reads each article's page once and keeps
  the heading after each item anchor (`<a id="XXVII_A_04095"></a><h2>…`;
  tested on PK 790/2024 as recorded), never the page: 57 KB on average,
  headings at most 737 bytes, in the derived cache for a week
  (`pk-abschnitte`). All at once within 1.5 s per detail page, ten times
  what an article took (0.11–0.15 s); what is late or fails keeps its
  title alone and comes on the next view. A draft's, Vorlage's or motion's
  page reads only the newest three of each step, the ones a part can show
  (`newestOfEachStep`; budget laws carry up to 55 articles); an Anliegen
  all of its own, as its page splits the committee's step by day. Left out
  where the title holds four of five of the heading's words
  (`REPEATS_TITLE_SHARE`). Sample of 22.12.2026: 42 of 63 articles of 15
  drafts have a heading after the anchor; after the repeat rule 42 of 67
  links over 16 drafts show one. No list reads them.

- **Whether the committee heard Auskunftspersonen is read from its
  report's prose, yes or no** (08.12.2026,
  `docs/research/debatte-um-entwuerfe.md` §5.3 and decision 4, C3 in the
  small form; rule `server/utils/parliament/committeeHearing.ts`, reading
  `committeeReportService.ts`). No field carries it: no stage, names table
  or press title of 2,559 reports (XXVII, XXVIII). The report the item's
  Verlauf links (`findCommitteeReport`; on an Anliegen its course's
  reports, `anliegen.md`) is read twice: its record for the
  „Berichterstattung" document, that document's HTML. A report counts as
  heard where one paragraph fires an oral rule: a Beiziehung under § 40
  GOG-NR with guests, „Auskunftsperson" with the sitting's account or a
  person's part in it (present, questioned, invited, heard), a hearing with
  experts, experts beigezogen in the committee's words, their statements,
  an Anhörung with experts. Not counted: a failed motion for any of it, § 40
  alone, the written Ausschussbegutachtung, the Untersuchungsausschuss's
  Auskunftspersonen. The rule stands once: the measuring script
  (`scripts/corpus/anhoerungen.ts`) imports it, and its output was the same
  byte for byte before and after the move. Read again by hand the same day:
  seven reports counted only by „Auskunftsperson" in a law's text or a
  Volksbegehren's quoted demand (112, 33, 570, 725, 2447, 2709 d.B. XXVII;
  519 d.B. XXVIII); that rule now needs the sitting (`sittingAct`), and the
  Untersuchungsausschuss's exclusion reads the plural too. Only a report of
  the Nationalrat (`/gegenstand/<gp>/I/<n>`) is read; the Bundesrat's
  reports were not measured. The page says „Der Ausschuss hat
  Auskunftspersonen angehört (laut Bericht)." where true, nothing where
  false — the report not mentioning a hearing is the weakest state it
  supports, never „keine Anhörung" — and a gap where it was not read
  (`ui.md`). What travels is `CommitteeHearing`: the report's address and
  the answer. No name, no guest list and no organisation is read out or
  kept: people heard by a committee hold no office by being heard
  (`legal.md`, Privacy). The record and the document are fetched uncached,
  as a Stellungnahme's record (`statementDocument.ts`), because the text
  names the people heard; the reading is kept a week in the derived layer
  (`committee-report`, keyed `<gp>-<inr>`; `committee-hearing-v2` until
  26.12.2026, when the vote joined it), a PDF-only report as
  such, a failure not at all. One entry per report since 08.12.2026
  (review; `committee-hearing` before, one per report and item): a
  Sammelbericht covers up to 21 items and was fetched and parsed once for
  each; now it is read once, and what is kept is name-free — whether the
  committee heard anyone and the items its hearing paragraphs name by
  number („PET-28") —, and each item's answer is picked from it. A record
  that lists no document yet (Parliament attaches them days after it
  links the report) says „gerade nicht abrufbar" as before, but is kept
  for half an hour (`NO_DOCUMENT_TTL_MS`, the running period's
  `UPSTREAM_LIST_TTL_S`): it is an answer, not a failure, and uncached it
  had every view of the page fetch the record again until the document
  came. Within 2 s beside the Vorlage's other enrichment
  (`REPORT_BUDGET_MS`); past it the page says „gerade nicht abrufbar".

- **How the committee voted is read from its report's record, and the
  report's text may veto it** (26.12.2026; rule
  `server/utils/parliament/committeeVote.ts`, reading
  `committeeReportService.ts`, one with the hearing above and so without a
  request of its own). The report is an item with a Verlauf, and a stage of
  it states the vote: „Budgetausschuss: Antrag auf Annahme des
  veränderten Gesetzesvorschlags / Dafür: ÖVP, SPÖ, NEOS, dagegen: FPÖ,
  GRÜNE" (100 d.B. XXVIII). Neither the Vorlage's record nor the report's
  `vote` field carries it; the empty field had us write until that day that
  the reports named no vote. The report's text says it again in one
  sentence, in the Klubs' letters.
  - **Stage first, sentence as a check.** The stage is structured and there
    on every report, also in the periods whose sentence names no Klubs
    („mit Stimmenmehrheit angenommen", before GP XXV). Where the sentence
    states another vote, neither is shown: nothing in the report says which
    is the slip, and the third reading does not decide it, since the
    Klubs vote anew there. Four of 477 (2157, 258, 2645, 715 d.B. XXVII).
  - **All of it or nothing.** The letters are read by a closed grammar with
    every name a Klub's and every Klub on one side; a remark („nicht
    anwesend: N", „tlw. N") leaves the whole vote unread and the row a gap.
  - **A vote in parts** („getrennte Abstimmung", „wechselnde Mehrheiten")
    shows each result once and says that Parliament does not say which part
    it belongs to. Rejected the same day: „teils ÖVP, SPÖ und NEOS dafür",
    which reads as a part of the ÖVP.
  - **A refusing report turns the words round:** „Antrag auf
    Kenntnisnahme eines ablehnenden Ausschussberichts / Dafür: …" is for
    refusing. The page gives the vote on the motion, as the report's
    sentence does („für den Antrag: S, F, dagegen: V, G, N"), and names it:
    „Abgelehnt. Für den Antrag: SPÖ und FPÖ. Gegen den Antrag: ÖVP, GRÜNE
    und NEOS." Rejected the same day: „Abgelehnt: SPÖ und FPÖ dafür", which
    reads as for the refusal.
  - **Only a report on this item** (its Hauptgegenstand, `voteOnItem`) gives
    a vote. No cached report was on another; the check keeps a wrong link
    from becoming a vote. A report that names no item is a gap. A committee
    that passed the item on to another one did not vote: no row and no gap.
  - **Only a whole reading is kept for a week.** The report's record is
    filled in over some days; one that lacks its vote, its item or a
    readable text is read again after a day.
  - It stands wherever `enactmentOfItem` does: a draft's page, a Vorlage's,
    a treaty's, an Antrag's. A committee's own motion carries the stage in
    its own record (107 of 107) and is not read: its page has no
    committee's report. The committee's vote on an Abänderungsantrag is a
    stage too and is not read.

- **Where there is no third reading, the Nationalrat's vote is read from
  the Verlauf** (26.12.2026, `plenaryDecision.ts`). A treaty is approved in
  one vote („37. Sitzung des Nationalrates: Genehmigung / Dafür: …"), and on
  a motion its committee refuses the Nationalrat votes on taking note of
  that report. Both leave the `vote` field empty, so the page showed no vote
  of the Nationalrat, which was a silence, and beside the committee's row it
  read as if the committee had decided. The treaty's row is „Genehmigung",
  and its rail line carries the vote as a law's does. The motion's row is
  „Abstimmung": „Den ablehnenden Bericht des Ausschusses zur Kenntnis
  genommen: ÖVP, GRÜNE und NEOS dafür, SPÖ und FPÖ dagegen." The vote is not
  turned round into one on the motion, as the committee's is: there the
  report itself says who was for the motion, here nothing does. A remark
  beside the list leaves a gap. Not read: a bill refused in the second
  reading (some ten in the cache), whose stage explains a missed two-thirds
  majority or a namentliche Abstimmung in free words.

- **The Bundesrat's Einspruch is an event of the station Parlament**
  (14.11.2026, `server/utils/parliament/bundesratObjection.ts`). Read from
  the law's own Verlauf: the stage „Antrag, Einspruch zu erheben,
  angenommen", in „Plenarberatungen BR", which links the Einspruch's item
  (type EBR, „20 d.B."). Two traps, both in the tests: „Antrag, keinen
  Einspruch zu erheben, angenommen" stands on almost every law, and the
  motions before the stage („Antrag der Bundesräte …, Einspruch zu erheben
  (…/GO-BR/…) angenommen") carry a GO number, not the EBR; a title is never
  read — treaty Vorlagen are called „Einspruch der Republik Österreich gegen
  …". The second witness is the period's EBR list (list 101, `ITYP` I and
  `DOKTYP` EBR, asserted on every row), each EBR naming its law through
  „Bezug zu": it supplies the EBR where the stage links none. What followed
  is read off the EBR's own Verlauf and only in the vocabulary measured on
  all 35 EBR of GP XXII–XXVIII: „Wiederholung des Gesetzesbeschlusses" or
  „Bekanntgabe des Beharrungsbeschlusses" is a Beharrungsbeschluss; „Antrag
  auf Annahme des veränderten Gesetzesvorschlags … angenommen" a changed
  text; no decision is „pending" while the EBR's period runs and „lapsed"
  after it; anything else, or an unread record, is „unknown" and says so.
  The Einspruch is no Beschluss of the Bundesrat: no „Nationalrat und
  Bundesrat haben beschlossen", no „nicht kundgemacht" while it is
  undecided. The headline is „Gesetz geworden" where a Kundmachung is found
  — Parliament links it on the EBR, RIS keys it by the Antrag too
  (`Initiativantrag`) —, otherwise „Einspruch des Bundesrates", with „–
  Gesetzgebungsperiode beendet" once lapsed. „Im Bundesrat" says what
  happened and when, never why. After a changed text nothing calls the
  first text „unverändert", and an Abänderungsantrag adopted in plenary
  counts as a change even where no Plenarfassung was published. The EBR's
  own address leads to its law's page; any other item the monitor does not
  follow is refused as „Kein Gegenstand, den der Monitor verfolgt", with
  its page at Parliament, never as „nicht gefunden".
- **§ 23b GOG-NR covers more than Vorlagen and less than everything.** It
  names Regierungsvorlagen, Anträge of members and of committees, the
  Bundesrat's Gesetzesanträge and Volksbegehren (Abs. 1), Petitionen and
  Bürgerinitiativen (Abs. 2). Parliament admits no Stellungnahme on a
  Vorlage on a Staatsvertrag (type RVS); whether a motion of a third of the
  Bundesrat's members is covered is open. So no copy says „jede
  Gesetzesinitiative", and the statement window of every route the monitor
  adds is the one already stated for a Vorlage (`SECOND_ROUND_WINDOW`).
- **Before 01.08.2021 no Stellungnahme was possible, and the page says so**
  (14.11.2026, `statementsPredateSecondRound`): „Stellungnahmen an den
  Nationalrat waren erst ab 01.08.2021 möglich." in place of „Keine
  eingebracht" — on every item of a period that ended before that day (GP
  XXVI and earlier, whose flag reads „0"), and on a GP-XXVII item only where
  its flag says „9 Begutachtung erst ab 1.8.2021". A Volksbegehren follows
  the same rule since 13.12.2026, for a count of 0 only (`anliegen.md`).
- **A treaty's Kundmachung: RIS's key first, Parliament's link as
  fallback** (14.11.2026, `resolveTreatyBgbl` in
  `server/utils/parliament/staatsvertraege.ts`, one function for the page,
  the station map and the list). The key is the law's: period and Vorlage
  number (`Gesetzgebungsperiode`, `Regierungsvorlage.item`) on a Teil-III
  record, or Teil I for an Art.-15a-Vereinbarung (list 101's `VHG`
  „RVS15"). It wins because Parliament's link can be wrong: 1041 d.B. XXVII
  links BGBl. I Nr. 187/2021, the COVID-19-Zweckzuschussgesetz, while RIS
  keys the Vereinbarung to I Nr. 193/2021. The link stands only where RIS
  has no record; a disagreement is not shown. No title join. And a treaty
  never gets the 120-day „nicht kundgemacht" claim (decision 5 of
  `docs/research/umsetzungsplan-weitere-wege.md`): a Kundmachung follows
  the ratification, which no date of Parliament's bounds — 42 of the 87
  promulgated treaties of GP XXVII took more than 120 days. A missing one
  is „ausstehend" while the period runs and afterwards only „im RIS bisher
  nicht verzeichnet", a statement about our search
  (`pnpm corpus:staatsvertraege`).
- **Every item of list 101 on a law has a kind, and the kind is read from
  the `DOKTYP`** (14.11.2026, `pageKindOf`): RV Regierungsvorlage, A
  Initiativantrag, BUA Ausschussantrag, GABR/GABR13 Gesetzesantrag des
  Bundesrates / von Mitgliedern des Bundesrates, RVS Staatsvertrag (RVS15
  Vereinbarung nach Art. 15a B-VG, read from the Verlauf stage). Each has an
  address that names it (`/bund/ausschussantraege/<gp>/<n>`, …), and
  `/bund/vorlagen/<gp>/<n>` 301s there once the type is read. One read per period
  (`getItemsForGp`, `ITYP` I with these `DOKTYP`s, asserted on every row);
  never `{ GP_CODE }` alone. A Berichterstatter in `names[]` is not read:
  no page shows a committee's report as a member's step (it could name
  them, `legal.md`, „A holder of public office is named …", 08.12.2026).
  The members who move a motion of the Bundesrat are not named: a group's
  act.
- **A law from an Ausschussantrag claims „ohne Begutachtung" only under the
  Antrag's three checks, and stays silent when its „Bezug zu" parent was
  consulted** (`related-consulted`): a committee motion on a consulted
  Regierungsvorlage says that it refers to that Vorlage, whose draft went
  through Begutachtung, never that its text is the consulted one.
- **The committee of a committee's own motion is read from the motion's
  record** (18.12.2026, `committeeOfDescription`): „Bericht und Antrag des
  Verfassungsausschusses über den Entwurf …" gives „Verfassungsausschuss",
  the -es off the first word; any other shape gives nothing, never a
  guess. The open motions' rows have read it since 17.12.2026; since
  18.12.2026 the laws' build keeps it on a law's item
  (`FederalLaw.item.committee`, from the record it reads for the motion's
  „Bezug zu") and `/api/drafts` on a draft's chain
  (`DraftChain.motionCommittee`). A committee is a body: no person is
  named (`lists.md`, „Eingebracht von").
- **A citation carries a prefix only where it is true and established**
  (RV, AB for a committee motion, IA). A Bundesrat motion is cited by its
  bare Beilage number („452 BlgNR 25. GP"): the BGBl and RIS file it under
  „RV" for want of another slot, and copying that would name the government
  as its author. No invented prefix. An Anliegen is cited by its kind's
  word and number; a Volksbegehren, a Beilage of the Nationalrat, in the
  lawyers' form, „Volksbegehren 98 BlgNR 28. GP" (maintainer, 06.12.2026,
  `anliegenCitationDe`), with Parliament's „98 d.B. XXVIII. GP" only where
  the period has no lawyers' form.
- **An Initiativantrag's row counts its Stellungnahmen, from one read per
  period** (maintainer, 15.12.2026; `getAntragStatementCounts`,
  `antragStatementCounts.ts`). List 142 with `BEZUG_ITYP: ['A']` holds
  every Stellungnahme on any Antrag of the period; the rows are counted by
  the parent's number (`BEZUG_INR`) and nothing else is kept, since they
  name private persons. Until then the row's column stood empty
  (`unasked`): one request per Antrag was too many for a list of a
  thousand, and on `/bund` an empty cell under „Stellungnahmen" read as a
  fault. Measured that day: GP XXVIII holds 799 such rows, two requests (the sizing answer, then the whole list);
  372/A's 466, 865/A's 78, 630/A's 36 and two zeros equal Parliament's own
  count per Antrag. GP XXVII holds 180,709, past what `showAll` delivers,
  so a period above `ANTRAG_STATEMENTS_CAP` (30,000) is sized and not
  read: its rows keep the empty cell and the list says once, „Nicht im
  Monitor: die Zahl der Stellungnahmen je Initiativantrag in dieser
  Gesetzgebungsperiode; …" (`antragGapNotes`). A read that fails gives the
  rows no number, never a 0, and „Gerade nicht abrufbar: wie viele
  Stellungnahmen zu den Initiativanträgen eingelangt sind." The read is
  held whole against its `count` and refused where a row names another
  parent, through the Stellungnahmen's own whole-list read
  (`readWholeList142`, its retry included); it runs beside the records
  `/api/antraege` reads, not before them, within 8 s. The sort „Meiste Stellungnahmen" ranks every row with a count,
  the Ministerialentwürfe, the open Vorlagen and the Anträge
  (`rankedStatementCount`), **in two groups since 19.12.2026**
  (maintainer's decision; `compareRowsByStatements`): the drafts by the
  Stellungnahmen of their Begutachtung first, then the Vorlagen and
  Anträge by their Stellungnahmen to the Nationalrat, never one order
  across both — two procedures whose numbers say different things.
  Seen, the count says „Stellungnahmen" only, on the phone as in the
  desktop's column; the group's heading says whose (maintainer,
  19.12.2026: „an den Nationalrat" under the number and the full unit on
  the phone's card stood for a day and went). Heard, the words follow the
  number (`STATEMENTS_WHOSE_DE`: „in der Begutachtung", „an den
  Nationalrat"). Under „Meiste Stellungnahmen" each group
  is headed where it starts — „Stellungnahmen in der Begutachtung", „…
  an den Nationalrat", „Ohne gezählte Stellungnahmen"
  (`withStatementGroups`) — so the order explains itself; the two notes
  above the list that said it in sentences went the same day (maintainer:
  understandable without them). The column header is a sort button and
  holds no note. „Wo am meisten mitgeredet wurde" says
  „in der Begutachtung" in its sentence (`rankedLineDe`).
- **Every Initiativantrag is a row of the Bund's default list, in every
  state** (`/api/antraege`, 18.12.2026, maintainer's decision; under an
  option of its own from 14.11.2026, the open ones also under
  „Stellungnahme möglich" from 16.11.2026; `lists.md`, „With nothing chosen
  the Bund's list holds everything it can hold"); one that became a law is
  that law's row too (`joinAntragLaws`). An
  open Antrag sorts as an open Vorlage, by its Einlangen, never ahead for
  being open (`rowOrderKey`). The exception to „every": one that a
  draft's row names as the route its text took, by the inferred route or
  as the stated successor (2/ME → 416/A): that is a row of its draft in
  every view, under „Eingebracht von: Klubs" by the Antrag's own Klubs (and under „Ministerien" as a ministry's draft, 18.12.2026),
  and `/api/antraege` leaves it out (`carriedAntraege`, by the chain
  alone since 18.12.2026; `lists.md`, „Eingebracht von"). Its own page
  names the draft in a row worded by the match (whole text, or „ein
  Teil"). The
  states are read per item, never from the list's status column alone: it
  predicts the Stellungnahme flag in 182 of 183 items of a running period
  but in 560 of 895 after the period ended. „Stellungnahme möglich" stands
  only on the item's own flag. An item whose record did not answer is
  counted, never dropped (05.12.2026, `DashboardSecondRound.unread`): its
  flag is unknown, so it is no row, and the home page's door and the list's
  count line say how many („Gerade nicht abrufbar: ob eine Stellungnahme
  möglich ist, bei 3 Vorlagen."; „3 Vorlagen sind gerade nicht abrufbar").
  While any is unread, the door says no zero. A Miterledigung („Miterledigt mit Bericht
  565 d.B.") is its own outcome on every page and row, never „ohne
  Beschluss". Since 17.12.2026 a row names its movers by the Klubs
  Parliament records, and the Bund's list filters the Initiativanträge by
  them (Klubs only since 18.12.2026), without counts
  (`lists.md`, „Eingebracht von"; until then no club in the rows and no
  club filter). Counts
  by Klub stand only on `/zahlen`, for the laws on Antrag, one row per
  group of movers as the record names them, each law in one row
  (05.12.2026, `docs/decisions/framing.md`, „A Klub is named where the
  source names it").
- **„Neues Gesetz" needs positive evidence** (14.11.2026,
  `createsNewLawFrom`): no law found AND no Novellierungsanordnung AND no
  name saying it amends, or that it repeals without also enacting
  (23.11.2026: 139/ME XXVIII repeals one law and enacts its successor). A
  law the reader could not name is „nicht lesbar", never „neues Recht"; a
  text it could not identify (a motion's „Gesetzesantrag" or „Antrag") is a
  stated gap in the frame, never a missing frame.
- **A new law's row links its text** (20.11.2026, `newLawText` in
  `entwurfFrame.ts`): „Neues Gesetz" stands where „Ändert" would, its value
  the draft's „Gesetzestext" (the PDF, else the HTML) with „Zitieren", as a
  law in force is linked there. The document is found by its title, exact
  or prefix: „Gesetzestext" on a Ministerialentwurf and a Regierungsvorlage
  alike. Without one (an Antrag publishes only itself) the row keeps its
  sentence, never an empty value. The credit names Parliament, whose
  document list it is. Its sentence says what the text is and nothing about
  law in force (23.11.2026): at least 14 of the 53 new laws of GP
  XXVII–XXVIII repeal one.
- **A law is named from a title or a clause only by an exact match**
  (14.11.2026, `titleLaws.ts`, `law-by-name`): where no clause cites a
  Stammnorm, the title „…, mit dem das X (und das Y) geändert wird" names
  the laws only if every piece is the Kurztitel or Abkürzung of exactly one
  consolidated law in RIS — all pieces or none; „Allgemeine
  Sozialversicherungsgesetz" is not the ASVG, an EU act is never a law of
  ours. A law found by name carries RIS's own Stammnorm. Rows are merged
  only when they resolve to the same RIS law, never because two laws share a
  Stammnorm (FPG, NAG and AsylG 2005 are all BGBl. I Nr. 100/2005).
- **„idF" never names a Novelle published after the reference date**
  (15.11.2026, `latestAmendmentOf` with `keep`, `amendedByOn`). RIS rewrites
  some § versions in place, so a version in force on the date can carry a
  later „zuletzt geändert durch". A later year is late outright, a Novelle
  of the reference year by its issue date; an unknown date gives no „idF".
  Known residue: a Novelle before the date that touched only rewritten
  versions is missed.

## Measured figures

### The corpus

| What | Value | Sample, date |
|---|---|---|
| RIS Begut records by type | Verordnungen 65.9 %, laws 33.4 % | 4,574 records · 17.09.2026 (§12.16) |
| Running Begutachtungen list 81 covers | 4 of 8 | 17.09.2026 (§12.16) |
| RVs without a `preconst` pointer | 32 of 117 | GP XXVIII (§12.28) |

### The monitor's own accuracy and coverage

| What | Value | Sample, date |
|---|---|---|
| RIS↔ME join, GP XXVII | 337 of 350 matched, 1 weakly, 0 ambiguous, 12 without any RIS record; by hand 25 of 25 sampled matches right, 12 of 12 absences confirmed | 350 Ministerialentwürfe, 966 RIS records in the period · 06.09.2026 |
| RIS↔ME join, GP XXVIII | 161 of 163 matched, 1 weakly (11/ME), 1 without a RIS record (60/ME) | `pnpm corpus:tgu-deckung -- --gp XXVIII` · 18.11.2026 |
| Ordinance → BGBl II join found | 85.4 %; 91.1 % where the Frist is over a year old | 251/294, 163/179 · 22.10.2026 (§12.32) |
| Ordinance drafts matched to a BGBl. II | 263 of 304 | RIS `Begut` · 14.11.2026 |
| RIS Begut list read whole | 4,621 of 4,621 | `pnpm corpus:tgu-deckung`, one pass over 47 pages · 18.11.2026 |

### What becomes of a draft

| What | Value | Sample, date |
|---|---|---|
| Drafts that reach a Regierungsvorlage | XXVII 84 %, XXVI 70 % | 296/353, 114/163 · 08.09.2026 (§12.10) |
| RV within 180 days of the Frist | 89.5 % | GP XXVII (§12.10) |
| Drafts open at the end of the period that got an RV in the next | XXVII 4 of 61, XXVI 14 of 63 | (§12.10) |
| Expired drafts without an RV that became law as an Initiativantrag | 42 of 140 | GP XXVI–XXVIII, text overlap ≥ 0.6 · 30.09.2026 (§12.10) |
| Drafts without a linked RV whose title another draft's RV names („genannt") | XXVIII 1 (44/ME → 298 d.B.), XXVII 1 (93/ME → 945 d.B.), XXVI 0 | every Vorlage of the period read · `pnpm corpus:rv-genannt` · 14.11.2026 |
| Cold „genannt" index, production build, 320 MB heap | GP XXVIII 17 s with its station map, peak 251 MB | 14.11.2026 |

### Debates and the Parlamentskorrespondenz

Over the caches of the measuring tools (`.cache/rv-latency`, `anhoerungen`,
`antraege`, `anliegen`), 08.12.2026, through the shipped functions:

| | Vorlagen (I) | Anträge (A) | Anliegen |
|---|---|---|---|
| records with a Verlauf | 744 | 183 | 1,181 |
| with articles | 744 | 181 | 1,114 |
| articles, placed by Parliament / by the monitor / at no step | 3,304 / 925 / 9 of 4,238 (Vorlagen and Anträge together) | | 2,891 / 1,034 / 81 of 4,006 |
| with a debate | 729 | 102 | 911 |
| debates NR / BR / erste Lesung | 967 / 583 / 48 | 85 / 62 / 20 | 983 / 9 / 14 |

38,891 speeches in 2,771 debates, every one of them named beside a
member's page; 3 debates of the Bundesrat with protocol pages and no table.
The 9 unplaced articles of Vorlagen are „Ab Oktober in Kraft" (6) and
summaries after the procedure; the 81 of Anliegen mostly GP XXII's
arrival lists in capitals („PETITIONEN 31 UND 32", „ANTRÄGE … UND
PETITIONEN …") on days two steps share.

### Hearings in committee

`scripts/corpus/anhoerungen.ts --gp XXVII,XXVIII` over its cache and, per
kind, the item records of `.cache/anhoerungen`, `antraege`, `anliegen`,
through the shipped rule, 08.12.2026:

| | XXVII. GP | XXVIII. GP |
|---|---|---|
| reports with an oral hearing, rule in the script (before the move) | 166 of 2,096 | 34 of 459 |
| the same, rule in `committeeHearing.ts` (after the move) | 166 of 2,096 | 34 of 459 |
| the same, „Auskunftsperson" with the sitting (shipped) | 160 of 2,096 | 33 of 459 |
| reports on a Vorlage from a Ministerialentwurf | 8 of 286 | 1 of 79 |
| report as a PDF only | 4 of 2,100 | 0 of 459 |
| Vorlagen from a Ministerialentwurf whose report says heard | 8 of 286 | 1 of 79 |
| other Regierungsvorlagen | 13 of 76 | 6 of 35 |
| treaties (RVS) | 0 of 97 | 1 of 16 |
| Anträge | 21 of 1,231 reports on one as Hauptgegenstand, records not cached | 2 of 79 (6 reports not cached) |
| Volksbegehren | 33 of 39 | 2 of 5 |
| Petitionen, by their Sammelbericht / subject committee | 11 of 123 / 0 of 4 | 1 of 8 |
| Bürgerinitiativen, by their Sammelbericht / subject committee | 1 of 57 / 1 of 5 | 2 of 21 |
| items of a Sammelbericht whose hearing paragraph names them | 16 of 222 (both periods) | |

The hearings stand mostly at the Rechnungshof's reports (no page here),
the Volksbegehren and the budget's Vorlagen, rarely at a law from a
Ministerialentwurf.

### The committee's vote

`pnpm harness:committee-vote` over the cached reports (XXVII whole, XXVIII
114 of 152), through the shipped rule, 26.12.2026:

| | Reports | Shown | Gap: two results | Gap: not read | Passed on |
|---|---|---|---|---|---|
| on a Regierungsvorlage | 477 | 470 | 4 | 3 | 0 |
| on a treaty | 113 | 113 | 0 | 0 | 0 |
| on an Initiativantrag | 605 | 589, of them 69 refused | 7 | 5 | 4 |
| on a Vorlage, GP XX to XXVI (14 Vorlagen a period, evenly over the list; drawn once, the command does not repeat it) | 92 | 80 | 1 | 11 | 0 |

Of the 470: 322 divided by Klub, 127 with every Klub in favour, 21 in
parts. Stage and sentence agree on 469 of 477; 45 reports drawn at random
and read by hand held no wrong row. What the older periods leave unread are
free notes on votes in parts („teils SFV, teils einstimmig"). Against the
third reading at least one Klub stood otherwise in 69 of 444 comparable
Vorlagen: the row says something the third reading does not. That count is
ours, to know whether the row is worth its place, and stands on no page.

The Nationalrat's vote where the record keeps no third reading, over the
same caches (section 7 of the command): the Genehmigung on 125 of 130
treaties, the vote on the committee's report on 75 motions, every one with
its Klubs. The other five treaties have not come to a vote. Over all cached
periods (XIX to XXVIII) a remark beside the list leaves 8 of 343 treaties
and 3 of 175 motions unread.

### Laws without a Begutachtung

| What | Value | Sample, date |
|---|---|---|
| Bund laws „ohne Begutachtung" + „Ausschussbegutachtung" | XXVIII 60 + 8, XXVII 320 + 8 | 205 and 923 federal laws · XXVIII 28.11.2026 (57 + 8 on 12.11.2026, before laws from an Ausschussantrag were classified), XXVII 12.11.2026 |

## Rejected alternatives

### Joins and comparisons

- **Weakening „Seit Ende der Begutachtungsfrist … liegt keine
  Regierungsvorlage vor" on every draft** because a few drafts were folded
  into another's Vorlage (14.11.2026). The verdict is true of Parliament's
  record for the other drafts; where a Vorlage names a draft, the page says
  that instead (`namedInRv.ts`).
- **„Aufgegangen in" / „zusammengeführt mit" as the state.** The evidence
  shows that a Vorlage's Erläuterungen name the draft's title, not how much
  of the draft the Vorlage carries; „genannt" is the weakest state it
  supports, and the quote lets the reader judge the rest.
- **The title witness alone** (conditions 1–5 of „genannt" without the
  sentence guard). It accepted 16/ME XXVI, which 68 d.B. names as „des dzt.
  in Begutachtung befindlichen Entwurfs", and 24/ME XXVI, whose core is
  only the heading „Zum Einkommensteuergesetz 1988:" in 190 d.B.
- **Building the station map from the Vorlage via `preconst`.** A missing
  pointer would become a false „keine Regierungsvorlage" (§12.26).
- **Lowering the BGBl II acceptance threshold.** The 0.45–0.72 band is almost
  entirely non-pairs (§12.32).
- **One promulgation ↔ one draft per period.** Removes 8 wrong matches and
  hides 20 defensible ones (§12.32).
- **A different name as a counter-witness in the BGBl II join.** Names
  differ on mostly right matches: a year moved on („…verordnung 2025" →
  „… 2026"), or a spelling („PlAblV" for „PflAV") (14.11.2026).
- **An identical title as a witness in the BGBl II join.** Descriptive titles
  recur with other content: the draft „über eine Einbeziehung in die
  Zusatzversicherung" (2008) carries BGBl. II Nr. 23/2009's title word for
  word and Nr. 362/2008's text (14.11.2026).

### Parliament's items

- **A hearing's guests or their organisations** (08.12.2026). The guest
  lists name private persons as often as not, and an organisation sits in
  the same parenthesis as the person; the yes or no carries the fact
  decision 4 asked for. „Keine Anhörung" where the report says nothing: a
  claim of absence without proof. Reading the Bundesrat's reports: the
  rule was measured on the Nationalrat's only.
- **Letting the transmitting ministry lead a joint draft** (27.11.2026).
  The lead stays the first ministry code in code-point order
  (`foldJointDraft`); change it only when a page visibly names the wrong
  ministry.

## Open questions

- **Does list 81 update `Frist` when a Begutachtung is extended?** No
  extension has been observed yet; RIS and list 81 agree on 336 of 337
  deadlines of GP XXVII, so extensions are rare.
- **One Ministerialentwurf, several Regierungsvorlagen.** The page uses the
  RV whose text Parliament attaches; whether to show every strand is open.
- **Whether a Begutachtung is required at all,** federally or in any Land,
  and in what form. The product's wording („ohne Begutachtung", never
  „übersprungen") does not depend on it, but any public claim beyond it does.
- **A consulted draft under another title.** A Bund law whose draft was
  consulted under a different title and whose text took a path no record
  links still reads „ohne Begutachtung · kein Ministerialentwurf" (126 d.B.,
  Tabakgesetz, after 5/ME). Its own documents do not mention a Begutachtung,
  so „A mention silences" (under „Ohne Begutachtung") does not reach it.
  The wording match does not reach it either (measured 04.12.2026, the
  laws through a Vorlage no draft is linked to, against every draft of
  their period, the motions' measure and formulae): XXVIII 0 of 23 above
  the floor — 126 d.B. stands at 22 % in 5/ME, 71/ME at 16 % —, XXVII 0 of
  41 carry a draft, three hold a part of one (286 d.B.: 76 % of it in
  82/ME, under 1 % of the draft; 939 d.B. 30 %, 2303 d.B. 28 %). A draft
  rewritten before its Vorlage has no safe join by title or by wording.
- **„Upcoming" Begutachtungen** have no verified data source: the Parliament
  API knows a consultation only once it starts.
