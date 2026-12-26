---
paths:
  - "server/utils/{eu,bund-land}/**"
  - "server/api/eu-recht/**"
  - "app/pages/eu-recht/**"
  - "app/pages/eu/**"
  - "app/components/eu/**"
  - "app/utils/eu*.ts"
  - "app/composables/useEuRecht.ts"
  - "shared/utils/{eu,euEvents,euPortal,euVorschlag,countryNames}.ts"
  - "server/api/bundesrecht/**"
---

# EU law and federal law carried out by the Länder

EU acts, proposals, the Commission's portal, the European Citizens'
Initiative, and federal law the Länder carry out. Who gave feedback on the
portal: `docs/decisions/eu-feedback.md`. What an entry holds, and the other
areas: `docs/decisions.md`.

## A draft and the EU act it carries out

The code names these rules D1 to D7. Those that bind one module stand there:
D2 and D5 at `euMarker.ts`, D5 for a Land's draft at `proseActSentences`, D3
at `cellar.ts`, D7 at `actCitations.ts`.

- **D1. The EU fact appears only as a positive finding** (transposes,
  accompanies, goes beyond; `decideEuMarker`). A statement on every draft
  would be noise. Where no document says whether a draft is an EU matter (no
  legible Vorblatt, a scan, a source that is not read), the draft carries no
  `eu` at all, and the list says of how many under „Setzt EU-Recht um"
  (`euUnknownDe`).
- **D4. A deadline only for an act that is new to Austrian law.** Not new
  means that a provision in force transposes the act, not merely mentions
  it: „mentioned anywhere in federal law" wrongly removed 43 of 70 deadline
  lines (`transposesAct`). An act a draft only restates counts nowhere as
  carried out. **D4a.** A base act cited „in der Fassung" of an amendment
  carries no deadline.
- **D6. Two dates side by side, no verdict:** no „late", no day count, no
  colour, no countdown, no lateness rate, and on the timeline no written
  distance and no before or after. The monitor cannot see whether a directive
  was transposed elsewhere, so „overdue" would be a failure counter: the state
  card says „Umsetzungsfrist beendet". What a Member State notified is its own
  claim, so the word is „gemeldet", never „umgesetzt", „offen" or
  „überfällig". No list orders or counts by what is missing. The one exception
  is a window the reader can still use: there the countdown is the point.
- **A change to a reader that alters a stored finding bumps its version in
  the same commit** (`EU_READER_VERSION`, `BUND_LAND_READER_VERSION`), or
  the disk store keeps stale facts. That includes the Länder's readers both
  rest on (`laender/landExplanations*.ts`, `laender/texts/read.ts`).

## Sources and licences

- **From EUR-Lex only metadata (CC0 1.0) is taken;** acts are linked, no text
  of an act is shown, and the logo is never used.
- **The portal's and the register's content is CC BY 4.0 as far as it is the
  EU's own.** Third parties keep their rights in what they wrote, and logos
  are excluded. So a contribution's text and an initiative's own texts
  (`objectives`, `annexText`, `website`, documents, draft legal acts) are
  linked, never taken.
- **No person's data of either source is read into any object:** at the
  portal the officials' names, mail addresses and telephone numbers, at the
  register `members` and `funding`. The parsers take a fixed list of fields
  and only their result is cached; a new field is added by name, and a test
  feeds the forbidden ones and looks for them in the output.
- **The Commission is not asked whether a documented interface exists.**
  None was found for the portal or the register (`docs/research/eu-zyklus.md`,
  1.2 and 1.3), and every request names the site. A break is repaired here
  (skill `repair-source`); the maintainer writes only when one leaves a
  question.

How gently both are asked, and what is never read ahead of a reader:
`portalService.ts`, `eciService.ts`.

## An act's page

The rules for every detail page are in `docs/decisions/ui.md`; the rail and
the traps in the Cellar's record: `cellarDossier.ts`, `app/utils/euRail.ts`.

- **„Gilt unmittelbar in jedem Mitgliedstaat" stands on a regulation only**
  (Art. 288 AEUV). A draft „setzt … um" a directive or a framework
  decision; a regulation or a decision it „führt … durch".

## A proposal's page

Its stand, which no flag of the Cellar gives alone: `euProposalStandOf`.

- **Where an initiative holds several proposals, each has a block of its
  own** under „Vorschlag" (maintainer; `EuRailSection.groups`): its frame,
  its feedback list and its short door card, and a door is named by its COM
  number. With the rows of two in one frame a reader could not tell which
  was whose. Two proposals closing on one day share one card, under the
  later one's list.

## The European Citizens' Initiative

- **The European Citizens' Initiative is an object of its own, with a rail
  of its own** (maintainer; `eciRegister.ts`, `euBuergerinitiative.ts`). No
  field of the register joins an initiative to a legal act, so it is no
  station of an act and its page links none.
- **No threshold.** The register never says how many supporters a Member
  State needs or whether that is reached; the page says so once. Computing
  it from the regulation's annex was rejected: a second source with its own
  upkeep, and a „reached" mark would read as a verdict.

## The lists

- **„EU-Recht in Österreich" keeps `/eu-recht`, apart from `/eu/vorhaben`
  and `/eu/anliegen`** (maintainer). It counts drafts of the Bund and the
  Länder, so it belongs to no one level.
- **What is open at the Commission and at the register opens by its last day,
  soonest first, never by a count:** beside something still open, a count
  ranks where it is worth writing or signing. The Commission's windows show no
  count of contributions at all. The supporters of an initiative are shown,
  and a reader may choose their order.

## Federal law the Länder carry out

- **Drafts are counted, never Länder.** „0 Länder" is never shown, and a
  Land that was not read is not „without". D6 holds here too: the Frist of a
  Grundsatzgesetz stands only in the act's own words.
