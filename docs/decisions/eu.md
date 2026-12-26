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

The code names these rules D1 to D7.

- **D1. The EU fact appears only as a positive finding** (transposes,
  accompanies, goes beyond; `decideEuMarker`). A statement on every draft
  would be noise. Where no document says whether a draft is an EU matter (no
  legible Vorblatt, a scan, a source that is not read), the draft carries no
  `eu` at all, and the list says of how many under „Setzt EU-Recht um"
  (`euUnknownDe`). Erläuterungen of a Land that were read and are silent on
  the EU count as known: no form there has a line left out.
- **D2. Contradicting Vorblätter decide nothing.** The fact then stands only
  where the law text names the act.
- **D3. Deadlines only for directives,** and of several Cellar dates the
  latest: 50 of 168 directives carry several, unlabelled.
- **D4. A deadline only for an act that is new to Austrian law.** Not new
  means that a provision in force transposes the act, not merely mentions
  it: „mentioned anywhere in federal law" wrongly removed 43 of 70 deadline
  lines (`transposesAct`). **D4a.** A base act cited „in der Fassung" of an
  amendment carries no deadline.
- **D5. The Erläuterungen decide whether a draft transposes EU law only
  where neither a Vorblatt nor the law text does, and never which act:** a
  paragraph's acts were the wrong ones three times in seven. Exception for
  a Land's draft: one sentence that says of the draft itself that it
  implements an act it cites by number may name that act
  (`proseActSentences`). A short name, the law in force, a past tense or
  another draft names nothing.
- **D6. Two dates side by side, no verdict:** no „late", no day count, no
  colour, no countdown, no lateness rate, and on the timeline no written
  distance and no before or after. The monitor cannot see whether a directive
  was transposed elsewhere, and „overdue" without a possible „on time" is a
  failure counter. So the state card says „Umsetzungsfrist beendet", never
  „abgelaufen" (the tab „Abgelaufen" on `/eu-recht` names the day), and no list
  orders or counts by what is missing. The one exception is a window the reader
  can still use: there the countdown is the point.
- **D7. Act names come from the Cellar,** never from a table of short names,
  which ages and names none of the drafts that cite no act.
- **A change to a reader that alters a stored finding bumps its version in
  the same commit** (`EU_READER_VERSION`, `BUND_LAND_READER_VERSION`), or
  the disk store keeps stale facts.
- **The EU readers are pure modules:** text and a CELEX number in, never a
  RIS record, no Nitro globals, relative imports only. The corpus scripts
  then measure the shipped file, and the Länder run the same reader.

## Sources and licences

- **Each EU source starts with a licence check, not with code,** written up
  in `docs/research/` (skill `research-memo`).
- **From EUR-Lex only metadata (CC0 1.0) is taken;** acts are linked, no text
  of an act is shown, and the logo is never used. EUR-Lex itself is not
  asked; the Cellar is.
- **The portal's and the register's content is CC BY 4.0 as far as it is the
  EU's own.** Third parties keep their rights in what they wrote, and logos
  are excluded. So a contribution's text and an initiative's own texts
  (`objectives`, `annexText`, `website`, documents, draft legal acts) are
  linked, never taken.
- **No person's data of either source is read into any object:** at the
  portal the officials' names, mail addresses and telephone numbers, at the
  register `members` and `funding`. The parsers build their result from a
  fixed list of fields, nothing is copied or spread, only the parsed result
  is cached, and tests feed the forbidden fields and look for them in the
  output. A new field is added by name.
- **The portal is read narrowly and gently:** its interface is undocumented.
  One request at a time, 2.5 s apart, no retry, and only when a page asks;
  prewarming every act of the map was rejected. The search takes the COM
  number as a quoted phrase, and its own `exactMatch` was wrong in 8 of 51
  lookups, so an initiative belongs to a proposal only when one of its
  publications carries exactly the number (`carriesReference`). A list with
  rows of which none is `OPEN` throws rather than read as „nothing open". The
  register of the Citizens' Initiative is asked at the same pace.
- **The Commission is not asked whether a documented interface exists.**
  None was found for the portal or the register (`docs/research/eu-zyklus.md`,
  1.2 and 1.3), and every request names the site. The uptime check's EU
  probe notices a break, and it is repaired here (skill `repair-source`);
  the maintainer writes only when a break leaves a question.
- **„Not found in the portal", „older than the portal", „no number to search
  by" and „not read" are four sentences,** and none says „keine
  Konsultation" (`EU_RAIL_DE.portal`).

## An act's page

The rules for every detail page are in `docs/decisions/ui.md`.

- **An EU act has a rail of its own, read from the Cellar**
  (`cellarDossier.ts`, `euRail.ts`; facts in `docs/research/eu-zyklus.md`).
  The five national stations are untouched.
- **The station of who decided is named from the act's authors in the
  Cellar,** not from the procedure type: the Council's acts span four types,
  and the type is missing where it is needed most. An act of the Commission
  has neither this station nor a „Vorschlag"; the page says that the Cellar
  records no procedure between the institutions for it.
- **Only steps on the allowlist are shown** (`shared/utils/euEvents.ts`);
  every other step is counted on the page, never taken for „did not happen".
- **The proposal's day is the document's own** (`work_date_document`); the
  Cellar's adoption step is dated a day later. „In Kraft" is the date typed
  `EV`, „gilt" the one typed `MA` that is not partial, „wirksam" the one
  typed `PE`.
- **„Gilt unmittelbar in jedem Mitgliedstaat" stands on a regulation only**
  (Art. 288 AEUV). A draft „setzt … um" a directive or a framework
  decision; a regulation or a decision it „führt … durch".
- **The Legislative Observatory is linked by rule, never fetched:**
  procedures from 1994 on of type COD, CNS or APP (`observatoryUrlOf`). A
  procedure split into files „A" and „B" answers 404 under the plain number;
  `OBSERVATORY_FILE` names the file by hand, since no source ties an act to
  one. Check the links again when the map grows.
- **A station whose answer did not come keeps its section,** with „Gerade
  nicht abrufbar": nobody knows whether it is reached. Every other station
  ahead has none (`ui.md`, „A step not reached gets no section").
- **Each rail is asked when its page is** and cached, never in the map's
  build or the prewarm.

## A proposal's page

- **The stand of a proposal is claimed by no flag alone**
  (`euProposalStandOf`). The Cellar's flags pending, withdrawn and adopted
  contradict each other in one dossier. „Rechtsakt geworden" needs the adopted
  flag and an act the dossier produced; „Zurückgezogen" needs the Commission's
  dated step `WDW_byCOM`; the withdrawn flag alone gives only „Laut EUR-Lex
  zurückgezogen", without a day; the pending flag alone „Anhängig laut EUR-Lex"
  with the day of the last recorded step, never „seit N Tagen"; anything else
  claims no stand. The field „file-status" is not read: it says PENDING on 22
  of 52 withdrawn dossiers.
- **Absence is said of the record, not of the world:** „EUR-Lex verzeichnet
  … bisher keinen Beschluss". It says where a procedure stands, so it takes
  no lead word. Visitors read „EUR-Lex"; only the credit line names the
  Cellar.
- **A withdrawn proposal ends on a station „Zurückgezogen",** and the
  stations after it are not drawn: a hollow station means „still to come".
- **Where an initiative holds several proposals, each has a block of its
  own** under „Vorschlag" (maintainer; `EuRailSection.groups`): its frame,
  its feedback list and its short door card, and a door is named by its COM
  number. With the rows of two in one frame a reader could not tell which
  was whose. Two proposals closing on one day share one card, under the
  later one's list.
- **Above a door stands the Commission's own sentence for the open stage,
  verbatim, or none** (`euFeedbackQuote.ts`). The adoption's sentence speaks
  of the legislative debate, so it is quoted only for feedback on a
  legislative proposal. The monitor says nothing of its own about what a
  contribution achieves.

## The European Citizens' Initiative

- **The European Citizens' Initiative is an object of its own, with a rail
  of its own** (`eciRegister.ts`, `euBuergerinitiative.ts`). No field of the
  register joins an initiative to a legal act, so it is no station of an act
  and its page links none.
- **The list asks for the initiatives in collection alone** (`eciListUrl`).
  The register's list of every initiative took 25 s on 25.12.2026 and carried
  older counts; a longer timeout was rejected, for rows nobody shows. The answer
  is held to the count and the status it states, and an empty one is
  „nothing in collection" only where the register's head count is 0.
- **The rail comes from the register's `progress`,** an unordered list with
  ten known step names (`ECI_KNOWN_STEPS`); a later step implies the earlier
  ones. An initiative that ended otherwise ends on a station of its own,
  worded „laut Register". An unknown step is named in a „Nicht im Monitor"
  sentence, never dropped.
- **No threshold.** The register never says how many supporters a Member
  State needs or whether that is reached; the page says so once. Computing
  it from the regulation's annex was rejected: a second source with its own
  upkeep, and a „reached" mark would read as a verdict.
- **The door stands only while the collection runs,** to the register's last
  day. The page does not say who may sign: that is not verified.

## The lists

- **„EU-Recht in Österreich" keeps `/eu-recht`, apart from `/eu/vorhaben`
  and `/eu/anliegen`** (maintainer). It counts drafts of the Bund and the
  Länder, so it belongs to no one level.
- **The directives a country has to transpose are listed from the Cellar,
  not from drafts:** each with a transposition date within two years of
  today, also where nobody works on it. Beside it stand two observations
  from two sources, the drafts found and the measures the Member State
  notified, each with its own „unknown", never 0. A notified measure is the
  Member State's claim, so the word is „gemeldet"; nothing says „umgesetzt",
  „offen" or „überfällig", and neither column orders the list
  (`EU_UMSETZUNG_SORT_COLUMNS`).
- **The acts drafts only restate are a section of their own,** not a fold in
  the acts list: an amendment restates the whole Umsetzungshinweis of the
  law it changes, and as a fold they read as more acts carried out.
- **The Commission's open windows are listed by closing day, without a count
  of contributions.** Beside an open window it would read as a ranking of
  where it is worth writing. They have no feed and no calendar.
- **The initiatives in collection open by their last day, soonest first,
  never by supporters.** A reader may choose that order; as the opening
  order it would rank what is worth signing. An initiative whose day could
  not be read stays, with a „Gerade nicht abrufbar" sentence.

## Federal law the Länder carry out

- **Bund → Land is keyed by the promulgation (BGBl. I), never by the
  Ministerialentwurf.** Amendments enter at the Regierungsvorlage, only two
  Länder write „in Ausführung des …", and reference lists cite everything:
  BGBl. I Nr. 50/2025 is cited by 26 drafts and carried out by none. The act
  is read from the sentence that says so (`ausfuehrung.ts`).
- **Drafts are counted, never Länder.** „0 Länder" is never shown, and a
  Land that was not read is not „without". D6 holds here too: the Frist of a
  Grundsatzgesetz stands only in the act's own words.
- **No overview page for Grundsatzgesetze:** there are about five a year.

## Measured figures

| What | Value | Sample, date |
|---|---|---|
| The Vorblatt carries the EU heading | 94.8 % | 154 ME, GP XXVIII · 04.11.2026, `pnpm corpus:eu` |
| It says „transposes a directive" / any EU link | 27.9 % / 41.6 % | same |
| Länder drafts that carry out something federal | about 7 %; 2 of about 35 state the deadline | 489 drafts · 06.11.2026, `pnpm corpus:bund-land` |
| Land drafts whose EU fact names an act | 50 of 61 | 489 drafts, GP XXVIII · 13.12.2026, `pnpm corpus:eu-laender` |
| Acts named from one prose sentence (D5, Länder) | 19 sentences in 15 drafts, all read right | same |
