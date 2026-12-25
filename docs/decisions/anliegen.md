---
paths:
  - "server/utils/parliament/anliegen*.ts"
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

## Anliegen an den Nationalrat

Built 15.11.2026; the measurement and the plan are
`docs/research/umsetzungsplan-petitionen-volksbegehren.md`, the decision
memo `docs/research/wege-ausserhalb-der-stationen.md`.

- **A different object, not a sixth kind of draft.** A Petition, a
  parlamentarische Bürgerinitiative and a Volksbegehren need not end in a
  law and walk none of the five stations. They share no type, list or
  address with the Entwürfe: `AnliegenRoot`, the list `/bund/anliegen`, the
  pages `/bund/petitionen/<gp>/<nr>` and so on, a rail of their own. The list read is their
  own too (three list-101 reads per period, each row asserted against the
  requested type); `VOLKBG` never joins `getItemsForGp`. One of the
  Bund's two lists under the header's „Bund" (maintainer, 10.12.2026; a
  header label of its own, „Anliegen", from 16.11.2026 until then): the
  Bund's own page, `/bund`, names it „Anliegen" beside „Entwürfe" with a
  sentence, three open Anliegen in the list's order and „Alle N offenen
  Anliegen →", N the list's „N offen" (`anliegenPreview`,
  `anliegenOpenCount`), and a back link above the list's title, „← Bund",
  leads there. For some hours of 10.12.2026 a link row under the header
  of „Entwürfe des Bundes" led to it (`LevelDoors`), and for some hours
  before that the two pages were the halves of a switch „Entwürfe |
  Anliegen" above the title (`docs/decisions/ui.md`). Until 10.12.2026 a
  door on the homepage under „Bund" led to it too; the homepage's tile
  „Bund" now names the Anliegen an den Bund in its sentence.
- **Why it is built although Parliament shows the same items:** the aim is
  one place from lawmaking to raising one's voice. The memo recommended
  linking only; the maintainer decided otherwise (14.11.2026).
- **The item's own flags open the door, nothing else.** „Unterstützen" and
  „Stellung nehmen" stand, in blue, only where `approvalstate` and
  `statementsstate` of that item say open. List 143's `AKTIV` may narrow a
  list (it agreed on 65 of 65) and never opens a door. `status.number` and
  `status.description` say nothing about an ending and are not read for
  one.
- **There is no Frist, so no calendar and no countdown.** The window closes
  when the treatment in the Nationalrat ends, unannounced; a forwarded item
  stays open. A closed item says participation is „nicht möglich".
- **Never named: the Erstunterzeichner of a Bürgerinitiative** (a private
  person; dropped in the reader before anything is cached, and a test holds
  a name against every field) and **whom the committee asked for a
  statement** (free text that names persons behind „;", „*" and alone; only
  the number and the dates). List 305, the supporters by name, is not read
  at all.
- **The member who hands in a Petition is named, with the Klub**
  (08.12.2026, `legal.md`, „A holder of public office is named …"; until
  then the Klub only, as an Initiativantrag shows its movers, which stay so
  as a group's act): „Überreicht von: <Name> (ÖVP), Mitglied des
  Nationalrates" (`presentersFact`). The name comes from `names[]` and is
  kept only beside a link to the member's page at Parliament (997 of the
  998 „Petition überreicht von" entries in the cache; the one without,
  XXV/BI/58, keeps its Klub alone, and a page where any presenter lacks a
  name says the Klubs alone). The name stands on the item's page only: the
  title keeps „überreicht vom Abgeordneten …" cut, in the list as on the
  page, so no list carries or is searched by a member.
- **No stage text is passed through.** The course is typed facts from a
  closed vocabulary; a stage no pattern recognises is counted and the page
  says that a step could not be read. The committee ends an item in three
  ways: Kenntnisnahme im Ausschuss, Zuweisung an einen Fachausschuss, and,
  once in 1,100 items (144/PET XXIV), Übermittlung an die Volksanwaltschaft,
  which the plenary agrees to. Forwarding to the Bundesregierung occurs
  nowhere and has no step. In GP XIX–XXII the committee also decided
  „Abstandnahme von der weiteren Verhandlung" (12.12.2026; 20 items in
  XX–XXII, unread until then): its decision with the vote, shown in
  Parliament's words („Von der weiteren Verhandlung Abstand genommen am …",
  row „Beschluss"), and no end of its own: every one goes on to the
  Sammelbericht and the plenary taking note of it, which gives the item's
  end and state, as after a Zuweisung. Where a record stops after it (GP
  XIX only, not listed) the state is the committee's decision and no more,
  never „In Behandlung" (which it contradicts) or „Ohne Erledigung" (an
  absence a record that ends early cannot prove). The „(im Sinne des) §
  100b Abs. 1 GOG" after its vote cites the rule and is no remark on the
  vote. A members' Abänderungsantrag in the plenary (8/BI XX, without its
  sitting) is their step, not the item's, like their motions in a sitting,
  and the reduced record keeps it without their names.
- **Framing.** The step is named in Parliament's words („zur Kenntnis
  genommen") and no sentence weighs it. No tally of outcomes anywhere, the
  list sorts by the last step and never by outcome, every closed state has
  one colour. Since 07.12.2026 its column headers (on a phone a select)
  order it by Unterstützungen or Stellungnahmen too, either way round
  (`?sort=`, `?reverse=1`, as on `/bund/entwuerfe`): both count participation. A
  count not read, and a Volksbegehren's Unterstützungen, stand last in both
  directions, and while such a row is in view a line says why
  (`anliegenSortNotesDe`, 07.12.2026, maintainer's decision), as
  `/bund/entwuerfe`'s „Gereiht sind nur …" does. Such rows „stehen am
  Ende" (13.12.2026, maintainer; „folgen nach dem Stand" until then, which
  read oddly), on `/bund/entwuerfe` too. Not by state, which is the outcome, and not A–Z
  (`docs/decisions/lists.md`). A vote is „alle Klubs dafür", never „einstimmig": the record
  gives clubs, not members. The plenary's vote is on the committee's
  Sammelbericht, never on the item, and the page says so.
- **A gap is a row of its step's frame** (12.12.2026, maintainer: the
  sentences under the credit line „are just floating around"). Each gap of
  a section stands after the step's facts, named after what is missing
  („Unterstützungen", „Grund", „Bei der Verwaltung", „Danach", „Dokumente",
  `AnliegenGap.title`), its value the gap sentence
  with its lead word (`GapNote` in the row). A note that explains a fact
  stands under its row (`noteAfter`: what the plenary votes on under
  „Beschluss", § 25 Abs. 3 GO-BR under „Erledigung"; decided in the view,
  null where the row is missing). An unread report's hearing is no row of
  its own: ui.md rejects one (the report is the source and stands in its
  row), so the gap stands under „Beratung" or „Bericht", where the
  sentence would (`withHearing`). „Keine
  Veröffentlichung der Dokumente" is the row „Dokumente", no longer a
  heading over one sentence. The next entry's placing still holds, as
  rows. The other detail pages keep their gap lines until they get the
  same treatment.
- **What the page says it cannot show, each at the step it qualifies**
  (06.12.2026, maintainer): a gap sentence with its lead word in the
  section of its step, as rows of its frame after the facts (since
  12.12.2026, the entry above; under the facts and their credit line
  until then), before the
  documents and Stellungnahmen (`AnliegenStationSection.gaps`,
  `anliegenSectionGaps`). In the committee's section: whom it asked for a
  statement („Nicht im Monitor": the addressees name persons, so only the
  number stands; a Volksbegehren's committee too), why it took note („Nicht
  im Monitor": the record gives the motion and the vote, and the
  committee's Sammelbericht, which may give a reason, is not read; so is
  why a Bundesrat committee reported as it did, maintainer, 06.12.2026:
  „Nicht veröffentlicht" claimed an absence nobody had checked). In the
  Nationalrat's, which agreed to the Übermittlung: what the
  Volksanwaltschaft did. A Volksbegehren's Unterstützung and Eintragung
  before it arrives stood here as a gap in the Einlangen's section
  („Nicht im Monitor") until 08.12.2026; since then they are a station of
  their own („The rail is the page's table of contents", below). In the
  last section of the course, the subject
  committee's on a forwarded item: what became of the Anliegen after the
  Nationalrat („Nicht veröffentlicht": no source links a later law to it). What a subject committee did where its
  record carries no entry stays that section's note. A stage no pattern
  recognises is a gap of the course as a whole and closes the state card
  under the rail („Nicht im Monitor", as the EU Citizens' Initiative's
  unknown steps). Until then the gaps stood together in a last chapter,
  „Was diese Seite nicht zeigt" (`#nicht-gezeigt`; the anchor now stands
  on the gaps of the course's last section), the one chapter of a
  detail page that was no step of the rail, far from the facts it
  qualified; `/rechtslage` lost „Was diese Seite nicht sagt" for the same
  reason on 04.12.2026. Accepted: the gap of what came after stands, on an
  item still in its committee, before that section's Stellungnahmen, so
  that no sentence moves when they load in the browser.
- **A period's end is said from the period, not from a field.** A
  Bürgerinitiative is carried over and links its successor; a Petition
  never is and simply stops.
- **A carried Bürgerinitiative or Volksbegehren is a row of its new
  period** (07.12.2026, maintainer). Parliament files it under a new
  number („Neuverteilung gem. § 21 Abs. 1a GOG-NR"), and its day of
  arrival is the day the new period took it up (24.10.2024 for XXVIII).
  The list counts it in that period and says so: the count line names
  how many after the period („(18 aus der XXVII. GP übernommen)", under
  „Alle" per kind, in one bracket after the Bundesrat's „davon …", which
  follows the total it is a share of), and the row
  says „· aus der XXVII. GP" after its citation. A span of the reader's
  own counts only what arrived in it: a carried item is left out of the
  rows and the count and named instead („…, nicht in diesem Zeitraum
  eingelangt"). Whether a row was carried comes from the record read for
  its state (`AnliegenRow.carriedFrom`, no request of its own); where that
  record did not arrive for a row taken up on the period's first day (the
  day all 109 carried items in XXV–XXVIII arrived, and no other), or names
  a predecessor whose link does not read, the line says „bei N nicht lesbar, ob übernommen" and counts it neither
  way. The Petitionen an den Bundesrat's own carrying over
  (`bundesratCarriedOver`) is another thing and keeps its words.
- **The count line names no period** (13.12.2026, maintainer): „43
  Volksbegehren", „65 Anliegen", not „… in der XXVII.
  Gesetzgebungsperiode", since the select „Zeitraum" right above says it.
  The line stays: it is a live region, and a screen reader hears from it
  what a filter or the search left. A span of the reader's own keeps
  „eingelangt" with its days (the day the span counts by), and the
  Bundesrat's tab says „in diesem Zeitraum eingelangt" (its rows stand in
  the period they arrived in).
- **Volksbegehren from GP XXII on.** Older records are too thin for a true
  page (15 carry a single stage); the address answers with Parliament's
  link.
- **Petitionen to the Bundesrat are a fourth kind with steps of their own**
  (15.11.2026), at `/bund/bundesratspetitionen/<nr>`: the Bundesrat has no
  periods, so none stands before the number; in the API's address and in
  the data „BR" stands where a period does. In the list they
  stand in the period they arrived in, under „Alle" and on their own tab
  alike (07.12.2026, maintainer's decision; the tab listed all of them,
  whatever the period, until then, and counted them apart from „Alle"):
  one list counts the same petitions one way, as `/laender/alle` files a Land's
  draft by the Bund's period. An empty tab says the period holds none and
  points to the period of the newest one (the running period has none; the
  newest arrived on 05.04.2024). One whose day lies before the list's
  first period is named with its link where the list reaches back to that
  first day („Nicht im Monitor"); 15/PET-BR (10.04.1997) was the one until
  the list reached back to GP XX (12.12.2026), and now stands in XX. In the running
  period an older one that is still open stands too, under both tabs and
  in the count of `/bund`'s heading (the homepage's door's until
  10.12.2026), and the count line says how many came from an
  earlier period (`bundesratCarriedOver`): no period ends a Petition an den
  Bundesrat, and open deadlines are carried over likewise
  (`docs/decisions/framing.md`). One whose participation was not read is
  carried over as well, so the list says „nicht lesbar" and never „keine
  offen" without proof. A petition without a day of arrival stands in no
  period and is counted as such. None of these applied on 07.12.2026. They end in „Übermittlung an das Bundeskanzleramt /
  Bundesministerium", a step the Nationalrat's rail does not have, in a
  report the Bundesrat takes note of, or as withdrawn (§ 16 Abs. 5 GO-BR).
  The addressee
  is printed only where it matches „das Bundeskanzleramt" or „das
  Bundesministerium für …"; otherwise „eine Stelle der Bundesverwaltung".
  What the administration did with a petition is not in the record, and
  the page says so in the committee's section, where the Übermittlung
  stands, as it says there why the committee reported as it did; what
  became of the petition after the Bundesrat stands in the course's last
  section. The member of the Bundesrat who handed a petition in is named
  with the Klub, as in the Nationalrat (08.12.2026); the Berichterstatter
  of the plenary's „Berichterstattung durch …" is not, because no page
  shows that step, and the movers of an Entschließungsantrag stay unnamed
  as a group's act.
- **The section is called „Anliegen an den Bund"** (11.12.2026), the pair
  of „Entwürfe des Bundes" as „Anliegen an die EU" is the EU's; „Anliegen
  an das Parlament" from 15.11.2026, when the Bundesrat's petitions made
  „Anliegen an den Nationalrat" false (one constant, `ANLIEGEN_SECTION_DE`);
  sentences about the Nationalrat keep its name.
- **Under a level's heading a list is named by what it holds** (maintainer,
  11.12.2026; `LEVEL_SECTION_NAME_DE`): on `/bund`, `/eu`, `/laender`,
  `/wege` and `/suche` the heading „Bund", „EU" or „Länder" stands right
  above, so the lists read „Entwürfe" and „Anliegen" (the EU's „Vorhaben"
  and „Anliegen"), and the head's link to the whole list „Alle Entwürfe"
  (11.12.2026; „Alle Entwürfe des Bundes, auch abgeschlossene" until
  then). Where the name stands alone, the page's H1 and title, a back
  link, it is the full one
  (`LEVEL_PAGE_NAME_DE`). The list's address is `/bund/anliegen`
  since 10.12.2026 (`BUND_ANLIEGEN_PATH`; `/anliegen` until then, which now
  answers 301), and an Anliegen's page stands beside it by its kind, as
  `/bund/petitionen/<gp>/<nr>` (`anliegenPath`; below `/anliegen` until
  25.12.2026). The four kinds are four thin pages of one component,
  `AnliegenPage`.
- **The list offers GP XX to the running period** (12.12.2026; XXII from
  15.11.2026), the periods the reader is measured on; there the
  Sammelbericht is a stage of its own in six spellings („Sammelbericht über
  die Petitionen Nr. … (N d.B.)", GP XXI's „SAMMELBERICHT des Ausschusses …
  (N d.B.)"). XX and XXI read with one stage unread in 217 items (4/PET XX:
  a Zuweisung to a third committee on the day the plenary took note of the
  subject committee's report, which no other stage explains; the page says
  a step could not be read). **Not XIX:** its 29 records carry no status,
  their committee sittings lack the sitting's number, and they stop after
  the committee, while in XX–XXII every item with an Abstandnahme goes on
  to the Sammelbericht and the plenary; its records end early, and a list
  of it would call items open or ended on steps the record does not hold.
  XVIII and XVII hold no Petition or Bürgerinitiative in list 101. The
  Volksbegehren keep their own first period (XXII, `VOLKSBEGEHREN_FIRST_GP`;
  equal to the list's until 12.12.2026). A view of XX or XXI under „Alle" says so in the box's head, and
  the Volksbegehren's tab there says it in place of „kein Volksbegehren"
  („Nicht im Monitor: Volksbegehren vor der XXII. Gesetzgebungsperiode; …",
  `anliegenVolksbegehrenBeforeDe`). `/zahlen`'s count of the ways keeps
  XXII as its first period (`WEGE_NUTZUNG_FIRST_GP`, moved with the list
  until then): its record counts XXII on, and XX and XXI wait for a new
  run and the maintainer's decision. In an ended period „Nur offene" is unavailable and says why, and
  the records take the long TTL of settled periods (`-settled-v6` since
  12.12.2026: the reducer cuts the names of a members' Abänderungsantrag).
- **A 0 from before Parliament recorded a count is no count** (12.12.2026,
  maintainer; `ANLIEGEN_COUNT_FIRST_GP`, `anliegenCountState`).
  Measured over the list's records: no Petition or Bürgerinitiative before
  GP XXIV has an electronic Unterstützung (0 of 407 in XX–XXIII; the first
  dated 26.02.2010), none before XXII a Stellungnahme (the first
  11.06.2003). There a 0 says nothing was recorded, not that nobody
  supported or wrote. A Petition an den Bundesrat is read by the period it
  arrived in: the eight before XXIV all hold 0 Unterstützungen, the first
  above 0 arrived on 17.06.2009 (26/PET-BR, XXIV); 15/PET-BR (1997) also
  falls before XXII. Where no row in view has a value for a count, the
  list draws no column for it and offers no order by it
  (`anliegenCountColumns`, `anliegenSortIn`; an old link's order falls back
  to the last step), as the Länder's list draws no „Stellungnahmen"
  (`lists.md`); where some do, a row without one says „nicht verzeichnet".
  While such a row is in view the box's head says why, in one sentence
  for both counts (12.12.2026, maintainer: five lines stood above the
  rows; one source, one cause, one lead word) and after what failed just
  now („Nicht veröffentlicht: Unterstützungen und Stellungnahmen; das
  Parlament verzeichnet Stellungnahmen erst ab der XXII., elektronische
  Unterstützungen erst ab der XXIV. Gesetzgebungsperiode.",
  `anliegenCountsUnrecordedDe`). Under an order by
  that count such rows stand last, like a count not read, and the head's
  sentence says so after its reason, in the same line („…
  Gesetzgebungsperiode; 3 Anliegen ohne verzeichnete Unterstützungen
  stehen am Ende.", 13.12.2026, maintainer: a line of its own about the
  same rows made the head a stack of notes). On the item's page the count's row
  carries that sentence in place of the count: the Unterstützungen in
  „Eingebracht", the Stellungnahmen in the section that counts them
  (`anliegenStatementsAt`). A count above 0 always stands; inside the
  first period an item older than the first record keeps its 0, as does a
  Bundesrat petition without a day of arrival. Volksbegehren are not
  touched by this rule but by the next.
- **A Volksbegehren's 0 Stellungnahmen before 01.08.2021 is „nicht
  möglich"** (13.12.2026, maintainer; `AnliegenRow.predatesFiling`). § 23b
  Abs. 1 GOG-NR names Volksbegehren beside the Vorlagen, so the Vorlagen'
  rule applies (`parliament.md`, „Before 01.08.2021 no Stellungnahme was
  possible"): a period that ended before that day, or the record's flag
  „9 Begutachtung erst ab 1.8.2021". Measured on 12.12.2026: every
  Volksbegehren of XXII–XXVI holds 0 (10 of 10); in XXVII the five that
  hold 0 and arrived before 2022 all carry the flag (345–348 and 772 d.B.),
  and so do 771 and 773 d.B., which hold 1 and 109: the flag dates the
  item's arrival, not the end of its time in the house. So only a 0 reads
  as not possible; a count above 0 stands. In the list the cell is an en
  dash („nicht möglich" in words, as a Volksbegehren's Unterstützungen),
  the box's head says the Vorlage's sentence once while such a row is in
  view („Stellungnahmen an den Nationalrat waren erst ab 01.08.2021
  möglich.", `anliegenStatementsImpossibleDe`), an order by Stellungnahmen
  sets such rows last and adds that to the same line („…; 5 Volksbegehren
  stehen deshalb am Ende.", maintainer, 13.12.2026: „ohne Stellungnahmen"
  read as nobody having filed), and a column of nothing but such rows
  is not drawn. On the item's page the row reads „Stellungnahmen: erst ab
  01.08.2021 möglich"; the Stellungnahmen's panel is not drawn for a closed
  item without any, so the row says it alone. The Stellungnahmen route
  answers `predatesFiling` for a Volksbegehren too (`stellungnahmen.get.ts`),
  for whoever reads the API. A row whose record did not arrive in a period
  that straddles the day (GP XXVII) cannot tell a 0 from „not possible",
  and says „nicht abrufbar" rather than 0. The day itself stands once,
  `SECOND_ROUND_FROM` (`shared/utils/secondRound.ts`). No lead word:
  nothing is missing, the procedure did not allow it.
- **Members of the Nationalrat are cut from the record where no page
  names them,** not only private persons: their names stand in their
  motions („Antrag der Abgeordneten …", a group's act) and in two titles
  („überreicht vom Abgeordneten …"; the presenters are named from
  `names[]` instead, since 08.12.2026).
- **The plenary's vote on the Sammelbericht is the one shown,** on a
  forwarded item too, never a later vote on the subject committee's report.
  What the plenary did with the subject committee's report is not read.
- **Licence.** Parliament's datasets „Petitionen" and „Bürgerinitiativen"
  are CC BY 4.0 for the result lists and the items' pages; everything about
  Stellungnahmen is excluded there too. The numbers of Unterstützungen are
  read as covered, statements are shown as on a Regierungsvorlage. Both
  readings are ours; the question to the Parlamentsdirektion is still to
  be asked, and the answer may change what is shown. Volksbegehren have no
  dataset and their pages no licence; the monitor shows title, dates and
  steps from them, and since 08.12.2026 the speeches of their debates
  (maintainer's decision, option a of
  `docs/research/debatte-um-entwuerfe.md`): who spoke when, with Klub and
  page, read as facts, not as a work, as `/quellen` says. Rejected the
  same day: reading the speeches from the sitting's own page (CC BY 4.0;
  one more request per sitting, and that its list equals the item's is
  not checked) and showing none on a Volksbegehren until Parliament
  answers. The same question to the Parlamentsdirektion covers it.
- **No feed in the first release;** later one of its own, dated by
  Einlangen, so the drafts' feed keeps its meaning.
- **Every Anliegen endpoint answers within a stated time** (15.11.2026):
  the list within 20 s for lists and records together, one item within
  10 s. What is late is said, never guessed: a kind
  whose list did not arrive is „konnte nicht gelesen werden", a row whose
  record did not arrive is „Stand nicht gelesen", counts are „nicht
  abrufbar"; a record that does not arrive is a 504. Late reads still fill
  the cache, so the next call is complete. Not built: rows first and states
  after, because the list sorts by the last step and would reorder while
  loading.
- **The rail is the page's table of contents** (15.11.2026), as on a
  draft's page. Each row shows a summary, the outcome or the date, plain
  and without a link of its own, and links to the section of the same name
  (`anliegenRail`, `anliegenSections`, one step list for both). The section
  holds the rest: sittings, requests, vote, the report's link, the notes.
  The committee's ending is an event in the committee's row,
  not a row of its own. A step reached with nothing beyond its summary
  gets no section and no link: a Volksbegehren's Erste Lesung until its
  debate or an article gives it something to show, under its frame
  (08.12.2026, next rule). The Einbringung's section
  holds the documents, the Unterstützungen and their door; the committee's
  the Stellungnahmen and theirs, because the statements the committee
  requests stand in the same list. „Stellungnahmen: 0" is a row only where
  no table counts them. No „Beteiligung" box.
- **A Volksbegehren's rail starts at the Innenministerium** (08.12.2026,
  maintainer; `registrationStep`): „Eintragung", before „Eingelangt", for
  the Unterstützungserklärungen and the Eintragungsverfahren, the larger
  part of its way, which the rail left out by starting where Parliament's
  record does. Reached on every followed Volksbegehren, its summary „beim
  Bundesministerium für Inneres", and since the same day (maintainer's
  decisions 1A, 2A, 3A of `docs/research/volksbegehren-eintragung.md`)
  the count: the Bundeswahlbehörde's total of gültige Eintragungen with
  the Unterstützungserklärungen and its share of those entitled to vote,
  read from the Beilage the page already reads (`volksbegehrenResult`; all
  53, each equal to the ministry's table), credited „Bundeswahlbehörde, in
  der Beilage". The Eintragungszeitraum stays a row linking the ministry's
  table, which states no licence; the split per Land and of the
  Unterstützungserklärungen is not shown. Where no result is read, one row
  „Ergebnis" links the table.
- **What an Anliegen is about stands under its title, in Parliament's
  topics and, for a Volksbegehren, in its own words** (08.12.2026). Parliament
  writes no Kurzinformation for an Anliegen, and the record's
  `description` is the title again with the presenting member's name. So:
  the topics as one line, as on a Ministerialentwurf (`anliegenTopicLine`),
  each a link into `/bund/anliegen` under that topic in the item's period (a
  Petition an den Bundesrat's: the one it arrived in), since the list
  filters by topic too (`docs/decisions/lists.md`, „Topics"); and never
  „Parlament und Demokratie" (`anliegenOwnTopics`), because Parliament gives
  it to every Anliegen (1,214 of 1,214) and it names the kind of item, not
  its subject. Where it is the only topic (31), the item has no line: 20/PET
  XXVIII, on Gewaltschutz after a separation, carries it alone. The reduced
  record keeps the labels alone (`reduceAnliegenContent`). A
  Volksbegehren's lead is the demand from its Beilage
  (`volksbegehrenWortlaut.ts`, `SummaryLead` labelled „Wortlaut", „mehr im
  Volksbegehren" opening the Beilage until the same day, then „mehr" to
  the sub-section „Wortlaut" in „Eingelangt", which holds the whole demand
  (maintainer: what there is to read stands on our side)): read on 53 of the 54 of GP
  XXII–XXVIII, the 54th a PDF. Section „2." of a Beilage names the
  Bevollmächtigte, private persons, so the reader stops before it and the
  Beilage is fetched outside the shared document cache, which keeps a page
  whole; only the demand, the result's numbers and a refusal's reason are
  cached (`volksbegehren-beilage-v4`). A lead that is late, or whose
  Beilage failed or is a PDF only, is no gap: the lead is no step. A
  demand the reader refused is one (below).
  The maintainer decided all of this on 08.12.2026: the tag left out, the
  lead shipped on our reading that a Beilage of the Nationalrat is an
  official text (no licence is claimed on `/quellen`), and a demand that
  names a holder of public office kept as the initiators wrote it (2079
  d.B. XXVII names the Bundeskanzler). All 53 demands were read whole that
  day by the AI assistant of the session, not by a person: it found no
  private person named in any. **A new Volksbegehren's demand goes onto its
  page unread, behind guards** (maintainer, 08.12.2026): no rule tells a
  name from a noun in German, so the reader refuses a demand whose shape
  says the cut went wrong: one that ran to the document's end instead of
  „Begründung" or section „2.", one over 1,500 characters (the longest of
  the 53: 1,123), one with a street address, „geb.", „wohnhaft" or a
  „Stellvertret…" (`guardOf`). Such a Volksbegehren shows its count and
  no Wortlaut. All 53 pass. **A refusal is said three ways** (maintainer,
  08.12.2026), each from the detail's `wortlautUnreadable` and its reason
  (`WortlautRefusal`: no opening sentence, no demand, no boundary, too
  long, an address, a personal mark): the server logs it once, when the
  Beilage is read; the page says „Nicht lesbar: der Wortlaut dieses
  Volksbegehrens; er steht in der Beilage." in „Eingelangt"; and the
  Uptime workflow asks the detail of every Volksbegehren of the running
  period and opens an issue labelled `volksbegehren-wortlaut`, comments
  on it when a further one is refused (with a mention) or one it names is
  refused by another guard (without one), keeps naming one that did not
  answer with its old reason, and closes it only on proof: when every
  Volksbegehren it names was read and taken in that run. A list or
  a Beilage that did not answer opens and closes nothing. A refused Wortlaut is a reading that
  failed, so it is a gap, as a late lead is not. What the guards do not catch is a name
  inside a demand of the right shape: in 53 none, and the text is already
  public in Parliament's Beilage; the price, accepted, is that such a name
  would stand until someone sees it. Rejected the same day: a list of
  Beilagen read by a person before their Wortlaut shows (a few minutes
  about ten times a year), and removing the Wortlaut. 1798 d.B. XXVII carries its
  paragraph twice in Parliament's file, the first copy without its „ü";
  the lead shows it as the file has it. **The Begründung is not shown**
  (maintainer, 08.12.2026): a median of 2,500 characters and up to 79,000
  (2074 d.B. XXVII), quotations of third parties, and 2173 d.B. XXVII names
  a crime victim, a private person, by her first name; every one would
  have to be read by hand, new ones included. A row of the Einlangen's
  frame says where it stands, „Begründung: in der Beilage des Parlaments"
  (`elsewhereRows`, only where one follows the demand; `docs/decisions/ui.md`,
  „What exists elsewhere is a row of the facts frame").
  **Not built: a lead from a Petition's or a Bürgerinitiative's own text**
  (maintainer, 08.12.2026; to be taken up with the question to the
  Parlamentsdirektion on Stellungnahmen, which is the same question).
  It is the petitioners' work, not an official one, Parliament's licence
  names the lists and Geschichtsseiten, not the documents, the text ends
  in the Erstunterzeichner's name, and every extract would have to be
  read for names, new items included. Measured for it on 08.12.2026 over the text
  versions of GP XXV–XXVIII: a Bürgerinitiative has an „Anliegen" heading
  in 197 of 227 texts (71 more are scans only), a Petition in 2 of 314.
- **The debates in plenary and the Parlamentskorrespondenz's articles
  stand at the step where they happened** (08.12.2026; the reading in
  `parliament.md`, the form in `ui.md`). The record's speakers' tables, a
  debate's protocol pages and the articles are kept in the reduced record
  (`reduceAnliegenContent`; cache `anliegen-gegenstand-v6`,
  `-settled-v5`, `-br-v4`, the same day): each table rebuilt through the
  gate of `debates.ts`, so a speaker's name is kept only beside a link to
  their page at Parliament and every other cell keeps its club or nothing;
  the protocol pages only on the stage „N. Sitzung: Debatte"; the articles
  cut to date, title, link and `additional`. The Erstunterzeichner, the
  addressees of requests and the movers of motions stay out as before
  (tests: `anliegenCourse.test.ts`, „keeps a speaker only by the /person/
  gate", `anliegenDebate.test.ts`). Until that day the reducer dropped the
  tables. Placing (`anliegenStepOfRecord`): the arrival's phase is the
  Einbringung (or the Einlangen), the committee's the committee — on a
  forwarded item the Fachausschuss from the day it was assigned —, the
  plenary's the Nationalrat, a Volksbegehren's first reading its own step,
  and for a Petition an den Bundesrat the Bundesrat's three phases its
  three steps. What finds no step of the item, or a step without a
  section, stands at the end of the last section („Weitere Meldungen"),
  never dropped — a debate as much as an article, under the same heading
  (08.12.2026, review: an unplaced debate stood as a plain „Debatte" fold
  there and read as the last step's). Over the 1,181 cached records with a Verlauf: 911 with a
  debate (983 in the Nationalrat's plenary, 14 first readings, 9 in the
  Bundesrat), 1,114 with articles, 81 of 4,006 articles at no step.
  Each article's section heading is read as on a draft's page, all of
  an Anliegen's articles (22.12.2026, `parliament.md`, „An article shows
  the heading of its section").
- **Whether a committee heard Auskunftspersonen, at the committee's step**
  (08.12.2026; the rule and what is kept in `parliament.md`, the form in
  `ui.md`). Read by the service, not the reader (`AnliegenDetail.hearings`,
  beside list 143 within the page's budget): a Volksbegehren's committee
  by its report, a Petition's or Bürgerinitiative's Ausschuss für
  Petitionen und Bürgerinitiativen by the Sammelbericht that reported its
  Erledigung, a subject committee by its report. A Sammelbericht covers up
  to 21 items and its hearing paragraph names the ones heard („Zu den
  Petitionen Nr. 28, 77, 80, 88 und 90 wurde … eine Anhörung …
  abgehalten", 1632 d.B. XXVII; „Zur neu verteilten Bürgerinitiative 1/BI",
  65 d.B. XXVIII; „TOP 2: 3/BI" in the guest list, 274 d.B. XXVIII), so it
  counts for an item only where that paragraph or a „TOP" line of its list
  names it: 16 of the 222 items of the Sammelberichte in XXVII and XXVIII.
  The same hearing is named again in later Sammelberichte, and the numbers
  differ once (1632 d.B. „Nr. 28", the three after it „Nr. 27"); the page
  follows the item's own report. Where it says heard: under „Beratung" with
  the Sammelbericht as its source, or under „Bericht" of a Volksbegehren's
  or subject committee's step. A report not read is a gap of that step,
  under the same row.
  A Petition an den Bundesrat's reports are the Bundesrat's and are not
  read. The page's Stellungnahmen (`stellungnahmen.get.ts`) check the item
  by its record alone (`requireAnliegenRecord`, 08.12.2026, review), not
  by the whole page: they wait neither for list 143 nor for the reports.
  The gap „warum der Ausschuss zur Kenntnis genommen hat" says since
  then that the monitor does not look for a reason in the Sammelbericht,
  no longer that it does not read it.

## Measured figures

### Anliegen an den Nationalrat

| What | Value | Sample, date |
|---|---|---|
| How the committee ended an item | 354 Kenntnisnahme im Ausschuss, 122 Zuweisung an einen Fachausschuss, no third way | 616 items, GP XXV–XXVIII · 15.11.2026 |
| What a subject committee did with a forwarded item | 34 no entry, 15 report, 10 last adjourned | 59 items, GP XXVI and XXVII · 15.11.2026 |
| The two flags against each other and against list 143's `AKTIV` | never differ (44 open, 572 closed); `AKTIV` agrees on 65 of 65 | 616 items; GP XXVIII · 15.11.2026 |
| When the window closes | closed on exactly the 21 whose Kenntnisnahme the plenary has taken note of; open on all 8 forwarded | 65 items, GP XXVIII · 15.11.2026 |
| Requests of the committee for a statement | 1,796, addressee free text, 222 with a person behind „;" | 616 items · 15.11.2026 |
| Stages the reader does not recognise | 2 of 1,100 Petitionen and Bürgerinitiativen of GP XXII–XXVIII („Abstandnahme von der weiteren Verhandlung", „Änderung der Vorlage"), 4 of 85 Volksbegehren | whole corpus · 15.11.2026 |
| The same, GP XX and XXI, before and after the forms of 12.12.2026 were read | before: XX 67 of 85 items fully read, XXI 113 of 132; after: XX 84 of 85 (one Zuweisung to a third committee, 4/PET XX), XXI 132 of 132; XXII 124 of 124 (its Abstandnahme read) | `pnpm corpus:anliegen -- --gp XX`, `XXI`, `XXII` · 12.12.2026 |
| An Abstandnahme von der weiteren Verhandlung and what follows | 20 items in XX–XXII (14, 5, 1), every one with the Sammelbericht and the plenary taking note; 7 in XIX, none with anything after it | records in `.cache/anliegen` · 12.12.2026 |
| Names in anything assembled or cached, all periods and kinds | 0 of 1,427 named and 20,179 linked persons | 1,227 records · 15.11.2026 |
| The same for GP XX and XXI, through `reduceAnliegenContent` | 315 `names[]` entries kept, each with its `/person/` link; 0 movers' names left uncut („… der Abgeordneten (gekürzt)“); 0 titles with „überreicht vom“ | 229 records in `.cache/anliegen` · 12.12.2026 |
| Speakers in the reduced record and the detail | every speech whose cell links `/person/<n>` named (all of them in the cache); a cell without that link names nobody; the reduced record reads to the same debates and articles as Parliament's on 1,181 of 1,181 | 1,181 records with a Verlauf · 08.12.2026 |
| Erstunterzeichner names in anything assembled or cached | 0 of 300 | 701 records · 15.11.2026 |
| Names on Bundesrat petitions (members handing in, Berichterstatter, movers) in the reduced record or the detail | 0 of 113, full name or surname | 42 records · 15.11.2026 |
| Anliegen list, cold | running period 3.8 s (70 + 42 records), GP XXVII 14.6 s (265 + 42); warm under 0.1 s | Parliament answering in about 1 s · 15.11.2026 |
| Volksbegehren in the Nationalrat | 85 rows; 59 Kenntnisnahme (11 with an Entschließung), 15 with one stage only (GP X–XVIII) | all periods · 15.11.2026 |
| Petitionen to the Bundesrat | 42; 31 forwarded to the Bundeskanzleramt or a ministry, 10 report taken note of, 1 withdrawn (§ 16 Abs. 5 GO-BR); no stage unread | all · 15.11.2026 |
| List 101's date column on these items | the day of arrival on 287 of 287, not the last treatment | GP XXVII and XXVIII · 15.11.2026 |
