---
paths:
  - "app/pages/wege.vue"
  - "app/components/wege/**"
  - "app/utils/{wege,wegeMarks,notFollowed}.ts"
---

# Routes to a norm

Which routes to a norm exist, how `/wege` draws them, and which ones the
monitor follows. What an entry holds, and the other areas:
`docs/decisions.md`.

## Routes to a norm, and what the monitor follows

Settled on 14.11.2026; the facts are in
`docs/research/wege-zu-einer-rechtsnorm.md`, whose last section
(„Einschätzung") gives the order to build in. A session that builds a route
not yet followed, or the EU cycle, starts there.

- **A route is followed only when three things hold:** an official,
  machine-readable source whose reuse is checked and stated on `/quellen`;
  enough cases to matter; and no upkeep that somebody has to carry by hand.
- **What is followed.** Committee motions, motions of the Bundesrat, every
  Initiativantrag on a law, the Bundesrat's objection as an event, treaties
  up to BGBl. III (14.11.2026); Petitionen, Bürgerinitiativen and
  Volksbegehren in the Nationalrat as an object of their own (15.11.2026).
  Not followed: the regulators' Verordnungen (no machine-readable source of
  their consultations; `docs/research/wege-ausserhalb-der-stationen.md`) and
  Verordnungen without a Begutachtung, which wait until a missing draft can
  be proven: the promulgation match's misses are not an error rate (of 15
  old misses read, 7 were promulgated and missed, 5 never were).
  Nor the Länder's Volksbegehren, initiatives and Volksbefragungen
  (`docs/research/volksrechte-laender.md`, 04.12.2026, maintainer's
  decision): no Landtag register read lists them as a kind of its own,
  most Länder announce them in their Amtsblatt (each Land's official
  gazette, whatever its name) or on an Amtstafel, and the Landesgesetzblatt
  in the RIS holds five Volksbefragungen and no Landesvolksbegehren (its
  earliest hits run from 2014 to 2018 by Land, so no „since" year is
  claimed; corrected in the branch's review, 04.12.2026, as was an „only"
  the Volksrechte table contradicts). `/wege` and `/datenlage`
  say so at their rows; what the Länder's law provides belongs on
  `/rechtslage`, not in a list of events.
- **The five stations stay five.** They are the rail of one national norm. A
  motion has no third station: „Regierungsvorlage" is drawn pale with its
  reason („keine · Antrag eines Ausschusses", `noRvReasonDe`), and the
  motion enters at „Parlament", its kind and Einlangen the station's first
  fact — on its page, in the list and on `/wege` alike (16.11.2026,
  maintainer's decision). The page of a draft a motion carries whole
  (`carriesDraft`) follows the motion from there as the motion's page
  does: its rail's Parlament and Bundesgesetzblatt rows and its sections
  „Im Parlament" and „Im Bundesgesetzblatt" read the motion's record
  (`MotionRecord`, `itemStationOptions`, 22.12.2026); a partial match
  stays a link to the motion's page. The Bundesrat's objection and a Volksabstimmung
  are events inside a station.
- **One law's path, one page** (22.12.2026, maintainer's decision). A
  Regierungsvorlage whose record names its draft 301s to the draft's page;
  so does an Initiativantrag that is one draft (`soleCarriedDraft`): it
  carries exactly that draft whole, the draft is at least half of it
  (`MOTION_IS_DRAFT_SHARE`), no other draft stands in it even in part, and
  the draft's page follows it (`wholeCarryingPath`). 36 of the 39 Anträge
  that carry a draft whole, measured over the table of 05.12.2026 and
  pinned in `tests/motionPath.test.ts`. The draft's page takes over what
  only the Antrag's page showed: the Klubs that moved it and Parliament's
  link in the row „Antrag", „Dokumente zum Antrag" and „Stellungnahmen zum
  Antrag" under „Im Parlament", with the id `stellungnahmen`, so an old
  anchor lands there. The laws the Antrag changes beyond the draft are not
  said a second time: the comparison under „Die Regierungsvorlage" names
  them (`mergedLawsNote`; a row of its own beside it was dropped in the
  review, maintainer's decision). The Antrag's „Nicht lesbar … keine Textgegenüberstellung"
  goes: the draft's comparison runs through the Antrag. The pair is ours,
  by wording, so the 301 of a pair in the committed table is kept by
  browsers one day (`MOTION_REDIRECT_MAX_AGE_S`), and a pair only the live
  match found is a 302 until the table holds it. A bundle (970/A XXVI,
  2586/A XXVII), a motion mostly of other laws (983/A XXVI: 0,39) and a
  committee's motion keep their page; its rail links each draft it carries
  whole to that draft's Begutachtung (the exception in
  `docs/decisions/ui.md`, „Five stations"). Links to a motion found another way
  (a Miterledigung, an Einspruch's law, a committee motion's parent) go
  through `motionItemPagePath`, so none points at an address that only
  redirects. Whatever does not fit is a different object
  and gets a rail of its own on a page of its own — an EU act under
  `/eu-recht/…`, a Petition, Bürgerinitiative or Volksbegehren under
  `/anliegen/…` (`docs/decisions/anliegen.md`). No sixth station.
- **One page of ways, in the header's order** (10.12.2026, maintainer's
  decision). `/wege`, „Wege der Gesetzgebung", holds three groups in the
  order of `SITE_LEVELS`, each under the header's word: „EU" (the matrix
  of an EU act, then the European Citizens' Initiative), „Bund" (its
  matrix, then „Anliegen an den Bund", the Bund's as its address
  `/bund/anliegen` says) and „Länder" (its matrix, then its „Anliegen",
  see below). Since 11.12.2026 each level is a
  section under its word as a heading, each table in a box of its own,
  named above it by its level page's name where the level holds two
  (`WegMatrix.title`; `docs/decisions/ui.md`, „`/wege` has a heading per
  level and a box per table"); until then one card held every table and
  the level's word was the bar of the group's first matrix. The section's
  id (`eu`, `bund`, `laender`) is the address other pages link to
  (`wegeGroupHref`); the page itself has no jump links since the headings
  carry it. Each procedure keeps a table of its own with its own
  stations: the levels cannot share columns. One legend names every mark
  the page draws, in the head of each level's first box, and one list
  „Nicht im Monitor", a section after the levels, holds the instruments
  of all three, the EU's first. The H1 names no place, as the page holds
  the EU and the country; the search title does
  (`EU_MEMBER_STATE_NAME_DE`). One lede holds for all three levels: a text
  walks until it applies or is transposed, an Anliegen until it is dealt
  with — the EU's lede of 16.11.2026 said the first half. The
  Parliament's video is the Bund's table's (`WegMatrix.explainer`) and
  stands under its title; it stood in the page's head while the bars had
  no place for a sentence. Why one
  page: the reason for two was a second country, and none is planned; the
  header runs EU, Bund, Länder, and the page now reads as the header does;
  and the crossing from a directive to the draft that carries it out is a
  link down the same page instead of a link to another one. The data
  stays tagged: every matrix and instrument carries its jurisdiction
  (`WegeJurisdiction`) and every matrix its level, and the page composes
  the jurisdictions in level order (`WEGE_LEVEL_JURISDICTION`,
  `WEGE_PAGE`). `/eu-recht/wege` answers 301 to `/wege` for good; Nitro
  carries `?weg=` along, and every row is on the page. The EU's own pages
  lead to the EU's group (`EU_WEGE_LINK`, `/wege#eu`) or to their row.
  Rejected, after it stood from 16.11.2026 to 10.12.2026: **one page per
  jurisdiction**, the country's at `/wege` and the EU's at
  `/eu-recht/wege`, so that a second country would get a page of its own
  instead of sharing one with Austria. It split the header's one „Wege"
  into two addresses and made the crossing from a directive to its
  Umsetzung a jump to another page.

- **The Länder have Anliegen too** (maintainer, 11.12.2026, after a mock;
  `LAENDER_ANLIEGEN_MATRIX`). Under „Länder" a second table names the ways
  people take to a Landtag themselves: the petition to the Landtag (eight
  Länder; Wien's goes to the Gemeinderat) and the Volksbegehren, which in
  Oberösterreich is the Bürgerinitiative (Art. 30 Abs. 1, Art. 59 Oö.
  L-VG). Its columns are the Bund's Anliegen columns without „Erste
  Lesung": Eingebracht · Ausschuss · Landtag. No rail stands behind them,
  since the monitor follows neither; every cell is the law's, read in RIS
  on 11.12.2026 and cited at its row. The Volksbegehren also stays a row
  of the Länder's way to a law, as the Bund's does, linked from its
  Anliegen row. The same reading moved two cells of that table: the
  Volksbegehren's Begutachtung is outlined blue (a committee may open one
  in Kärnten, K-LTGO § 18a, and Oberösterreich, Art. 58 Abs. 2), and the
  row „Initiative von Gemeinden oder Bürgerinnen und Bürgern" went into the
  Volksbegehren's (maintainer, same day): Oberösterreich's Bürgerinitiative
  is its Volksbegehren, and the Gemeinden's routes are the same
  Volksbegehren in four Länder and treated as one in the Steiermark, so the
  row only repeated the Volksbegehren's with one cell less; its note says
  „auch von Gemeinden, in fünf Ländern". Volksabstimmung
  stays in the way to a law, as at the Bund: it is a vote on a law the
  Landtag passed. Rejected: one table with „Anliegen" as a block, since a
  petition passes none of a draft's stations and the committee, where one
  can take part, would have no column.
- **The seam is a link, where a law crosses** (16.11.2026; on one page
  since 10.12.2026), never a generic „see also". The directive's note
  „Umsetzung durch Bund oder Land" is itself the link, to the Bund's group
  further down the page (`/wege#bund`), the first the directive enters,
  the Länder's following; beside it „Entwürfe des Bundes, die EU-Recht
  umsetzen". The header „Umsetzung oder Geltung" carries none, as
  „Geltung" does not cross. A directive exists before the draft that
  carries it out, so the page reads EU, Bund, Länder; a reader goes back
  up past the levels' headings (until 11.12.2026 by the jump links under
  the lede). Until 10.12.2026 the note led to the
  country's page, and that page opened with one line of its card, „EU-Recht", that
  only linked back to the EU's page and the list of drafts that carry out
  EU law (`WEG_SEAMS`); with the EU's tables in its place the line went.
  `?weg=` selects a row (`wegSelected`); `wegHref` leads each id to its
  row on the page, with the row's anchor, so the page opens there
  (11.12.2026), and the EU object pages' state cards lead to their row where their
  kind is read (`euWegFor`), to the EU's group otherwise.
- **The graphic shows every route that exists, the monitor follows
  fewer.** A route that is not followed stands in the graphic as „nicht im
  Monitor" with its reason. Every followed object has a matrix of its own
  with the stations of its own rail, names and order read from the rail's
  code (`WEG_MATRICES`, `WegMatrix`), each in its level's group: the
  national norm (Bund and Länder a matrix each, the same five stations, the
  last two named „Parlament" and „Bundesgesetzblatt" or „Landtag" and
  „Landesgesetzblatt" in the header, so no sentence translates one), an EU
  act (Konsultation · Vorschlag · Parlament und Rat · Amtsblatt · Umsetzung
  oder Geltung), a European Citizens' Initiative, an Anliegen an den
  Bund (the Nationalrat's three kinds and the Petition an den
  Bundesrat, whose rail names its last column „Bundesrat"; four columns,
  since the committee's Erledigung is part of the committee's row); one
  legend, the blue mark wherever one can take part, each row naming how
  („Rückmeldung möglich"). The matrices read as one grid: the first column
  is „Weg" in each, the heading above the box says whose ways, and the
  station columns have one width in every matrix, so all marks
  stand in five verticals. A header that does not fit breaks between words
  or at a compound's joint („Regierungs-vorlage", `wegHeaderLabel`), never
  where the browser guesses, and stands on the bottom line, next to its
  marks. Five columns are what these rails have, not a rule: a rail with
  four or six stations gets four or six. Within a level the page runs: how
  a text becomes law (an EU act; the Bund's), how people start something
  themselves (the Citizens' Initiative; the Anliegen), and after the three
  levels what is not followed. Table or rails is the box's question, not
  the window's (a container query at 50rem): the table stays while the box
  holds the five station columns and 200 px for the paths.
  Only the instruments the monitor does not follow are a list without
  stations, „Nicht im Monitor", each with its reason.
- **Rows stand under where a text starts** (07.12.2026, maintainer:
  „same starting points grouped"; `WEG_SECTIONS`). In the Bund's table:
  „Gesetz aus einem Entwurf eines Ministeriums" (als Regierungsvorlage, als
  Initiativantrag, als Ausschussantrag), „Gesetz ohne Entwurf"
  (Regierungsvorlage, Initiativantrag, Ausschussantrag, Gesetzesantrag des
  Bundesrates, Volksbegehren), „Nach jedem Gesetz möglich"
  (Volksabstimmung; „Jedes Gesetz" read as „every law goes to a
  referendum", review),
  „Verordnung", „Vertrag"; the Länder's the same way, „ohne zugeordneten
  Entwurf" last in its group, as it is the monitor's matching gap and no
  route. A heading says the start once, a row only how it goes on
  (`Weg.short`), so the usual route stands first and is named like the
  others, with no word that calls it the rule. The full name (`label`)
  stays for screen readers, which do not announce a rowgroup header
  reliably, and for the blue marks' link names (`WegRowName`). The
  heading is quiet (`SUBGROUP_HEAD`, the lists' too since 19.12.2026), and on the rails one heading
  level below what stands above the box (`wegBlockHeadingLevel`). A subgroup
  keeps its heading even with one row: without it the row read as part of
  the subgroup above. Rejected: parallel labels in one flat list
  („Entwurf → Initiativantrag"), which repeat the start in every row and
  read badly aloud. Ids, links and cells did not change. A committee's
  motion's page leads to „als Ausschussantrag" when it carries a ministry's
  draft (`carriesDraft`), to the overview when it carries only a part of
  one, to „Ausschussantrag" otherwise (`wegFor`, `MotionDraft`); until
  the branch review it led to its own row whatever was known, which under
  „Gesetz ohne Entwurf" claimed no draft where there was one.
- **A station only in some cases is a grey dot** (07.12.2026, maintainer; `wegeMarks.ts`; a door only in some cases is the next entry's),
  the station dot's size in `/rechtslage`'s grey for „only some", so a row
  reads always · in some cases · never (ink dot, grey dot, dash). The „?"
  before it read as „unknown", while most such cells are known to differ
  by case; what is unsettled in law the row's note says. Not an empty
  circle: beside the ink dot it reads as „does not pass", the dash's word.
- **„Je nach Fall" is two marks** (07.12.2026, maintainer; `WegCell`,
  `wegeMarks.ts`): a station that is passed only in some cases (`teils`,
  the grey dot, „Station nur in manchen Fällen") and a door that opens only
  in some cases (`stellungnahme-teils`, the blue square outlined, „…in
  manchen Fällen möglich"). One mark for both left a reader unable to tell
  them apart. Of 32 cells 4 are a door: the Regierungsvorlage of „als
  Initiativantrag" (§ 23b), the Begutachtung of a Staatsvertrag (§ 10 WKG,
  then a Ministerialentwurf) and of a motion in the Landtag (the four
  Länder's committee Begutachtung is open to the public), and the
  Konsultation before a Commission act. A Land's law without a joined
  draft stays grey at Begutachtung: the memo marks it „?", and Salzburg, the
  one Land where it can be seen, does not regulate who may comment. The Bund's
  Ausschussbegutachtung stays grey: § 40 GOG-NR invites a circle, not the
  public. The cells before a Volksabstimmung stay grey although the
  origin may have taken Stellungnahmen: the row is the vote, and its
  windows are the rows of its origin. A cell whose law is not read far
  enough to say who may take part stays grey (the Begutachtung of an
  initiative of Gemeinden or citizens, memo „?"): a blue mark is a
  promise. The outlined square links nowhere: no list holds „sometimes".
  Not a pale fill: no blue pale enough to read as „less" reaches the 3:1 a
  mark needs on white (WCAG 1.4.11); the edge in the full blue does.
- **Each thing stands once on the page of ways** (15./16.11.2026). What
  is a route to a norm is a row, and only a row: a Volksbegehren in the Bund
  or a Land, an initiative of Gemeinden or citizens, and the
  Volksabstimmung, which sits between the Beschluss and the Kundmachung — a
  row with no column of its own (no sixth station), its note saying where
  it falls, its Kundmachung a grey dot („nur in manchen Fällen"). The list „Nicht im Monitor"
  keeps what has no path to a norm or no source: the EP petition (no
  interface, and the portal refuses programs), the Volksbefragung (one so
  far, bound to no law), and the Länder's Volksbefragung, petitions and
  Bürgerrat. A reason says what was found; „Quellen nicht geprüft" stands
  only where nobody has read them.
- **The graphic follows the law, not the code** (14.11.2026). Every cell of
  `app/utils/wege.ts` names in a comment the provision the memo cites for it;
  what the memo lists under „Offen" is the grey dot or left out, never a blue
  mark. Whether the monitor follows a row is read from the code and named at
  the row. Rows that are a DRAFT in Begutachtung (a Verordnungsentwurf, a
  Land's Gesetzesentwurf) keep their blue mark, and a sibling row or a link
  to `/rechtslage#laender` says that the law does not
  prescribe it everywhere. Routes that pass only „Kundgemacht"
  (Notverordnung, Wiederverlautbarung, VfGH-Aufhebung) are not rows: nobody
  can take part on them.
- **A link on a page of ways shows what its words name, and a mark means one
  thing** (16.11.2026). A row's link leads to its kind: where hardly one of
  a kind is open on a given day (Volksbegehren, Petition an den Bundesrat)
  to the list without „Nur offene", never to an empty one; „Richtlinie" to
  the directives Austria has to transpose, and the open feedback windows
  stand behind the two EU stations that carry them. An
  Ausschussbegutachtung is drawn at Begutachtung at both levels (grey in the Bund, outlined blue in the Länder),
  never a dash beside a note that names it and never in the Landtag's
  column. The legend names every mark, the dash too. A blue mark (the filled one; the outlined one links nowhere) links to
  where that can be done now (`wegCellHref`): the list of exactly the row's
  kind at that station with „Stellungnahme möglich" on, written by the
  list's own query helpers; the Anliegen list of the kind with its open
  default; the EU's open windows or Citizens' Initiatives. Its name says
  where it leads („Stellungnahme möglich: Ausschussantrag, Parlament –
  offene anzeigen", `wegCellLinkName`); on the rails the mark's word is the
  link. A mark whose kind no view holds open there gets no link, its reason
  at the row (`openSkip`): „als Initiativantrag" and „als Ausschussantrag"
  (the route is known only once kundgemacht), the Ausschussantrag (a row under its own option only
  where „ohne Entwurf" is evidenced, never before its law), the Bundesrat's
  motion (no option of its own). The header „Parlament" of the Bund leads
  to the list's tab, although it is empty on days when nothing is between
  Beschluss and Kundmachung.
