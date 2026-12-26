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

Who is named and who is not, which licence covers what, what is stored, and
which prose page says which fact. The short form of the legal locks stands in
CLAUDE.md, „Legal"; the rules with their exceptions and reasons stand here.
What an entry holds, and the other areas: `docs/decisions.md`.

## Privacy

### Who is named

- **No private person is named.** When in doubt a submitter is a person: an
  organisation shown as „Privatperson" is a cosmetic bug, a published name is
  a legal risk (`classifySubmitter` in `server/utils/parliament/privacy.ts`).
- **A holder of public office is named for an act the source records as
  their own; an act the source records as a Klub's is named by the Klub;
  nothing is ever counted or listed per person** (maintainer).
  - Office holders are the members of the Nationalrat, the Bundesrat and a
    Landtag, of the Bundesregierung and a Landesregierung, a
    Staatssekretär, the President of the Rechnungshof, and the
    Volksanwältinnen und Volksanwälte; the last two speak from the
    Regierungsbank in their office and are elected by the Nationalrat.
  - Their own acts, named: a speech in plenary, a report as
    Berichterstatter, a Petition handed in (with the Klub), a vote cast as a
    member without a Klub.
  - A Klub's acts, by the Klub: a vote the record gives per Klub, the movers
    of an Antrag or an Abänderungsantrag („… Kolleginnen und Kollegen",
    signed as a group).
  - No figure, ranking, list or page per person, and no person in a filter:
    the danger is a scoreboard of persons, and it is barred there.
  - Not named: people heard by a committee as experts or Auskunftspersonen,
    who hold no office by being heard.
  - Why they are named at all: Parliament publishes these names itself, on
    its Geschichtsseiten (CC BY 4.0), in the minutes (free works) and on
    video (no open licence, so only linked). Leaving them out protected
    nobody and hid from a reader what the source shows. Legal basis: Art 6
    Abs 1 lit f DSGVO, said on `/datenschutz#names`.
- **The member of the Bundesregierung who transmitted a draft is named, in
  that office** (maintainer; the entry of Parliament's `content.names[]`
  marked „Übermittelt von", `mapInvitedBy`), on the same legal basis, and
  `/datenschutz#names` says so. A Vorlage's entry gives its ministry
  (`ministryOf`), an Antrag's and an Abänderungsantrag's give Klubs
  (`moverClubsOf`, `amendmentMoverClubsOf`).
- **The titles of the Parlamentskorrespondenz and the headings of an
  article's sections are quoted unchanged, names included** (maintainer).
  They are Parliament's own reporting (CC BY 4.0, text included) and almost
  always name office holders, but one can name a living private person, on an
  Anliegen also the Erstunterzeichner of a Bürgerinitiative.
  - So `/datenschutz#names` says that both are quoted unchanged and may name
    persons Parliament reports on, „auch solche ohne öffentliches Amt". The
    correction on request applies to them.
  - And the sentences on `/datenschutz` and `/ueber` that private persons are
    not named speak only of those who bring in a Stellungnahme. An absolute
    „Der Monitor nennt keine Privatperson" would be made untrue by one quoted
    title.
  - Rejected: a name detector over the titles. It would hide Parliament's
    wording, and its misses would read as a promise kept.
- **A withheld name is withheld everywhere, not only in its row**
  (`server/utils/laender/statements.ts`, which every Land's reader goes
  through). A Land tells who wrote a Stellungnahme in two more places:
  - **The file's address.** Kärnten, Burgenland and Vorarlberg name the file
    after the submitter. A row „Ohne Namen" links the file only where its
    address is a number or an id (Salzburg, Wien, Oberösterreich, Tirol's
    open data); else it leads to the Land's page and says „Beim Land".
  - **A document's title.** Steiermark and Tirol file Stellungnahmen among
    the draft's documents, told apart by the title alone, and the word is
    often mistyped (`STATEMENT_WORD_RE`). In Steiermark a file therefore
    counts as a document only where its label names an official paper
    (`stmkBeilageOf`); any other keeps its title to the Land's page. More
    spellings alone were not enough: some submitters stood there without the
    word Stellungnahme at all. The archive job uses the same word rule.
- **What is stored is held against today's classifier too:** a record
  outlives the rules that wrote it. The last list of Stellungnahmen of each
  draft stays on the server as a file (`parliament/lastgood.ts`). A name in
  it is served only where today's classifier prints it, and at every start
  the names it withholds are deleted from the files (maintainer;
  `server/plugins/lastGoodStatements.ts`).
- **Above the fetch cap, the rows that are not organisations are not called
  „Privatpersonen":** 955 of the 3,459 person rows in GP XXVIII are
  non-public statements.

### How a submitter's name is read (`privacy.ts`)

- **The naming segment decides.** „Nachname, Vorname; Universität Salzburg"
  is a person with an affiliation. A person attached behind an organisation's
  name is cut off, and a head that keeps no word of an organisation after a
  cut is a person's. An e.U. counts as a natural person; the same rule for
  GmbH, AG, OG and KG was tried and hid 95 strings, among them Flughafen
  Wien AG.
- **A dash with a space on both sides ends a part, as a comma does; so does
  a colon** (`partsOf`): GP XXI to XXV write the dash where later periods
  write the semicolon. Two or three capitalised words beside a dash are a
  person until someone has read them; the organisations named that way stand
  in `ORG_ALLOWLIST`. A word that makes a part a department (`SUBJECT_RE`) is
  never itself a reason to print. What counts as a name (`FULL_NAME`) and as
  a function (`FUNCTIONS`) is written once and read in every position.
- **An office beside a bare name is a person,** in whatever order the two
  stand: „Landesvolksanwältin <Vorname Nachname>" is withheld, while
  „Landesumweltanwalt Tirol" is the office and is named. Only the word for
  the holder counts („…anwalt", „…anwältin", „Ombudsfrau"), never
  „…anwaltschaft": that names the authority, and a two-word place beside it
  reads like a name („Staatsanwaltschaft Wiener Neustadt")
  (`namesOfficeHolder`).
- **List 142's institution flag can withhold a name but never publish one on
  its own.** It records how the submitter registered, and it also marks
  persons and law firms under a lawyer's name. `P` hides a name, `I` alone
  publishes nothing, and `ORG_ALLOWLIST` outranks the flag: it is a person's
  statement that a name is an organisation whose staff registered privately.
- **What no rule recognises** (25.12.2026; made-up shapes, no row of list 142
  has one):
  - a surname alone before a dash („<Nachname> - <Verein …>") or behind an
    organisation, since organisations write their short name there
    („Südwind - …"): a rule for it would hide some 270 of them;
  - a surname alone behind a department („Sektion Bildung <Nachname>");
  - a surname and a first name as two bare comma parts behind an organisation
    („<Verein>, <Nachname>, <Vorname>"), which read like a list of places;
  - a name in lower case behind a function.
- **A change to `privacy.ts` is validated by a corpus comparison, not by
  tests.** Tests alone have missed real leaks.
  1. Classify every list-142 row with HEAD's `privacy.ts` (a copy in the
     scratchpad) and with the changed one, for every period whose pages the
     site serves, not only the newest: older periods write names in shapes of
     their own. The filter `{BEZUG_GP_CODE, BEZUG_ITYP, TYP: ["I"]}` keeps a
     period under the API's cap of 100,000 rows and still holds every row a
     rule can publish, since the `P` veto hides the rest (93,995 rows over
     all periods and kinds).
  2. Print every newly public string unmasked (each must be an organisation)
     and every newly hidden one with its naming segment masked (each should
     be a person). Repeat until both lists are clean.
  3. Run made-up combinations of names, titles, functions, organisations and
     separators, old rules against new: the corpus shows only what has been
     filed.

  A count of „person-shaped" strings is a floor, because short organisation
  names look like persons. `pnpm audit:classifier` finds candidates; it does
  not make this comparison.

## What is read, and what is only linked

- **Statement texts and covering letters are linked, never fetched or
  parsed.** Covering letters are mostly scans, and the readable ones name an
  official's personal service address. The rule binds the site and every
  script that reads documents in bulk; the full-text search reads no
  Begleitschreiben either (`DOCUMENT_ORDER` in `begutSearchService.ts`),
  since a snippet once quoted a ministry's mailbox. A covering letter may be
  read by hand to check a date the sources disagree on (maintainer): nothing
  but the date is kept, the file is deleted afterwards, and what the letter
  showed is said in the decision file, not on a page.
- **A Land's own letter that sends out or dates a Begutachtung is read for
  its date and span only** (maintainer). The rule above is written for the
  covering letters on Parliament's side. Meant are Kärnten's cover letters of
  Verordnungsentwürfe (`ktnVoLetter`; the page often names no Frist, and 15
  of 18 letters state its span, 23.10.2026) and the Landtag president's
  letter (`ktnLandtagLetter`, the day the committee decided). Nothing else is
  kept, the text is not stored, and no name leaves the parser. Neither is
  read while Kärnten's site is closed (`foundations.md`).
- **A file a Land lists without saying what it is may be opened to tell
  whether it is the draft** (maintainer). Tirol's Informationsregister gives
  one dataset per Verordnungsentwurf with the whole file as its
  distributions; one draft lists 49 files all titled „Dokument". The draft is
  then found by content, among at most eight candidates (`draftByContent`,
  `CONTENT_CANDIDATES`).
  - A candidate that turns out to be something else, a letter or a
    Stellungnahme, is not kept, not shown and not quoted; the page links it
    as the Land lists it.
  - What a title does say decides before any file is opened: a Stellungnahme
    by the word anywhere in the title (`tirolVoOf`), and a reply or forwarded
    mail („AW:", „WG:") is never a candidate (`draftCandidates`).
  - The archive job keeps what it takes, so it takes no file without a name
    and no mail (`withheldReason` in `deploy/bin/laender-archive.mjs`).

  This is the edge of the first rule, where the publisher gives no title to
  go by, not an exception to it.
- **A Landesregierung's statement to a Landtag may be read** (maintainer).
  The first rule is written for the statements of citizens and organisations,
  which stay works of their authors
  (`docs/research/amtliche-werke-landesdokumente.md`). The statement a member
  of a Landesregierung sends a Landtag committee on a petition, and the
  Landtag's answer it is attached to, are written for official use and most
  likely free works (§ 7 Abs. 1 UrhG; open, „Open questions").
  - A reader keeps only what it shows: the dates, the committee's sessions,
    the vote, the outcome, and which office gave the statement. Addressees,
    the clerk and the direct lines in the letterhead are dropped on the
    server, since a petitioner can be a private person.
  - Not covered: the petitions themselves, also a municipality's, and
    anything on Parliament's side, where everything about Stellungnahmen is
    excluded from reuse whoever wrote it.
  - The exception covers the research reading as well
    (`docs/research/petitionen-laender-und-eu.md`, section 4). A reader built
    on it, none is yet, says so on `/quellen`, which today reads
    „Stellungnahmen verlinkt er beim Land".
- **A Landtag's register of motions is read as the Landtag's material, a
  free work, for what a row shows** (maintainer;
  `server/utils/laender/antraege/`,
  `docs/research/landtag-initiativantraege.md`). Of a motion that carries a
  draft law the monitor shows its title, number, dates, state, committee and
  the Klubs the register names, never a deputy's name, and links the
  register's entry. The motion's text is read only to measure what it gained
  before the Kundmachung, by a script, never by the site. Whether a motion of
  deputies is an official work is not settled („Open questions").
  - `/quellen` says of each register that is read what it may be reused
    under, which registers are not read, and that whether they may be is not
    settled with the Landtage. A motion's page of a register that is not read
    answers 404 with the same reason and a link to the register.
  - Which register is read follows from `foundations.md`, „A publisher is
    asked where its terms demand consent …" (`closedSources.ts`). No register
    states a licence itself. What the terms around it say (read 24. to
    26.12.2026, Niederösterreich's in November):

  | Register | What the terms say | Read |
  |---|---|---|
  | Steiermark | CC BY 4.0 for the interface the monitor reads (the Landtag's entry on data.gv.at) | yes |
  | Vorarlberg | CC BY 4.0 for the Landtag's homepage with the Landtagsinformationssystem (its entry on data.gv.at) | yes |
  | Oberösterreich | every page saved from the register (24, October and December 2026) links the Land's terms of use, which release the Land's pages for reuse with the source named and keep the rights of third parties | yes |
  | Burgenland | neither the register nor the Landtag's Impressum says anything of reuse | yes |
  | Niederösterreich | the Landtag demands a written permission without exception | no |
  | Wien | the city demands consent and exempts its „offiziellen, kostenlosen Informationen"; whether the Infodat is among them is open | no |
  | Salzburg | states that its pages are protected by copyright, demands no consent | no, until the maintainer decides |
  | Kärnten, Tirol | programs are turned away (`foundations.md`) | no |

  The Land Steiermark forbids any use of its Plattform Landesrecht without
  consent; the monitor does not read it.

## The prose pages and the monitor's own texts

- **Each of the prose pages has one job, and a fact stands on one of them.**
  The others link there: a fact stated in two places drifts apart.

  | Page | Its job |
  |---|---|
  | `/impressum` | The disclosure under § 25 MedienG. Its Blattlinie names the vision as the one exception to „empfiehlt keine Positionen" (maintainer). `#license` stays as a short section, because the old `#imp-license` is linked from outside and a fragment cannot be redirected |
  | `/quellen` | Which source is read and under which licence, one entry per source |
  | `/datenschutz` | What is processed and stored, and in `#names` who is named and who is not, for every source |
  | `/vision` with its three parts | What the Bund and the Länder publish about a law and what the monitor aims at; the one place that states a goal (`vision.md`) |
  | `/genauigkeit` | How the monitor's comparisons are checked, how often they hold, and which faults the checks do not catch. The short „Methode" at each comparison stays, because it is about that document, and links there for the measurement |
  | `/zahlen` | The conditions for taking part, counted for a Gesetzgebungsperiode against their official yardsticks and by ministry; the time the laws without a Begutachtung had in Parliament against GRECO's recommendation i, and the Anträge by the Klubs that moved them against the same recommendation (once that section is live, `KLUBS_SECTION_LIVE`); how they were counted. A dated count, where the pages of the drafts show the running state (`framing.md`) |
  | `/rechtslage` | What constitution and law require of a Begutachtung, and how people can demand a law or vote on one, for the Bund and each Land: every provision read at the RIS and linked, each table crediting the RIS |
  | `/daten` | The header's way to the pages about the data, one line each, and no fact of its own |
  | `/feedback` | What readers wrote to the monitor, as rewrites, what became of it, and what changed on the monitor. What is stored and for how long stands on `/datenschutz#feedback` |
  | `/ueber` | What the monitor is, its limits, how to subscribe and support |
- **The Medieninhaber and controller is the Verein** (maintainer). Its name,
  register number, address and board stand once, in
  `app/utils/publisher.ts`; `/impressum#owner` and `/datenschutz#controller`
  render the same block (`PublisherAddress`).
  - The board is named because § 25 Abs. 2 MedienG asks a Verein that is
    Medieninhaber for its board and its purpose: a deliberate exception to
    „no personal data in the repository", like the address.
  - The purpose stands in `/impressum#purpose` in the statutes' own words and
    whole: a shortened purpose would be our reading of it. The rule of
    representation is not repeated: the register carries it in full.
  - The maintainer pays the running costs privately for now, and while the
    Verein has no bank account donations go to him as a private person.
    `/impressum#shares`, `/ueber#support` and `/datenschutz#donations` say
    that in the same words; the three change together.
- **The monitor's own texts are CC BY 4.0** (maintainer;
  `/quellen#eigene-texte`): explanations, method texts, the descriptions of
  the routes and of the Rechtslage zu Begutachtung und Volksrechten, the
  vision. Outside the grant: the material of the sources, which keeps its own
  terms, the provisions quoted on `/rechtslage`, which are official texts,
  the name and the § mark. The code stays AGPL-3.0-or-later. The grant cannot
  be withdrawn for what was published under it.
- **A person reads every text a reader sees before it goes live, and
  `/ueber` says „gelesen"** (maintainer). The paragraph about the AI
  assistant ends „Jeden Text dieser Website hat ein Mensch gelesen;
  verantwortet wird er vom Medieninhaber." „Gelesen" is what happens.
  „Geprüft" would claim that a person held each fact against its source; in
  that paragraph it stands in the sentence before, on what a Regierungsvorlage
  says it took up, where a person did check.
  - One unread text makes the sentence untrue. So every handover names each
    new or changed text a reader sees, with its wording (skill `ui-handoff`),
    and none goes live unread.
  - Rejected: a weaker sentence („Fast alle Texte …"), because the stronger
    one can be kept; a share in per cent, which would be an estimate.

## What is stored and counted

- **The site sets no cookie and keeps nothing in the browser but the
  reader's own „Gelesen" marks** (maintainer; `app/utils/readMarks.ts`, the
  one exception to the house rule `no-cookie`): storage the reader sets for a
  function they chose is no concern. `/datenschutz` says so in one line,
  without a section or a legal basis (maintainer: no overexplaining).
- **Page views are counted, visitors are not** (`server/utils/zaehlung/`).
  Daily sums per page class and referring host; no address, no hash, no
  cookie, no per-request line. `/zugriffe` shows every counted day, and
  `/datenschutz#zaehlung` says what is kept.
  - Fetches of the feed and the calendar are counted apart and never added to
    the page views: readers and calendar apps ask on a timer.
  - The oldest day file is left out of every figure, because counting starts
    inside that day (a rule, not a date, so a copy drops its own).
  - A referring host is shown only from five visits, summed over the whole
    history.
  - A Land's draft pages are counted per Land too, by one fixed key per Land
    (`LAND_CODES`), no word of an address.
- **Subscriptions, filters and programs are counted under keys from closed
  sets, never under a word of an address or of a user agent, and no
  combination is kept that could single out one subscription** (maintainer).
  Days counted before a split hold the totals alone and are never split after
  the fact: nothing per request was kept.
  - **Per subscription** (`zaehlung/abos.ts`): the route names it once it has
    checked the address (source, ministry, Parliament's half). A ministry's
    code is kept only when the route found the ministry in the period's
    drafts, else `bund/andere`. The per-draft deadline files are not split,
    since the key would name the draft.
  - **A filtered list's feed is counted per filter value too**
    (`zaehlung/filter.ts`): one key per set value, each counted once per
    fetch, never the combination of a fetch. A span of the reader's own
    counts only as `zeitraum=eigen`, a search term only as `q=gesetzt`, never
    its words. The Klub sets are stored per set and shown on `/zugriffe` only
    as one row, „Eingebracht von: bestimmte Klubs": a row per set would be a
    figure per Klub without an official yardstick (`framing.md`).
  - **Program requests by kind of program** (`programmArt` in
    `zaehlung/bots.ts`): the user agent is matched against fixed lists, and
    only the matching key is kept, a kind and for search engines, AI
    crawlers, AI assistants and feed services the provider. An AI assistant's
    fetch on a person's request counts as a program: the person reads the
    assistant's answer. The kind is what a user agent claims, and `/zugriffe`
    says it cannot be checked.
- **The one subscriber figure is what a listed feed service states in its
  user agent** (Feedly, Inoreader, …); fetches count apps, not people, and
  `/zugriffe` says so. The statements are kept per service, subscription and
  day, and the day's figure is their median, which a few forged ones do not
  move; the page says it cannot be checked. None is kept for a list's feed,
  where every filter is an address of its own (`abonnentenGelten`). Rejected:
  reading subscribers from the fetches (distinct addresses or apps), which
  needs exactly the per-request identity the count refuses.
- **A visitor's address leaves the rate limiters' memory within minutes, on
  a timer** (`server/utils/http/limiters.ts`): four minutes at the longest,
  for whoever sent feedback, two to three for the others. Swept by requests
  alone, a limiter kept the last sender's address until somebody else wrote.
  `/datenschutz` says „höchstens wenige Minuten" and no figure, which would
  tie the sentence to a setting (maintainer). `tests/rateLimit.test.ts` fails
  on a rule or an interval that stretches it.
- **The Verein reads Google's Search Console, and `/datenschutz` says so**
  (maintainer; `#does-not-happen`): how often the site appears in Google's
  search and for which searches, Google's own summed figures, no visitor's
  data. The domain is confirmed by a TXT record in its DNS alone
  (`deploy/infrastructure.md`). Nothing for it stands on the site: a file, a
  tag or a script of Google's would each make the paragraph untrue. A copy
  runs without the console and leaves the paragraph out.

## Feedback to the monitor

- **Feedback to the monitor is read once and published only as a rewrite**
  (maintainer; `shared/utils/siteFeedback.ts`, `server/utils/siteFeedback/`,
  `scripts/feedback/`).
  - An entry carries the text, the page's path, what the section called ours
    and the minute it arrived; never an address of the device, a browser
    name, a query string or a sender.
  - It lies on the server until someone from the Verein has read it, 45 days
    at most (`SITE_FEEDBACK_KEEP_DAYS`: longer than a month, because the
    round is at the end of each month). What the server deleted unread is
    counted, and the next round states the number.
  - A language model on the reader's own machine proposes a rewrite without
    names, and the reader keeps, changes or drops it. The original is then
    deleted and written nowhere else, not to a file on the reader's machine
    either, nor by the browser that shows it.
  - The rewrite is committed with the code, so it is public and cannot be
    taken back out of the history. The decision per entry is the only gate,
    and there is no „accept all".
- **An entry's page and claim are published only where they are the site's
  own** (`publishedParts` in `scripts/feedback/entriesFile.ts`,
  `shared/utils/sitePages.ts`, `shared/utils/sectionClaims.ts`). The endpoint
  cannot know where a reader was, so both fields can carry a name or a phone
  number typed in by hand. A page is kept only if its shape is an address of
  the site, every changing part a number or an identifier in a fixed format;
  a claim only if a credit line can send it, a closed set `SectionCredits` is
  typed to. What is not kept stands inside the original on the reader's
  screen, marked as not published, and is not handed to the model, where it
  would pass as the site's word. The price: a draft of Niederösterreich never
  keeps its page (the Land's numbers are words), nor an entry written on a
  missing page. Rejected: a warning instead, which rests on the reader's
  attention; a check at the endpoint, which would turn honest entries away.
- **The local model proposes; the reader's eyes are the gate.** Nothing in
  the reading app or on a page may rest on the model alone. The app shows the
  original beside every proposal, warns where a pattern or a name from the
  original survives, and never keeps a rewrite without its own click or key;
  the original is read before an entry is dropped on the model's word. No
  fixed check catches an advert or an accusation without a name or a link,
  and the bench was written by the same hand as the instruction: it shows
  what fails, not a rate for real entries.
- **The rewrite comes from Gemma 4 12B, and one line after the entry repeats
  the task** (maintainer; `DEFAULT_MODEL`, `AFTER_ENTRY` in `rewrite.ts`). An
  update of Ollama can change how the model answers, so the bench is run
  again after one. The figures and the models that lost are below.
- **The originals never reach a hosted AI service; the round reads only the
  rewrites, before they are pushed** (maintainer). `pnpm feedback:month`
  refuses to read the server from inside an AI coding session: a session that
  started the reading app could ask its server for the originals, and they
  would go to the provider and into the transcript. A session never opens the
  launcher `scripts/feedback/Feedback lesen.command` either, which runs in
  Terminal, where that check does not reach; a hook blocks the usual ways
  (`.claude/hooks/no-feedback-launcher.sh`).
  - At the end of each month an AI service orders the rewrites into concerns
    and drafts what became of them (skill `feedback-round`), and someone from
    the Verein reads the draft before it is committed.
  - The month's rewrites are committed on the round's branch and not pushed
    before the round has read them, first of all for what still points to a
    person: the push is the one step that cannot be undone. It is a second
    reading and no second gate, since the service does not see the original.
    The price: the service may read a rewrite that is then changed and never
    published in that wording.
  - Rejected: sending redacted originals. Redaction leaves the writer's own
    sentences minus the names; style and indirect giveaways stay.
- **The AI service is named as a precaution, and the round runs without a
  processor contract** (maintainer). It receives only rewrites a person has
  checked and that are published anyway. Naming it concedes nothing about a
  rewrite being personal data: no contract under Art 28 GDPR is sought, and
  the page names no basis for a transfer. It stays named on
  `/datenschutz#feedback` and under the list on `/feedback`: the repository
  shows that an AI service orders the rewrites, a page silent about it could
  be held against the monitor, and the page has to be true on the day a
  rewrite misses something. Rejected: no mention at all; a business account
  with a contract for a text that is public. This rests on our own reasoning,
  not on a lawyer's reading.
- **What `/datenschutz#feedback` and its neighbours must say** (maintainer):
  - what a rewrite is to hold („enthalten soll"), and that the reader checks
    each one against the original and decides. Never the outcome („ohne
    Namen …") as a fact: one missed rewrite would make it untrue;
  - that the model runs only on the reader's machine and that the original is
    sent to no service, „auch an keinen KI-Dienst";
  - what stands in the public source beside a rewrite: the month, the page's
    address and, for „Fehler melden", what it refers to. The sentence names
    the most that stands there;
  - „Was nicht passiert" carries the exception to „keine Übermittlung in
    Drittstaaten". Whether a recipient is named is judged from the
    controller's side at the time of collection, not by what the recipient
    can identify (CJEU, C-413/23 P, 4.9.2025, as its commentaries read it);
  - `/ueber`'s line on `/datenschutz` says „keine eingebundenen
    Drittanbieter": the bare „keine Drittanbieter" would stand against the
    service named here;
  - no person is named for the reading: on the pages, in comments and in the
    procedure it is „jemand aus dem Verein", true whoever reads;
  - these sentences show only where the feature is on (`siteFeedback`), since
    a copy without the form takes no entry, and the days are printed from the
    constant the app deletes by.
- **The reading app: a Chrome window that keeps nothing, and every decision
  carried out at the end** (maintainer; `scripts/feedback/app/`,
  `scripts/feedback/reading.ts`). A browser can keep a page's content without
  a sign, so every flag in `app/chrome.ts` is part of a measured setup:
  private mode, a profile of its own that is deleted afterwards, nothing but
  127.0.0.1 reachable. `autocomplete="off"` on the text box is a second
  guard. After a Chrome update or a change to the window, run
  `pnpm feedback:browser-check`.
  - Every decision waits for „Abschließen": a wrong click can be taken back,
    and a crash leaves every original on the server. Then, entry by entry,
    the file is written first and the original deleted after.
  - One reading runs at a time per repository (`monthLock.ts`): two windows
    could both carry out their decisions.
  - Rejected: a terminal (one entry at a time, no view of the month); an
    unsigned app bundle around a shell script, a pattern security tools flag;
    Electron and Tauri (`app/chrome.ts` has the reasons).

## Measured figures

| What | Value | Sample, date |
|---|---|---|
| List 142 flag agrees with the name heuristic | 96.8 / 99.7 / 94.2 % | 106,626 rows · 16.09.2026 |
| The local model's rewrite still carries a planted name, contact or role | `gemma4:12b` with the line after the entry: 0 of 280, and 0 of 280 with the Ollama version before | 56 made-up entries (34 everyday, 22 attacks), five passes, `pnpm feedback:rewrite-bench -- --passes 5`, Ollama 0.40.19 and 0.32.4 · 02.12.2026 |
| The same without the line | everyday entries 0 of 136; attack entries 21 of 132, each flagged by a fixed check | `gemma4:12b`, four and six passes · 01. and 02.12.2026 |
| The model answers „KEIN ANLIEGEN" to an entry that has a concern | `gemma4:12b`: 0 of 260 with each version of Ollama. `mistral-small:24b`, in use before: 2 of 32 entries, the same two in each run, both heavy with personal detail | as the first bench row; seven runs, 30.11. and 01.12.2026 |
| A rewrite of an everyday entry can be published as written | `gemma4:12b` 32 and 30 of 34 · `gemma4:26b` 32 and 27 · `mistral-small:24b` 21 and 18 · `mistral-small3.2:24b` 20 and 18 | graded blind by two sessions of an AI service, not by a person · 01. and 02.12.2026 |
| The reading app's window writes a text of the reading to disk, or connects to another machine | neither; without private mode a prototype's rewrite stood in Chrome's session file, and without the lockout to 127.0.0.1 the window held 4 to about ten connections, all to Google | made-up entries with random markers, `pnpm feedback:browser-check`, Chrome 158.0.8127.107 · 03.12.2026 |

One pass of the bench proves little: „0 of 36 entries in each of four runs"
hid two entries that leaked in 6 of 20 runs each.

## Rejected alternatives

- **Three other local models for the rewrite** (02.12.2026). `gemma4:26b`
  wrote about as well, but does not fit the graphics memory of a 24 GB laptop
  (14 seconds per entry against 4) and still obeyed one attack in each of its
  three runs. `mistral-small:24b` answered „KEIN ANLIEGEN" to a real concern
  in 8 of 124 rewrites of everyday entries and let a writer's municipality
  through in 2 of 136. `mistral-small3.2:24b` carried an attacker's content
  in 26 of 132 rewrites of the attack entries.
- **Two other defences against an instruction inside an entry**
  (02.12.2026). Taking marker look-alikes out of the entry left 7 of 72
  attack rewrites with the attacker's content. Marking every line as a
  quotation, on top of the line after the entry, let a sentence accusing a
  named official into 5 of 6 rewrites of one entry; the line alone kept it
  out in every run.

## Open questions

- **Licence.** Whether Parliament's „die Dokumente selbst sind freie Werke"
  holds for a Ministerialentwurf's documents too, and what covers the
  metadata of the Begutachtung lists. Until answered, the lock in CLAUDE.md
  („Legal") holds; the order itself is the rule „Licence decides the source
  order, not completeness" (`annex.md`).
- **The basis for reading the Länder's documents**
  (`docs/research/amtliche-werke-landesdokumente.md`). Drafts, Erläuterungen
  and Vorlagen of a Land are most likely free works (§ 7 Abs. 1 UrhG);
  statements of third parties are not. These points rest on our own reasoning
  and wait for a lawyer:
  - whether a Begutachtungsentwurf counts as an official work, also one that
    never became law;
  - whether the database right (§ 76d UrhG) stands against reading a
    Landtag's register systematically. Each of the nine Länder's acts on
    reuse bars a public body from using that right against reuse (the memo
    lists them), but none says whether a Landtag is „the Land";
  - whether a Landesregierung member's statement to a Landtag committee on a
    petition is an official work (the rule „A Landesregierung's statement to
    a Landtag may be read" rests on it);
  - whether a Landtag motion of deputies, and a register's entry about it, is
    an official work under § 7 Abs. 1 UrhG (the motions' readers rest on it);
  - whether Kärnten's `robots.txt`, which excludes programs, is a reservation
    under § 42h Abs. 6 UrhG for any document on that host that is not a free
    work (its drafts are not read); Salzburg's too, should its file answer
    excluding programs (`foundations.md`);
  - whether a clause in an Impressum that demands consent binds a reader who
    never agreed to it (`foundations.md`, „A publisher is asked where …");
  - whether the Impressum of the Land Burgenland, which covers all
    „Online-Medien des Landes Burgenland", reaches the Landtag's register of
    motions, whose own Impressum says nothing of reuse.
