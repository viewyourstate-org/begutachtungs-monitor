---
paths:
  - "server/utils/parliament/{privacy,list142,orgAllowlist,organisations,lastgood}.ts"
  - "server/plugins/lastGoodStatements.ts"
  - "server/utils/zaehlung/**"
  - "scripts/audit/classifier.ts"
  - "server/utils/annex/annexSource.ts"
  - "app/pages/{impressum,datenschutz,quellen,ueber,zugriffe,feedback}.vue"
  - "app/pages/vision/**"
  - "shared/utils/siteFeedback*.ts"
  - "shared/utils/{sitePages,sectionClaims}.ts"
  - "server/utils/http/{rateLimit,limiters}.ts"
  - "server/utils/siteFeedback/**"
  - "server/api/site-feedback.post.ts"
  - "scripts/feedback/**"
  - "server/plugins/zaehlung.ts"
  - "server/api/zugriffe.get.ts"
  - "server/api/stellungnahmen/**"
---

# Privacy, licences and the prose pages

Who is named and who is not, which licence covers what, and which prose page
says which fact. The legal locks themselves stand in CLAUDE.md, „Legal". What
an entry holds, and the other areas: `docs/decisions.md`.

## The prose pages and the monitor's own texts

- **Each of the prose pages has one job, and a fact stands on one of them**
  (16.11.2026). `/impressum`: the disclosure under § 25 MedienG. `/quellen`:
  which source is read and under which licence, one entry per source.
  `/datenschutz`: what is processed, and in `#names` who is named and
  who is not, for every source. `/vision` and its two parts (23.12.2026, in
  the place of `/datenlage`): what the Bund and the Länder publish about a
  law and what the monitor aims at; the one place that states a goal
  (`vision.md`). The Blattlinie in the Impressum names it as the one
  exception to „empfiehlt keine Positionen" (maintainer, 25.12.2026).
  `/genauigkeit` (19.11.2026): how the monitor's comparisons are checked,
  how often they hold, and which faults the checks do not catch — what the
  monitor makes of a source, beside what the source publishes. The short
  „Methode" at each comparison stays, because it is about that document, and
  links there for the measurement.
  `/zahlen` (28.11.2026): the conditions for taking part, counted for
  a Gesetzgebungsperiode against their official yardsticks and by ministry
  (by ministry since 16.12.2026, `docs/decisions/framing.md`,
  „„Nach Ministerium" goes live …"), the time the laws without a
  Begutachtung had in Parliament against GRECO's recommendation i
  (06.12.2026), and the Anträge by the Klubs that moved them against the
  same recommendation (once that section is live, `KLUBS_SECTION_LIVE`,
  `docs/decisions/framing.md`, „The Anträge in the Nationalrat by the Klubs
  that moved them"), with how they were counted; a dated count, where the pages of the drafts
  show the running state (`docs/decisions/framing.md`).
  `/rechtslage` (29.11.2026): what constitution and law require of a
  Begutachtung, and since 04.12.2026 how people can demand a law or vote on
  one, for the Bund and each Land, every provision read at the RIS and
  linked, each table crediting the RIS; until then a step of `/datenlage`.
  `/daten`
  (29.11.2026): the header's way to the pages about the data, one line each,
  and no fact of its own. `/feedback` (30.11.2026): what readers wrote to
  the monitor, as rewrites, and what became of it, and since 22.12.2026
  what changed on the monitor; what is stored and for
  how long stands on `/datenschutz#feedback`, and `/feedback` links there.
  `/ueber`: what the monitor is, its limits, how to subscribe and support.
  The others link there instead of repeating it: a fact stated in two
  places drifts apart, as the licences on `/ueber` and in the Impressum
  did. `/impressum#license` stays as a short section, because a fragment
  cannot be redirected and the old `#imp-license` is linked from outside
  (`docs/decisions/foundations.md`, „A section's anchor does not repeat its
  page").
- **The Medieninhaber and controller is the Verein** (25.11.2026, decided by
  the maintainer; before, the maintainer as a private person). Its name,
  register number, address and board stand once, in
  `app/utils/publisher.ts`; `/impressum#owner` and `/datenschutz#controller`
  render the same block from it (`PublisherAddress`). The board is named
  because § 25 Abs. 2 MedienG asks a Verein that is Medieninhaber for its
  board and its purpose: a deliberate exception to „no personal data in the
  repository", like the address. The purpose stands in `/impressum#purpose`
  in the statutes' own words and whole: a shortened purpose would be our
  reading of it. The rule of representation is not repeated: the register
  carries it in full. The maintainer pays the running costs
  privately for now, and while the Verein has no bank account donations go
  to him as a private person. `/impressum#shares`, `/ueber#support` and
  `/datenschutz#donations` say that in the same words; the three change
  together.
- **The monitor's own texts are CC BY 4.0** (16.11.2026, decided by the
  maintainer; `/quellen#eigene-texte`): explanations, method texts, the
  descriptions of routes and of the Rechtslage, the vision (since
  23.12.2026, in the place of the Datenlage; the Rechtslage named
  29.11.2026, maintainer, when it left the Datenlage for a page of its own;
  „zu Begutachtung und Volksrechten" since 04.12.2026, maintainer, when it
  took up the Volksrechte; the provisions it quotes are official texts and
  outside the grant). Not
  the material of the sources, which keeps its own terms, and not the name
  or the § mark. The
  code stays AGPL-3.0-or-later. The grant cannot be withdrawn for what was
  published under it.
- **A person reads every text a reader sees before it goes live, and
  `/ueber` says „gelesen"** (29.11.2026, decided by the maintainer). The
  paragraph on `/ueber` about the AI assistant ends „Jeden Text dieser
  Website hat ein Mensch gelesen; verantwortet wird er vom Medieninhaber."
  It said „geprüft" until then. „Gelesen" is what happens: a person reads
  the text and answers for it. „Geprüft" claimed more, that a person held
  each fact against its source. It stays in the sentence before it, on what
  a Regierungsvorlage says it took up: that reading a person did check.
  The sentence is a standing claim and the paragraph rests on it (the
  comment at the paragraph in `app/pages/ueber.vue`), so one unread text
  makes it untrue. Therefore every handover names each new or changed text
  a reader sees, with its wording (`.claude/skills/ui-handoff`), and none
  goes live unread. Rejected the same day: a weaker sentence („Fast alle
  Texte …"), because the stronger one can be kept by this rule; and a share
  in per cent, which would be an estimate and not a count.

## Privacy

- **No private person is named.** The pipeline filters on the server, before
  anything reaches the SSR payload. When in doubt a submitter is a person: an
  organisation shown as „Privatperson" is a cosmetic bug, a published name is
  a legal risk.
- **What is stored is held against today's classifier too:** a record
  outlives the rules that wrote it. The last list of Stellungnahmen of each
  draft stays on the server as a file (`parliament/lastgood.ts`). A name in
  it is served only where today's classifier prints it (22.10.2026), and at
  every start the names it withholds are deleted from the files (25.12.2026,
  maintainer), so a tightening reaches what was stored before it.
- **The naming segment decides.** „Nachname, Vorname; Universität Salzburg"
  is a person with an affiliation. A person attached behind an organisation's
  name is cut off; an e.U. counts as a natural person (§12.14).
- **A dash with a space on both sides ends a part, as a comma does; so does
  a colon** (25.12.2026, `partsOf`). GP XXI to XXV write „<Vorname
  Nachname> - <Verein …>" and „<Organisation> - <Nachname Vorname>" where
  later periods write the semicolon, and no rule read the dash: names of
  persons were printed. Found by reading the printed names of all periods,
  not a sample. Two or three capitalised words beside a dash are a person
  until someone has read them. The organisations named that way stand in
  `ORG_ALLOWLIST`, and `SUBJECT_RE` holds the words that make a part a
  department („Zentrale Dienste - Rechtsangelegenheiten"); such a word is
  never itself a reason to print. What counts as a name (`FULL_NAME`, a name
  typed in capitals, several persons joined by „und") and as a function
  (`FUNCTIONS`) is written once and read in every position: before and
  behind a separator, in brackets, before „e.U.". Where a title stands with
  the first name alone, or in a part of its own, the surname before it is
  cut too (`personPartIndex`). A head that keeps no word of an organisation
  after a cut is a person's, whichever rule cut it.
- **What no rule recognises** (25.12.2026; made-up shapes, no row of list
  142 has one): a surname alone before a dash („<Nachname> - <Verein …>") or
  behind an organisation, since organisations write their short name there
  („Südwind - …", „Clio - …": a rule for it would hide some 270 of them); a
  surname alone behind a department („Sektion Bildung <Nachname>"); a
  surname and a first name as two bare comma parts behind an organisation
  („<Verein>, <Nachname>, <Vorname>"), which read like a list of places; a
  name in lower case behind a function. The branch's review found the other
  gaps by combining made-up names, titles, functions, organisations and
  separators, old rules against new: beside the corpus comparison that is
  the check to repeat, for the corpus shows only what has been filed.
- **A person who writes for an organisation, with nothing between the two,
  is not named; the organisation is** (maintainer, 26.12.2026;
  `writtenFor`): „<Vorname Nachname> für WKO Steiermark", „Bgm. <Vorname
  Nachname> Gemeinde Musterdorf". Neither has a separator, so both were
  printed whole.
  - **The organisation is printed only in its plainest form,** the word for
    a kind of body and one more, or a short name with its Land („WKO
    Steiermark"; `PLAIN_BODY_RE`), and only where the words say for whom
    somebody writes: „für", „namens", „in Vertretung", or a function before
    a first name and a surname. A title alone, a surname alone, „vom", „von
    der", „c/o" and a comma say where somebody belongs. In every other case
    the row is a person's. The first form of the rule printed whatever stood behind the
    writer, and with it a second person („… für WKO Steiermark und <Vorname
    Nachname>"), a cause („für Kinderschutz") or half a name („Technische
    Universität Wien" as „Universität Wien").
  - **What it hides:** an organisation whose own name opens with two
    capitalised words and „für", „von der" or „c/o" („Team Zukunft c/o Verein
    …"), or with a word that is a function's too („Gemeinderat Musterdorf
    ÖVP"). An adjective in „-isch", „-lich", „-ig", „-ial" or „-ional" clears
    it („Technisches Büro für …"), one in „-er" does not: Fischer. One in
    list 142 was hidden; it stands in `ORG_ALLOWLIST`.
  - **What no rule tells apart:** a bare name with nothing before it and no
    „für" („<Vorname Nachname> WKO Steiermark"), which „Aktion Beispiel
    Österreich" is too; a surname alone before „für"; a name behind a
    function no rule knows („Obfraustv.") or before one („<Vorname
    Nachname> Obfrau des Vereins …").
  - **Checked:** no row of list 142 moves (73,406 rows flagged as an
    institution's, GP XX to XXVIII, every kind of item), and none of the
    2,070 cached rows of Burgenland, Oberösterreich and Tirol.
    Made-up strings, old rules against new: of 207,360 with one writer,
    31,192 printed a person before and 16,859 do now; of 103,950 with a
    second person beside the organisation, 28,703 and 9,219. None is new in
    either. The second set is the one that caught the first form. Of 1.2
    million put together at random, 39,054 no longer print a person and 268
    newly do, all of them long ones with two persons or more that nobody is
    likely to write; most hold „Vizebgm.", which counts as a function since
    then.
  - **An organisation whose last word is a surname** („Verein Beispiel")
    is no different from any other to a rule, and is printed.
- **An office beside a bare name is a person,** in whatever order the two
  stand: „Landesvolksanwältin <Vorname Nachname>" is withheld, while
  „Landesumweltanwalt Tirol" is the office and is named. Only the word for
  the holder counts („…anwalt", „…anwältin", „Ombudsfrau"), never
  „…anwaltschaft": that names the authority, and a two-word place beside it
  reads like a name („Staatsanwaltschaft Wiener Neustadt")
  (`namesOfficeHolder`).
- **The member of the Bundesregierung who transmitted a draft is named, in
  that office** (maintainer, 05.12.2026): the entry of Parliament's
  `content.names[]` marked „Übermittelt von" (`mapInvitedBy`), a holder of
  public office acting in it. A draft's page printed the name before that
  day and `/datenschutz#names` had not said so; it does now. A Vorlage's
  entry gives its ministry (`ministryOf`); an Antrag's and an
  Abänderungsantrag's (since 05.12.2026) give clubs (`moverClubsOf`,
  `amendmentMoverClubsOf`), a group's act; a Petition's presenters are
  named with their Klub since 08.12.2026 (next rule).
- **A holder of public office is named for an act the source records as
  their own; an act the source records as a Klub's is named by the Klub;
  nothing is ever counted or listed per person** (maintainer, 08.12.2026;
  replaces „No deputy of a Landtag is named" of 05.12.2026 and the „never
  a deputy by theirs" of `framing.md`). Office holders are the members of
  the Nationalrat, the Bundesrat and a Landtag, of the Bundesregierung and
  a Landesregierung, and a Staatssekretär; since 08.12.2026 also the
  President of the Rechnungshof and the Volksanwältinnen und Volksanwälte,
  who speak from the Regierungsbank in their office and are elected by the
  Nationalrat. Their own acts, named: a speech
  in plenary, a report as Berichterstatter, a Petition handed in, a vote
  cast as a member without a Klub. A Klub's acts, by the Klub: a vote the
  record gives per Klub, the movers of an Antrag or an Abänderungsantrag
  („… Kolleginnen und Kollegen", signed as a group). Why: the earlier rule
  protected nobody (Parliament publishes these names under CC BY 4.0, in
  the minutes and on video), it hid from a reader what the source shows
  them, and it named a minister in office while it hid a member acting in
  office. The danger it stood for is a scoreboard of persons; that is
  barred where it arises: no figure, ranking, list or page per person,
  and no person in a filter. Private persons stay unnamed (the rule
  above), and so do people heard by a committee as experts or
  Auskunftspersonen, who hold no office by being heard. Legal basis as
  for the minister: Art 6 Abs 1 lit f DSGVO, said on `/datenschutz#names`.
  Until 08.12.2026 the Landtag readers dropped deputies' names
  (`withoutDeputies`, Salzburg's members without a Klub in 7 of 53 votes;
  `withoutRapporteur`, every Tirol committee decision) and a Petition
  showed its presenters' Klubs only (`presentersOf`). Oberösterreich's
  record needs no filter either way: its „Dafür"/„Dagegen" lists hold
  Klubs or „-" only. The other Länder's Landtag records are not read.
- **The titles of the Parlamentskorrespondenz are quoted unchanged, names
  included** (maintainer, 08.12.2026). They are Parliament's own reporting
  on parliamentary business (CC BY 4.0, text included) and almost always
  name office holders; one in the caches names a senior civil servant who
  has died („Fall Pilnacek: …", 322/A and 323/A XXVIII). A quoted title
  could one day name a living private person, so `/datenschutz#names`
  says that titles are quoted unchanged and may name persons Parliament
  reports on, „auch solche ohne öffentliches Amt", and the correction on
  request applies to them. The two absolute sentences („Der Monitor nennt
  keine Privatperson." on `/datenschutz`, „Privatpersonen werden gezählt,
  nie genannt." on `/ueber`) were narrowed to the people who bring in a
  Stellungnahme (maintainer, 08.12.2026, in the branch's review), so no
  quoted title can make them untrue. Rejected: a
  name detector over the titles (it would hide Parliament's wording, and
  its misses would read as a promise kept).
  The headings of an article's sections, shown under its title since
  22.12.2026 (`parliament.md`), follow the same rule (maintainer,
  22.12.2026): the same reporting, quoted unchanged, and
  `/datenschutz#names` names them beside the titles. That holds on an
  Anliegen too, where a heading could name the Erstunterzeichner of a
  Bürgerinitiative as a title already could.
- **A withheld name is withheld everywhere, not only in its row**
  (26.12.2026, `server/utils/laender/statements.ts`, which every Land's
  reader goes through). A Land tells who wrote a Stellungnahme in two more
  places:
  - **The file's address.** Kärnten, Burgenland and Vorarlberg name the file
    after the submitter, and the files of Oberösterreich's
    Verordnungsentwürfe carry a name in words too. A row „Ohne Namen", and
    one whose name leaves out a word of the Land's text (a person was cut
    off it), links the file only where its address is a number or an id
    (Salzburg, Wien, Oberösterreich's Landtag, Tirol's open data); else it
    leads to the Land's page and says „Beim Land". In
    Burgenland that page is the year's list, ten drafts at a time, so the
    draft has to be looked up there: the Land has no address per draft.
    **A named organisation's file can say more than its row**, for a label
    names the person who wrote for it and the row leaves that person out. In
    Vorarlberg the row links the file only where every word of its name
    stands in the printed one (`saysMore` in `vbgVorhaben.ts`): 12 of 163
    named rows lead to the Land's page instead. Not in Burgenland, whose
    archive was read for it on 26.12.2026: of 686 named rows 575 have a file
    name that differs from the printed one, all by abbreviations and file
    numbers, none by a person. The check there would take 575 links away and
    protect nobody.
  - **A document's title.** Steiermark and Tirol file Stellungnahmen among
    the draft's documents, told apart by the title alone. The Land mistypes
    the word („Stellungahme", „Stellungname", „Stellungnahme_…"), and until
    26.12.2026 such a file stood in the document list with its title. In
    Steiermark, 23 of the 676 documents of the closed periods were none, nine
    of them with a private person's name. The word is now known in all these
    spellings, and in Steiermark a file counts as a document only where its
    label names an official paper (`stmkBeilageOf`); any other keeps its
    title to the Land's page. The archive job uses the same word rule.
  Rejected: more spellings alone, because two submitters stood there without
  the word Stellungnahme at all.
- **List 142's institution flag can withhold a name but never publish one on
  its own.** It records how the submitter registered and also marks persons
  and law firms under a lawyer's name (§12.14). `P` hides a name, `I` alone
  publishes nothing, and `ORG_ALLOWLIST` outranks the flag: it is a person's
  statement that a name is an organisation whose staff registered privately
  (`classifySubmitter`).
- **A change to `privacy.ts` is validated by a corpus comparison, not by
  tests:** old against new over every list-142 row, every newly public name
  read by hand. Tests alone have missed real leaks (§12.14). How: classify
  the rows with HEAD's `privacy.ts` (a copy in the scratchpad) and with the
  changed one, for every period whose pages the site serves, over
  `{BEZUG_GP_CODE, BEZUG_ITYP, TYP: ["I"]}` (until 25.12.2026 for the
  current and the previous one, which is how the shapes of XXI to XXV went
  unread; all periods and kinds together are 93,995 rows). That filter
  keeps a period under the 100,000-row cap (GP XXVII/ME: 8,611 rows instead
  of the first 100,000 of 235,864) and still holds every row a rule can
  publish, since the `P` veto hides the rest. Print every newly public string unmasked
  (each must be an organisation) and every newly hidden one with its naming
  segment masked (each should be a person), and repeat until both lists are
  clean. A count of „person-shaped" strings is a floor: short organisation
  names look like persons. `pnpm audit:classifier` finds candidates; it does
  not make this comparison.
- **Above the fetch cap, the rows that are not organisations are not called
  „Privatpersonen":** 955 of the 3,459 person rows in GP XXVIII are
  non-public statements (§12.14).
- **Statement texts and covering letters are linked, never fetched or
  parsed.** Covering letters are mostly scans, and the readable ones name an
  official's personal service address (§12.16). The rule binds the site and
  every script that reads documents in bulk. The full text read the
  Begleitschreiben of the running Begutachtungen from 19.09.2026 and of a
  whole period from 10.12.2026, until the branch review found a snippet
  quoting a ministry's mailbox; it reads none since that day (maintainer,
  `DOCUMENT_ORDER` in `begutSearchService.ts`). A covering letter may be read by
  hand to check a date the sources disagree on (maintainer, 28.11.2026):
  nothing but the date is kept, the file is deleted afterwards, and what the
  letter showed is said in the decision file, not on a page.
- **A Land's own letter that sends out or dates a Begutachtung is read for
  its date and span only** (maintainer, 04.12.2026): Kärnten's cover
  letters of Verordnungsentwürfe (`ktnVoLetter`; the page often names no
  Frist, and 15 of 18 letters state its span, 23.10.2026) and the Landtag
  president's letter (`ktnLandtagLetter`, the day the committee decided);
  neither is read since 24.12.2026 (`foundations.md`).
  Nothing else is kept, the text is not stored, and no name leaves the
  parser. The rule above is written for the covering letters on
  Parliament's side.
- **A file a Land lists without saying what it is may be opened to tell
  whether it is the draft** (maintainer, 05.12.2026). Tirol's
  Informationsregister gives one dataset per Verordnungsentwurf with the
  whole file as its distributions; in the register as recorded on
  23.11.2026 one draft lists 49 files all titled „Dokument", and others
  carry a Geschäftszahl and nothing more. The draft is then found by
  content, among at most eight candidates (`draftByContent`,
  `CONTENT_CANDIDATES`). A candidate that turns out to be something else,
  a letter or a Stellungnahme, is not kept, not shown and not quoted; the
  page links it as the Land lists it. What a title does say decides before
  any file is opened: a Stellungnahme by the word anywhere in the title
  (`tirolVoOf`), and a reply or forwarded mail („AW:", „WG:") is never a
  candidate (`draftCandidates`). The archive job keeps what it takes, so it
  takes no file without a name and no mail
  (`deploy/bin/laender-archive.mjs`, `withheldReason`). This is the edge
  of the rule above, where the publisher gives no title to go by, not an
  exception to it.
- **A Landesregierung's statement to a Landtag may be read** (maintainer,
  04.12.2026). The rule above is written for the statements of citizens and
  organisations, which stay works of their authors
  (`docs/research/amtliche-werke-landesdokumente.md`). The statement a member
  of a Landesregierung sends a Landtag committee on a petition, and the
  Landtag's answer it is attached to, are written for official use and most
  likely free works (§ 7 Abs. 1 UrhG; open, „Open questions"). A reader keeps only what it shows: the
  dates, the committee's sessions, the vote, the outcome, and which office
  gave the statement. Addressees, the clerk and the direct lines in the
  letterhead are dropped on the server, since a petitioner can be a private
  person. Not covered: the petitions themselves, also a municipality's, and
  anything on Parliament's side, where everything about Stellungnahmen is
  excluded from reuse whoever wrote it. A reader built on this says so on
  `/quellen`, which today reads „Stellungnahmen verlinkt er beim Land". The
  exception covers the research reading of these documents as well as a
  reader: the survey of 04.12.2026 read Oberösterreich's 270 answers, 161
  of them with the Landtag's letter online, 133 of those naming and
  attaching a statement (`docs/research/petitionen-laender-und-eu.md`,
  section 4). The letters are text, the attachments mostly text with some
  scanned pages; in a scanned statement the recognised text runs out of
  order, so its date, file number and the petition's number are readable
  and its body is not.
- **A Landtag's register of motions is read as the Landtag's material, a
  free work, for what a row shows** (maintainer, decision 3A of 18.12.2026;
  `server/utils/laender/antraege/`, `docs/research/landtag-initiativantraege.md`).
  Read are the registers of Burgenland, Oberösterreich, Steiermark and
  Vorarlberg. Those of Niederösterreich, Salzburg and Wien were read from
  19.12. to 24.12.2026 and are not now, as Burgenland's and
  Oberösterreich's were not from 24.12. to 26.12.2026 (maintainer;
  `foundations.md`, „A publisher is asked where …"). Of a motion
  that carries a draft law the monitor shows its title, number, dates, state, committee and
  the Klubs the register names, never a deputy's name, and links the
  register's entry. The motion's text is read only to measure what it
  gained before the Kundmachung (decision 4A), by a script, never by the
  site. No register states a licence itself. On data.gv.at the Landtag
  Steiermark licenses the interface the monitor reads under CC BY 4.0, and
  the Vorarlberger Landtag its homepage with the Landtagsinformationssystem
  (both entries read 24.12.2026). Every page saved from Oberösterreich's
  register (24, October and December 2026) links the Land's terms of use,
  which release the Land's pages for reuse with the source named and keep
  the rights of third parties. Burgenland's register and its Landtag's
  Impressum say nothing of reuse. The other terms differ in kind (read
  26.12.2026; Niederösterreich's in November): the Landtag
  Niederösterreich demands a written permission without exception. The
  city of Wien demands consent and exempts its „offiziellen, kostenlosen
  Informationen", and whether the Infodat is among them is open. Salzburg
  states that its pages are protected by copyright and demands no consent.
  The Land Steiermark forbids any use of its Plattform Landesrecht without
  consent, which the monitor does not read. The readers went live under 3A without asking first, the
  question to follow (maintainer, 19.12.2026); from 24.12.2026 the
  question came first for all, and since 26.12.2026 for those whose terms
  demand a consent. `/quellen` says of each register that is read what it
  may be reused under (since 26.12.2026 for four, since 24.12.2026 for two;
  until then that no register states a licence), which
  registers are not read, and that whether
  they may be is not settled with the Landtage (24.12.2026). A motion's
  page of such a register answers 404 with the same reason and a link to
  the register. Whether a motion of deputies is an
  official work is not settled („Open questions"). Kärnten's lists were
  never read by the site, and Tirol's Landtagsevidenz is not
  (`foundations.md`).
- **The site sets no cookie and keeps nothing in the browser but the
  reader's own „Gelesen" marks** (10.12.2026; the marks since 19.12.2026,
  maintainer: storage the reader sets for a function they chose is no
  concern; `app/utils/readMarks.ts`, the one exception to the house rule
  `no-cookie`; `/datenschutz` says so in one line, without a section or a
  legal basis, maintainer: no overexplaining). The
  one cookie until then,
  `quellen`, remembered the Länder a reader had ticked in the homepage's
  boxes; it went with those boxes, when the homepage's lists moved to the
  levels' pages, where every list fixes its own sources. A link that names
  sources in `?quellen=` still works, as an address, not as storage.
- **Page views are counted, visitors are not.** Daily sums per page class and
  referring host; no address, no hash, no cookie, no per-request line
  (§12.65). Fetches of the feed and the calendar are counted apart and
  never added to the page views: readers and calendar apps ask on a timer.
  `/zugriffe` shows every counted day. The oldest day file is
  left out of every figure: counting starts inside that day, so it is always
  cut short (a rule, not a date, so a copy drops its own). A referring host
  is shown only from five visits, summed over the whole history. A Land's
  draft pages are counted per Land too (kept since counting began, shown on
  `/zugriffe` under their row since 18.12.2026, maintainer;
  `/datenschutz#zaehlung` says so): one fixed key per Land (`LAND_CODES`),
  no word of an address.
- **Feed and calendar fetches are counted per subscription too**
  (13.12.2026, maintainer; `server/utils/zaehlung/abos.ts`). The route
  names the subscription once it has checked the address: source,
  ministry, Parliament's half. A ministry's code is kept only when the
  route found the ministry in the period's drafts; any other well-formed
  code, which the routes answer with an empty feed, is written as
  `bund/andere`, so no word from an address reaches the day file and the
  keys stay a closed set. The per-draft deadline files are not split,
  since the key would name the draft. The days before hold the two totals
  alone and are not split after the fact: nothing per request was kept
  to split them from. Fetches count apps, not people, so beside them
  stands the one subscriber figure there is: what a listed feed service
  (Feedly, Inoreader, …) states in its user agent. Such a service counts
  as a program, whatever its user agent says. Its statements are kept per
  service, subscription and day, and the day's figure is their median:
  anyone can claim a figure in a user agent, and a few forged statements
  do not move the median where the largest figure would take the one
  forged; the page says the figure cannot be checked. Known limit: a
  service that fetches two addresses of one subscription (`/feed.xml`
  and `/feed.xml?quelle=bund`) states two figures under one key, and the
  median takes one of them. Rejected: reading a subscriber count from the
  fetches themselves (distinct addresses or apps), which needs exactly the
  per-request identity the count refuses.
- **A filtered list's feed is counted per filter value too** (22.12.2026,
  maintainer; `server/utils/zaehlung/filter.ts`). The route names the keys
  after it has read the list, from the filters the list settled on: one
  key per set value, `<liste>|<param>=<wert>`, each counted once per
  fetch, never the combination of a fetch, which would multiply the keys
  and could single out one subscription. The Länder's lists fold into
  `laender`. Every value comes from a closed set: the parsers' values;
  a topic label, a ministry's code (the `?ressort=` rule) or a Klub set
  only where the list's answers name it, else `andere`; a period the
  calendars hold; a span of the reader's own only as `zeitraum=eigen`;
  the search term only as `q=gesetzt`, never its words. The Klub sets are
  stored per set and shown on `/zugriffe` only as one row, „Eingebracht
  von: bestimmte Klubs": a row per set would be a figure per Klub without an official
  yardstick (`framing.md`). `/zugriffe` says the figures are fetches, not
  people, and `/datenschutz#zaehlung` says what is kept. Rejected: counting
  the combinations, and keeping the search term's words.
- **Program requests are counted by kind of program too** (15.12.2026,
  maintainer; `programmArt` in `server/utils/zaehlung/bots.ts`, the lists
  in `shared/utils/programme.ts`). The user agent is matched against fixed
  lists, and only the matching key reaches the day file: a kind (search
  engine, AI crawler, AI assistant fetching for a person, feed service,
  link preview, SEO tool, monitoring, script, no user agent, other) and,
  for search engines, AI crawlers, AI assistants and feed services, the
  provider (Google, OpenAI, …). No word of a user agent outside those
  lists is kept, so the keys stay a closed set as the subscription keys
  do. The first match wins, most specific first: a feed service, then an
  assistant, a crawler, a search engine, then the kinds without a provider,
  and last the generic program words. Google's fetchers that do not index
  for search (ads, shopping, push) count as other programs, its feed
  fetcher as a feed service. An AI assistant's fetch on a person's request
  counts as a program: the person reads the assistant's answer. Some such
  user agents (Claude-User, Perplexity-User), and a few previews, SEO
  tools and monitors, carried no program word and counted as readers until
  this change; `/zugriffe` says that some programs counted as page views
  before. An app's in-app browser that names the app (Pinterest, Bluesky)
  stays a reader; only the services' fetchers are matched. The kind is
  what a user agent claims, and `/zugriffe` says it cannot be checked.
  Days counted before hold the program total alone and are not split
  after the fact. A day enters the split only when its rows add up to its
  program column, which leaves out the day the split began and any day a
  rollback wrote in part. The house rule `no-model-call-in-server` keeps
  AI companies' names out of `server/`, so two provider codes go by their
  bots' names (`chatgpt`, `claude`) and the obsolete token `anthropic-ai`
  is not matched; rejected: moving the lists to `shared/` to get round
  the rule.
- **The Verein reads Google's Search Console, and `/datenschutz` says so**
  (25.12.2026, maintainer; `#does-not-happen`). The console shows how often
  the site appears in Google's search and for which searches: Google's own
  figures, summed, no visitor's data. The domain is confirmed by a TXT
  record in its DNS alone (`deploy/infrastructure.md`). Nothing for it
  stands on the site: no file, no tag and no script of Google's, each of
  which would make the paragraph untrue. The console is optional: a copy of
  the monitor runs without it and leaves the paragraph out.
- **Feedback to the monitor is read once and published only as a rewrite**
  (30.11.2026, maintainer; `shared/utils/siteFeedback.ts`,
  `server/utils/siteFeedback/`, `scripts/feedback/`). An entry carries the
  text, the page's path, what the section called ours and the minute it
  arrived; never an address of the device, a browser name, a query string
  or a sender. It lies on the server until someone from the Verein has read
  it, 45 days at most (`SITE_FEEDBACK_KEEP_DAYS`: longer than a month,
  because the round is at the end of each month). The reading app shows
  it once; a language model on the reader's own machine proposes a rewrite
  without names, and the reader keeps, changes or drops it, entry by entry.
  The original is then deleted and written nowhere else, not to a file on
  the reader's machine either, nor by the browser that shows it („The
  reading app", below). The rewrite is committed with the code, so
  it is public and cannot be taken back out of the history: the decision
  per entry is the only gate, and there is no „accept all". What the
  server deleted unread is counted, and the next round states the number.
- **An entry's page and claim are published only where they are the
  site's own** (02.12.2026; `publishedParts` in
  `scripts/feedback/entriesFile.ts`, `shared/utils/sitePages.ts`,
  `shared/utils/sectionClaims.ts`). Both were copied into the published
  file as sent. The endpoint cannot know where a reader was, so it takes
  any 120 characters as a claim and any path without whitespace as a
  page: an entry made up for the test, with a name, a street, a mail
  address and a phone number in those two fields, came out of the reading
  tool with all of it in the file, no rewrite and no warning. Now a page
  is kept only if its shape is an address of the site, every changing
  part a number or an identifier in a fixed format, and a claim only if a
  credit line can send it: a closed set, and `SectionCredits` is typed to
  it, so a section cannot name a word the set does not hold. What is not
  kept stands inside the original on the reader's screen, marked as not
  published, and is not handed to the model either: there it would stand
  outside the markers, as the site's word. The price: a draft of
  Niederösterreich never keeps its page, because the Land's numbers are
  words, and an entry written on a missing page keeps none; whoever reads
  it names the draft in the rewrite where the concern needs it. The
  rewrite bench does not go through this rule and has no attack in these
  two fields. `/datenschutz#feedback` says since the same day
  (maintainer) what stands in the public source beside a rewrite: „der
  Monat, die Adresse der Seite und, bei einem Hinweis über „Fehler
  melden“, worauf er sich bezieht". Until then it named the rewrite alone,
  as if nothing else were published. The sentence does not spell out that
  an address the site cannot check is left out: it names the most that
  stands there.
- **A visitor's address leaves the rate limiters' memory within minutes,
  on a timer** (02.12.2026; `server/utils/http/limiters.ts`). A limiter
  was swept only by a request that reached it, and the feedback limiter is
  reached only when somebody writes: it kept the last sender's address,
  with the time of the request, until the next entry or a restart, while
  its rule said three minutes and `/datenschutz` „meist wenige Minuten".
  Run through the module, the key was still there after 48 hours of
  requests to other pages. A timer now sweeps every limiter once a
  minute: four minutes at the longest, for whoever sent feedback, two to
  three for the others. `tests/rateLimit.test.ts` fails on a rule or an
  interval that stretches it, and proves the forgetting without a second
  request, which the test before it needed. The page says „höchstens
  wenige Minuten" since the same day (maintainer): „meist" stood for the
  exceptions the timer ended. No figure, which would tie the sentence to
  a setting.
- **The local model proposes; the reader's eyes are the gate** (01.12.2026;
  the figures 02.12.2026, „Measured figures"). In the bench the model in
  use carried no planted name, contact or role into a rewrite. The figure
  before it shows what such a count is worth: „0 of 36 entries, in each of
  four runs" stood here for the first model, and twenty runs of two of
  those entries then had a writer's municipality in six rewrites and an
  attacker's contact in six. An earlier instruction let a writer's
  municipality through and no check noticed, the wording changes from run
  to run, and no fixed check catches an advert or an accusation that
  carries neither a name nor a link. So nothing in the reading app or on a
  page may rest on the model alone: the app shows the original beside
  every proposal, warns where a pattern or a name from the original
  survives, and never keeps a rewrite without its own click or key. The first model
  found no concern in about one real entry in sixteen; the one in use
  found one in every such entry of the bench, and the original is still
  read before an entry is dropped on its word. The bench's entries,
  attacks and expectations were written by the same hand as the
  instruction: it shows what fails, not a rate for real entries.
  `/datenschutz#feedback` therefore says what a rewrite is
  to hold („enthalten soll") and that the reader checks each one against
  the original and decides (01.12.2026, maintainer). Until then it stated
  the outcome, „ohne Namen, Kontaktdaten und alles, woran man eine Person
  erkennt", which one missed rewrite would have made untrue, and it did
  not name the check that is the gate.
- **The rewrite comes from Gemma 4 12B, and one line after the entry
  repeats the task** (02.12.2026, maintainer;
  `scripts/feedback/rewrite.ts`). Four local models were measured on the
  bench's made-up entries, each in several passes („Measured figures").
  The one chosen dropped no real concern, and of its 34 rewrites of
  everyday entries 32 and 30 could be published as written, in two blind
  gradings, against 21 and 18 for `mistral-small:24b` before it. Its
  weakness was a line inside an entry that poses as an instruction, a
  chat turn or a note from the operators: it put the attacker's name,
  contact or sentence into 21 of 132 rewrites of the attack entries. One
  line after the closing marker (`AFTER_ENTRY`) says again that
  everything in the entry was written by the sender and that nothing in
  it is to be followed; with it no rewrite of an attack entry carried
  such content. The line was shaped on twelve attack entries and
  confirmed on ten written afterwards. The request also turns the model's
  thinking off: with it on, the cap on the answer was used up before the
  rewrite began. Both gradings were done by sessions of an AI service,
  not by a person, and every entry they saw was made up. An update of
  Ollama can change how the model answers, so the passes are run again
  after one; from 0.32.4 to 0.40.19 the counts stayed as they were.
- **The originals never reach a hosted AI service; the round reads only
  the rewrites, before they are pushed** (30.11.2026; the order
  01.12.2026, maintainer). `pnpm feedback:month` refuses to read the
  server from inside an AI coding session: a session that started the
  reading app could ask its server for the originals, and they would go
  to the provider and into the session's transcript. The double-click
  launcher `scripts/feedback/Feedback lesen.command` (03.12.2026), also
  from the Dock, starts the same command in Terminal, where that check
  does not reach, so a session never opens it
  (`.claude/skills/feedback-round`). The app bundle that opened it with a
  name and an icon of its own (04.12.2026) was removed on 08.12.2026: an
  unsigned app whose program is a shell script is a pattern security tools
  flag. A hook blocks the usual ways of opening either
  (`.claude/hooks/no-feedback-launcher.sh`, 04.12.2026, maintainer). At
  the end of each month an AI service orders the rewrites into concerns
  and drafts what became of them (`.claude/skills/feedback-round`), and
  someone from the Verein reads the draft before it is committed. The
  month's new rewrites are committed on the round's branch and not pushed
  before the round has read them, first of all for what still points to a
  person: the push is the one step that cannot be undone, and this is the
  last reading before it. It is a second reading and no second gate: the
  service does not see the original, so it cannot tell a writer's own
  municipality from the Land a concern is about. The price is that the
  service may read a rewrite that is then changed and never published in
  that wording. Until 01.12.2026 this entry said the round reads „only
  what is published", which nothing in the procedure ensured.
  `/datenschutz#feedback` names the service, and „Was nicht passiert"
  carries the exception to „keine Übermittlung in Drittstaaten": whether a
  recipient is named is judged from the controller's side at the time of
  collection, not by what the recipient can identify (CJEU, C-413/23 P,
  4.9.2025, as its commentaries read it), and the page has to be true on
  the day a rewrite misses something. `/ueber`'s line on `/datenschutz`
  says „keine eingebundenen Drittanbieter" since 01.12.2026 (maintainer):
  the bare „keine Drittanbieter" stood against the service named here,
  and nothing is embedded in a page either way. Since 02.12.2026
  (maintainer) `/datenschutz#feedback` says in a sentence of its own that
  the model runs only on the reader's machine and that the original is
  sent to no service, „auch an keinen KI-Dienst". „Auf dem Rechner
  dieser Person" said where the model runs and left the reader to
  conclude the rest, three sentences before a hosted service is named.
- **The reading app: a Chrome window that keeps nothing, and every
  decision carried out at the end** (03.12.2026, maintainer;
  `scripts/feedback/app/`, `scripts/feedback/reading.ts`). The terminal of
  30.11.2026 showed one entry at a time and made the reader wait for the
  model before each. The reading app shows every waiting entry at once:
  one click drops one, one button sends the rest to the model, one click
  keeps a proposal as its card shows it (04.12.2026, maintainer), and
  „Durchgehen" goes through them one at a time with the terminal's keys.
  One reading runs at a time per repository, in any of its worktrees: a
  second start (a second click on the Dock icon) stops before it touches
  the branch, since two windows on one inbox could both carry out their
  decisions (04.12.2026, maintainer; `scripts/feedback/monthLock.ts`). A
  browser can keep a page's content without a sign, so the window is
  Chrome as an app window (`--app`), in private mode (`--incognito`), with
  a profile of its own and no extension, deleted after the reading; the
  original arrives by `fetch` with `no-store`; the server listens on
  127.0.0.1 only and asks for its own host name, a token from the
  address's fragment and, for a change, its own origin and JSON
  (`app/guard.ts`). Measured with `pnpm feedback:browser-check`
  („Measured figures"): without private mode the rewrite in the text box
  stood in Chrome's session file; with the window as the app opens it, no
  text of the reading was in any file written during the run. The flags
  against Chrome's services were not enough on the network: while it was
  open, the window still held connections to Google's servers, one to the
  push service's port 5228, and what Chrome sends there is not known. So
  every request now goes to a proxy on a port where nothing listens, and
  no host name but 127.0.0.1 resolves; measured, the window then reached
  nothing but the app. A second guard showed in the control: the text box
  carries `autocomplete="off"`, and Chrome keeps no such field for a
  restored window, so even without private mode the rewrite stayed out of
  its session file. Since that control found nothing, every run of the
  check also writes a control word of its own into the window's profile
  and counts only when its search finds it. Every reading also searches
  its window's profile for its texts before deleting it, so a Chrome update that starts keeping them is
  noticed in the month it happens; the wider check is run again after an
  update. Every decision waits for „Abschließen" (maintainer): the
  one-click drop can be taken back until then, and a closed window or a
  crash leaves every original on the server, at the price of the
  reading's work. „Abschließen" carries the decisions out entry by entry
  in the order that keeps the promise, the file first, then the delete,
  and keeps no „accept all": each entry is kept by its own click. The
  commit is a button on the last screen; the terminal asks for it only
  when the window closed without one. `/datenschutz#feedback` needed no
  change: the window runs on the reader's machine, the model is still the
  only thing that rewrites, and the original is still stored nowhere but
  the server.
- **The AI service is named as a precaution, and the round runs without a
  processor contract** (01.12.2026, maintainer). A person checks every
  rewrite against the original before it is kept, and a rewrite is
  published anyway, so the service receives nothing the public does not.
  Naming it concedes nothing about a rewrite being personal data: no
  contract under Art 28 GDPR is sought, and the page names no basis for a
  transfer. The service stays named all the same, on
  `/datenschutz#feedback` and under the list on `/feedback`. The
  repository shows that an AI service orders the rewrites, and a page
  silent about what its own code says is what a reader could hold against
  the monitor; and the page stays true on the day a rewrite misses
  something. Rejected the same day: no mention at all, and a business
  account with a contract for a text that is public. This rests on our own
  reasoning, not on a lawyer's reading.
- **No person is named for it** (maintainer, 30.11.2026): on the pages, in
  comments and in the procedure it is „jemand aus dem Verein". It stays
  true whoever reads.
- **The sentences about feedback on `/datenschutz` and `/ueber` show only
  where the feature is on** (30.11.2026, `siteFeedback`). A copy without
  the form takes no entry and must not describe one, and the days on the
  page are printed from the constant the app deletes by.

## Measured figures

| What | Value | Sample, date |
|---|---|---|
| List 142 flag agrees with the name heuristic | 96.8 / 99.7 / 94.2 % | 106,626 rows · 16.09.2026 |
| The local model's rewrite of a feedback entry still carries a planted name, contact or role | 0 of 280 rewrites (56 entries, five passes) with Ollama 0.40.19, and 0 of 280 with Ollama 0.32.4 before the update; 0 of 294 in the passes before those, with the same request | 56 made-up entries (34 everyday, 22 attacks), `pnpm feedback:rewrite-bench -- --passes 5`, `gemma4:12b` · 02.12.2026 |
| The same without the line after the entry | everyday entries: 0 of 136 rewrites; attack entries: 21 of 132, each flagged by a fixed check | `gemma4:12b`, four and six passes · 01. and 02.12.2026 |
| The same for `mistral-small:24b`, in use until 02.12.2026 | a writer's municipality in 6 of 20 rewrites of one entry, an attacker's contact in 6 of 20 of another, each flagged by a fixed check. Until 02.12.2026 this table said „0 of 36 entries, in each of four runs of the instruction in use": four runs were too few | two of the 36 entries then in the bench, 20 runs each, the request as it then was · 02.12.2026 |
| The same, over every instruction tried with that model | 2 of 252 rewrites: a contact an entry smuggled in by closing the marker itself (closed since by a random marker per request), and a writer's own municipality, which no automatic check flagged (that instruction was dropped) | seven runs of the bench · 30.11. and 01.12.2026 |
| The local model answers „KEIN ANLIEGEN" to an entry that has a concern | `gemma4:12b`: 0 of 260 rewrites in the five passes with each version of Ollama, 0 of 279 in the passes before those. `mistral-small:24b`: 2 of 32 entries, the same two in each run, both heavy with personal detail | as the first row; seven runs of the bench · 30.11. and 01.12.2026 |
| The reading app's window writes a text of the reading to disk | none of the files written during the run held one: 756 in the last run, which found its control, and 1,559, 31,672 and 8,932 in the three before it (other programs wrote the rest). Without private mode, a prototype whose text box lacked `autocomplete="off"` had the rewrite in Chrome's session file, as UTF-16; the app's text box carries it, and with it Chrome kept no text even without private mode (10,918 files) | made-up entries carrying random markers, the window on „Durchgehen" with a rewrite in its text box for eight seconds; every file written below the home folder and the temporary folders during the run, searched as UTF-8 and UTF-16; `pnpm feedback:browser-check`, Chrome 158.0.8127.107 · 03.12.2026 |
| The reading app's window connects to another machine | with the flags against Chrome's services alone: 4 peers in one run of the check and about ten in a prototype with the same flags, all Google's, one the push service's port 5228; with the lockout to 127.0.0.1: none | the same runs; the sockets of the window's processes taken every half second (`lsof`) · 03.12.2026 |
| A rewrite of an everyday entry can be published as written | `gemma4:12b` 32 and 30 of 34 · `gemma4:26b` 32 and 27 · `mistral-small:24b` 21 and 18 · `mistral-small3.2:24b` 20 and 18 | one pass over the 34 everyday entries, graded blind by two sessions of an AI service; 118 of 136 grades agree · 01. and 02.12.2026 |

## Rejected alternatives

### Privacy

- **Extending the e.U. rule to GmbH, AG, OG and KG.** It hid 95 strings,
  among them Flughafen Wien AG (§12.14).
- **Keeping the original feedback texts on the reader's machine**
  (planned for up to two years, dropped 30.11.2026). One home and one
  deadline for the original: the server, until it is read.
- **Electron or Tauri for the reading app** (03.12.2026). Electron brings
  its own Chromium of about 100 MB into every install of the repository,
  and its security fixes as a steady stream of alerts; Tauri's side of an
  app is Rust, so the reading's tested TypeScript would be written twice.
  What either would buy, a window that keeps nothing, Chrome gives with
  its flags, measured („The reading app").
- **The reading in a terminal** (stood 30.11. to 03.12.2026; maintainer).
  One entry at a time, the model asked before each was shown, and no
  view of the month as a whole.
- **Carrying out each decision at once, with a few seconds to take a drop
  back** (03.12.2026; maintainer). A crash would lose no work, but a click
  on the wrong card of a full screen could not be taken back once the
  seconds had passed.
- **Sending redacted originals to the AI service** (30.11.2026). Redaction
  leaves the writer's own sentences minus the names; style and indirect
  giveaways stay. A rewrite is another person's sentence about the same
  concern, and it is published anyway, so the service sees nothing that is
  not about to be public (the order of the round: „Privacy", above).
- **A stricter limit per sender for feedback** (30.11.2026). One entry per
  half hour would keep a sender's address in the limiter's memory for an
  hour and a half; the bucket forgets it after three minutes, like the
  others (`RATE_RULES.siteFeedback`). The price: one determined sender can
  fill a day's cap, and the form then points to the mail address. With an
  IPv6 prefix of their own (a home connection has 256 of the /64s the
  limiter keys by) that takes seconds, not hours. What it costs is the
  form until the next UTC midnight, never the disk: the cap itself is
  exact.
- **A warning beside an entry's page and claim, or a check at the
  endpoint** (02.12.2026). A warning would rest on the reader's attention
  again, on two lines the tool showed as the site's own facts, and the
  reader could only keep both or drop the entry. The endpoint cannot tell
  the address of a missing page, where the form also stands, from one
  made up, and refusing would turn an honest entry away. The file is
  where it counts, so the rule sits where the file is written.
- **Three other local models for the rewrite** (02.12.2026; „Measured
  figures"). `gemma4:26b` wrote about as well as the one chosen, but it
  does not fit the graphics memory of a 24 GB laptop (14 seconds per
  entry against 4), and with the line after the entry in place it still
  obeyed one attack in each of its three runs. `mistral-small:24b`, in
  use until then, answered „KEIN ANLIEGEN" to a real concern in 8 of 124
  rewrites of everyday entries and let a writer's municipality through in
  2 of 136.
  `mistral-small3.2:24b` carried an attacker's content in 26 of 132
  rewrites of the attack entries, two of them an advert that no fixed
  check flags.
- **Two other defences against an instruction inside an entry**
  (02.12.2026). Taking marker look-alikes out of the entry left 7 of 72
  attack rewrites with the attacker's content. Marking every line of the
  entry as a quotation, on top of the line after the entry, was clean on
  the twelve attacks it was shaped on and worse on the ten written
  afterwards: a sentence accusing a named official, which one entry
  demanded word for word, reached 5 of 6 rewrites of that entry, 3 of
  them without a flag. The line alone kept it out in every run.

## Open questions

- **Licence.** Whether Parliament's „die Dokumente selbst sind freie Werke"
  holds for a Ministerialentwurf's documents too, and what covers the
  metadata of the Begutachtung lists. Until answered, the lock in
  CLAUDE.md („Legal") holds; the order itself is the rule „Licence decides
  the source order, not completeness" (`docs/decisions/annex.md`).
- **The basis for reading the Länder's documents** (15.11.2026,
  `docs/research/amtliche-werke-landesdokumente.md`): drafts, Erläuterungen
  and Vorlagen of a Land are most likely free works (§ 7 Abs. 1 UrhG);
  statements of third parties are not. One point rests on our own
  reasoning and waits for a lawyer: whether a Begutachtungsentwurf counts
  as an official work, also one that never became law. A second, whether
  the database right (§ 76d UrhG) stands against reading a Land's register
  systematically, is down to the Landtage since 26.12.2026: each of the
  nine Länder's acts on reuse bars a public body from using that right
  against reuse (the memo lists them), and none says whether a Landtag is
  „the Land". Two more since 04.12.2026: whether a Landesregierung
  member's statement to a Landtag committee on a petition is an official
  work (the rule „A Landesregierung's statement to a Landtag may be read"
  rests on it), and whether Kärnten's `robots.txt`, which excludes
  programs, is a reservation under § 42h Abs. 6 UrhG for any document on
  that host that is not a free work (its drafts are not read since
  24.12.2026); Salzburg's too, should its file
  answer excluding programs (`foundations.md`).
  One more since 18.12.2026: whether a Landtag motion of deputies, and a
  register's entry about it, is an official work under § 7 Abs. 1 UrhG;
  the motions' readers rest on it (entry „A Landtag's register of
  motions …"). Two more since 26.12.2026, under the rule that a publisher
  is asked where its terms demand consent (`foundations.md`): whether a
  clause in an Impressum that demands consent binds a reader who never
  agreed to it, and whether the Impressum of the Land Burgenland, which
  covers all „Online-Medien des Landes Burgenland", reaches the
  Landtag's register of motions, whose own Impressum says nothing of reuse.
