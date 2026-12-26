---
paths:
  - "app/pages/wege.vue"
  - "app/components/wege/**"
  - "app/utils/{wege,wegeMarks,notFollowed}.ts"
---

# Routes to a norm

Which routes to a norm the monitor follows, which it does not and why, and
how `/wege` draws them all. What an entry holds, and the other areas:
`docs/decisions.md`.

## Routes to a norm, and what the monitor follows

The facts are in `docs/research/wege-zu-einer-rechtsnorm.md`; its last
section („Einschätzung") says what is left and what each waits for.

- **A route is followed only when three things hold:** an official,
  machine-readable source whose reuse is checked and stated on `/quellen`;
  enough cases to matter; and no upkeep that somebody has to carry by hand.
- **What is followed today.**
  - The Bund's norms: Ministerialentwürfe, Regierungsvorlagen, committee
    motions, motions of the Bundesrat, every Initiativantrag on a law,
    treaties up to BGBl. III and Art.-15a agreements up to BGBl. I, the
    ministries' Verordnungsentwürfe.
  - Anliegen: Petitionen, Bürgerinitiativen and Volksbegehren in the
    Nationalrat, Petitionen an den Bundesrat (`anliegen.md`).
  - The Länder: their drafts, and the Landtage's motions where the register
    may be read (`LAND_ANTRAEGE_READ`; `laender.md`).
  - The EU: acts, proposals, the Commission's consultations and the European
    Citizens' Initiative (`eu.md`).
- **What is not followed, and why.** Each reason stands at its row or in the
  list on `/wege`.
  - Verordnungen of the regulators (E-Control, FMA, RTR): their drafts are
    not in the RIS, and their consultations have no machine-readable source
    (`docs/research/wege-ausserhalb-der-stationen.md`).
  - Verordnungen without a Begutachtung: no source states that one was
    missing. Our own match of drafts to promulgations is no proof: of 15 old
    drafts it left without one, 7 had been promulgated and 5 never were.
  - The Länder's Volksbegehren and Volksbefragungen (maintainer;
    `docs/research/volksrechte-laender.md`). No Landtag register read lists
    them as a kind of their own, and most Länder announce them in an Amtsblatt
    or on an Amtstafel. The RIS holds five Volksbefragungen; no „since" year
    goes with that figure, because its earliest hits differ by Land (2014 to
    2018). What their law provides stands on `/rechtslage`.
  - Petitions to the Landtage: readable in four Länder, not built. The order
    (Oberösterreich first) and the open decisions:
    `docs/research/petitionen-laender-und-eu.md`, „Nicht gebaut".
  - The petition to the European Parliament: no interface, and the portal
    turns programs away.
  - Nationwide votes: two Volksabstimmungen since 1945, one
    Volksbefragung. A reader for so rare an event breaks before the next one.
- **What comes next is one of the routes just named, and each is the
  maintainer's decision.** What fits the five stations with Parliament's own
  source is built, and so are the Anliegen and the EU. What is left lacks a
  source, a proof or cases; where it is a source, its licence is checked first
  (skill `research-memo`).
- **The five stations stay five** (maintainer). They are the rail of one
  national norm. A Volksabstimmung and the Bundesrat's Einspruch are events
  inside a station. What does not fit is another object, with its own rail on
  its own page: an EU act, an Anliegen. No sixth station.
- **A motion has no third station and enters at „Parlament"** (maintainer).
  „Regierungsvorlage" is drawn pale with its reason (`noRvReasonDe`), the
  same on its page, in the lists and on `/wege`. The page of a draft that a
  motion carries whole follows the motion from there (`carriesDraft`,
  `MotionRecord`); a partial match stays a link to the motion's page.
- **One law's path, one page** (maintainer). A Regierungsvorlage whose record
  names its draft redirects to the draft's page. So does an Initiativantrag
  that is one draft (`soleCarriedDraft`): it carries exactly that draft
  whole, the draft is at least half of it (`MOTION_IS_DRAFT_SHARE`), no other
  draft stands in it even in part, and the draft's page follows it
  (`wholeCarryingPath`).
  - The draft's page then holds what only the Antrag's page showed: its
    Klubs, its documents and its Stellungnahmen, under the same anchor.
  - We made the pair, by comparing wording. So a pair in the committed table
    is a 301 that browsers keep for one day (`MOTION_REDIRECT_MAX_AGE_S`), and
    one only the live match found is a 302.
  - A bundle of several drafts, a motion mostly of other laws and a
    committee's motion keep their page.
  - Links to a motion found another way go through `motionItemPagePath`, so
    none leads to an address that only redirects.

## The page `/wege`

- **The graphic shows every route that exists, the monitor follows fewer.** A
  route not followed is a row marked „nicht im Monitor" with its reason.
  Routes that pass only „Kundgemacht" (Notverordnung, Wiederverlautbarung,
  Aufhebung by the VfGH) are no rows: nobody can take part on them.
- **The graphic follows the law, not the code.** Every cell of
  `app/utils/wege.ts` names in a comment the provision it rests on. What the
  memo lists as „Offen" is grey or left out, never blue. Only whether a row
  is followed is read from the code. Where the law does not prescribe the
  Begutachtung everywhere, a sibling row or a link to `/rechtslage` says so.
- **A blue mark is a promise that one can take part**
  (`app/utils/wegeMarks.ts`, `WegCell`).
  - A station is an ink dot, grey where it is passed only in some cases; a
    dash means never. A way to take part is a blue square, outlined where it
    opens only in some cases (maintainer).
  - A cell stays grey where the law is not read far enough to say who may
    take part, and where only an invited circle may: the Bund's
    Ausschussbegutachtung (§ 40 GOG-NR).
  - Tried and failed: „?" for „in some cases" read as unknown; an empty
    circle reads as „not passed"; no blue pale enough to look like „less"
    reaches the 3:1 a mark needs on white (WCAG 1.4.11).
- **A mark links to where that can be done now, a row to its kind**
  (`wegCellHref`). The link opens the list of exactly the row's kind with
  „Stellungnahme möglich" on, written by the list's own query helpers. A
  kind that hardly ever has an open item opens without „Nur offene", never on
  an empty list. An outlined square, and a mark whose kind no list can hold
  open (`openSkip`), get no link.
- **One page of ways, in the header's order** (maintainer; `SITE_LEVELS`,
  `WEGE_PAGE`): EU, Bund, Länder. A page per jurisdiction was tried: it split
  the header's one „Wege" in two and turned the step from a directive to its
  Umsetzung into a jump between pages. For a second country every matrix
  still carries its jurisdiction (`WegeJurisdiction`). `/eu-recht/wege`
  redirects here for good.
- **Every followed object has a table of its own, with the stations of its
  own rail** (`WEG_MATRICES`), names and order read from the rail's code: the
  levels cannot share columns. A rail with four or six stations gets four or
  six.
- **Each thing stands once.** A route to a norm is a row and never also an
  entry of „Nicht im Monitor", which lists only what has no path to a norm or
  no source. The Volksabstimmung is a row too, without a column; its note says
  where it falls. A reason says what was found; „Quellen nicht geprüft"
  stands only where nobody has read them.
- **Rows stand under where a text starts** (maintainer; `WEG_SECTIONS`): a
  ministry's draft, no draft, any law. No word calls one route the usual one.
  - „Nach jedem Gesetz möglich", never „Jedes Gesetz": that read as if every
    law went to a referendum.
  - „Ohne zugeordneten Entwurf" at the Länder is the monitor's own gap in
    matching, no route, and stands last in its group.
  - A committee motion's page leads to „als Ausschussantrag" only where the
    motion carries a ministry's draft, and to the overview where it carries
    part of one (`wegFor`): any other row would claim there was no draft.
- **The Länder have Anliegen too** (maintainer; `LAENDER_ANLIEGEN_MATRIX`): a
  second table with the petition to the Landtag and the Volksbegehren, both
  not followed. The petition stands for eight Länder: in Wien it goes to the
  Gemeinderat. In Oberösterreich the Volksbegehren is called Bürgerinitiative
  (Art. 30 Abs. 1, Art. 59 Oö. L-VG). They do not join the table above them,
  because a petition passes none of a draft's stations. The Volksbegehren
  alone is a row there too, as a way to a law, and the two rows are linked, as
  at the Bund.
- **Where a law crosses from the EU to Austria, the note itself is the link**
  („Umsetzung durch Bund oder Land"), never a generic „see also". „Geltung"
  carries none: a regulation does not cross.
