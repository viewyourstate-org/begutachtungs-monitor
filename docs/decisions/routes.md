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
- **What is not followed, and why.** Each reason stands at its row or in the
  list on `/wege` (`notFollowed` in `app/utils/wege.ts`).
  - Verordnungen of the regulators (E-Control, FMA, RTR): their drafts are not
    in the RIS, and their consultations have no machine-readable source
    (`docs/research/wege-ausserhalb-der-stationen.md`).
  - Verordnungen without a Begutachtung: no source states that one was
    missing, and our own match of drafts to promulgations is no proof.
  - The Länder's Volksbegehren and Volksbefragungen (maintainer;
    `docs/research/volksrechte-laender.md`). No Landtag register read lists
    them as a kind of their own, and most Länder announce them in an Amtsblatt
    or on an Amtstafel. What their law provides stands on `/rechtslage`.
  - Petitions to the Landtage: readable in Oberösterreich, Burgenland and
    Vorarlberg, not built; in Niederösterreich only with the Landtag's written
    permission (`docs/research/petitionen-laender-und-eu.md`, „Nicht gebaut").
  - The petition to the European Parliament: no interface, and the portal
    turns programs away.
  - Nationwide votes: a reader for so rare an event breaks before the next
    one.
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
  that is one draft (`soleCarriedDraft`): it carries exactly that draft whole,
  the draft is at least half of it (`MOTION_IS_DRAFT_SHARE`), no other draft
  stands in it even in part, and the draft's page follows it
  (`wholeCarryingPath`). The draft's page then holds what only the Antrag's
  page showed: its Klubs, its documents and its Stellungnahmen. A bundle of
  several drafts, a motion mostly of other laws and a committee's motion keep
  their page.

## The page `/wege`

- **One page of ways, in the header's order** (maintainer; `SITE_LEVELS`,
  `WEGE_PAGE`): EU, Bund, Länder. A page per jurisdiction was tried: it split
  the header's one „Wege" in two and turned the step from a directive to its
  Umsetzung into a jump between pages.
