---
paths:
  - "app/**/*.vue"
  - "app/assets/**"
  - "app/utils/{terms,spine,railLink,typography,pauseLines,contact,siteFeedback,siteFeedbackPage,levelPages,home,siteNav}.ts"
  - "shared/utils/gaps.ts"
  - "scripts/feedback/app/ui/**"
---

# Design, accessibility and the detail pages

The design system, accessibility and the order of a detail page. What an entry
holds, and the other areas: `docs/decisions.md`.

## The detail pages

A detail page is the page of one draft, law, Vorlage or Anliegen. These
rules hold for all of them; each names the component that carries it, and
the reasoning in full stands in that component's header comment.

- **One order, top to bottom** (15.09.2026; the summary moved on
  03.12.2026): the header (kind and number, title, sender, the source and
  „Zitieren", the source's summary lead since 05.12.2026), the state card, the door card while a window for input is
  open, then one section per station in the stations' order — Der Entwurf,
  Die Begutachtung, Die Regierungsvorlage, Im Parlament, Im
  Bundesgesetzblatt. Every chapter under the door card is a station of the
  rail, and every station section opens with its facts: „Der Entwurf" with
  its frame (`EntwurfFrame`), on a Ministerialentwurf and on a Land's draft
  alike. Where the source summarises the draft, its summary is the first
  sub-section after the frame: „Worum geht es?" on a Ministerialentwurf
  (Parliament's Kurzinformation), „Kurzinformation des Landes" on a Land's
  draft. One component draws it on both page kinds (`DraftDescription`),
  and a summary of one entry is a paragraph, not a list of one bullet
  (`landSummaryBlocks`). The cost, accepted (maintainer, 03.12.2026): the frame fills in
  the browser after first paint and pushes the summary down, which on
  165/ME and 116/ME happens below the first screen (the chapter starts 845
  to 1,046 px down on screens 900 and 844 px high, measured 03.12.2026) and
  is seen by a reader who lands on `#entwurf`. Until 03.12.2026 „Worum geht
  es?" was a chapter of its own before „Der Entwurf", the one chapter the
  rail had no station for. The door card is the one deliberate break with
  the stations' order: the page's action must not sink below a long
  comparison (`app/pages/entwuerfe/[gp]/[inr].vue`).
- **Under the title, the first lines of the source's summary** (05.12.2026,
  maintainer; `SummaryLead`, `summaryLead`): its first section in the
  source's words, the source's heading as the label, whole items up to 160
  characters, then „…" and „mehr" in the same line. A Ministerialentwurf
  shows the Kurzinformation's „Ziele", a Land's draft the Land's
  Kurzinformation, a RIS record the „Ziele" of the ministry's Vorblatt,
  read in one form only (`vorblattZiele.ts`, `docs/api-exploration.md`
  §2d), its link reading „mehr im Vorblatt" and opening it: the page has no
  summary section, so the link names the source (`/quellen`: „Bei jedem
  Text auf einer Entwurfsseite steht, woher er stammt"; „Unter jedem
  Text" until that day). Goals only where one Vorblatt carries them; with
  two, no lead. No summary, no lead of ours. Why: a reader who reads
  little decides from three lines, before the state card. Accepted: on a
  RIS page whose Vorblatt answer is not cached (once per record a day,
  and after a deploy) the lead arrives after first paint and moves the
  state card down by its two to five lines; cached, it is in the server's
  render.
  Rejected on the page that day: the facts frame above the state card
  (the scan of where the draft stands comes first), the goals as that
  frame's first row (the same „Ziele" twice, below the first screen),
  „Von", „Thema" and „Ziele" as one grey frame (it pushed the state card
  140 px down on a phone), a CSS cut at three lines (it hid „mehr" under its
  ellipsis), and „Inhalt" (a list of measures, up to 1,158 characters).
- **A heading over 150 characters is set one step smaller, and nothing of
  it is cut** (05.12.2026, maintainer; `DraftHeader`): 24 px on a laptop and
  20 on a phone instead of 30 and 24, so smaller than the chapter heads
  below it, which a heading of six to twenty lines carries by its mass. It
  is the RIS record of a Verordnung without a Kurztitel, whose heading is
  the whole title (29 of 225 over 150, up to 635). Rejected that day: a cut
  at three lines with „Ganzen Titel lesen" and the long title in that fold
  (both hid information), a further step (at 18 px it equals a
  sub-section's h3), and a short heading of our own (a name the source does
  not give). The long title's fold reads „Ganzen Langtitel lesen".
- **The long title under a RIS record's heading goes where it only adds the
  byline's minister** (05.12.2026, maintainer; `onlyAddsTheMinister` in
  `longTitle.ts`): it is the heading with exactly „des Bundesministers" or
  „der Bundesministerin" and the „für …" of the ministry the byline names
  put in after its first word, so it says nothing the page does not.
  Anything else keeps it: a second body that agrees, a minister „im
  Bundeskanzleramt", an older name of the ministry, a page without a
  byline. Measured that day: it goes on 15 of 225 records, all read.
- **On the page of a Vorlage, an Antrag or a motion the item's own blocks
  stand in its station's section** (16.11.2026, `ItemOwnBlocks`), not in
  sections of their own: the rail has no station for them.
- **„Im Parlament" has a sub-section per step** (maintainer, 08.12.2026;
  `ParliamentStationSection`, `parliamentParts` in
  `app/utils/parliamentParts.ts`). On every page that carries the section:
  a Ministerialentwurf through its Vorlage, every Vorlage, Antrag,
  Ausschuss- and Bundesrat motion, treaty. The order: „Stand", a frame of
  one row, the one-glance answer (`parliamentStandDe`, a Miterledigung's
  item linked in it); a motion's own blocks (`#item`); then „Erste Lesung",
  „Im Ausschuss", „Im Nationalrat", „Im Bundesrat", each an h3
  (`PageSubsection`) with an id (`#parlament-erste-lesung`,
  `#parlament-ausschuss`, `#parlament-nationalrat`, `#parlament-bundesrat`)
  and no `#` link, which stays the chapter heads'; „Weitere Meldungen" for
  the articles placed at no step; „Dokumente (n)", folded; the credit line.
  A sub-section renders only where its step happened and has something to
  say („A step not reached gets no section"): no empty one, no
  „ausstehend", and no new sentence of absence; „unverändert beschlossen"
  stays in „Stand". Inside each the same order: its facts in a frame where
  it has any, its debates, the comparison of the text it changed, its
  articles under the label „Parlamentskorrespondenz" (an h4); 20 px apart.
  The facts: „Bericht" (linked, „Zitieren", the hearing sentence) under
  „Im Ausschuss"; „Abänderungsanträge" and „Dritte Lesung" under „Im
  Nationalrat"; „Beschluss" (the Einspruch with its item linked, or the
  decision and its vote) under „Im Bundesrat". **„Im Nationalrat", never
  „Im Plenum"**, on the page and on the rail („im Ausschuss und im
  Nationalrat geändert"): the Bundesrat has a plenary too. **One
  comparison per step that changed the text**, exactly its pair, in its
  sub-section, its question an h4 („Was der Ausschuss an der
  Regierungsvorlage geändert hat", „Was im Nationalrat noch geändert
  wurde"; `lawDiffSteps`, scopes `ausschuss` and `nationalrat`, anchors
  `#textvergleich-ausschuss` and `#textvergleich-nationalrat`): no switch.
  Where the committee published no text, the plenary's step starts at the
  first text and stands under „Im Nationalrat". Each loads when a reader
  nears it. The sentence on a text changed after the Bundesrat's Einspruch
  stands over Parliament's last comparison only, the one a reader could
  take for the law (`OBJECTION_STEPS_NOTE_DE`). The rail's „Was das
  Parlament am Text geändert hat" opens the first step's comparison
  (`parliamentComparisonAnchor`). Shared links keep working: `?von=…&bis=…`
  is read by the comparison whose step it names, and the old
  `#textvergleich-parlament` is sent on to the step its pair names, or the
  first step without one. **One credit line, under the whole section**:
  every frame reads Parliament's Verlauf, the debates the Stenographische
  Protokolle, the articles the Parlamentskorrespondenz, and its „Methode"
  says how articles are placed across the steps; a line per sub-section
  would repeat the same sources up to five times. The comparisons keep
  theirs at their tables. Rejected that day: the one frame of rows („Im
  Ausschuss", „Im Plenum", „Dritte Lesung", „Bundesrat", the debates and
  articles under the rows; too long as one frame once debates and articles
  joined it), and one comparison of both steps with a switch „Im
  Ausschuss" / „Im Plenum" under the frame (01.10.2026: it hid the second
  step's table behind a control and stood apart from the step it
  compares).
- **Whether the committee heard Auskunftspersonen is one sentence after
  its report** (08.12.2026, `CommitteeHearingNote`,
  `app/utils/committeeHearing.ts`; the reading in `parliament.md`). In „Im
  Parlament" in the row „Bericht" of „Im Ausschuss", under „489 d.B.": „Der
  Ausschuss hat Auskunftspersonen angehört (laut Bericht)." On an
  Anliegen under the row „Bericht" of the committee's step, or, where the
  step links no report (the Ausschuss für Petitionen und
  Bürgerinitiativen), under „Beratung" with the source linked: „… (laut
  Sammelbericht 65 d.B.)." Under it the term „Auskunftspersonen" opens its
  definition (`TERMS.auskunftspersonen`: who they can be, § 40 GOG-NR, no
  names). Where the report does not say so, nothing: a claim of absence
  would need proof. Where it was not read, a gap sentence, „…: ob der
  Ausschuss Auskunftspersonen angehört hat. …" — „Gerade nicht abrufbar"
  for a request that failed or ran out of time, „Nicht im Monitor" for a
  report published as a PDF only, „Nicht lesbar" for an HTML without
  text; in that row in „Im Parlament", and on an Anliegen under the row
  the sentence would stand under („Beratung" or „Bericht"; with the step's
  other gaps until 12.12.2026). The step's „Methode" (`MethodParlamentsbericht`) explains the
  reading where the sentence or the gap stands, on an Anliegen with the
  Sammelbericht's rule. Rejected: the guest list or its organisations,
  a count of persons heard, „keine Anhörung", a row of its own (the
  report is the source and stands in the row already).
- **A debate in plenary and the Parlamentskorrespondenz's articles stand
  at the step where they happened** (maintainer's placement, 08.12.2026;
  the form rewritten the same day; `DebateList`, `SpeechList`,
  `CorrespondenceList`, `app/utils/parliamentRecord.ts`; the data in
  `parliament.md`). In „Im Parlament" (`ParliamentStationSection`) in the
  step's sub-section, after its frame (entry „„Im Parlament" has a
  sub-section per step"): the arrival's and the committee's in „Im
  Ausschuss", the Nationalrat's debate in „Im Nationalrat", the
  Bundesrat's three steps in „Im Bundesrat"; a first reading gets „Erste
  Lesung" before the committee, an article placed at no step „Weitere
  Meldungen" at the end, and a step's sub-section exists for them where it
  has no fact. On an Anliegen under the frame of the step's own section,
  as in „Im Parlament" (a Volksbegehren's „Erste Lesung" becomes a section
  by them); what finds no step of the item, a debate or an article, stands
  at the end of the course's last section under one „Weitere Meldungen"
  (`AnliegenStationSection.unplaced`), so nothing there reads as that
  step's. The form: a step's debates are ONE fold (`FoldSection`), like
  „Dokumente (2)", headed by what it holds (`debateFoldHeadingDe`):
  „Debatte (6 Wortmeldungen)", „Debatte" for one without speeches,
  „Debatten (15)" for several; an h4 label of the step in „Im Parlament"
  and under „Weitere Meldungen", an h3 under an Anliegen's step. Inside,
  the term „Wortmeldungsart" opens its definition first (`TermNote`,
  `TERMS.wortmeldungsart`): how a speaker registered, not how they voted,
  and what „BM" or „StS" before a name means. One debate opens with its
  day and sitting („Debatte am 14.10.2021 in der 127. Sitzung"), several
  stand each under its line („…: 10 Wortmeldungen"). Several debates of
  one sitting at one step (the budget: 17 items over the caches, 15 to 17
  debates each) stand together under „15 Debatten in der 91. Sitzung, 08.
  bis 10.07.2026: 372 Wortmeldungen" (`debateGroupsOf`,
  `sittingSummaryDe`): the record does not say what each was about, every
  one links the same agenda, and fifteen identical lines could not be told
  apart; a „Nicht im Monitor" sentence first („worüber jede dieser
  Debatten ging. Die Tagesordnung der 91. Sitzung nennt es.", the agenda
  linked), then each debate under its label „Debatte 1 · 08.07.2026 · 28
  Wortmeldungen". No fold inside the fold. The tables of such a group are
  drawn only once the fold has been opened, and stay after (maintainer,
  08.12.2026): the budget's page (495 d.B. XXVIII) carried 444 speeches in
  them, some 2,000 components a phone had to hydrate before the page
  answered. The fold's summary, the gap sentence, the term and each
  debate's label stay in the server's HTML. Accepted cost: find-in-page
  and a reader without JavaScript see those names only once the fold is
  opened. A single debate's fold renders as before. The speeches of a debate are a
  table on the white sheet (`SpeechList`, `TableFrame`), a row per speech
  in Parliament's order, under a head: „Name" (linked to the member's page
  at Parliament), „Klub" („Klub, Land" where a speaker of the Bundesrat
  names one; the Klub as the site names it, a member without one „ohne
  Klub"), „Wortmeldungsart" in Parliament's word, „Protokoll" („S. 106")
  and the video. A cell that failed the member-page check reads „Name
  nicht übernommen", muted, and the „Methode" says „Einen Namen zeigt der
  Monitor nur, wo das Parlament die Seite des Mitglieds verlinkt." A
  speaker without a Klub („A", „OF") reads „ohne Klub". Below a sheet of 36rem the rows stack: the name on its
  own line, Klub · Wortmeldungsart under it, the links last; the head goes
  and the protocol link says „Protokoll" itself. The articles stand open,
  a row each with the day in a column of its own and the title as a
  quotation, linked to the article's section on this item; the newest
  three, then „N weitere Meldungen beim Parlament" to the item's page
  there. Why: the step keeps its few facts to consult and its comparison
  in reach („A box says what one does with it"), and a debate holds up to
  52 speeches (495 d.B. XXVIII), the budget sixteen debates; a reader runs
  down one column to find who spoke for or against, or where a speech
  stands in the minutes; articles are few, one to three on 92 % of the
  steps that have any. Rejected and replaced the same day: one closed line
  per debate (`Disclosure`) under the step's frame, its speeches a list on
  a sheet (`ListBox`), one wrapping line per speech — hard to scan, and
  the lines floated between the frame and the comparison, belonging to
  neither (maintainer); on an Anliegen the same lines as rows of the
  step's frame. The table with a head was rejected before it (four
  columns do not fit a phone's frame, and stacked it is a list again);
  revised: stacked below 36rem it keeps a row per speech, and from there
  up the columns are what make the list readable. Rejected still: the
  speeches open under the step (the frame would stop being a few facts),
  a sub-section „Debatte" under a frame of all steps (the debate would
  leave its step; a step's own sub-section keeps it there), the help
  rule's `TermNote` styling for the list. Nothing is counted, ranked or
  filtered per person or per Klub (`docs/decisions/legal.md`). Where the
  Bundesrat's record lists the debate's protocol pages and no speeches,
  the line links the pages and says nothing about speakers. An item not
  debated yet has no fold and no sentence: that is a state, not a gap.
  Where the Vorlage's own record could not be read (`rvRecordUnread`),
  a row „Verlauf" beside „Stand" says why the rest is missing (12.12.2026;
  a sentence under the frame until then): „Gerade nicht
  abrufbar: der Verlauf des Parlaments zu dieser Vorlage; Debatten,
  Meldungen und Anhörung fehlen deshalb." A motion's record — on its own
  page and on the page of a draft it carried — says „zu diesem Antrag"
  (22.12.2026, `recordSubjectDe`).
  The credit line (in „Im Parlament" one, under the whole section) names
  „Parlamentskorrespondenz" and „Stenographische Protokolle" beside the
  „Verlauf" (the speech lists stand on the history page, under it), claims
  „Zuordnung" where the monitor placed an article, and its „Methode"
  (`MethodParlamentsbericht`) says that an article can cover several
  items and the link leads to the part about this one. Under an
  article's title, the heading of that part where it says more than the
  title: „Abschnitt: „Nach 32 Jahren: Neue rechtliche Grundlagen für
  MTD-Berufe““ (22.12.2026, `PARLIAMENT_RECORD_DE.sectionLead`; the data
  in `parliament.md`). Under the title and never in its place, because a
  heading can be a sub-heading („Weitere Eckpunkte des Gesetzes: …"). The videos are
  linked, never a source of the page. The Länder's and the EU's pages
  have no such fields.
- **A door quotes the receiving institution only where its sentence was
  read** (`statementQuote.ts`, `euFeedbackQuote.ts`). Read: Parliament's
  form for a Ministerialentwurf, a Regierungsvorlage, an Initiativantrag,
  an Ausschussantrag, a Petition and a Bürgerinitiative; the Commission's
  portal per stage; the Citizens' Initiative. No quote, because no
  institution's sentence exists or was read: a Verordnung's and a Land's
  draft (filed at the ministry or the Land's office, no form), a
  Gesetzesantrag des Bundesrates and a Petition an den Bundesrat (no open
  window to read).
- **The state card names the state, and nothing stands under its heading**
  (15.11.2026, `ProcedureCard`): no sentence, no date, no count, no
  countdown; one card for every detail page.
- **Five stations, vertical at every width** (15.09.2026, `SpineRail`). The
  yellow dot and wash mark the station the text is on; nothing else on the
  rail is yellow. A new fact extends a row's fact line; it adds no row („The
  five stations stay five", `docs/decisions/routes.md`). A station may show
  one line per step inside it (Parlament, `Station.factLines`), which is no
  new row of the rail: no dot, no segment, one link. On the rail a fact
  never links (`SpineRail`). One exception, the Begutachtung station of an
  item whose Begutachtung happened on another page (22.12.2026,
  maintainer's decision): a motion that keeps its own page links each
  draft it carries whole to that draft's „Begutachtung" („Ministerialentwürfe
  155/ME, 158/ME und 159/ME", `vorlageBegutachtung`), and a committee's
  motion links the item it relates to (`relatedFollowUpDe`,
  `relatedConsultedDe`). That line is the station's only fact, so nothing
  is named twice; the links leave the page, because what they name is not
  on it.
- **The Parlament row lists the steps** (maintainer, 08.12.2026;
  `parliamentStepsDe` and `parliamentLinesDe` in `app/utils/spine.ts`,
  `parliamentStepAnchor` in `app/utils/parliamentParts.ts`). „Parlament"
  stays one station; its facts stand in one line per step the item
  reached, in the order they happened, each with its day, in the words of
  the sub-sections of „Im Parlament":

  ```
  im Ausschuss: Bericht am 30.06.2026 · Text geändert
  im Nationalrat beschlossen am 07.07.2026 · ÖVP, SPÖ und NEOS dafür, GRÜNE dagegen
  im Bundesrat: kein Einspruch am 15.07.2026
  ```

  The committee „im Ausschuss seit 11.06.2026" (assigned, no report yet)
  or „im Ausschuss: Bericht am 30.06.2026"; „erste Lesung am …" only where
  no Zuweisung follows it, placed by its day; „im Nationalrat beschlossen
  am 07.07.2026" (a treaty „genehmigt") with the third-reading vote on the
  same line; „im Bundesrat seit 09.07.2026" (arrived, undecided, by the
  rule „Stand" uses), „im Bundesrat: kein Einspruch am 15.07.2026"
  („Zustimmung" where only that form was read, „Beschluss" where only its
  day), „im Bundesrat: Einspruch am 19.12.2019 · Beharrungsbeschluss am
  27.02.2020" with what followed and its day. A step that did not happen
  has no line: no Bundesrat line on a budget law, no committee line where
  none was assigned. The change facts stand on the step that made them:
  „Text geändert" on the committee's line for the Ausschussfassung; on the
  Nationalrat's line the word goes into the verb (maintainer, 08.12.2026):
  „im Nationalrat geändert beschlossen am …" for the plenary's change,
  „im Nationalrat unverändert beschlossen am …" where the text list proves
  Parliament changed nothing; nothing where the list is missing. „Text
  unverändert" as a fact of its own after the date read as if only the
  plenary were meant, and made the line wrap. The Regierungsvorlage's row
  gets no such word: whether it changed the draft is our own comparison,
  no record, and nearly every Vorlage differs from its draft. A step
  whose act the record proves but dates nowhere keeps its line without a
  day („im Ausschuss · Text geändert"). An outcome that ended the procedure
  otherwise is the last line in its own words: „abgelehnt",
  „zurückgezogen", „… miterledigt", „an den Ausschuss zurückverwiesen",
  „GP beendet", or the Kundmachung's gap („nicht kundgemacht", „seit …
  nicht kundgemacht"). Where no step is known, the one line is „in
  Behandlung". A motion's page puts its arrival first, as a line of its
  own („Initiativantrag · 09.07.2025 · ändert 1 Gesetz · 466
  Stellungnahmen"). The lines are lines of the station's facts, each its
  own fact line (`SpineRail`, a paragraph each, read in order). Where there
  are several, each hangs: its step starts flush and its wrap is indented,
  so at 390 px a fact that runs onto a second line („FPÖ dagegen") does
  not pass for the next step. The same type and spacing as every fact line. The days come
  from the Vorlage's Verlauf the server already reads (`decidedAt`,
  `bundesratArrivedAt`, `bundesratDecisions`, the Einspruch's, the
  Zuweisung's and the report's, `findCommitteeDates`): no request of its
  own. A day not read leaves the step without one, never a guessed one.
  Measured in the SSR cassette that day: 589 of 605 records with a
  committee phase carry a dated Zuweisung (the 16 without are committees'
  own motions), all 485 linked reports a dated stage. The row stays one
  link, to the sub-section of the latest step (`#parlament-ausschuss`,
  `#parlament-nationalrat`, `#parlament-bundesrat`,
  `#parlament-erste-lesung`), and to `#parlament` where the procedure
  ended otherwise or that sub-section does not render, as for a committee
  that has not reported. A motion's page keeps `#parlament`: its own text
  and Stellungnahmen stand right under „Stand" (`ItemOwnBlocks`), and the
  step's link would jump past what a reader of that page came for. On
  every page with the station: a Ministerialentwurf through its Vorlage, a
  Vorlage, an Antrag, a committee's or the Bundesrat's motion, a treaty.
  The state card and the list rows keep their own words; neither reads the
  row. Replaced the same day's first form, one fact line that named the
  latest step and appended the rest („im Bundesrat: kein Einspruch · im
  Ausschuss und im Nationalrat geändert · im Nationalrat …"): which body did
  what had to be read out of the order of the facts. Why not a station per
  body: next entry under „Rejected alternatives".
- **A step not reached gets no section** (15.09.2026). A station's section
  renders exactly when the station has happened and something to say; until
  then the station is a row of the rail in plain text, not a link, and the
  page has no heading for it, no „ausstehend" section and no empty one. The
  rail's link into a section exists exactly where the section renders (the
  `sections` and `stationAnchors` computeds of each page; on the Länder
  pages `landStationView`, which the sections and the links both read), and
  only into the section of its own station, never another's. On a Land's
  page every station the rail marks reached has its section (06.12.2026);
  where the record gives nothing for it, the section says so in a gap
  sentence, in the row where the missing thing would stand (12.12.2026):
  a Vorlage the record does not list in „Die Vorlage", a Kundmachung whose
  number it does not give in „Kundgemacht". A Kundmachung proves the Landtag's Beschluss, so „Im
  Landtag" stands with „Beschlossen" and the vote, or why the vote is
  missing, also where the record lists no step of the Landtag. An
  Initiativantrag is the exception (next entry).
- **A Land's law and a Land's draft share their sections after the
  Begutachtung** (maintainer, 06.12.2026; `LandStationSections`,
  `landStationView`): „Die Regierungsvorlage", „Im Landtag", „Im
  Landesgesetzblatt", with the same rows for the same facts („Stand",
  „Abstimmung"). Until then the law page drew its own: no „Die
  Regierungsvorlage" (the Vorlage was a row „Eingebracht" under „Im
  Landtag", and its rail row linked there), „Beschluss" for the two rows,
  and the Landtag's record as a bare list. Each section's facts carry their
  credit line on both pages: the record's source under the Vorlage's and the
  Landtag's frame, RIS under the Kundmachung (maintainer, 06.12.2026). A link
  RIS gives that does not land on the item is not offered, and the page says
  why in a „Nicht im Monitor" sentence (Kärnten's year list of Vorlagen,
  Steiermark's archive search; `LandLawRoute.withheld`), never „nicht
  verlinkt". An Initiativantrag has no
  section of its own on either side, as a motion on the Bund's page stands
  under „Im Parlament": its row „Eingebracht" stays under „Im Landtag", and
  its rail row is plain text.
- **A Landtag motion's page is the smallest detail page, laid out as the
  Bund's Antrag page** (19.12.2026, aligned 20.12.2026 at the maintainer's
  wish that it look like the other drafts; `LandAntragPage`,
  `/entwuerfe/<land>/antrag/<id>` beside the Land's draft and law pages;
  one thin route per Land with a reader of motions, `LAND_ANTRAEGE_FOLLOWED`). The header as on
  the Bund's Antrag: „Initiativantrag EZ 1784/1 · Landtag Steiermark",
  „Im Landtag ansehen" and „Zitieren"; the short name as the heading where
  the title ends with one and the whole title under it, as on a Land's
  draft; who brought it in on a line of its own, „Eingebracht von
  Abgeordneten von KPÖ" (`deputiesBylineDe`, the Bund Antrag's wording),
  and no such line where the register names no Klub, since the motion may
  then be a committee's; the row „Klubs" then says why,
  „Nicht im Monitor: Das Register nennt Abgeordnete, keinen Klub;
  Abgeordnete nennt der Monitor nicht." (maintainer, 19.12.2026). The state
  card with the whole path, as on the Bund's motion (until 20.12.2026 only
  the stations that happened): „Begutachtung" pale, „nicht feststellbar · ob der
  Antrag begutachtet wurde, ist hier nicht belegt", since neither a draft
  of the Land before it nor a Begutachtung of the motion itself is
  followed (maintainer, 20.12.2026); „Regierungsvorlage" pale, „keine · Initiativantrag im
  Landtag"; „Landtag" with the motion's day and the register's state on a
  line of its own; „Landesgesetzblatt" with its number (else its day) once
  promulgated, „ausstehend" while the motion is open, in committee or
  passed (maintainer, 20.12.2026), and no row where the Landtag rejected
  it, it was withdrawn or dealt with together with another item, or the
  register's state is unknown: the row would claim what the evidence does
  not carry (branch review, 20.12.2026). One chapter
  „Im Landtag" with the facts frame in the order of a Land draft's „Im
  Landtag" (Stand in the register's words with its day, Eingebracht,
  Klubs, Im Ausschuss, the Landesgesetzblatt linked to the law's page where RIS holds
  the law, else the register's number as text, since the law's page would
  answer 404, or „Gerade nicht abrufbar" in that row while RIS's index does
  not answer) and the credit line naming the Landtag and its register's
  page, and RIS where the Landesgesetzblatt is the law RIS holds; where the
  monitor made the tie (RIS names the motion or its committee's report,
  `LandAntragJoin.by`), the line claims „Zuordnung" and its „Methode"
  (`MethodLandAntrag`) says how, and where the register names the
  Landesgesetzblatt itself it claims nothing (branch review, 19.12.2026). No text of the motion
  (decision 3A: shown are title, number, dates, state and Klubs). A motion
  that became a law answers 301 to the law's page, or its draft's where
  the law is a draft's; an id the register does not hold in the running or
  the previous Landtag period is a 404, a register that does not answer
  within the page's budget a 503 the page offers to retry. Where the Land's
  register is not read (`closedSources.ts`, 24.12.2026), every address is a
  404 that gives the reason in the list's own „Nicht im Monitor" sentence
  and links the register (`sourceClosedOf`, `error.vue`; a draft's page of a
  Land whose drafts are not read answers the same way): the monitor
  cannot tell whether the motion exists, so it says neither „nicht
  gefunden" nor that it does.
- **A dated record is folded at a chapter's end on the sheet a list stands
  on** (06.12.2026, `DatedRecord`): „Alle Schritte im Landtag", an EU
  procedure's steps, a Member State's notified measures. One frame: a row
  per entry, its date in a column of its own, the text beside it.
- **One skeleton for every detail page** (maintainer, 05.12.2026;
  `app/components/detail/`). `DetailPage` holds the frame and the order
  above: the reading column (`max-w-3xl`, on the EU pages and the
  Bundesrecht page too, which were `max-w-4xl` until then; the list and
  overview pages keep their own width), the loading state, the
  `<article>`, the back link, the header, the state card, the door cards,
  then the chapters. Every chapter is a `DetailSection`: the `<section>`
  with its id and scroll margin, the h2 with its `#` link
  (`SectionHeading`), a body in the rhythm of `space-y-8`. A page fills
  places; it draws no shell, no door card and no width of its own. Why: a
  Land's draft never had the door at the end of its Begutachtung, a
  Vorlage's waited for its list to load, the repeated door had three shapes
  on five page kinds, and the bodies drifted between `mt-4`, `mt-8` and
  `space-y-8`, because every page wrote its frame by hand. Held by
  `tests/detailPages.test.ts` (every page with a dynamic route segment
  renders `DetailPage`) and the house rules `detail-section-shell`,
  `detail-door-card` and `detail-page-width`
  (`scripts/rules/houseRules.ts`). How to change a detail page: skill
  `detail-pages`.
- **The door stands twice:** once in the door card under the state card,
  once at the end of the section where the decision to take part is made,
  as the short card (`DoorCard` `compact`, maintainer, 04.12.2026 for a
  door with a Frist, 05.12.2026 for every door): the same box, tone and
  heading, its countdown and date where it has them, and the buttons
  only. A reader who came through the rail's link, or past a long list, met
  the bare buttons without their date; the countdown as a line over them
  (the same day) read as loose text. Until 05.12.2026 a door without a
  Frist (a Regierungsvorlage's, a motion's, an Anliegen's) repeated as bare
  buttons; without its heading a reader could not tell which window they
  open, and one door had two shapes. A page passes its doors as data
  (`PageDoor`, `app/utils/pageDoors.ts`), each naming the section it
  belongs to; `DetailPage` draws the full card and `DetailSection` the
  short one, so neither can be left out. An action may belong to another
  section than its door (an Anliegen's Unterstützen at the end of
  „Eingebracht", its Stellungnahme under the Stellungnahmen; each short
  card then takes its group's heading, „Unterstützung möglich" over
  „Unterstützen", not the full card's „Unterstützung und Stellungnahme
  möglich" over half of it, `DoorGroup.heading`), and an
  action that would be no action at the section's end stays at the top
  only (`repeat: false`, with its reason: the RIS record a Verordnung's
  card falls back to without a Begleitschreiben). Where a chapter's list
  stands before further blocks, the short card stands under the list
  (`DetailSection` `doorsInline` with `<SectionDoors />` there; maintainer,
  06.12.2026): „Im Parlament" on a motion's page, whose Stellungnahmen
  open the chapter and the steps with their comparisons and the documents
  follow. A
  Vorlage's own chapter ends with its Stellungnahmen, and its card stands
  at the end. A chapter with one list per window places each window's card
  under its own list (`<SectionDoors door-id="…" />`; maintainer, 06.12.2026):
  an EU initiative with two proposals, one block per proposal under
  „Vorschlag" (`docs/decisions/eu.md`). It lands in the form („A
  door lands in the form", under „Design and accessibility").
- **One door card per open window** (20.11.2026, `DoorCard`): two
  windows open at once are two stacked cards, each with its own heading,
  tone and solid buttons; never the second window's buttons as outlines in
  the first card.
- **A box says what one does with it** (03.10.2026, the docblock of
  `FactList`): the accent-washed box is the door you act on, the white card
  an instrument you operate (state card, comparison, statement tables), the
  grey frame a few facts to consult, bare text to read. **A table is
  always a white sheet** (`TableFrame`, maintainer, 29.11.2026), whether
  its rows lead on or only hold figures: on the grey frame its row lines
  fell to 1.14:1 and nearly vanished (1.36 on white), the muted head text
  to 7.55:1 (9.0), and the light grey of the charts to 2.94:1 (3.51),
  under WCAG 1.4.11's 3:1, so a grey table could not hold a bar (the grey
  was `#8a8981` then; `#88877f` keeps 3.02 on the frame since 04.12.2026,
  „Parts of one whole" below). A table
  is read across and down, row by row, and needs its lines more than any
  box. A row that leads on says so by its hover ground and underlined
  name, not by the table's ground. Rejected the same day: tables of
  figures in the grey frame (`/zugriffe`, the fault tables of
  `/genauigkeit`), the grammar's first reading. **A chart of its own stands
  on the page, in no box** (maintainer, 06.12.2026): it is read, as bare
  text is, like every chart of `/zahlen`. The page-view chart of
  `/zugriffe` stood in the grey frame until then, its gridlines at the
  frame's 1.14:1. A meter that is one fact among a frame's facts (a
  draft's Frist bar) stays in that frame.
- **Every table's head sticks to the window** (maintainer, 29.11.2026):
  past the first screen, figures nobody named are no use. The tables of the
  pages through `app/utils/table.ts`, the lists through `ColumnHeader`, the
  Wege through `WegMatrix`; a law's table in a comparison sticks under its
  group's stuck header (`--sticky-top`, `DiffGroup` → `EnactedTable`).
  **A heading between groups of rows takes one look and sticks too**
  (maintainer, 19.12.2026; `SUBGROUP_HEAD`, `app/utils/subgroupHead.ts`):
  white, in the rows' face and the secondary ink, hairlines above and
  below; under the box's sticky head where there is one, its height
  measured (`useElementHeight`), else at the window's top, until the next
  heading covers it. A page never writes the look by hand: `/zahlen`'s
  „Wie oft welcher Weg genutzt wird" kept a copy of the old grey band and
  missed the change until 20.12.2026. A
  head cannot stick inside a box that scrolls sideways, so a table fits its
  column wherever it can (a stacked form below a breakpoint, breaking
  words); only a law's table wider than the column scrolls in its own box,
  and there its head scrolls with it.
  The frame is filled since 29.11.2026 (maintainer): `frame`, the page
  with 4 % ink, under its hairline. Unfilled, its hairline (1.24:1 on the
  page) left a frame lost on the page; a darker line would have added
  weight, not meaning. Set back for what one consults, raised (white) for
  what one operates. Text stays AAA on it (ink 15.7:1, `ink-secondary`
  7.55:1). A mark cut out of a line by a ring takes the ring from
  `--ground`, which a frame sets to its own grey. The separators inside a
  frame take `hairline-on-frame` (maintainer, 29.11.2026): on the grey the
  plain hairline fell to 1.14:1, the faintest line on the site; one step
  darker gives it back the 1.36:1 it has on white, and no more, since the
  lines group and carry no meaning. The frame's own border and a white
  sheet inside a frame keep the plain hairline.
- **A comparison of law is a table whose rows open** (maintainer,
  04.12.2026, `/rechtslage`): the Bund and the Länder as rows, a short
  answer per column, and the row opening to the full wording and its
  sources (`RechtslageTable`). It replaced a block per Land with the same
  rows nine times, which made a reader scroll the page to set one Land
  beside another. A cell is one word or a number (maintainer, the same
  day, after half-sentences made the first version hard to read): every
  condition moves into the opened row, an „oder" stands as a smaller grey
  second line, and „nicht geregelt" is grey as a whole, so the facts
  stand out and the gaps recede. Where the answers form a scale they are
  drawn as marks (maintainer, the same day, chosen from mocks of words,
  marks beside words and marks alone; `RechtslageMark`): a full circle in
  ink for what a text requires or grants to everyone, grey without an
  outline for „only on a decision" or „only some", an empty outline for
  „Praxis", a dotted ring for „nicht geregelt" in any column. Dotted, not
  empty: beside a full „alle" an empty circle reads as „nobody", while the
  text only says nothing. Circles, so they are not read as `/datenlage`'s
  rectangles; their logic is its fills'. The grey keeps 3:1 on white
  (3.61:1) without an outline. A cell keeps its word for a screen reader,
  and beside the mark where the mark cannot say which part
  („Landesbürgerinnen und -bürger"); stacked on a phone the word stands
  with the mark before it. Numbers, „online", „Amtsblatt" and the like are
  no scale and stay words. The legend stands at the head of the table's
  sheet, as a `/datenlage` sheet's does: one line per question under a
  lead („Was begutachtet wird", „Wer Stellung nehmen kann", „Jede
  Spalte"), each mark with one word (a mark with two words, „vorgeschrieben
  · alle", read as two answers in one label), the full meanings in the
  fold „Was die Angaben heißen". A paragraph above the table explained two
  words until that day. Columns that answer one question share a bar („Was
  begutachtet wird", „Ablauf und Folgen"). A head aligns like its column
  (maintainer, the same day): left here, where columns hold words, centred
  on `/datenlage`, where they hold centred marks alone; one table never
  mixes the two. Heads sit on the bottom of their row, on the data they
  name, on both pages. What holds for every row stands once in a strip at
  the foot of the sheet, mirroring the legend at its head: „Dazu gilt für
  alle neun Länder", under the table until that day, where it read as a
  section of its own; each Land's opened row links it. A row of its own
  would read as one more Land, and a line per row would say it nine
  times. A gap sentence about what the monitor leaves out of a table's
  subject stands under the sheet in `text-sm`, as the note under
  `/datenlage`'s Anliegen sheet, before the credit line, never in the
  strip, which is about the rows (maintainer, 07.12.2026: „Nicht im
  Monitor: die Verfahren der Länder" under „Volksrechte"; above the table
  until then).
  What a table rests on and leaves out stands in its „Methode", not in a
  section at the foot of the page („Was diese Seite nicht sagt" until the
  same day, far from the „nicht geregelt" it qualified). One thing, one
  word: the Länder's gazettes are „Amtsblatt" whatever their name. Fixed layout: the names'
  column as wide as `/datenlage`'s (`TABLE_NAME_COL`) with a line on its
  right, the answers as wide as their longest word, measured in Chrome
  and set in percent of the table so the sum never exceeds the sheet
  (equal columns until the same day broke „vorgeschrieben" while
  „6 Wochen" had twice its room). A compound that must still break
  carries a soft hyphen at its joint, and at the full sheet (56rem) only
  those break a word; narrower, `hyphens: auto` is the fallback.
  Below a sheet of 44rem it stacks, as the matrices of `/datenlage` do. The
  page is `max-w-4xl` for it, as `/datenlage`, `/wege` and `/zahlen` are.
  The page's one open row stands in the address (`?zeile=`), as
  `/datenlage`'s open source does (`?quelle=`), so a row opens without
  JavaScript, find-in-page reaches its wording, and the address can be
  sent (maintainer, in the branch's review the same day: a button and any
  number of open rows in client state until then). A hash that names a
  row, or an anchor inside its detail, still opens it: the page adds the
  parameter. A cell may carry a mark of its own where its words would take
  another: the Bund's „Wer Stellung nehmen kann: alle" rests on practice,
  which Parliament describes, not on a text, and takes the outline of
  „Praxis" (maintainer, the same day).
- **A table's names are smaller than its data** (maintainer, 04.12.2026):
  the head cells of every plain table (`TABLE_HEAD_CELL`) set their names
  at 12 px in the secondary grey (9:1 on white), over a line one step
  darker than the rows' hairlines. At the cells' size the head read as one
  more row. Rejected the same day: the page's grey ground and semibold ink
  for the head. The matrices (`/datenlage`, `/wege`) keep heads of their
  own; a law's comparison (`RechtslageTable`) uses `TABLE_HEAD_CELL`, its
  vertical lines in the rows' hairline by name, since the head cell's
  colour is meant for its bottom line alone.
- **A table's head: names at the top, their info at the bottom**
  (maintainer, 29.11.2026; first on the ministries' tables of `/zahlen`).
  A head cell holds a column's name and may hold an info under it (ticks
  of a scale, the legend of a bar). The cells stretch to the row's height;
  the name starts at the top, the info is pushed to the bottom, so names
  line up with names and infos with infos across the table, however a name
  wraps. Bottom-aligned cells set a wrapping name higher than its
  neighbours. A legend item may wrap; its swatch keeps to its first line.
- **A comparison opens with its list** (02.10.2026 for the Bund, 23.10.2026
  for the Länder): no sentence above it repeats what the legend and the
  group pills count. Only a rare warning that the list may be misread
  stands above, in `ComparisonCaveats`.
- **The comparison's left side is the Regierungsvorlage** for every station
  after it; the Ministerialentwurf is the left side only for the Vorlage
  itself, so each change is attributed to who made it. Both ends stay freely
  selectable. Details: `defaultFromFor` in `shared/utils/lawStations.ts`.
- **A check `/zahlen` counts is recognisable where a draft's page shows
  it** (29.11.2026, maintainer; `CountedCheck`). One rule for every check:
  the row's name is `/zahlen`'s section question; then the fact in
  `/zahlen`'s words (with „Gelesen hat ein KI-Assistent." where it
  applies); then „Die Stelle im Wortlaut" where there are passages; last,
  in the same place every time, a CLOSED „Maßstab" fold holding the
  yardstick (quotation and source, or our own sentence) and the link to
  the section (`YardstickFrame` `compact`). No link line outside the fold,
  no badge, no icon, no hue. `/zahlen` keeps its open frames. Today three,
  each a row of its station's frame: „Wie lang war die
  Begutachtungsfrist?" under „Die Begutachtung" (since 04.12.2026; a subsection under the frame from
  29.11.2026), and two under „Die Regierungsvorlage": „Kam die
  Regierungsvorlage vor dem Ende der Begutachtungsfrist?" (where the
  Vorlage and both dates are known; „Nach / Vor / Bis
  Fristende im Parlament") and „Sagt die Regierungsvorlage, was sie
  übernommen hat?" (`docs/decisions/comparison.md`). Question, yardstick
  and words come from one place (`CHECK_DE`, `VORLAGE_TIMING_DE` in
  `shared/utils/bedingungen.ts`), which `/zahlen` reads too.
- **The Erläuterungen's Allgemeiner Teil stands on the page in the
  ministry's words** (17.09.2026, `ExplanationsSection` under „Was das
  Ministerium begründet"); Parliament's Kurzinformation stays under „Worum
  geht es?".

## Design and accessibility

- **The header is by level, top down: „EU · Bund · Länder · Wege · Daten",
  and „Suche"** (maintainer, 10.12.2026; `AppHeader`, `SITE_LEVELS` and
  `levelOfPath` in `shared/utils/levelPaths.ts`). Until 10.12.2026 it named
  kinds and mixed two axes, „Entwürfe · Anliegen · EU-Recht · Wege · Daten".
  Levels, because every reader in Austria knows the three words, where a
  lay reader had needed three attempts to tell „Entwurf" from „Anliegen";
  because a reader who lands on one draft's page from a search engine now
  sees in the header at which level they are (58 % of 32,789 page views
  from 31.10. to 10.12.2026 were single draft pages, 48 % the Bund's, 10 %
  a Land's); and because each level's list then holds only controls that
  apply to all its rows (`docs/decisions/lists.md`). Top down, EU, Bund,
  Länder: `LEVELS` (`shared/utils/levels.ts`) already kept Bund and Länder
  „top down, the order every grouping keeps", the Anliegen sheet of
  `/datenlage` already ran EU, Bund, Länder, and it is the way a law
  travels, which the monitor follows (the EU act, the federal draft, the
  Land's law). The EU stood last until then because it was modelled as a
  jurisdiction beside countries; with Austria the product (maintainer,
  09.12.2026: no second country, no move to another domain) it is the top
  of one ladder. `SITE_LEVELS` holds the three; `LEVELS` keeps the
  country's two, since `/wege` draws a group per level. A label is current
  on its level's lists and on every single page of that level
  (`levelOfPath`): a Bund draft marks „Bund", a Salzburg draft „Länder", an
  EU act „EU"; „Wege" is current on both routes pages. Measured 10.12.2026
  (headless Chrome, system font, 14 px): the five labels take 171.9 px (EU
  18.4, Bund 33.5, Länder 44.9, Wege 36.8, Daten 38.3) against 251.3 px
  before; each link carries 8 px side padding, so „EU" is not an 18 px wide
  target. Built, the row stands on one line at 320 px: 267.9 px from the
  first link's box to the last one's (251.9 px from text to text) in a
  column of 288 px, 276.6 px beside a scrollbar; at 360 px 283.9 px in
  328 px.
  „Daten" (maintainer, 29.11.2026) leads to `/daten`,
  a page that lists the pages about the data with the question each
  answers, and is current on each of them; „Über" moved to the footer.
  A page, not a menu that opens: the names „Datenlage", „Genauigkeit",
  „Rechtslage" do not explain themselves, and a label that opens a menu is
  a button among links. Since 30.11.2026 each page's title carries its
  subject (`DATEN_TITLE_DE`: „Rechtslage zu Begutachtung und Volksrechten" since
  04.12.2026, „Zugriffe auf
  den Monitor"); links whose sentence names the subject and the addresses
  keep the short word. So `/daten` is one list without group headings
  (maintainer, 30.11.2026): four stood there for a day, most over a single
  page. Each of the pages carries „← Daten" above its title (maintainer,
  30.11.2026; `BackLink`, `DATEN_BACK_DE`), as a single page carries the
  way back to its level's list (next entry but one): a reader who landed
  from a shared link finds its siblings.
  „Alle Daten" would promise a data set. `/daten` itself no longer links
  `/ueber` (30.11.2026); the footer does. A sixth label fit at no phone
  width with the labels by kind (measured at 320 and 360 px, 29.11.2026);
  a new one replaces one.
- **Each level has a page of its own, and its lists stand one step below
  it** (maintainer, 10.12.2026; `app/pages/{eu,bund,laender}/index.vue`,
  the words and rules in `app/utils/levelPages.ts`). The header's „EU",
  „Bund" and „Länder" lead to `/eu`, `/bund` and `/laender`. Each names
  the level's pages, explains each in a sentence and shows the three rows
  that end next, with the link to the whole list in the heading. The link
  to the level's group on `/wege` („So entsteht ein Bundesgesetz: …")
  stands under the intro, as the second line of the page's head: the
  intro says what the level is, the link how a law comes about there. It
  closed the page for a few hours; with the lists of „Was daraus wurde"
  added, the Bund's page is 4,593 px tall on a 390 px phone, and a link
  at its end is not found. It is no copy of the header's „Wege", which
  opens the page's top: this one opens the level's part. H1 is the header's word
  (`SITE_LEVEL_LABEL_DE`), each block an h2, its rows h3; a block
  holding several lists names each by an h3 (`ListHeader` `level`) with
  its rows h4 (`/bund` only, 11.12.2026). The three pages share one
  order (11.12.2026, maintainer's decision): where a reader can take part
  first, each block named by what the reader does, then the follow-up,
  named as the page it leads to; the lists keep their names in the
  header, the site search and `/wege`. `/eu`: „Rückmeldung geben" (the
  Commission's windows that close next; the portal's own word, since
  „Stellung nehmen" names the Austrian procedures here), „Anliegen
  unterstützen" (the Citizens' Initiatives in the list's order), then
  „EU-Recht in Österreich" (the directives whose deadline ends next,
  without the Commission's own, as the list opens); until then that one
  stood first and the others as „Vorhaben" and „Anliegen". `/bund`, three blocks (11.12.2026; four since 19.12.2026,
  maintainer's decision): „Stellung nehmen" with its stations in the
  order a law goes, the block's link „Alle mit „Stellungnahme möglich"“
  to the list's tab „Alle" under that filter, every station at once, and
  under the block's sentence the topics of everything open for a
  Stellungnahme as chips (15.12.2026, `docs/decisions/lists.md`), and
  each station named as the list's tab it opens: „Begutachtung"
  (the open Ministerialentwürfe and RIS Verordnungsentwürfe that end
  next), „Regierungsvorlage" and „Parlament" (the first rows of those
  tabs; one `DoorRow` „Stellung nehmen im Parlament" until then); „Anliegen
  unterstützen" (three open ones in the list's order), named by what a
  reader does, as „Stellung nehmen" is; „Zuletzt Gesetz geworden", its
  own section since 19.12.2026 (maintainer's decision; every new law,
  whichever way it came, `docs/decisions/lists.md`), before „Wo am meisten
  mitgeredet wurde", also a section of its own since that day: what
  changes after every plenary week stands above what spans the whole
  period. Both stood under „Was daraus wurde" on the homepage until
  10.12.2026, and under „Was aus den Entwürfen wurde" from 11.12. to
  19.12.2026, when the newest laws came to hold laws without a draft; a
  heading over the one list left would have been decoration. Where a
  reader can take part comes first. Not „Mitreden" for
  the first block: it would take in the Anliegen, a way of their own
  (`/wege`), and clash with „Wo am meisten mitgeredet wurde"; and not the
  stations as blocks of their own, which named one task twice. The whole
  list, „Alle Entwürfe", stands in the
  page's head, above the link to `/wege`: it spans every block, and at
  the end of „Stellung nehmen" it led to closed drafts the block is not
  about; beside the ranking it would stand next to its „Alle …
  Ministerialentwürfe", nearly the same list.
  `/laender`: in the page's head the whole list, the way to `/wege` and
  the choice „Land", the chips of the Länder's lists
  (`LandChoiceLinks`, none marked), then „Stellung nehmen", the open
  drafts across all nine with no station under it (a Stellungnahme is
  possible in the Begutachtung only there, and one list under a group
  heading would be decoration), and the Länder's „Zuletzt Gesetz
  geworden", not „Was aus den Entwürfen wurde": it lists Landesgesetze
  without a draft too
  (`docs/decisions/lists.md`, „The Länder's own page"). Every preview shows its list's own rows
  under the list's column header: the Bund's and the Länder's `EntryList`,
  the EU's each list's rows (`EuPreviewBox` with `EuUmsetzungRows`,
  `EuFensterRows`, `EuEciRows`, which the lists draw too). Until
  11.12.2026 the EU's were the site search's short rows (`SearchHitList`,
  no column line), so a preview looked unlike the list one click later.
  A preview
  follows the rules the homepage's boxes and doors had (`docs/decisions/lists.md`,
  „A level's tile states the number its page states"): the list's loading line in the rows' place, a failure as a
  gap sentence with the way to ask again, none in words; the number in
  the heading's link only once its source answered, the one the linked
  list states for the same set, by the function it counts with; a Land
  that could not be read named under the choice „Land" or in its box's
  head („Where a list says what it lacks", below), never a number. Every source is asked through `useLateFetch` under
  the page's key, so a cold one holds the render two seconds at most, and
  keeps only its preview in the payload (`transform`). The homepage names
  the three pages in a tile each, with the heading's number of the open
  set (`docs/decisions/lists.md`, „The homepage is search first"). The lists:
  `/bund/entwuerfe`, `/bund/anliegen`, `/eu/vorhaben`, `/eu/anliegen`,
  `/laender/alle` and `/laender/<slug>`; „EU-Recht in Österreich" keeps
  `/eu-recht`. Each of them carries one back link above its title to its
  level's page, by the level's word („← Bund", `levelBackDe`). The Länder
  have no Anliegen page: the monitor reads no Land's petitions, and one
  „Nicht im Monitor" sentence on `/laender/alle` and on each Land's list
  says so and points to the Anliegen table of `/datenlage`
  (`LAENDER_ANLIEGEN_GAP_DE`). Cost, named: every list is one click
  deeper from the header, and the level's page asks up to three sources.
  For some hours of the same day the level's address was its first list,
  and link rows under the list's intro (`LevelDoors`, in the doors'
  grammar with a count each) led to the level's other pages and to
  „EU-Recht in Österreich". They went the same day, for two reasons: the
  Anliegen were too hidden under another list's intro, and the row to
  „EU-Recht in Österreich" stood off on the Bund's and the Länder's lists,
  which are not about the EU. A page per level names each page with what
  it is, which a row could not. Before the rows, for some hours more, the
  EU's and the Bund's pages opened with a switch „Entwürfe | Anliegen"
  above the title (`LevelSwitch`); it went because three rows of
  underlined tabs stood stacked and read as one control, „Entwürfe" was
  the wrong word for the EU's list, the Länder had no switch, and a third
  page that belongs to no one level could not stand in it (both under
  „Rejected alternatives").
- **The homepage's tiles carry an arrow** (maintainer, 11.12.2026;
  `app/pages/index.vue`). A tile per level is a white sheet with a
  hairline, `rounded-2xl`, one link: the level's name, an `h2` in the
  heading serif and link blue, stretched over the tile (`::after`), as
  `DoorRow` stretches its label. At the name's line's right end an arrow
  (`i-lucide-arrow-right`, `aria-hidden`). It revises „No „→" on the row"
  (16.11.2026, `DoorRow`) for the tiles only: in a row of the list grammar
  blue, bold, the hover's underline and the lines around it said that it
  leads somewhere; set as a name over a sheet with a sentence and a chip
  under it, the level names no longer read as clickable. The door on
  `/bund` keeps its row without an arrow. Hover as a bordered sheet: the
  edge darkens (`hover-edge`), the ground takes the ink tint laid on the
  surface (`hover-on-surface`), the name underlines at 2 px; the edge
  darkens on keyboard focus too. No shadow: the site gives one only to
  what floats over the page (`SiteFeedbackButton`), so neither the tiles
  nor the homepage's search field carry one, as the mock had.
- **`/wege` has a heading per level and a box per table** (maintainer,
  11.12.2026, after a mock; `WegeView`). Each level is a section under its
  word as an h2 („EU", „Bund", „Länder", `section-heading`), and each table
  stands in a `ListBox` of its own. Where a level holds two tables, each
  has an h3 above its box in the words of the level's pages
  (`WegMatrix.title` from `LEVEL_SECTION_NAME_DE`: „Vorhaben" and
  „Anliegen" under „EU", „Entwürfe" and „Anliegen" under „Bund" and,
  since the same day, under „Länder" (`LAENDER_ANLIEGEN_SECTION_DE`, a
  name without a list behind it); `wegeTitlesShown`), in a sub-section's
  face (`text-lg font-semibold`, as `PageSubsection`).
  The legend heads each level's first box; the Parliament's video stands
  under the Bund's „Entwürfe" as a block's sentence on the level pages
  (`mt-1 text-sm text-ink-secondary`); „Nicht im Monitor" is a section of
  its own after the levels, with one sentence and its box. The tables
  draw no title bar, and on the rails a subgroup's heading is one level
  below what stands above its box (h4 under a title, h3 under „Länder").
  Until then one white card held all five tables, each opened by a grey
  bar inside it, a level's word being the bar of its first table, with
  the legend once in the card's head and three jump links under the
  lede: the page was 4,575 px tall at 1,280 px and 8,315 px on a 390 px
  phone, and a level began at a bar inside a table. With the headings
  outside the boxes the page is scanned by them, as the level pages are.
  The page has no jump links and no contents list of its own; the levels'
  addresses (`/wege#eu`, `wegeGroupHref`) land on their headings.
  A link to a row opens the page at that row (11.12.2026): `wegHref`
  carries the row's anchor beside `?weg=`
  (`/wege?weg=gesetz#weg-gesetz`), and the anchor stands on the form of
  the row that is shown, the table's row or, in a narrow box, the
  rail's (`WegMatrix`, `railsShown`). Until then only `?weg=` was
  sent, so a reader from a draft's page landed at the page's top with
  the marked row far below, and the one link that had an anchor found a
  hidden table row on a phone. No scrolling code of the page's own: the
  site's anchor handling finds the id (`hash-anchor.client.ts`,
  `router.options.ts`).
  On the rails a station's name and what one can do there are one line
  of text beside the mark, wrapping like any text, the mark on the first
  line, the dot and a link kept together (11.12.2026); as two flex
  items each wrapped in a column of its own, the dot alone on a line.
- **A single page leads back to its level's list** (maintainer,
  10.12.2026; the addresses in `shared/utils/levelPaths.ts`): a Bund draft
  to `/bund/entwuerfe`, a Land's draft or law to that Land's list, an EU
  act to „EU-Recht in Österreich" (`/eu-recht`), a proposal to
  `/eu/vorhaben`, a Commission initiative to `/eu/vorhaben#eu-fenster`, a
  Citizens' Initiative to `/eu/anliegen`, an Anliegen to `/bund/anliegen`;
  the list, not the level's page, since the list is where its siblings
  stand.
  The pages keep their own addresses (`docs/decisions/foundations.md`,
  „Renaming the path word `/entwuerfe`").
- **A page's search title may differ from its name** (08.12.2026). The
  `<title>` and the link preview's title (`usePageSeo`) say in a reader's
  words what the page answers; the H1, the header's labels and every link
  keep the page's name. A name like „Entwürfe des Bundes" or „Wege der Gesetzgebung"
  is the monitor's own word for the page; someone who does not know the
  monitor searches in their own words. So each list of drafts carries its
  level's (`PAGE_SEARCH_TITLE_DE`; a Land's list builds its own in
  `draftListCopy.ts`; the one list of Bund and Länder carried
  „Gesetzesentwürfe von Bund und Ländern" until 10.12.2026), and the routes pages carry
  their question (`WEGE_PAGE.searchTitle`), which names the place: „Wie
  entstehen EU-Recht und Gesetze in Österreich – und wo kann ich mich
  beteiligen?" since the ways are one page (10.12.2026; until then „Wie
  entsteht ein Gesetz in Österreich – …"),
  the country from the configured Member State (maintainer, 08.12.2026),
  because a search is made from anywhere. The name stays one word for one
  page, so a reader who arrives from a search result sees the page under
  the name every link uses. Whether this brings more readers from a search
  is not measured: the site counts the referring host, never the search.
- **A page's name stands once, in `PAGE_NAME_DE`** (09.12.2026,
  `shared/utils/pageNames.ts`). Its H1, the footer's link, the link on
  `/datenlage`, „Umgesetzt auf der Seite …" on `/feedback`, its row on
  `/zugriffe` and the SSR smoke test read it from there; a search title
  that differs stands beside it in `PAGE_SEARCH_TITLE_DE`. Typed in up to
  six places, names had drifted: `/zugriffe` called „Über das Projekt"
  „Über" and „Wege der Gesetzgebung in Österreich" „Wege"; those rows now
  carry the full name (maintainer, 09.12.2026; the row of `/wege` also
  holds the EU's routes of 14. and 15.11.2026, before they had a page of
  their own, and keeps the name anyway), and „Umgesetzt auf der
  Seite …" names `/wege` with its place too. Since 10.12.2026 the page is
  „Wege der Gesetzgebung" without a place: it holds the EU's ways and
  Austria's. The list is plain text in
  `shared/`, and a page's copy module reads its name from it, never the
  other way: the footer reads the list on every page, and an import of
  `wege.ts` or the search there put their code into every page's first
  load. The header's labels are the navigation's own shorter words and
  stay in `AppHeader`. A row of `/zugriffe` that counts many pages (the
  EU's: its overview and every act), a page that is gone or a file keeps
  its own label there, and so do the lists, whose single pages are counted
  in rows beside them (until 10.12.2026 „Liste der Entwürfe" counted the
  one list of Bund and Länder; `docs/decisions/foundations.md`, „An
  address that goes away keeps working").
- **Two hues, one meaning each.** Blue means „you can do something here",
  yellow is the highlighter. Selection is ink: a selected control is the one
  you cannot act on.
- **AAA contrast (7:1), computed, never judged by eye.** The gray hierarchy
  is therefore flat; hierarchy comes from size and weight.
- **The site promises AA and aims for AAA** (maintainer, 24.11.2026).
  `/ueber#a11y` says the two apart: WCAG 2.2 AA is what a reader can hold
  the monitor to, and a miss there is a fault to fix; AAA is the direction,
  named where it is met (contrast) and where it is not (target size). It
  also says what has not been tested: no independent audit and no test with
  people who use assistive technology, until one has happened.
- **Target size is AA by decision:** 44 px for coarse pointers, 36 px for
  fine ones, because 44 px on desktop made controls taller than the rows they
  sit under. `/ueber` names the exception.
- **One hover state for every link: a 2 px underline** (03.10.2026,
  `link-inline`, `link-quiet`, `link-nav`, `link-muted` in `main.css`). Hover never
  removes an underline. What has an edge (a row, a chip, a control) answers
  with the hover ground instead.
- **A chapter head whose section has an id carries a `#` link to it**
  (maintainer, 02.12.2026; `SectionHeading`). At the heading's size and
  serif, muted ink; where the device can hover it shows only on hover of
  the heading and on keyboard focus, on a touch screen always. Visible at
  rest it was too dominant beside every chapter head, at body size an
  afterthought, and a lighter grey would break the 7:1 text contrast. A
  plain link, no copy button. It stands beside the h2, not inside it, so
  the section's name stays the heading's text. The same link
  (`AnchorLink`) stands at every § of a comparison since 19.12.2026, after
  its name (next entry).
- **Every § of a comparison folds, can be marked „Gelesen" and has its
  own address** (maintainer, 19.12.2026; `DiffUnitFold`, `useUnitFolds`,
  `app/utils/readMarks.ts`, `app/utils/unitAnchors.ts`,
  `useUnitAnchors`), in the § comparison, the Textgegenüberstellung and a
  Land's alike, GitHub's review as the model. Two controls, because they
  answer two questions: the header folds the § for this visit only, and
  the box „Gelesen" closes it and is kept in the reader's browser, so a
  long draft can be read over several visits. Closing a § that does not
  concern the reader must not claim it was read; a read § starts closed,
  and opening it keeps the mark. The mark is keyed by the comparison, the
  unit and the text both sides show: where a later version changes the
  words, the § opens again as unread. Ink, never blue: selection is ink.
  A closed § keeps its title and, on a line of its own under it, its
  change pill and its check's pill on the pixel where the open § shows
  them, so toggling moves nothing. The law's header counts „N von M
  gelesen". The body of a closed § stays in the page as
  `hidden="until-found"`, so find-in-page reaches it; a `<details>` was
  rejected because a `<summary>` can hold neither the box nor
  „Zitieren". From a row of 36rem the title is one running text whose
  wrapped lines start under the designation; narrower, the name takes a
  line of its own under it. The `#` after the name links the § as
  `<section anchor>--<law>--<unit>` (the law left out where a comparison
  has one), stable across a search and „weitere anzeigen"; a link loads
  the comparison, opens the law and the § (a read one too) and holds it
  in view. Rejected: remembering the header's fold as well (a skipped §
  would come back looking read), a third labelled button for the link
  (no room on a phone).
- **A link that takes the reader somewhere is medium weight; a link that
  is the content keeps its surroundings' weight** (11.12.2026, `link-nav`
  beside `link-quiet`). Back links, „Alle … →", „Kalender und Feeds abonnieren", the
  homepage's links to /wege and /zahlen, a way on alone in its paragraph
  („Zum Grundsatzgesetz … →", „Derselbe Entwurf im RIS", the error
  page's) and a document opened from a row's own column (PDF, HTML, a
  Stellungnahme's citation) are `link-nav`. The underline at rest belongs
  to a link inside a sentence (`link-inline`, WCAG 1.4.1), not to a way
  on that stands alone. A name or protocol page in a table, a title in a
  list, the document under a gap note and a link inside a heading stay
  `link-quiet`: the weight in the shared class was rejected because it
  would lighten a heading's semibold and thicken every table.
  `pnpm check:rules` (`link-nav-weight`) refuses the weight written
  beside `link-quiet`.
  **The weight is for the page's level, not for a box of apparatus**
  (maintainer, 11.12.2026: the „Maßstab" fold „feels a bit heavy").
  Inside a box that serves another part of the page, a link stays
  regular `link-quiet`, so the box's own content leads: the „Maßstab"
  fold and frame (its source and „Alle Entwürfe: … →"), the link rows
  of the Datenlage panels and the ways on at the foot of an opened row
  on /rechtslage, both one `LinkRow`; `link-nav-apparatus` refuses
  `link-nav` in their files. The same holds for a link that closes a row of regular
  actions: „Weitere Kalender und Feeds →" under a list's subscribe lines
  keeps their weight, while the same component's lone „Kalender und Feeds
  abonnieren" is
  `link-nav`.
  Underlined for now, each for its own reason: a document or citation
  that is a fact's value (Materialien, the source of a quote, a
  Regierungsvorlage named in a station), the step rail's links
  (`SpineRail`, whose header says why) and, still open, the source link
  under a detail page's title („Auf parlament.gv.at ansehen").
- **A link in metadata wears the line's muted ink** (03.10.2026,
  `link-muted`): captions and credit lines under a box, the footer. Blue
  `link-inline` and `link-quiet` stay for content.
- **Every link that leaves the site opens a new window and says so.**
- **The serif names the page's structure, the sans its apparatus**
  (03.10.2026): the page title and the chapter heads (h1, h2) are serif; an
  h3 is sans in `text-lg` (`PageSubsection`), a box's name sans at body size
  in semibold (`card-heading`), a fact's label in a frame medium weight
  (`FactList`).
- **Below a sub-section's h3 a heading is a label** (03.12.2026):
  `text-sm font-semibold text-ink`, in the source's summary
  (`DraftDescription`, open and folded alike, `FoldSection` `size="sm"`) as
  in the reasoning (`ExplanationsSection`), 20 px between sections and 12
  px to the text. Three steps, one each: chapter 2xl/3xl, sub-section lg,
  label sm. The element follows the outline (h4 under an h3), the face
  this rule.
- **A middle dot separates plain facts, and nothing else** (maintainer,
  29.11.2026; first rule 20.11.2026). It stands between short facts of
  plain text in a metadata line, where a comma would run into dates and
  names: a list row's identity line (`EntryItem`), a fact line
  (`FactLine`, `AnliegenFactLine`), the head of an EU or a Land's page, a
  count with its note („12 Treffer · aus Bund und Ländern"), a count beside
  its share in a legend („1.085 · 23,0 %", `StackLegend`), and the site's
  name in a tab's title. **Never between links:** the underline already
  marks where a link ends, so a row of links is set apart by a gap (the
  footer, `SubscribeLinks`, the foot of an opened row on `/rechtslage`)
  and links inside a sentence by commas (the Länder on `/rechtslage`,
  „Text, Erläuterungen" in a comparison's credit).
  **Never in place of grammar:** a label and its explanation take a colon
  („nicht im Monitor: …"), an aside takes parentheses („6 Wochen und mehr
  (Regelfall)"), two clauses a semicolon (`/wege`'s notes), an enumeration
  in a sentence „, … und" („Nichts gefunden in: A, B und C."). A credit
  line under a section is set apart by gaps (`SectionCredits`), as it
  always was. Where a dot stands, **it is bound to the text after it, so
  no line ends on one** (maintainer, 29.11.2026): in a fact line the dot
  opens its fact, in a list row's identity line it stands inside the token
  it precedes, and in running markup it is written „ ·&nbsp;" with the
  next words.
- **A value set against a yardstick is drawn in `/zahlen`'s chart
  grammar** (maintainer, 29.11.2026; `ScaleBar` and its wrappers: a
  draft's single Frist bar, the wait for the Regierungsvorlage, the EU
  timelines). A yardstick an official body or the procedure set (the
  Regelfall, an Umsetzungsfrist) is a solid ink tick with its label in
  ink, as the Regelfall's column; a comparison figure from the data (a
  median, a share within a window) is the dashed rule with its label in
  ink, the median as on `/zahlen` („Median 4 Wochen (28 Tage)"); on a
  draft's Frist bar the labels name the line and not its value, since the
  week axis under them carries it: „Median" as „Regelfall", the weeks
  spoken only (maintainer, 03.12.2026, `DraftFristChart`); the
  value keeps the ink line and dot, or, where it is a length (a draft's
  Frist, `DraftFristChart`), `MeterBar` in `/zahlen`'s two tones split at
  the yardstick: light grey under six weeks, ink from six weeks on, as the
  Frist columns (`regelfallTone`). Not the highlighter: yellow marks what
  is current or stands out among many, and one bar of a fixed length is
  neither (maintainer, 29.11.2026). A dashed rule that crosses a bar is cut
  out of it by a ring of the ground (`--ground`); other labels are
  the muted ink of a column tick, `text-xs`. A span the draft went through
  (the Begutachtung on the EU timelines) is a thicker ink band on the line
  (`ScaleBar` `band`). A label never leaves its track: near either end, or
  where centred it would leave a phone's track, it aligns inward
  (`edgeAlign`). The question and the „Maßstab" fold (`CountedCheck`)
  stand only where `/zahlen` counts the same check.
- **A marked change is also spoken** (23.11.2026, `DiffText`), through CSS
  generated content, never a hidden span, which would land in copied law
  text and the page search.
- **A sheet holds rows or one object with a job of its own, never prose.**
- **The rows behind a figure are the list's rows** (maintainer, 01.12.2026
  for the drafts of `/zahlen`; written down here 06.12.2026, after a fold of
  laws was built a second time as a `dl` of its own). Wherever a page
  lists the drafts, Vorlagen or laws a figure counts, each is an `EntryItem`
  in an `EntryList`, built from the same row view the lists of drafts
  (`DraftListView`) use for that kind, so a law looks there as it looks in the list: a draft
  is a draft, a law is a law. The figure's own value per row stands in the
  count column, its dates in the state; where the rows carry no value, the
  list draws no count column (`EntryList`'s `countColumn` null; maintainer,
  06.12.2026). A `dl` is for facts about one object (a law's frame), never
  for a list of objects. One exemption: under „Nach Ministerium", the
  Vorlagen left out for a draft before the cut or of an earlier period
  stand in a `dl` of number and reason, because what stands of each is why
  it is in no row, not the Vorlage. The Vorlagen of several ministries
  above them are rows (maintainer, 06.12.2026). The branch review is shown
  every added `dl` that is drawn as rows (house rule `object-list-as-dl`,
  a lead and not a failure, since a `dl` of facts looks the same).
- **Every multi-colour categorical palette passes the palette validator;**
  text never carries the data colour.
- **Parts of one whole are one stacked bar; rows compared with each other
  are meters** (maintainer, 29.11.2026; `StackChart`, `MeterBar`).
  Where every item stands in exactly one class and the question asks about
  the whole (on `/zahlen` the laws by way, the Vorlagen by what they say
  they took up), five meters on their own tracks made the reader add them
  up and left small classes as slivers. The rows under the bar are its
  legend: a swatch, the label, count and share; a class's definition opens
  under its row (`TermNote`, the label the tag). A class of 0 gets no
  segment and keeps its row, because a zero can be the finding.
  The classes differ by shape as well as shade, in the station rail's
  grammar: the fullest class in ink, the ones in between in two greys, the
  class where nothing took place or nothing is said hollow, the gap of the
  sources dashed and set apart by a hairline (space alone did not set it
  apart). Fills and outlines keep 3:1 against the page and the grey frame
  (WCAG 1.4.11; ink, `ink-secondary` and `#88877f`, the lightest grey that
  does on the frame, where a draft's Frist bar stands; `#8a8981` until
  04.12.2026, 2.94:1 there),
  computed, and a 2 px gap of the page separates the segments, so a segment
  borders the page, never a neighbouring grey. Ink and `ink-secondary` stand
  2.1:1 apart (Begutachtung and Ausschussbegutachtung in section 1 of
  `/zahlen` and in the Klubs' bars); kept so (maintainer, 06.12.2026): the
  gap and the legend with its counts carry the difference. Rejected the
  same day: one segment for both in the Klubs' bars, and swapping the
  committee's tone with the Budgetverfahren's light grey, which breaks the
  ramp from fullest to emptiest. Rejected: four greys of one
  ramp and a hatch (the greys too close to tell apart), and the rail's
  hairline strokes (too faint for a chart, where the shape must carry).
  A check that could not run is the dotted outline of the „nicht geprüft"
  pill (`/genauigkeit`). A part of a class (the reasons a § is not
  written out whole) is a legend row without a swatch, indented under its
  class, and has no segment of its own.
- **A distribution of a length is a histogram** (30.11.2026, maintainer;
  `HistogramChart`, the Frist on `/zahlen`): columns touch, 2 px of the page
  between them, the axis values stand at the columns' edges, and no class is
  open, so every column is one step wide and a rule (the median) has a place
  on the axis. Over a dozen columns a phone names every other edge, always
  the first and the last (`edgeHiddenOnPhone`), and a count stands over the
  median's rule, on the ground (06.12.2026, the time in Parliament,
  nineteen columns). Rejected: separate columns with „< 5" under each (read as a
  running total, and the rule stood in a gap), the same with „4–5" (no axis
  still), and a column per day (62 counts cannot be printed, and every
  figure is text). The ministries' small columns (`MeterColumns`) touch too,
  with the week under the middle and an open last class: seven columns are
  what a row on a phone holds.
- **On `/zahlen` ink is a side of a yardstick, a plain count is dark
  grey** (07.12.2026, maintainer). The Frist's chart draws the Regelfall in
  ink and the rest in the light grey; a chart that splits by nothing (the
  time in Parliament, how often each way was taken) is the dark grey
  throughout, so no column reads as having met something.
- **A grid of states is a matrix of marks** (maintainer,
  03.12.2026; `DatenlageMatrix`, the overview of `/datenlage`). Where every
  source has one state per step, the page shows them as a table of marks,
  and the words one click away. Sources are the rows, under their levels'
  bars („Bund", „Länder", the words of `/wege`, `shared/utils/levels.ts`),
  and steps the columns, under their phases: sources grow with every level
  and country the monitor adds, steps stay near ten, and `/wege` already
  runs its ways down and its stations across. The first build of the same
  day had them the other way round, the Länder's codes over the columns,
  and a section „Nach Quelle" that repeated every cell per source; turned,
  opening a row is opening a source, and the section is gone. A source
  opens in place to its sentence and its steps (eleven since „Abstimmung",
  05.12.2026), each with its mark and
  words (`?quelle=`). A step opens from its column head to the sources
  grouped by state, each state under its mark, in a panel under the head,
  its head on the selected ground (`?schritt=`). One of the two at a time,
  both in the address, so they work without JavaScript and can be sent.
  The ground stops at the head (04.12.2026): a band down the column, with
  a row's hover on top, cost the grey of a partial mark its 3:1 against
  its ground (WCAG 1.4.11), 2.76:1 on the sheet's white. A row's hover
  tints its whole line, marks included (maintainer, 04.12.2026): the grey
  keeps 3.26:1 under it, 3.61:1 on the white. The same day's first reading
  tinted the name alone, from figures taken on the page's ground, not the
  sheet's. The whole line is the target of a row's one link, name and marks, since the
  line answers to the pointer as a whole. So does a step head (10.12.2026): its link
  fills the head cell, so its hover ground and its target cover what the
  opened head's ground covers; a short head beside the four lines of
  „Textgegenüberstellung" answered over its lower half only. A step goes by one name, its
  column head and its name everywhere on the page. The maintainer read the
  ten names on 03.12.2026 and renamed one: the third step is
  „Textgegenüberstellung" („Änderungen" until then); its head breaks at
  soft hyphens into four lines, and in an opened source the column of step
  names keeps its width (the words start where the swatches do), so the
  name breaks there at the same soft hyphens. What each asks
  stands in a second fold under the legend („Was die Schritte heißen"),
  whose lines are also a phone's way to a step: the narrow strip shows the
  three phases over their clusters of marks and no step links, because ten
  targets of about 30 px would break the target size (the strip names the
  phases only, below). Until then the page held
  the cells as text only, in two views; a reader had to read them to see
  where a step is thin, and the first screen was the legend. A page comment
  of 14.11.2026 said „no table: eleven columns fit no text column", which
  holds for cells of words and not for marks. **A cell answers two
  questions, and its one mark shows both** (maintainer, 04.12.2026, after
  two first readers' tests and six mocked variants; `DatenlageCell`,
  `DatenlageMark.vue`): the FILL is the source (dark: it publishes it,
  grey: a part, white: nothing), the FRAME is the monitor (solid: it reads
  what there is, brackets `( )`: a part, dotted: it does not read it).
  The fill is the source because a reader takes a fill as „data is there",
  and the page asks what is missing from which source: scan for white and
  the sources' gaps show, scan for broken frames and the monitor's do.
  A white mark is dotted (maintainer, 05.12.2026; solid until then): the
  monitor cannot read what is not there, so where the source publishes
  nothing, or nothing for programs, the frame says it reads nothing. Whose
  gap it is stays the fill's to say: white is the source's. Rejected the
  same day: a dotted frame for „für Programme gesperrt" alone, which would
  have drawn „nicht veröffentlicht" as a solid frame around nothing. Kept
  the same day: the hatch for „vom Monitor selbst zugeordnet", rather than
  the white mark with a solid frame the change set free; the one claim of
  the monitor's own should not be the quietest mark on the sheet.
  Brackets for a part because a shape tells apart what two dash patterns
  did not. Where the source publishes nothing and the monitor works it out
  itself, the place is filled with the hatch: `/ueber` promises that what
  the monitor derives says so, and stripes are the usual chart sign for a
  value worked out, not read. A small dot without a frame is „nicht
  erhoben". „Nicht im Monitor" is no mark: a row the monitor leaves out
  entirely leaves the table (Wien's petition to the Gemeinderat, below).
  The frame names only the monitor's own work not done yet: „liest einen
  Teil davon" and „liest es nicht" mean a reader that is missing, and
  the legend says „bisher" (maintainer, 11.12.2026). A cell the monitor
  leaves out by its own rule (a private person's name, a statement's
  text it only links, rows behind „Weitere … lesen" up to the ceiling the
  cell names) reads
  whole, and its words name the rule („Privatpersonen nennt der Monitor
  nie"). A tie the source does not publish (which Vorlage belongs to a
  draft, a proposal's number in the Commission's portal) is the source's
  gap, „teilweise veröffentlicht", never the monitor's frame. A limit of
  the monitor's reader on a complete document stays the monitor's
  (Kärnten's Textgegenüberstellung finer than an Absatz, a text in one
  column with coloured changes): putting it in the fill would blame the
  Land for our parser. Until 11.12.2026 a cell left out by rule read
  „veröffentlicht, der Monitor liest es nicht", and the frame mixed
  missing work with rules nobody will change. A source that shuts
  programs out draws as „nicht veröffentlicht" (white, dotted frame) and is
  named „für Programme gesperrt", because it is published for people. What
  the monitor is not allowed to read is not „veröffentlicht" for it
  (maintainer, 04.12.2026): a `robots.txt` that excludes programs makes a
  new source's cells „für Programme gesperrt" until the publisher has
  answered (Tirol's petition overview: Liste, Unterstützungen, Verlauf,
  Erledigung). A source the monitor already reads keeps its cells while it
  asks (`foundations.md`); with a no they turn too, and where the monitor stops
  reading it without one (Kärnten, 24.12.2026). The same for a 403, a
  CAPTCHA and a `robots.txt` that fails (RFC 9309 reads an unreachable one
  as excluding everything): a cell whose only place turns programs away is
  „für Programme gesperrt", also where nobody could see what people find
  there, and its text says what is known; „nicht veröffentlicht" only where
  the law or the publisher says so. A blocked cell is never „nicht erhoben"
  (maintainer, 04.12.2026). The
  label composes the two answers („teilweise veröffentlicht, der Monitor
  liest es nicht"), an opened step groups its sources by mark, and the
  legend has a line for the fill and a line for the frame, the frame's
  samples drawn around the dark fill. The marks keep the swatches' sizes
  (24 × 12, 20 × 12 in a cell under 20rem) and inks (`--color-ink`, the
  grey `#88877f`, `--color-fill-mid`), drawn as an inline SVG, since CSS borders draw neither
  brackets nor even dots at 12 px; `StackSwatch` and the charts keep
  theirs. Rejected, one line each: eight marks for eight states, the rule
  until 04.12.2026 (readers could not tell whose gap a mark showed, and
  one state could not say both, Burgenland's few Textgegenüberstellungen
  that the monitor does not read); the source first, the monitor only
  where the source publishes all (hides what the monitor reads of a
  part); two halves per cell (twice the shapes, 8 px each on a phone); the
  frame says whose gap (one mark still picks a side); the frame as the
  source and the fill as the monitor (white then means „the monitor does
  not have it", and a Land that publishes everything looks empty).
  The EU is no row: its lawmaking is another procedure and
  gets a matrix of its own („The five stations stay five",
  `docs/decisions/routes.md`), built 04.12.2026 (below). On a narrow sheet the same table is a block per source, its
  marks in a strip under the phases' names, which stick to the window.
  What each mark means is a
  fold under the legend, on the sheet („Was die Angaben heißen", `#angaben`),
  closed, its toggle beside the one of „Was die Schritte heißen", and one of
  the two open at a time, its text under both (maintainer, 04.12.2026; two
  `<details>` stacked until then, an exception to the help rule, below), in three groups (the fill, the frame, what the overview does not
  say), each entry beside its mark: as a section of its own further down,
  a reader met the marks first and their words two sections later. Open, it
  is help text and stands behind the help rule. A counted figure stands at
  its cell, under the step's words in an opened source and under the
  source's entry in an opened step, behind a hairline and under the word
  „Gezählt" (`DatenlageFigureNote`); the list „Gemessen" at the page's
  end is gone. What the text comparison would need of a source closes the
  panel of the step it belongs to, folded under its old heading („Was der
  Textvergleich bräuchte"): it is content, so it has no help rule, and open
  by default it pushed the rows a screen and a half down. At
  „Textgegenüberstellung" the fold holds the Bund's needs only: the Länder's
  entry went on 04.12.2026 (maintainer), since the step's line „Was der
  Monitor dafür bräuchte" became a need and said it twice; „Von den Ländern"
  keeps its need at „Texte". An opened source
  ends in a row of links to its neighbours, each named by where it lands:
  its list of drafts, its block on `/rechtslage`, its section on `/quellen`
  (the section, never a single licence entry, so no Land is given a licence
  by guess). Before them (05.12.2026) stand the source's own pages, as
  links that leave the site, under the names `/quellen` gives them: the
  Bund's two lists, a Land's list and its other systems, the EU's portal and
  EUR-Lex, an Anliegen's register or petition page. Each address has one
  home, `shared/utils/quellenAdressen.ts`, which `/quellen` and `/wege` read
  too. No licence deed and no terms of use stand among them: those are
  `/quellen`'s. An opened step links the chapters of `/genauigkeit` that
  measure it, by the chapters' own headings, as a list
  (`shared/utils/datenlageLinks.ts`). „Weg" and „Kundmachung" linked the
  table of the links the monitor makes itself until 04.12.2026, when that
  table and „Was wieder verschwindet" went: they stood between the first
  and the second sheet and said again what the cells say, and their counts
  stand as figures at their cells since, the Bund's join of RIS and
  Parliament under the Bund's summary, and whether the monitor keeps what
  disappears as one sentence in the opened steps „Archiv" and „Frist",
  before „Was der Monitor dafür bräuchte". The page is three tables in a row. A cell has one text, read after its
  label and a colon, written once for both things that open and for
  the hidden text of a mark (`datenlageCellRest`). It had two until
  03.12.2026, a few words written for a table of the Länder in the lists
  that is gone and a reason written for this page, and printed together
  they repeated each other or the label („liest der Monitor noch nicht:
  nicht gelesen – die Form des Landes liest der Monitor noch nicht"). A
  test over every cell of every source holds the one text: it never
  contains its label's words, is never a bare „ja", „nein" or „–"
  and starts with neither, says no fragment twice, and every cell but
  „veröffentlicht" read whole has one, because a gap says why; a „veröffentlicht"
  cell has a text only where it adds a fact. Rejected on mocks the same
  day: round marks for the source and square ones for the monitor (seven
  marks to learn); a cell of two halves, source and monitor (twice the
  marks); a second grey for the inferred link (alone it reads as ink, so a
  fragile link looks „veröffentlicht"); the dashed outline filled grey (the
  busiest mark of the sheet). The hatch rejected for the stacked bar on
  29.11.2026 stood beside four greys; here it is the one texture among flat
  fills. (These were rejected for the eight marks of 03.12.2026; the two
  channels of 04.12.2026 replaced them, above.)
- **What makes the fill „veröffentlicht" or „teilweise"** (maintainer,
  14.12.2026). A cell answers its step's question, never the „Was der
  Monitor dafür bräuchte" under it, which is a wish: a form other than the
  wished one (one text with the changes marked, the comparison inside the
  draft's PDF, a scan) goes into the cell's words, not its fill. The
  question is asked of every draft the step concerns, Gesetze and
  Verordnungen, running and closed; only the step's own nature narrows
  that (a Textgegenüberstellung concerns an amending draft, a vote a law
  the Landtag passed) and the house rules (a private person is never
  named, so a private person's Stellungnahme is no part of the step),
  never what the monitor happens to read. „Veröffentlicht" is a source
  with no known gap; one proven gap makes it „teilweise", and where a
  figure stands beside the cell it says how far, in its own population.
  The proof runs both ways: a „teilweise" names a draft that lacks it in
  the comment beside the cell, a „veröffentlicht" rests on a count over
  the drafts or, where none can be made, a sample without a
  counterexample, its size in the comment; a „nicht veröffentlicht" names
  the pages that were read. Without either the cell is „nicht erhoben";
  where one part of a step is proven and another nobody surveyed, the cell
  takes the weakest state the evidence supports and its words name the
  open part (CLAUDE.md). Time is the archive step's matter: a draft gone
  at the end of its Frist is „nicht veröffentlicht" there, as the legend
  says, one kept for a stated span „teilweise"; the other steps answer
  for the draft while it stands. What is published where nobody can tie
  it to the draft without guessing is the tie missing, „teilweise" (the
  matrix entry above). Rejected: a threshold (80 or 90 per cent would be
  a yardstick of the monitor's own, against `framing.md`, and a cliff
  between two Länder a few drafts apart), and the wish as yardstick
  (Wien's comparison inside its draft, Oberösterreich's marked text would
  read as gaps of Länder that publish one).
- **An opened step ends in what the monitor would need, never in a goal
  for the Länder** (maintainer, 04.12.2026; `needed` of a step,
  `DATENLAGE_MATRIX_DE.needed`). The line reads „Was der Monitor dafür
  bräuchte:" and names the thing needed („Eine Liste der abgeschlossenen
  Begutachtungen, in der die Entwürfe dauerhaft stehen."), not what a Land
  does. It stood as „Ziel für die Länder" until 04.12.2026, in eight of the
  ten steps of the first table, and two first readers read it as the
  monitor telling the Länder what to do: a demand of the monitor's own,
  which the framing rule excludes (`framing.md`). The page had the idiom
  already, „Was der Textvergleich bräuchte": a need, not a reproach. The
  texts come from the „Ziel" of each gap in
  `docs/research/laender-luecken.md`; three that said what a Land does
  (Archiv, Weg, Kundmachung) were recast into the thing needed, the other
  five stood so already. „Abstimmung" (05.12.2026) brought its own need:
  the memo has no „Ziel" for „Landtagsbeschluss". Since 10.12.2026 (maintainer)
  every step has a need: „EU-Bezug" and „Texte" gained theirs, which the
  memo does not name, and the four that said „im Registereintrag" (the
  memo's word for a Land's list) name where the thing stands, beside the
  draft or the Vorlage, since the Bund's row stands under them too;
  „Abstimmung" reads „im Nationalrat oder Landtag". Rejected the same day,
  after a mock: a page „Was der Monitor von den Quellen bräuchte" that
  collected the needs. With the sources beside each need it said the
  opened steps a second time, without them it held little more than they
  do; a target in the maintainer's own voice belongs outside the site.
- **One sheet per procedure on `/datenlage`, drawn by one component**
  (maintainer, 03.12.2026; built 04.12.2026, `shared/utils/datenlageSheet.ts`,
  `datenlageEu.ts`, `datenlageAnliegen.ts`). The blocks „Gesetzgebung der
  EU" and „Anliegen an das Parlament" listed „Erfasst", „Quelle" and „Nicht
  erfasst" in prose; they are tables in the matrix's grammar now. Rows are
  who publishes, under level bars; columns are the procedure's own steps
  in its own words, under its phases: the EU's lawmaking one row
  („Kommission und EUR-Lex", as the Bund's is „Parlament und RIS") over
  eight steps ending in „Gemeldet", never „Umsetzung" (a notified measure is
  the member state's claim, `eu.md`); the Anliegen fourteen rows with marks under „EU",
  „Bund" and „Länder" over seven steps, „Eingebracht von" and
  „Unterstützungen" the item page's own words. The section's heading is
  „Anliegen", the word every level's pages use for them (the header's
  label until 10.12.2026): „Anliegen an den Bund" is false for
  a table with EU and Länder rows. **Each table is named by what it
  follows** (maintainer, 04.12.2026): „Entwürfe von Bund und Ländern",
  „Entwürfe der EU", „Anliegen". The two drafts' tables are named as a
  pair, since each follows a draft from its start to the law and on
  (Kundmachung, Umsetzung); „Anliegen" names requests from people, a
  procedure of another kind. Rejected: „Quelle für Quelle, Schritt für
  Schritt", the first table's heading until then, which named how the
  table is built; „Gesetzgebung der EU", the second's, since „Gesetzgebung"
  would not set the Anliegen apart (a Volksbegehren is on the way to a law
  too). The anchors stay, and the EU table's caption keeps „Gesetzgebung
  der EU", where it means the process. The European Citizens' Initiative moved
  from the EU's section to the Anliegen. A Land's row of the Anliegen is the
  petition to its Landtag (Wien has none, below), from one reading of the Länder's sources
  (`docs/research/petitionen-laender-und-eu.md`, 15.11.2026); the monitor
  reads no Land's petitions, and the paragraph under the table says so.
  **A bar names what its rows are when they are not what the other bars'
  rows are** (maintainer, 04.12.2026): under „EU" and „Bund" a row is an
  instrument, under „Länder" a Land, so that bar reads „Länder · Petition
  an den Landtag", the addition in normal weight (`DatenlageSheetGroup`
  `of`), and its note says what of the Länder is not surveyed. Until then
  only the paragraph under the table said what a
  Land's row stands for, and a reader found the bar confusing. Wien's law
  regulates no petition to the Landtag, and its one regulated petition
  goes to the Gemeinderat and concerns the administration of the Gemeinde
  (`docs/research/petitionen-laender-und-eu.md`, section 3, 04.12.2026).
  Wien's row read „Wien (Gemeinderat)" under the Landtag's bar the same
  morning, then stood under a second bar „Länder · Petition an den
  Gemeinderat", every cell „nicht im Monitor"; it left the table with the
  marks' two channels the same day, since a row whose every cell says the
  monitor leaves it out is no row of a table of what sources publish. The
  bar's note named the reason for some hours; Wien is a row without marks
  since (next rule). **A row without marks** (maintainer, 04.12.2026,
  `DatenlageSheetAbsentRow`): where a bar promises a row and the thing its
  rows stand for does not exist there, the row carries one sentence in
  place of its marks (Wien, the last row under „Länder · Petition an den
  Landtag") and, where the monitor leaves something out, a gap sentence
  under it with its lead word (Wien: „Nicht im Monitor: die Wiener
  Petition an den Gemeinderat."), so the gap rule holds on this row too.
  It cannot be opened and stands in no opened step and no
  count. Only for that case: a source that exists and is not read keeps
  its marks. Rejected: the sentence in the bar's note (a reader scans the
  names and finds eight Länder, and the note mixed two things); a row that
  opens, with three words on it (two sentences behind a click, and an
  opened row is built from the steps Wien does not have); a row with marks
  (measured against a procedure it does not have, as the second bar
  above). The note is a row of its own under the
  bar, one cell across the table, not part of the bar's `<th
  scope="rowgroup">`: a screen reader repeats a row group's header at every
  cell of the group, and a sentence there would be read at each mark. Bar
  and note read as one band; the note carries the bar's bottom hairline.
  In this table alone the Bund's „Petition" is „Petition an den
  Nationalrat", beside „Petition an den Bundesrat" and the bar of the
  Landtage. Every line of the old blocks stands in a cell, a row's summary or the
  section's one sentence; no text states a licence. The bar „EU" is no level
  of `LEVELS` (`EU_BAR_LABEL_DE`): `/wege` draws a group per level and would
  gain an empty one. One component draws the three sheets from data, and
  every row and step id is unique on the page, so `?quelle=` and
  `?schritt=` open one thing; the new sheets prefix theirs. Over each sheet
  the legend lists only the fills and frames it draws, and „Was die Angaben
  heißen" only what its cells use. „Nicht im Monitor" (`outOfScope`, a
  seventh state with a struck outline) stood there from the morning of
  04.12.2026 until the two channels the same day: a source that turns
  programs away is „für Programme gesperrt" since, a private person the
  monitor never shows „veröffentlicht" read whole with the rule in its
  words (since 11.12.2026; „liest es nicht" until then), and
  Wien's row left (above; a row without marks since). No „entfällt": no cell needs one. On the new sheets a „nicht erhoben" may
  stand without a text where nobody has read anything to say; on the
  drafts' sheet every gap keeps its text. The page is as wide as `/wege`
  and `/zahlen` (`max-w-4xl`), and the table layout starts at a sheet of
  44rem (40rem until then: at 650 px the drafts' heads overran their
  48.6 px columns); the sources' column is 10.75rem, so „Parlament und RIS"
  stands on one line, and carries a line on its right as the tables of
  `/rechtslage` do (`TABLE_NAME_COL`, `TABLE_NAME_LINE`; maintainer,
  04.12.2026): a vertical line marks where a group of columns begins, the
  names are a group of their own, so the first phase is edged like the
  others. Below 44rem the strip that sticks names the phases
  only, each over its group of marks. The step names stood upright over
  their swatches from 03.12.2026, after a first reader could not tell the
  squares apart on a phone, and went on 04.12.2026 (maintainer): upright
  text is not readable. That a phone's closed grid does not name its
  steps is accepted: the opened row names every one, with its mark and
  words, and the phone's way to a step is the fold „Was die Schritte
  heißen" (a column of 27 to 49 px would break the 44 px for touch).
  Every cell's hidden text names its step for a screen reader. The
  Anliegen's phase of one column is
  „Danach" („Nach der Erledigung" until a first reader's test, 04.12.2026:
  over one column on a phone it broke into three lines against the card's
  edge); at 320 px the word reaches 2.4 px past its column on each side,
  into the gap and the strip's padding. Below 44rem the strip and the rows
  of marks have side padding, so no mark or name nears the card's rounded
  border (below 20rem only until a second reader's test, 04.12.2026: at
  390 px „Danach" touched the edge, at 360 px a mark stood 4.5 px from
  it). „Begutachtung" in the phase names breaks at a soft hyphen, so on a
  320 px phone „Die Begutachtung" and „Nach der Begutachtung" stand some
  30 px apart, not 7. A row followed by its address lands with its top
  edge at the sticky head's bottom edge, the head's height measured, in
  every sheet and at every width (a fixed margin left the row above half
  visible on a phone); an opened step followed by its head's address
  lands with its panel there, for the head sticks and a cell of a stuck
  head is measured where it sticks (`data-anchor-target`). An address
  that opens a row or a step without an anchor, as a click on a row
  leaves it, brings the opened row or panel into view on a fresh load,
  as its anchor would, and never on a click or when Back, Forward or a
  reload puts a position back (`data-deep-link`, `hash-anchor.client.ts`;
  a second reader's test, 04.12.2026: a Land sent its row's address
  landed at the page's top).
  A step head has padding on the side where a phase's hairline stands, and
  only there, so it stands clear of the hairline or breaks at its soft
  hyphen. On every head the padding cost the long names a line
  („Textgegenüberstellung" in three at 1280 px).
  **A row may carry a gap sentence for a source the monitor cannot reach at
  the moment** (maintainer, 04.12.2026; `DATENLAGE_ROW_GAPS`, the row's
  `gap`, drawn with `GapNote` in the opened row under its summary and
  before its counts). First case: the Steiermark, whose Landtag's document
  system the monitor has not reached since late November: „Gerade nicht
  abrufbar: …", dated. The cells keep saying what the source publishes and
  what the reader takes from it. The table is no live status (that is
  `/api/laender`, per source), and repainting ten cells for a block that may
  pass would say the Land publishes nothing. The sentence goes when the
  source answers again; if the Landtag declines automated reading, the row
  becomes „für Programme gesperrt".
- **Figures are drawn only with the chart components, and a page passes
  data, never a class** (maintainer, 29.11.2026: „our rules should be
  defined by the components itself"). The shades, the row and column
  types and the column grid stand in `app/utils/chart.ts`; the charts in
  `app/components/chart/` (`StackChart` = `StackBar` + `StackLegend`,
  `HistogramChart`, `MeterBar`, `MeterColumns`, `StackSwatch`, `ChartFigure`);
  the section and its boxes in `app/components/data/`. A chapter of
  figures is a `DataSection`, in one order: heading, what a term means,
  the yardstick (`YardstickFrame`), how to read the figure, the figures
  (each whole named once in its `ChartFigure` caption), the evidence
  folded, the credits. The slots render in that order whatever order a
  page writes them in. A figure with no whole beside it is a tile
  (`StatTiles`); a table stands in `TableFrame`, always white. A new kind of chart is a
  new component here, not markup in a page.
- **What a control changes sits at it or below it, never above.** Stable
  headings, selectors in the section head, the source line as a footnote.
- **Text runs the full width of its column** (maintainer, 17.11.2026). The
  page column (`max-w-2xl` … `max-w-5xl` on the page's root; `max-w-3xl`
  on every detail page, set by `DetailPage`) is the only
  measure; no paragraph, help text, gap sentence, list or method text inside
  it gets a width of its own (`max-w-prose`, `max-w-md`, `…ch`): a narrower
  text leaves a ragged empty band and reads as a layout fault. Boxes that
  are not text (a card on the error page, a control in a toolbar) may be
  capped.
- **Help opens in place, below, as a native `<details>`** (14.11.2026). No
  tooltips, no (i) icons, no popovers, no `title` carrying meaning: the
  reader meets a term at the tag, and a phone has no hover. Three levels: a
  term opens its one to three sentences under its own row (`TermNote`),
  what the word means and never a list of its causes; where the cause
  differs per row, the row brings its own under the definition (`detail`:
  why a § went „nicht geprüft", in the words of its law's line, and where
  the server sent none, „Nicht geprüft: einen Grund dafür hat der Monitor
  nicht festgehalten.", and its law's line says it too („… für weitere
  Stellen …" beside other reasons; maintainer: silent until then, the pill
  counting); 05.12.2026,
  after the definition had grown to 116 words of guesses and pointed at a
  law line that names no row);
  „Methode", the last item of a section's credit line, opens the section's
  method text under the line (`SectionCredits` `#method`); a gap stays a
  sentence at its place. Open help text sits behind a 4 px `baseline` rule
  on the left (`TermNote`); the rule means help and nothing else, so the
  warnings above a comparison (`ComparisonCaveats`) have none. A control is
  never also a disclosure, so filter toggles and the count pills in a
  group's header button define nothing. Definitions live in
  `app/utils/terms.ts`, method texts as components in
  `app/components/method/` — copy out of logic, one place per language.
  One exception: the two folds under a sheet's legend on `/datenlage` are
  scripted buttons side by side, one open at a time, because two
  `<details>` cannot put both toggles above one text (the matrix entry,
  above). Their price: without JavaScript they do not open, and the
  browser's find-in-page does not open a closed one.
- **A method text is the credit line in full sentences, and it is scanned,
  not read** (18.11.2026, `MethodGegenueberstellung` and the others). A
  `<dl>` whose terms are the answers themselves („Der Text ist vom
  Ministerium", „Die Markierung ist von uns"), in the order of the line
  above it, set in the help size with the terms in medium weight (at body
  size and semibold they read as headings of the page). It says
  what a reader needs to read this section: whose text, what is ours, how
  it is checked, what a withheld row means. Why a document exists in law,
  exceptions inside a check and pointers to other sections stay out. Where
  a section stands on several kinds of page, the text varies with the
  document shown and a caveat appears only where it applies: a sentence
  true on one page and false on another is the fault to avoid.
- **The page says „Ministerium", never „Ressort"** (18.11.2026). One word
  per thing: two words for one body make a reader ask whether they differ.
  „Ressort" stays where a source is quoted in its own words and in English
  comments and identifiers.
- **The page says „Anweisung", never „Anordnung"** (maintainer,
  24.11.2026), for what a draft orders („In § 6a wird die Jahreszahl …
  ersetzt"); the compound is „Änderungsanweisung". „Novellierungsanordnung",
  the legal term, stays out of reader copy. The harness's own reason strings
  (`STRICT_UNCHECKED`, the annex gate's reasons) keep their words: the page
  never prints them.
- **A law the Textgegenüberstellung gives no heading is named by the
  draft's kind** (maintainer, 05.12.2026; `UNTITLED_TEXT_DE`):
  „Gesetzestext", „Verordnungstext", and „Rechtstext" for a RIS record
  whose title names no type word. Every such group read „Gesetzestext"
  until then, over a Verordnung too. Rejected: the law's name from the
  annex, which on a one-law annex repeats the page's title at full length.
- **One heading named in running text stands in „…"; two or more headings
  stand as a list** (maintainer, 03.12.2026). A heading keeps its capital,
  so in a sentence it is quoted as a name. Several joined by commas and
  „und" read as one sentence with capitals in its middle: they stand as a
  list, one per line, under a label of their own. First case: the chapters
  of `/genauigkeit` an opened step of `/datenlage` links, each a quiet link
  with the minimum target height, under „Genauigkeit der Textvergleiche"
  (`DatenlageMatrix`).
- **A list shows its frame while loading; the loading line and the gap
  sentence stand where the rows will be** (maintainer, 16.11.2026,
  `ListBoxState`, `listBoxStatusOf`, `EntryList`'s `state`). Everything
  that does not depend on the data renders at once and stays put: heading,
  lede, the list box, its column header (plain labels until rows exist),
  the controls whose content is known without the data, the credit line.
  A tab with a count is data: the tabs stand as labels without counts,
  disabled with the loading line as their reason (`EuFensterList`), or,
  without counts, usable; a search over rows that are not there is
  disabled; a count line waits. No fake rows and no grey bars: decoration
  that carries no information. One piece for every list; a detail page
  gated as a whole has no frame to show and keeps `FetchGate`.
  **One sign for „on its way": the stripe** (maintainer, 02.12.2026,
  `LoadingStripe`). A 2 px segment slides along the top of the rows' place,
  whether no rows stand yet (under it the loading line, in words), rows
  that answer the previous filter are being replaced (faded, `stale`), or
  more rows are being read into a list that stands (the EU feedback list).
  No spinning circle in a list: until then the circle stood beside the
  loading line and the stripe over stale rows, two signs for one thing.
  The stripe alone never carries an empty box, which without words reads
  as an empty list. A late part of a list of drafts (a half, the laws,
  the Vorlagen, the Anträge, the Landtag motions) takes the stripe over
  the rows that stand, unfaded (`EntryList` `busy`): those rows are no
  previous answer, only not all yet. No „… werden noch geladen" in the
  count line or the notes (maintainer, 20.12.2026: until then it stood
  there in words and took no stripe, a sentence for a wait of seconds); a
  screen reader hears it from a hidden line beside the count. The Bund's
  page outside its list keeps its words, and so does the Länder's retry
  after „Erneut versuchen" (`LaenderFailedNote`): the reader pressed it,
  and the line holds the focus.
- **A list's count line is its total and its word; the breakdown opens under it** (18.12.2026, maintainer's decision; `countLineSummary` in `app/utils/draftFilters.ts`, `DraftListView`). Two or more terms stand as „463 Einträge" or „400 Entwürfe" in a `Disclosure` that opens to the full line, at every width (on a phone only, past two terms, since 25.11.2026); one term stands as it is. A line that says a part failed, or a pending list, stands in full: a bare total never passes for the whole list. The search field says no number („Einträge durchsuchen …"): the line right below says it and stays while the reader types. `/suche` states the same total and word per group.
- **A list's notes state, they do not explain** (14.11.2026). Above the
  rows stands only what is true of the list right now and differs from what
  its controls claim, one sentence each: a source that failed, a filter that
  could not apply, a Land the list does not hold in full. What a row's label
  means is explained on that row's page, at the term (`TermNote`); what the
  list leaves out by design goes into one „Methode" at the list's foot
  (`SectionCredits` `#method`, `MethodEntwurfsliste`). No „nicht" is
  weakened, a claim about absence keeps its proof, and two different gaps are
  never one sentence. One exception (12.12.2026, maintainer: five lines
  stood above /bund/anliegen's rows): counts one source did not record
  before a period are one sentence, the periods named apart — „Nicht
  veröffentlicht: Unterstützungen und Stellungnahmen; das Parlament
  verzeichnet Stellungnahmen erst ab der XXII., elektronische
  Unterstützungen erst ab der XXIV. Gesetzgebungsperiode." (`anliegen.md`).
- **A gap sentence opens with one of four lead words that say whose gap it
  is** (15.11.2026, `shared/utils/gaps.ts`, `GapNote`): „Nicht
  veröffentlicht" (the source does not publish it; the word of
  `/datenlage`), „Gerade nicht abrufbar" (no answer just now, no claim
  about fault), „Nicht lesbar" (this document, our reading failed or a check
  refused it), „Nicht im Monitor" (our scope or method, for every case of
  its kind). The lead word is medium in the text's own ink; no colour, no
  symbol. Medium, never semibold (08.12.2026): a gap note often stands
  under a title in medium and darker ink (a fact's, a row's), and a
  semibold lead word outweighed the title it belongs to. A lead word never
  outweighs what it belongs to, and nothing inside its sentence outweighs
  the lead word: a word stressed there („nicht", „ungefiltert") is medium
  in the sentence's own ink, never in the darker ink. Lines that copy the
  style by hand follow it: the previews on `/zahlen`, the feedback reading
  app, and the feedback form's „Nicht gesendet:", which is no gap but is
  built like one. A label puts the object first: „Kundmachung: gerade nicht
  abrufbar"; so does the heading of an error box with a retry button
  („Stellungnahmen: gerade nicht abrufbar", bare where it names nothing).
  One verb for a failed request, never „derzeit", „verfügbar" or „gerade
  nicht lesbar"; gap sentences say „der Monitor", not „wir". A state of the
  procedure („noch keine Regierungsvorlage", „Beschlossen – nicht
  kundgemacht") is no gap and takes none, nor does a sentence that follows
  from a gap already named („Ganze Paragraphen in der vorgeschlagenen
  Fassung zeigt der Monitor deshalb auch nicht …"). A record that lists no
  document proves no absence: a missing Erläuterungen document is „Nicht
  lesbar", never „Nicht veröffentlicht". A kind of document the monitor
  does not read at a source is its scope and no failed reading: „Nicht im
  Monitor: … liest der Monitor nicht aus", and so every sentence about a
  Bund text held as a PDF only that is not read (a Gesetzestext, a draft's
  Erläuterungen, a draft's or an Antrag's Textgegenüberstellung;
  22.11.2026): there what is missing is the monitor's comparison. Where
  the page says only that a document of the Land's stands elsewhere, with
  its link, it is a row of the frame (next entry but one, „What exists
  elsewhere"). A Regierungsvorlage's Textgegenüberstellung and its
  Erläuterungen are read from Parliament's PDF; one that yields nothing is
  „Nicht lesbar", because there a reading failed. A scan without a text
  layer stays „Nicht lesbar": that is one document's property. Kept apart
  on purpose: the verification check's own leads („Nicht geprüft:",
  „Nicht gezeigt:"), the Lesefassung's per-§ reasons, and the list's count
  line, whose clauses already say „gerade nicht abrufbar". Without a lead
  word too, as they count over drafts whose gaps are not the same one's:
  a list's „Nicht vollständig in der Liste: …", and under „Setzt EU-Recht
  um" its „Nicht in der Liste: 26 Entwürfe, bei denen kein gelesenes
  Dokument sagt, ob sie EU-Recht umsetzen." (maintainer, 23.12.2026: a
  scan, a Vorblatt that is silent, a source the monitor may not read, a
  draft of today. Rejected: „Nicht im Monitor", which names one owner for
  all of them, and a sentence per reason, two or three above the rows.)
- **What exists elsewhere is a row of the facts frame, not a gap sentence**
  (maintainer, 08.12.2026). Where the thing is published at a place a link
  reaches and the page only does not show it (a Volksbegehren's Begründung
  in its Beilage, its Unterstützung and Eintragung at the
  Innenministerium; on a Land's draft Steiermark's Frist on the Landtag's
  page, a Textgegenüberstellung in a form the monitor does not read, and
  Niederösterreich's Stellungnahmen at its Landtag, `landDraftFacts.ts`),
  the section's grey frame carries a row named after the thing whose value
  says where it stands, with the link („Begründung: in der Beilage des
  Parlaments ↗"). A lead word there read as a failure, and
  a sentence between the frame and the next sub-section stood lost. A gap
  sentence stays where something is missing: not published, not readable,
  not answered, withheld by the monitor's own rule (a name), or a step the
  monitor does not follow and no single place shows. Every row of this
  kind keeps the rule above it, „Say what cannot be shown": the row says
  where the thing is, so nothing is silent.
- **On a detail page, a gap is a row of its step's frame** (maintainer,
  12.12.2026). The gap sentence stands as the value of the row where the
  missing thing would stand, under a title that names it, never as a
  paragraph between the frame and the next block, where it „just floated
  around". A note that qualifies a fact (a Frist reckoned from a letter)
  stands under that fact's row (`FactList`'s `after-<key>` slot). Where a
  row already exists for the thing, the gap takes it: the Vorlage's link
  in „Die Vorlage", the Landesgesetzblatt's number in „Kundgemacht", the
  Textgegenüberstellung in its row, the Stellungnahmen in „Veröffentlichung";
  where no Frist is named, the Begutachtung's frame keeps what the Land
  gives and ends in „Begutachtungsfrist" holding the gap
  (`landFristGapRows`). Erläuterungen the monitor cannot read are a row
  „Erläuterungen" holding the gap and the document it looked in
  (`ExplanationsGapRow`, the Ministerium's and the Land's alike): „Gesucht
  im Entwurf ↗" where that document is the draft itself, never its whole
  title, which repeated the page's and carried „(Erläuterungen)" right
  under „keine Erläuterungen". Not a row: a sentence that stands in place of a
  whole block that could not load (a comparison, the Erläuterungen, a list
  of Stellungnahmen „Gerade nicht abrufbar"), and a note inside a
  comparison at the paragraph it concerns. On the Bund's drafts: a Vorlage
  whose record could not be read is a row „Verlauf" beside „Stand"; what
  explains the verdict „Bisher keine Regierungsvorlage" (what is open, how
  far the search for a motion reaches, a partial motion route) stands
  under „Stand"; an unread committee report's hearing stays in the row
  „Bericht", where the report it would be read from stands (its entry
  above rejects a row of its own). On the EU pages every
  station's gap is a titled row of its frame (`gapFact`, `framed` in
  `euRail.ts`): „Vorschlag der Kommission", „Verfahren" or „Beschluss",
  „Fundstelle", „Umsetzungsfrist" or „In Kraft", „Vorhaben der
  Kommission" or „Frist für Rückmeldungen"; a Citizens' Initiative's
  missing count and answer documents in „Unterstützungen laut Register"
  and „Dokumente". What qualifies a row stands under it
  (`EuSectionFact.notes`): the partial start of application under „Gilt",
  the register's threshold under the count, where the acts' effects are
  told under „Rechtsakte". Facts of the procedure that were notes became
  rows: „Rückmeldungen" (no way to comment at Parliament and Council),
  „Rechtsakt" (a withdrawn proposal led to none). The steps the register
  records and the monitor does not know stay in the state card's footer.
  Carried to the Länder pages, the Bund's drafts and the EU pages on
  12.12.2026; the Anliegen follow it too (`docs/decisions/anliegen.md`,
  „A gap is a row of its step's frame").
- **A request that failed as a whole is one gap sentence** (06.12.2026,
  `LaenderFailedNote`). The Länder come in one answer that carries each
  Land's state; when that answer does not come at all (the browser's
  budget ran out on a cold cache, an error), no Land's state is known, and
  „Gerade nicht abrufbar: Burgenland." nine times over told the reader nine
  Länder had failed. It says „Gerade nicht abrufbar: die Entwürfe der
  Länder – erneut versuchen." instead, with a button (the list box's
  words for asking again in place): the server goes
  on reading after the browser gives up, so a second try usually finds the
  answer. While it asks again the line says „Die Entwürfe der Länder
  werden noch geladen." and holds the focus. A sentence per Land only
  where the answer named that Land unreadable; none on the Länder's lists,
  which hold no Bund (10.12.2026), where the list box says the failure with
  its own button. No further
  automatic retry: `$fetch` already retries a timeout once, so the reader
  has waited two budgets (6 s each on the Länder's page, 30 s on the lists of
  drafts).
- **Where a list says what it lacks: three places, one meaning each**
  (maintainer, 10.12.2026). In the box's head (`ListBox`'s `header`): what
  the rows that stand do not hold, a half or a Land that failed or (outside
  the lists of drafts, which show it by the stripe) is on its way, a list
  the source cut, a Land the monitor does not follow that
  far; first what failed just now, then what the monitor never holds. In
  the rows' place: why no rows stand, the loading line, the failure with
  the way to ask again, or the gap that forbids „keine offen"
  (`ListBoxState`, the `empty` slot). In a row: what that entry lacks.
  Nothing between a block's sentence and its box, and nothing under the
  box: a note there read as a second intro or as a footnote, and one block
  on `/laender` said what it lacked at three heights. The choice „Land"
  keeps its own line under its chips, which is about the chips' numbers. A
  sentence about something the page does not have at all (the Länder's
  ranking, their count of Stellungnahmen, the Anliegen to a Land, the
  petition to the European Parliament) belongs to no box: it is the
  page's closing line, 32 px
  under the last block in the help size (`mt-8 text-sm
  text-ink-secondary`). Before, the level pages (new that day) said a gap
  above the box while every full list said it in the head, and the Bund's
  open box was drawn empty under its note when no Ministerialentwurf was
  open and the RIS half failed; that case is the box's failed state now
  (`bundOpenBoxState`). Not done: the full lists' head still orders its
  notes by hand.
- **A door lands in the form** (15.11.2026). A button that sends the reader
  to file a Stellungnahme leads as close to the form as the source allows,
  never to a page from which the reader must find it. So every Parliament
  door is two buttons, „Stellungnahme als Privatperson" and „… für eine
  Organisation", each opening its form (`StatementFormDoors`,
  `statementFormUrl`, where the parameters and the item types checked
  stand). A choice instead of an instruction: a sentence telling the reader
  which button to open on Parliament's page was rejected, it hands
  Parliament's layout to the reader. An address that rests on an
  unofficial parameter must fail into a longer way, never a dead link. An
  address that carries a source's internal ids is read from the source, not
  written into code (Vorarlberg's form server, `parseVbgFormUrl`, falling
  back to the page that links it). Checked in a browser on each item type,
  not in CI: a browser test against an outside site fails for reasons that
  are not ours.
- **The monitor asks for a correction where it makes a claim of its own**
  (17.11.2026, `SectionCredits`). „Fehler melden" ends a section's credit
  line exactly when the line names something as the monitor's; a line that
  only credits publishers gets none. It is a muted item of the line, never
  the accent box: blue buttons are the doors into lawmaking. Where
  „Feedback zum Monitor" is on, it opens that form with the page and the
  claim filled in (30.11.2026); on a copy without it, it opens one sentence
  in place with the address, never a bare `mailto:` link. There it is a
  link to `/feedback` that the page's script turns into the opening of the
  dialog (01.12.2026), so without JavaScript it still leads to a page that
  says how to write: as a plain button it did nothing.
- **Every page invites people to work with the project, in the footer**
  (maintainer, 17.11.2026; `AppFooter`, `COOPERATION_DE`). A heading, one
  sentence of asks and the address, no link to a longer text: rows in the
  doors' grammar would be read as doors into lawmaking. It names no price
  and promises nothing. Until 11.12.2026 it was one line with its heading
  in bold before a colon, the grammar of a gap sentence, and it read as
  one.
- **The footer takes the header's surface and hairline** (maintainer,
  11.12.2026; `AppFooter`): the white surface and the hairline, the
  invitation on the left and the links in two columns on the right,
  „Kein amtliches Angebot." under a hairline. The yellow marker rule, the
  one yellow that marks nothing, stands in the header only; the footer
  carried it too until the maintainer took it out the same day. A dark
  footer, as most civic sites have, was mocked and turned down: under a
  light header the colophon became the heaviest block on the page. A
  dark header to match it was turned down too: it outweighs the draft
  below it and borrows the look of a state portal.
  The strip below the footer that the feedback button keeps free
  (`SiteFeedbackButton`) carries the same white, edge to edge (maintainer,
  12.12.2026): on the page's ground it read as a gap under the footer.
  The layout lays one white box under both, so neither component carries
  the other's ground.
- **Mail leaves from the reader's program, not from the server**
  (17.11.2026, `app/utils/contact.ts`): the server sends no mail, and
  whoever wants an answer writes one. „No contact form" stood here until
  30.11.2026; what was built since is no contact form either (next entry).
- **A reader can write to the monitor from every page, and nobody answers
  directly** (30.11.2026, maintainer; `app/components/feedback/`,
  `shared/utils/siteFeedback.ts`). What a form adds over a mail is a note
  without a sender, and that is what it is: one text field, no field for a
  name or an address. Under „Senden" a short note says first, in words, that no
  answer comes and where to write for one, then what happens to the text (`SiteFeedbackNote`,
  01.12.2026, maintainer: only what is necessary, no fold), because a reader
  who expects an answer and gets none was misled; the rest stands on
  `/datenschutz#feedback`. Entries are read once and published only as
  rewrites, with what became of them (`/feedback`,
  `docs/decisions/legal.md`): one list with a row per concern, the
  outcome named as such, the rewrites behind „3 Mal eingegangen" by
  month, the figures in a table (01.12.2026).
  A rewrite no concern gathers yet is not on the page: the section „Neu
  eingegangen" went on 01.12.2026 (maintainer). The form promises the
  outcome once a month, so a rewrite appears with the round that answers
  it, and the rounds check names one that a round passed by.
  It renders only where a copy switched it on
  (`runtimeConfig.public.siteFeedback`): an inbox is a promise to read it.
  The mail address stays beside it, and the footer's line stays.
- **What became of a concern is one of three answers, and a changed
  answer replaces the old one** (01.12.2026, maintainer;
  `shared/utils/siteFeedbackData.ts`, `app/utils/siteFeedbackPage.ts`,
  `SiteFeedbackGroupsItem`). „Umgesetzt", „Vorgemerkt" (`offen`) and
  „Derzeit nicht geplant" (`nicht-geplant`), in that order, as the tabs of
  one list, in words (next entry). „Vorgemerkt" is true by construction:
  the concern is on the list until it has another answer, and it says
  itself that nothing is decided. „Derzeit", because a decision can change
  and the bare form reads as a verdict on the reader who asked. A
  concern's card has fixed places: the head (the title, and at its top
  right, muted, the month the current answer was given in, „Oktober 2026";
  on a phone the month stands above the title), the description, the
  answer, and the fold „3 Mal eingegangen" as the foot (02.12.2026,
  maintainer: the word of the list's heading, so a reader meets one word
  for one thing; until then „genannt", which read as a passing mention).
  No day stands on the card.
  The answer differs by status (02.12.2026, maintainer): under
  „Umgesetzt" a small headline „Was daraus wurde" with the sentence under
  it; under „Derzeit nicht geplant" the headline „Warum nicht" with the
  reason, which stays required, because the page's first sentence promises
  „was nicht, und warum" and a bare refusal is what the page was built to
  avoid, while „Was daraus wurde" over a refusal has nothing to report.
  Under „Vorgemerkt" no headline and, as a rule, no sentence: nothing has
  become of the concern yet, so „Was daraus wurde" had nothing true to
  say. The card is head, description and fold. One plain sentence may
  stand under the description where the site already offers something
  that serves the need (the feed for someone who asks to be notified); it
  says what exists, never an open question and never a promise.
  „Umgesetzt" is a record, written once and
  never re-checked, so its sentence is followed, in the same paragraph, by
  „Umgesetzt auf der Seite „Entwürfe des Bundes“.", the page's name the link.
  Since 22.12.2026 (maintainer) „Umgesetzt" is never written on a concern:
  a concern is „Umgesetzt" exactly when a change of „Was sich geändert
  hat" names it, and the card's sentence, page and month are that
  change's (next entry but one). When an
  answer changes, the new one replaces it and `since` becomes its day;
  neither the page nor the data keeps the old one (the repository's
  history does). Behind the fold the
  rewrites stand by the month they were written in, newest month first;
  the page each was written on and the section it came from („Fehler
  melden") are kept in the data (`page`, `claim`) and not shown.
  An answer may
  travel with the fix: the branch that does what a concern asked names it
  in its change when it ships, on any day; „Vorgemerkt" and „Derzeit
  nicht geplant" are set in a monthly round
  (`.claude/skills/feedback-round`). Above the list one line names the
  month of the last round and nothing else: „Letzte Auswertung: Oktober
  2026". The table „Gelesen je Monat" names months, not days, and heads
  its second column „Nicht übernommen": „Ohne Anliegen", which stood there
  until 01.12.2026, read as „not yet ordered into one" on a page where an
  „Anliegen" is a card.
- **The concerns are one list in the box's grammar** (01.12.2026,
  maintainer; `SiteFeedbackGroups`): a tab per answer with its count, a
  select for the month, `ListMore` by ten, tab and month in the address
  (`?stand=`, `?monat=`). The month is the card's, the one its answer was
  given in, and the tabs count within it. No tab „Alle": a card does not
  carry its answer. The page opens on the first answer that has a concern.
  On a phone the tabs wrap instead of folding into a select, so standstill
  stays as visible as change.
- **„Was sich geändert hat": what a reader would notice, one entry per
  shipped branch at most** (22.12.2026, maintainer;
  `shared/data/site-changes.json`, `SiteChanges`, skill `ship`). On
  `/feedback`, right under the form, so whoever writes sees next what
  becomes of what is written; the concerns follow. The rule for an entry
  is a reader's: would a citizen, an NGO, or someone in a Ministerium or a
  Landtag notice it in the UI and want to know it, does it make following
  a law easier? Better text comparisons, better data and so a fuller
  account of a law, a new list, filter or page, a reworked view: yes. A
  bug fix, a refactor under the surface, tooling, tests, docs, a change to
  wording nobody would miss, the list of changes itself: no. One exception: a branch that does what a
  concern asked gets its entry even when it is a fix, for otherwise the
  concern could never become „Umgesetzt" and the reader who wrote would
  never see the answer. The entry is not written by hand: the session
  that ships the branch writes it from the branch's diff and commits, and
  is written before the branch's review, so the review reads it; it goes
  public only with the deploy, and `ship` lists every entry that would go
  live before it deploys, so the maintainer has read each one. It is one or two
  sentences in the past tense, „Geändert auf der Seite „…“." with the
  page, the month only, and „Aus dem Feedback" with the titles of the
  concerns it answered. It names a concern only when it did what the
  concern asked; a step part of the way names none. „Änderung", never
  „Verbesserung": a removal or a source that went away is a change too,
  and the better word would be the monitor's verdict on its own work. Two
  tabs, „Alle" and „Aus dem Feedback": a row says where it came from, so
  „Alle" mixes nothing. What is still open stays where it was, under
  „Vorgemerkt" in the concerns: in a list of changes it would read as a
  promise.
- **It is called „Feedback zum Monitor", never „Rückmeldung"**
  (30.11.2026). On the EU pages „Rückmeldung" is what a reader gives the
  Commission; a button with that word beside that list would read as a
  door into lawmaking. The field's label still asks by name („unklar,
  falsch oder fehlt"), for the reason „Feedback" was kept
  out of the footer's invitation: alone it addresses nobody. The form
  keeps that name; the page `/feedback`, which since 22.12.2026 also lists
  the changes, is „Feedback und Änderungen", in the footer too.
- **One fixed button, neutral, with words** (30.11.2026, maintainer;
  `SiteFeedbackButton`). The only element of the site that stays in view.
  Surface, ink and a hairline, never blue: it is a note to the monitor,
  not a door. A label, and since 01.12.2026 a muted
  speech bubble before it (maintainer), because it floats outside any
  context; „Senden" has none, as „Suchen". It is a link to `/feedback`, so it
  works without JavaScript. It never hides the keyboard focus or a page's
  last line (WCAG 2.2, 2.4.11), and at low viewport heights (a phone in
  landscape, 400 % zoom) it stands at the end of the page instead of over
  it. Not on a failure page, which depends on nothing but itself.
- **The form opens in the browser's own `<dialog>`** (30.11.2026,
  `SiteFeedbackDialog`). The one modal of the site: „help opens in place"
  cannot hold for a button that has no place on the page. `showModal()`
  keeps the focus inside, closes on Esc and returns the focus, without a
  script of ours. It has a sheet's bands (`ListBox`): head, form,
  foot; `/feedback` shows form and foot in a white card
  (`SiteFeedbackPanel`, both). The focus lands on the heading, not on the field: on a phone a
  focused field brings the keyboard over „Senden" and the foot. The typed text stays in memory while the page is open,
  so a reader can close the dialog, look and come back; it is never
  written to the browser's storage (`/datenschutz`: only the reader's
  own „Gelesen" marks are kept there).
- **A workshop is announced in one line under the header, and the line
  runs by itself** (23.12.2026; `shared/utils/workshop.ts`,
  `WorkshopBanner`, `/workshop`). It asks to save the date, on the day
  itself to come, and is gone afterwards: the days stand in one record, so
  nobody has to deploy on the evening.
  - It cannot be closed: remembering that would store something in the
    reader's browser. So it stays quiet: the page's surface, one line, blue
    only on its link, and not shown on `/workshop` itself. It says „zum
    Monitor" (maintainer, 23.12.2026): it also stands on a draft's page,
    where „Feedback" alone would read as feedback on that draft.
  - Nobody registers (maintainer, 23.12.2026): how many come is no figure
    the evening depends on, and a mail or a form would be a step for them
    and personal data for us.
  - The room is a button on `/workshop`, in the door card (the page's one
    thing to do) beside the calendar's, and never a redirect: a redirect
    would connect a reader's device to the video service because they
    opened a page of this site, against `/datenschutz`. It shows weeks
    ahead, so the room is a reserved one whose moderation hangs on a link
    of its own; in an ordinary Jitsi room the first to enter moderates.
    It is the one blue door that does not lead into lawmaking: `/workshop`
    is a page of its own and carries no draft, so it cannot be taken for
    one. The „Feedback" button stays neutral, because it stands beside
    drafts.
  - The provider of the room, and that nobody records, stand on
    `/datenschutz#workshops` (maintainer, 23.12.2026).
  - `/workshop` stays for the next workshop and says when none is planned.
    An announcement is no change of the monitor, so it gets no entry under
    „Was sich geändert hat".
- **The contact address is configuration**
  (`runtimeConfig.public.contactEmail`, `useContact`), as the site's
  address is: no page writes it out.
- **A pause line stands on the plain 404 and says nothing about a draft**
  (maintainer, 23.11.2026; `app/utils/pauseLines.ts`, `app/error.vue`). It
  is the one exception to „no decoration that carries no information", and
  it is kept to one place so that it stays one: not on a 410, a refusal or
  a failure, which carry information about an item, and never elsewhere on
  the site. How a line is written, and what was rejected: `pauseLines.ts`.
- **A missing page keeps the site around it; a failure stands alone**
  (maintainer, 23.11.2026; `app/error.vue`). A 404, a 410 and a refusal
  render in the site's layout, so a reader who followed an old link has
  ways on; a failure keeps the card and depends on nothing but itself:
  there the layout may be what failed.

## Rejected alternatives

- **A filter that isolates one change type.** Readers want to suppress types;
  the legend hides them (§12.17).
- **A hue per station** (03.10.2026). The party colours already take the
  free hues; violet sits too close to link blue, green means „inserted" in
  a diff, and amber and sepia carry meanings of their own. Stations differ
  by shape and ink weight. Ministries and the vote line get no hue either:
  both are led or named by parties.
- **Yellow as the action colour, or another action hue** (03.10.2026). A
  highlighter points, it does not invite, and links without their blue lost
  the one convention every reader brings. Green collides with the diff's
  inserted green, violet with link blue.
- **„Bund" first in the header, by use** (maintainer, 10.12.2026). The
  Bund's pages draw 48 % of page views, the EU's about 8 %; but in a row
  of five short words the first place costs little, and one order
  everywhere is worth more.
- **Länder · Bund · EU, nearest first** (maintainer, 10.12.2026). The
  tables of `/rechtslage` and `/datenlage` lead with the Bund as the
  fullest row and would have to flip, and the row would lead with the
  level the monitor covers least completely.
- **Keeping the kinds in the header and switching the level inside
  „Entwürfe"** (maintainer, 10.12.2026). The header stays mixed, and the
  Länder stay one click deeper.
- **„Anliegen" as a sixth label beside the levels** (maintainer,
  10.12.2026). Two axes again; Anliegen exist at every level, and the
  European Citizens' Initiative would stand under what is otherwise the
  Bund's list.
- **A dropdown under each level's label for „Entwürfe" and „Anliegen"**
  (maintainer, 10.12.2026, considered twice that day). A label that opens
  a menu is a button among links, the reason „Daten" became a page on
  29.11.2026; it needs JavaScript and an overlay on a phone, and saves no
  tap. Considered again when the link rows hid the Anliegen: on a phone
  the menu is collapsed, so nothing of it is seen until it is opened, and
  a menu entry has no room to say what a page is, which the level's page
  does in a sentence and three rows.
- **Link rows under a level's first list to its other pages** (maintainer,
  10.12.2026, in place for some hours; `LevelDoors`). The Anliegen stood
  hidden under another list's intro, and the row to „EU-Recht in
  Österreich" stood off on the Bund's and the Länder's lists; the levels'
  own pages replaced them (above, „Each level has a page of its own …").
- **A switch „Entwürfe | Anliegen" that swaps the table in place**
  (maintainer, 10.12.2026). The two lists have different columns, filters
  and feeds; each half needs its own address, title and server-rendered
  list.
- **A switch „Entwürfe | Anliegen" between two pages, above the title**
  (maintainer, 10.12.2026, in place for some hours). Three rows of
  underlined tabs stacked on a page, the wrong word for the EU's list, no
  place for a third page and none for a number; link rows replaced it,
  and the levels' own pages them (above, „Each level has a page of its
  own …").
- **A 16 px heading inside the source's summary** (until 03.12.2026). It
  stood 2 px under the sub-section's 18 px h3, and the two bold lines read
  as stacked without a step.
- **The source's summary before the frame in „Der Entwurf"** (03.12.2026,
  for some hours of the same day). It does not jump when the frame fills,
  but it made „Der Entwurf" the one station section that did not open with
  its facts.
- **The stations as a horizontal stepper** (15.09.2026). The German station
  names hyphenate in the prose column („Regierungsvorla-ge").
- **„Geltendes Recht" as a station, Ausschuss and Plenum as two.** The law in
  force is no step of the procedure (it is a fact of the Entwurf, „ändert 2
  Gesetze"); readers ask what Parliament did, not which body did it. On
  the rail, that is; inside „Im Parlament" each body's step is a
  sub-section since 08.12.2026, and the rail's row lists the steps in its
  lines (next entry; „The Parlament row lists the steps").
- **Ausschuss, Nationalrat and Bundesrat as stations of the rail**
  (maintainer, 08.12.2026). Not every bill passes all three: the Bundesrat
  has no say on the budget, a Fristsetzung can skip the committee, an
  Initiativantrag enters directly, so separate stations would draw
  „skipped" states that are false. The Länder have no second chamber, and
  `/wege` keeps five columns („The five stations stay five",
  `docs/decisions/routes.md`). One station with a line per step replaced
  it („The Parlament row lists the steps").
- **„Im Parlament" as one frame of rows, and one comparison of both steps
  behind a switch** (01.10. to 08.12.2026; maintainer). With the debates
  and the articles under its rows the frame grew too long to consult, and
  the switch hid the second step's table behind a control, apart from the
  step it compares. A sub-section per step replaced both („„Im Parlament"
  has a sub-section per step").
- **Nuxt UI's modal for the feedback form** (30.11.2026). A scripted focus
  trap where the browser has one.
- **A corner panel that leaves the page readable, as a chat widget does**
  (30.11.2026). Its focus handling would be hand-made, and on a phone it
  covers the page anyway. The text survives closing instead.
- **A reply address in the feedback form** (30.11.2026). It contradicts
  „nobody answers directly", and it would be the one identifying field in
  the store. The mail address serves whoever wants an answer.
- **„Geplant" as a fourth answer on `/feedback`** (stood 30.11. to
  01.12.2026). It was the only status that is a promise and the only one
  without proof; when plans change, the page would have said something
  untrue, and nothing re-checks it.
- **„Fließt in die Weiterentwicklung ein" as the name of the open state**
  (01.12.2026). It is the standard non-answer an office gives to a
  Stellungnahme, nobody can check it, and it would stand over concerns
  that later end up under „Derzeit nicht geplant". „Noch nicht
  entschieden", which stood until then, read like a waiting room.
- **„Umgesetzt am" on a done concern** (01.12.2026). `since` is the day
  the answer was set, which can be later than the day of the change. Since
  the same day the card names no day at all (next entries).
- **Earlier answers under the current one („Davor:")** (stood on
  01.12.2026). In the usual case it said only that an „Umgesetzt" was
  „Vorgemerkt" before, which every one was. The repository's history keeps
  what an answer said before.
- **A sentence under „Vorgemerkt" („Gelesen und notiert für die
  Weiterentwicklung. Entschieden ist noch nichts.")** (stood on 01.12.2026;
  maintainer). It repeated what each answer there says, and made the
  list's head change height from tab to tab.
- **„Offen ist, ob …" as the required sentence under „Vorgemerkt"**
  (stood 01.12. to 02.12.2026; maintainer). It made the round invent open
  questions nobody had decided, and put them on a public list.
- **A line under the tab „Vorgemerkt" („Gelesen und notiert. Entschieden
  ist dazu noch nichts.")** (proposed 02.12.2026; maintainer). It only
  repeats what „Vorgemerkt" says next to the other two tabs.
- **„3 Mal eingebracht" and „3 Mal angesprochen" as the fold's label**
  (proposed 02.12.2026; maintainer). On this site „eingebracht" is the
  formal step in Parliament (a Regierungsvorlage, an Antrag, a petition's
  first station); an entry in the form would borrow the word of a legal
  act, and it nudges a reader towards taking the form for a way to file
  something with the state. „Angesprochen" has no such meaning, but it is
  a second word for what the heading already calls „eingegangen".
- **The day of an answer on the card („Stand vom 31.10.2026")**
  (01.12.2026). The rounds are monthly, and the month is all a reader
  needs.
- **The answer's part of a card indented behind a rule, and the answers as
  a dated two-column list** (mocks, 01.12.2026). Both rearranged the lines
  instead of giving the card fixed places.
- **The date between the answer and the fold** (mock, 01.12.2026). Like
  the two above, it rearranged a line instead of giving it a fixed place;
  the month belongs to the head.
- **A sheet per answer under its own heading, with „Umgesetzt" records
  older than a year behind a fold** (stood 30.11. to 01.12.2026). Three
  lists grew side by side without end, and only one of them had a fold;
  the pager keeps all three short alike.
- **Grouping the page by month only** (mock, 01.12.2026). A concern noted
  months ago would sink under old months, and the three answers would mix.
- **Naming an owed round above the list** („Die Auswertung für November
  2026 steht noch aus. Die letzte gilt für Oktober 2026.", stood 30.11. to
  01.12.2026, with the next round announced beside it; maintainer). The
  month of the last round alone lets a reader see how current the list
  is, and it promises nothing.
- **A monthly note only, without an answer per concern** (01.12.2026). The
  cheapest form, but silent on what was not done: a concern nobody acted
  on would simply never be mentioned again.
