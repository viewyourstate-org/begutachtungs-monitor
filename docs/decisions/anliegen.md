---
paths:
  - "server/utils/parliament/anliegen*.ts"
  - "server/utils/parliament/volksbegehrenWortlaut.ts"
  - "server/api/anliegen/**"
  - "app/pages/bund/{petitionen,buergerinitiativen,volksbegehren,bundesratspetitionen}/**"
  - "app/pages/bund/anliegen.vue"
  - "app/components/anliegen/**"
  - "app/utils/{anliegenView,anliegenAddress}.ts"
  - "shared/utils/anliegen.ts"
---

# Anliegen an den Bund

Petitionen, Bürgerinitiativen and Volksbegehren in the Nationalrat, and the
Petitionen an den Bundesrat. What an entry holds, and the other areas:
`docs/decisions.md`.

## What an Anliegen is

- **An Anliegen is an object of its own, not a sixth kind of draft**
  (maintainer; `AnliegenRoot`). It need not end in a law and walks none of
  the five stations, so it shares no type, list or address with the
  Entwürfe, and a Volksbegehren (`VOLKBG`) never joins `getItemsForGp`.
  Parliament shows the same items; they are followed here all the same,
  because the aim is one place from lawmaking to raising one's voice.
- **The section is called „Anliegen an den Bund"** (`ANLIEGEN_SECTION_DE`),
  not „… an den Nationalrat", which is false for the Bundesrat's petitions.
  Sentences about the Nationalrat itself keep its name.

## Who is named

- **Never named: the Erstunterzeichner of a Bürgerinitiative, and whom a
  committee asked for a statement.** The first is a private person. The
  second is free text that names persons (222 of 1,796 requests, behind
  „;", „*" or alone), so only the number and the dates stand. Both are cut
  before anything is cached (`reduceAnliegenContent`). List 305, the
  supporters by name, is not read at all.
- **The member who hands in a Petition is named with the Klub, on the
  item's page only** (maintainer; `legal.md`, „A holder of public office is
  named …"). The name is kept only beside a link to the member's page
  (`/person/<n>`); where one presenter lacks it, the Klubs stand alone. The
  title loses „überreicht vom Abgeordneten …", so that no list carries or
  is searched by a member. The movers of motions and the Bundesrat's
  Berichterstatter are cut from the record too: the first is a group's act,
  the second no page shows.
- **An Anliegen's record and a Volksbegehren's Beilage never go through the
  shared record or document cache.** Those keep a page whole, and with it
  the Erstunterzeichner, or the Bevollmächtigte named in section „2." of a
  Beilage. The readers in `anliegenService.ts` have caches of their own that
  hold only what was reduced; a change to the reduction bumps their version,
  or entries with a name outlive it.

## The course and the state

- **The course is read from the stages, never from the status.**
  `status.number` and `status.description` say nothing reliable about an
  ending.
- **No stage text is passed through.** The course is typed facts from a
  closed vocabulary (`readAnliegenCourse`); a stage no pattern recognises is
  counted, and the page says that a step could not be read. A list row
  whose record did not arrive says so, never a guessed state.
- **The Ausschuss für Petitionen und Bürgerinitiativen ends an item in
  three ways:** Kenntnisnahme, Zuweisung an einen Fachausschuss, and once in
  1,100 items (144/PET XXIV) Übermittlung an die Volksanwaltschaft, which
  the plenary agrees to. The Nationalrat forwards nothing to the
  Bundesregierung, so no page has such a step.
- **An „Abstandnahme von der weiteren Verhandlung" (GP XIX–XXII) is the
  committee's decision and no end:** the Sammelbericht and the plenary
  follow and give the state. Where a record stops after it, the state is
  that decision and no more, never „In Behandlung", which it contradicts,
  nor „Ohne Erledigung", an absence a record that ends early cannot prove.
- **The plenary votes on the committee's Sammelbericht, never on the item,
  and the page says so.** That vote is the one shown, on a forwarded item
  too; what the plenary did with the subject committee's report is not read.
  A vote is „alle Klubs dafür", never „einstimmig": the record gives clubs,
  not members.
- **An outcome is named in Parliament's words and never weighed.** No tally
  of outcomes, one colour for every closed state, and no list ordered by
  state: the order is the last step, the Unterstützungen or the
  Stellungnahmen (`ANLIEGEN_SORTS`).
- **A period's end is said from the period, not from a field.** A
  Bürgerinitiative or a Volksbegehren is carried over (§ 21 Abs. 1a GOG-NR)
  and links its successor; a Petition never is and simply stops.
- **A carried item is a row of its new period, and the list says so**
  (maintainer; `AnliegenRow.carriedFrom`). Parliament files it under a new
  number and dates its arrival to the period's first day. A span of the
  reader's own counts only what arrived in it, so a carried item is left out
  there and named instead. Where the record did not arrive, the line says
  that it could not be read whether the item was carried.

## Taking part

- **The item's own flags open the door, nothing else.** „Unterstützen" and
  „Stellung nehmen" stand, in blue, only where `approvalstate` and
  `statementsstate` of that item say open. List 143's `AKTIV` may narrow a
  list and never opens a door.
- **There is no Frist, so no calendar and no countdown.** The window closes
  unannounced when the treatment in the Nationalrat ends; a forwarded item
  stays open. A closed item says that taking part is „nicht möglich", never
  „nicht mehr": whether it ever had the window is not read.
- **A 0 from before Parliament recorded a count is no count** (maintainer;
  `ANLIEGEN_COUNT_FIRST_GP`, `anliegenCountState`): Unterstützungen from GP
  XXIV, Stellungnahmen from GP XXII. Before that a 0 says that nothing was
  recorded, not that nobody took part, so the page says „Nicht
  veröffentlicht" with the reason; a count above 0 always stands. A Petition
  an den Bundesrat is judged by the period it arrived in.
- **A Volksbegehren's 0 Stellungnahmen before 01.08.2021 is „nicht
  möglich"** (maintainer; `predatesFiling`), by the Vorlagen' rule
  (`parliament.md`, „Before 01.08.2021 no Stellungnahme was possible"),
  since § 23b Abs. 1 GOG-NR names both. No lead word: nothing is missing,
  the procedure did not allow it. The record's flag dates the arrival, not
  the end of the item's time in the house, so a count above 0 stands
  (773 d.B. XXVII holds 109). In GP XXVII only the record tells the two
  apart; without it the count is „nicht abrufbar".

## Which items, and where they stand

- **The list starts with GP XX, a Volksbegehren's page with GP XXII**
  (`ANLIEGEN_FIRST_LIST_GP`, `VOLKSBEGEHREN_FIRST_GP`). Those are the
  periods the reader was checked on. The records of GP XIX end after the
  committee, so a list of it would call items open or ended on steps the
  record does not hold; older Volksbegehren mostly carry a single stage. An
  older period enters only after `pnpm corpus:anliegen -- --gp …`. The
  count of the ways on `/zahlen` stays at XXII (`WEGE_NUTZUNG_FIRST_GP`)
  until a new run and the maintainer's decision.
- **A Petition an den Bundesrat stands in the period it arrived in,** under
  „Alle" and on its own tab alike (maintainer). The Bundesrat has no
  periods, so its address holds none, and no period ends such a petition:
  one that is open, or whose participation could not be read, also stands in
  the running period, and the count line says how many do
  (`bundesratCarriedOver`). One without a day of arrival is counted as such.
- **Who receives a Petition an den Bundesrat is printed only in a known
  shape:** „das Bundeskanzleramt" or „das Bundesministerium für …"
  (`transmissionAddressees`), else „eine Stelle der Bundesverwaltung". No
  free text of the record reaches a page.

## A Volksbegehren

- **A Volksbegehren's rail starts at the Innenministerium** (maintainer;
  `registrationStep`), with „Eintragung" before „Eingelangt": the larger
  part of its way lies there, and Parliament's record leaves it out. The
  count is the Bundeswahlbehörde's total of gültige Eintragungen, read from
  the Beilage and credited to it (`volksbegehrenResult`). The ministry's own
  table is linked, never read: its Impressum allows reuse only with the
  source named and not commercially, which would bind every copy of the
  monitor (`docs/research/volksbegehren-eintragung.md`).
- **A new Volksbegehren's demand goes onto its page unread, behind guards**
  (maintainer; `volksbegehrenWortlaut.ts`). No rule tells a name from a noun
  in German, so the reader refuses a demand whose shape says the cut went
  wrong: no boundary before section „2.", over 1,500 characters, a street
  address, a personal mark (`guardOf`). The accepted price: a private name
  inside a demand of the right shape would stand until someone sees it; the
  53 of GP XXII–XXVIII, read whole once by a session and not by a person,
  hold none. A demand that names a holder of public office stays as written.
  Rejected: a person reading each Beilage first.
- **A refusal is said three ways** (maintainer; `WortlautRefusal`): the
  server logs it; the page says „Nicht lesbar" and links the Beilage; the
  Uptime workflow opens an issue labelled `volksbegehren-wortlaut` and
  closes it only when every Volksbegehren it names was read and taken in
  that run (`scripts/ci/vbAlarm.ts`). A Beilage that is late or a PDF only
  is no gap: a lead is no step of the procedure.
- **The Begründung is not shown; a row says where it stands** (maintainer;
  `elsewhereRows`: „Begründung: in der Beilage des Parlaments"). It
  quotes third parties and at least one names a private person, a crime
  victim (2173 d.B. XXVII), so every one, new ones included, would have to
  be read by hand.
- **Not built: a lead from a Petition's or a Bürgerinitiative's own text**
  (maintainer). It is the petitioners' work, not an official one;
  Parliament's licence names the lists and Geschichtsseiten, not the
  documents; and the text ends in the Erstunterzeichner's name. To be taken
  up with the question to the Parlamentsdirektion below.

## The page

- **A gap is a row of its step's frame** (`ui.md`, „On a detail page, a gap
  is a row of its step's frame"; `anliegenSectionGaps`), in the section it
  qualifies, never in a chapter of its own. Why a committee took note or
  reported as it did is „Nicht im Monitor", never „Nicht veröffentlicht":
  its report may give a reason, and the monitor does not look for one. What
  became of an Anliegen after the Nationalrat or the Bundesrat is „Nicht
  veröffentlicht": no source links a later law to it.
- **The topic „Parlament und Demokratie" is left out everywhere**
  (maintainer; `anliegenOwnTopics`). Parliament gives it to every Anliegen,
  so it names the kind of item, not its subject. An item that carries it
  alone has no topic.
- **A hearing counts for an item only where the Sammelbericht names it**
  (`reportHearingOf`; the reading: `parliament.md`). A Sammelbericht covers
  up to 21 items and its hearing paragraph names the ones heard: 16 of 222
  in GP XXVII and XXVIII. Later Sammelberichte repeat a hearing, once with
  another number, so the page follows the item's own report.
- **A debate or an article that fits no step stands at the end of the last
  section under „Weitere Meldungen", never dropped** (`placeRecord`). As a
  plain „Debatte" there it read as the last step's.
- **The list answers within 20 s, an item within 10 s, and what is late is
  said** (`LIST_BUDGET_MS`, `DETAIL_BUDGET_MS`), never a 0 and never an
  empty list. Late reads still fill the cache. Not built: rows first and
  states after, because the list is ordered by the last step and would
  reorder while loading.
- **No feed.** If one comes, it is its own, dated by Einlangen, so that the
  drafts' feed keeps its meaning.

## Licence

- **Licence.** Parliament's datasets „Petitionen" and „Bürgerinitiativen"
  are CC BY 4.0 for the result lists and the items' pages; everything about
  Stellungnahmen is excluded there too. The numbers of Unterstützungen are
  read as covered, and statements are shown as on a Regierungsvorlage. Both
  readings are ours. Volksbegehren have no dataset and their pages no
  licence: title, dates, steps and who spoke when, with Klub and page, are
  taken as facts, not as a work, and the Wortlaut on our reading that a
  Beilage of the Nationalrat is an official text (maintainer). `/quellen`
  says what is shown and claims no licence for it. **Open:** the question
  to the Parlamentsdirektion is still to be asked and covers all of this;
  its answer may change what is shown.
- **The speeches on a Volksbegehren come from the item's own record**
  (maintainer). Rejected: the sitting's page, which is CC BY 4.0 but costs
  one more request per sitting, and whose list is not checked against the
  item's; and showing none until Parliament answers.

## Measured figures

| What | Value | Sample, date |
|---|---|---|
| The two flags, and list 143's `AKTIV` | the flags never differ from each other (44 open, 572 closed); `AKTIV` agrees on 65 of 65 | 616 items, GP XXV–XXVIII; GP XXVIII · 15.11.2026 |
| When the window closes | closed on exactly the 21 whose Kenntnisnahme the plenary has taken note of; open on all 8 forwarded | 65 items, GP XXVIII · 15.11.2026 |
| Stages the reader does not recognise | 2 in 1,100 Petitionen and Bürgerinitiativen (the Abstandnahme is read since), 4 in 85 Volksbegehren | GP XXII–XXVIII, Volksbegehren of all periods · 15.11.2026 |
| Items read without an unread stage | XX 84 of 85, XXI 132 of 132, XXII 124 of 124 | `pnpm corpus:anliegen -- --gp XX` … · 12.12.2026 |
| What follows an Abstandnahme | on all 20 items of XX–XXII the Sammelbericht and the plenary; on none of the 7 of XIX | `.cache/anliegen` · 12.12.2026 |
| Erstunterzeichner names in anything assembled or cached | 0 of 300 | 701 records · 15.11.2026 |
| First Unterstützung and first Stellungnahme in the records | none before 17.06.2009 (Bundesrat) and 26.02.2010 (Nationalrat); none before 11.06.2003 | the list's records from GP XX · 12.12.2026 |
| A Volksbegehren's demand and result | both read on 53 of 54 (one is a PDF only), all pass the guards, the longest 1,123 characters; each count equals the ministry's table | GP XXII–XXVIII · 08.12.2026 |
