---
paths:
  - "app/pages/vision/**"
  - "app/components/vision/**"
  - "app/utils/vision*.ts"
  - "shared/utils/visionAddress.ts"
  - "shared/utils/{datenlage,datenlageCell,laenderCoverage}.ts"
  - "shared/utils/draftList/coverage.ts"
  - "scripts/corpus/datenlage.ts"
  - "docs/research/vision-bestandsaufnahme.md"
---

# The vision, and what the monitor reads

`/vision` has three parts, a page and a question each: why the way of a law is
hard to follow and whom it helps if that changes (`/vision`), which answers
are missing today (`/vision/luecken`), who could change what
(`/vision/aenderungen`). The copy stands in `app/utils/vision*.ts`, the
evidence in `docs/research/vision-bestandsaufnahme.md` („the memo", held
against the page by `tests/vision.test.ts`), our proposal in full in
`docs/research/vision-datenstruktur.md`. What the monitor itself reads of the
sources is the last section. What an entry holds, and the other areas:
`docs/decisions.md`.

## In whose name the pages speak

- **The goal is ours, and nobody has agreed to it.** The exception and its
  edge: `framing.md`, „One place states a goal". So it is called „Vision",
  not „Fahrplan" or „Zielbild", and names no steps and no date. The yardstick
  is named before the first box as our proposal and no rule: without that an
  empty box reads like a duty somebody neglected. Each decision that leads the
  same way (`VISION_BEGONNEN_DE`) says whom it binds and, where that is so,
  that it does not mention drafts.
- **The reason is that the ten can coordinate, not that the monitor could
  read more** (maintainer). Who cannot see what the others do can hardly
  answer for a decision of their own, so more to see takes nobody's power
  away. The monitor is named as proof only.
- **The third part is the link one sends to a ministry or a Landtag, so it
  stands on its own.** It links back for the why and the gaps. The doors at a
  part's end lead to the parts beside it, and none to the open Begutachtungen
  (maintainer): that drew attention away from what the pages are for, and
  `/wege` has those doors.
- **`/wege` and `/vision` stay two pages.** `/wege` is the lookup of every
  route, `/vision` an argument sent on its own. As one page, a goal would
  stand in the header's „Wege", where everything else is a statement of fact.
- **One data structure is drawn as ten that look alike, never as a middle**
  (maintainer; `VisionAufbau`). Ten joined to one box read as if everything
  were run centrally. The proof is the RIS: the Bund runs it, and each Land
  decides what stands in its own Gesetzblatt.
- **No order by figures, and comparing is fine** (maintainer). The ten stand
  in the order of `LAND_CODES`, the Bund first. A line says how many of its
  boxes are ticked, and nothing sums up a publisher. That the page may read
  like a ranking is no reason to show less. Rejected: a count behind each name
  in the choice (a Land that moves to the RIS and leaves fields empty would
  lose ticks while it gains), and a teaser on the homepage of how far each
  Land is, which would need a score.
- **No Land is the bad example.** No finding names one, and what a Land's own
  Landtag writes about being late is left out: a quote against them wins
  nobody over.
- **What a group gains has to come from the data structure** (maintainer;
  `VISION_NUTZEN_DE`): no longer Frist, since data makes none longer, no
  product a company could build, and no words with a quarrel in them.
- **What the institutions already do among themselves is said.** Ministries
  and Länder enter what they transpose, planned measures too, in EUREP, a
  database of the Bundeskanzleramt. Missing is the public side, and the page
  claims no more. Who works there would put away a page that writes as if
  nobody knew.
- **What it costs is answered by what there is to do.** We have no figure for
  the whole and say so; the one figure there is official (data.gv.at).
  Rejected: „weniger, als man denkt", which nothing proves, and that AI makes
  programming faster. No study we found shows a whole project getting cheaper
  by the same measure, and the sentence made readers doubt the rest.
- **A worry's closed line settles it and raises no other**
  (`VISION_EINWAENDE_DE`). „Dieselben Angaben auch in der gemeinsamen
  Datenstruktur" was heard as entering everything twice; each entry is made
  once. The worries stay on the page because who gets the link at a ministry
  asks just these first.
- **Data protection and copyright are no worry about a data structure**
  (maintainer), so they have no question there: who may be named and what may
  be used again is asked of every published Stellungnahme, with one structure
  or ten. The rule stands in the proposal (below).
- **A new section takes one of the forms the pages have, or replaces one**
  (maintainer): the pair of pictures, a table of who and what, the checklist,
  lines that open, the time line. With eleven kinds every section was a new
  thing to learn.

## What an answer and a tick stand on

- **An answer is published, a proven gap, or closed to programs, and each has
  its row of evidence** in the memo: section 3 for the inventory
  (`visionBestand.ts`), section 5 for the boxes that ask something else or
  more strictly (`VISION_EIGENES`). State, words and row change together. The
  row names how many cases it rests on, counted where the monitor holds the
  whole set, else about ten of different years. Where one or two are all
  there is to read, the page's words say so.
- **What was not checked is not on the page,** so nothing there says „nicht
  geprüft". „Not found" alone is no gap, nor is a page of the site that
  answers with an error, nor a missing annex, since the text itself answers
  the question. A year a register claims to begin with is opened or put down
  as its claim.
- **A gap is what is missing always, repeatedly, or every time in the same
  situation; a slip is none** (maintainer). The page is about who would have
  to change what, and for one forgotten annex nobody has to. One case read, or
  one or two of more than a hundred, without a pattern, leaves the answer as
  given, and its words name the case and the count. Rejected: a threshold in
  per cent. Where 8 to 25 cases were read, one or two drafts would decide
  between two marks.
- **A gap that kept coming back is closed once the five cases after it are all
  in order.** Rejected: twelve months without a gap, by which a Land that
  changed its practice in spring would read as if it had not.
- **Nobody looks by hand where programs are turned away** (maintainer). The
  page asks for what machines can read, so such an answer is „gesperrt" and
  struck through, never „fehlt", and what it takes is the permission; the
  group says whose (`SPERRE`). No text promises that we would look ourselves.
  A gap proven before stays one, since opening the site would not fill it. The
  page says what was read there before it closed („Steht in der
  Landtagsevidenz"), and of the rest only that programs may not look: „steht
  allenfalls" sounded as if nothing might be published.
- **Laws only, of the Bund and the Länder.** The Verordnungsentwürfe, the EU's
  lawmaking and the Anliegen have no such inventory.
- **On licences the words say what stands where, never what is allowed:** a
  legal reading belongs to `/quellen`. The licence is one question for
  everything before the Gesetzblatt, since it is missing or unclear nearly
  everywhere there.
- **When a box is ticked:** the structure, when the document can be fetched in
  the named format. An entry, while the structure is open, when it stands
  anywhere programs may read; once the structure is there, only the right
  field counts. So the Bund's „Wohin man schreibt" is empty although
  Parliament says it, and the closed line names where. The price is that a
  Land that moves to the RIS and leaves fields empty loses ticks; without the
  first half all nine would look alike. In full: `vision-datenstruktur.md`,
  section 6.
- **The answers to the Stellungnahmen are counted, by a rule of their own**
  (maintainer; `VISION_ANTWORTEN`). They come with every Vorlage, so the box
  is ticked when the last five Vorlagen with Stellungnahmen meet the
  proposal's four points, each checked without a judgement. What is counted
  are Stellungnahmen, not Anregungen: how many wishes one holds is an
  interpretation. Whether each got its answer and whether a reason is good the
  monitor does not judge, and the page says so. „Ergebnis der Begutachtung",
  the section that sums up, is a box of its own.
- **A tick or a remark comes by e-mail, with a public address as proof**
  (maintainer; `VisionMitmachen`). A box changes when we have seen it there
  ourselves, whoever wrote, and who wrote is not shown. No form: it would need
  storage and a filter. Nor „Feedback zum Monitor": what comes in there gets
  no answer, is deleted and appears only as a rewrite, the proof with it. A
  tick that comes after 2026 carries its month (`seit`).

## The second part (`/vision/luecken`)

- **It asks for the reader, question by question; the third part answers for
  the publisher** (maintainer; `visionStationen.ts`). Every answer is a box of
  the checklist, state and words, and a name leads to that line, so the parts
  cannot contradict each other. A line is only what at least one of the ten
  leaves open. Rejected: a table of publishers by stations, with or without
  links in the cells. Each cell summed up four to six answers, and nearly all
  were grey.
- **A question asks whether the answer is given, where the thing itself could
  be meant.** „Kann man noch mitreden? 1 von 10" was read as if nine shut
  people out. In the same way „gesperrt" was taken for secrecy, so the lead
  says that people can read those pages and programs cannot.
- **Each of the seven questions says whether there is a standard for it
  already** (maintainer; `VISION_FRAGE_DE`), whose it is in plain words before
  its name, since a column of names lost a layperson. It is the argument for
  who makes laws. For taking part no finished one was found, and the page says
  so.

## The checklist (`/vision/aenderungen`)

- **One list per publisher, the same boxes for all ten** (maintainer;
  `visionHaekchen.ts`). An institution, or its assistant, opens its own
  address and sees what is left. Rejected: showing it at the example of one
  Land, in which a second could not find itself. Without a choice the sheet
  asks whose list; opened with the Bund's, its ticks were taken for all ten's.
- **A line is a document: the structure first, then what stands in it**
  (maintainer). The structure is what the whole page asks for, and in a list
  of tasks („Fertig, wenn …") it was lost. The documents stand here and in the
  proposal, never a third time, as in a table of the end state.
- **What brings the most stands before the lists** (maintainer;
  `visionBrocken.ts`). It orders work and never publishers: what takes an
  agreement, then what each can do alone, both by how many boxes a thing would
  fill. The two that turn programs away are named only as the ones who can
  change that. No bar and no word on how much work a thing is, because nobody
  has measured it.
- **What is easiest to do stands on blue, its box empty** (maintainer;
  `ANFANG`). Three things at most for each one responsible, and only what a
  sentence, a field, a link or one entry settles. So the answers to the
  Stellungnahmen are not marked, since a blue ground would call answering each
  one easy, nor is their licence, for which each person who writes one has to
  be asked. The order is our own reading, and no body has told us its hours. It
  is „am einfachsten umzusetzen", never „am wichtigsten".
- **What a box waits for stands at the box** (maintainer; `visionWartetAuf`).
  A dashed frame waits for a solution for all ten. It is no fourth state:
  every count and the memo take it as an empty box. The words say that each
  body can set the solution going; „erst nach einer Lösung" told ten to wait
  and none to begin. The Bund's boxes that need a new field in the RIS wait
  for nobody (`visionAllein`): the Bundeskanzleramt adds it, and that is the
  Bund. Drawn as waiting, they excused the one who can move the most.
- **What is done once for all ten is a list of its own** (maintainer;
  `VISION_GEMEINSAM`), the common rule first, because the rest leans on it.
  That nobody looks after such a rule is said for the way before the
  Gesetzblatt alone: for finished laws the Bundeskanzleramt does. BLSG and the
  conference of the Landtage's presidents are named as rounds that exist,
  never as responsible; we found no decision of theirs on this.
- **No legal basis stands at a line,** because the laws have been read for
  Salzburg alone.
- **Every line's words are in the page, open or not** (`hidden`, not `v-if`),
  so a program that fetches the address gets the whole list. Under the list a
  link leads to the memo: a journalist will not take a tick, or its absence,
  on our word.

## Our proposal, and what it does not ask for

- **No new standard** (`visionDatenstruktur.ts`). It takes the RIS's fields,
  adds what is missing, and says at every entry whether the RIS has it today:
  an empty cell was read as „gibt es schon", and a „ja" at a draft as all
  ten's, so there it says „nur beim Bund". An entry has one name in the list
  and in the proposal, which is the list's yardstick.
- **The text's structure is the „RIS‑Format"; Akoma Ntoso comes from it.** The
  RIS holds every Gesetzblatt in its format already and could give out the
  international one once for all ten. No publisher is asked to deliver it.
- **The list asks for no licence where the RIS can bring one** (maintainer),
  so only at the Stellungnahmen and the Verfahren; the same holds for the
  entry on data.gv.at. A sentence at a draft on a Land's website would be work
  nobody needs later. **That the RIS's licence will cover the Länder's and
  Parliament's documents is a condition, not a fact:** CC BY 4.0 holds for the
  data in the RIS today, and nobody has promised more. The agreement that
  opens the RIS has to say it, and the page says so wherever it speaks of this
  licence. Rejected: such a box drawn as waiting for the RIS. Anybody can write
  that sentence today.
- **ELI‑DL needs the common rule too.** It leaves to each state which kinds of
  event and document there are, so ten registers without a rule would make ten
  dialects. No Landtag's own decision is enough for that box.
- **What is online today belongs to it, the old as well as the new**
  (maintainer; `aeltere-texte`, `aeltere-verfahren`), or every program would
  need its ten readers for good. The line is what is online, never a year. A
  document is carried over as it is, as a PDF too; nobody restructures old
  texts or answers old Stellungnahmen. What nobody can find out any more is
  „nicht bekannt", which is not „keine".
- **Each body carries over its own old documents, and that takes no
  agreement** (maintainer). Only the place waits where it does for new ones.
  „Alle auf einmal abrufbar" is what everyone can begin with: a file or an
  interface that lists them, also one query per Gesetzgebungsperiode. A web
  page that lists them all does not count.
- **Private persons are counted there too, never named, unless they consent.**
  Who takes the consent back is no longer named and still counted. Without
  that, consent and a text that stays findable for good would contradict each
  other.
- **An Antrag von Abgeordneten has a line of its own** (maintainer), since a
  good part of the laws begin with one, often without an Entwurf. Only motions
  that carry a law's text count. The members who moved it are no box: we name
  none of them.
- **The EU's directive stands at the draft and in the Gesetzblatt:** what the
  draft is meant to transpose, and what the law passed does. In between, at
  the Vorlage or the Antrag, only when there was no draft.
- **It opens with what it rests on** (maintainer; `recherche`): what was looked
  at and what came of it, never how much work it was and never „Stand der
  Technik". Seven states have fixed steps for an answer, not nine: two are
  known from second hand.

## Words fixed on purpose

- **„gemeinsame Datenstruktur" on all three parts** (maintainer), explained as
  „dieselben Angaben in derselben Ordnung". Not „was ein Programm lesen kann":
  programs read PDFs and websites too. Not „aufbereitete Daten", a bare „als
  Daten", „Form" or „Schema". Parliament has an „eigene Datenstruktur"; a
  sentence on it says what a reader can do with it and that no common number
  joins it to the RIS.
- **A ticked box is „vorhanden", never „erledigt"** (maintainer): it says what
  can be found, not that somebody worked off a task of ours.
- **An empty box is „fehlt ganz oder teils", never „offen"** (maintainer):
  beside „für Programme gesperrt" that read as open to programs, and „fehlt"
  alone would claim too much where only some cases lack it.
- **„Dokument" is what one opens** (maintainer), a PDF or a text in the RIS,
  as on the rest of the site. A Stellungnahme or the Verfahren with its
  entries is called by its name, a point on the way is a „Station", what all
  have is „Immer dabei". Not „Eintrag", which here is the one on data.gv.at,
  and not „Datei", which is data a program reads.
- **„Station", never „Schritt",** which would read as a step of a plan. No
  comparison from another trade, and never „Häkchenliste". „Prompt"
  (maintainer), not „Anweisung", which on this site is what a draft orders.

## What a reader can do, and the prompts

- **„Was kann ich tun?" ends every part, on blue, with a link to it under the
  lead** (maintainer; `VisionRahmen`). At the top it asked for something before
  the page had said what the trouble is. Every answer leads to the common
  structure too, because ten complete lists are still ten. No body's address
  is printed: those of the nineteen are not checked.
- **Our offer to talk names no date and no series** (maintainer;
  `gespraech`): one is proposed once several bodies have written. The proposal
  is called a starting point there, since a talk about a finished paper would
  be none.
- **No page gives orders to an assistant.** A good one treats a page's text as
  content, because that is how fraud works. So the person copies a prompt in
  their own voice (maintainer; `visionAssistentText`, `visionPrompt.ts`): one
  for all, and one at every box without a tick.
- **A prompt asks before it suggests, sends nothing, and helps who decides
  nothing to ask the body in charge.** A mail to us is never the thing to do:
  it moves nothing.
- **It is written for the person who has to check it** (maintainer): whole
  sentences, each technical term explained in it, none of the page's own words
  like „Kästchen", and all we know of the box, for an assistant that cannot
  open the page. It says where it comes from, as of when, and that nobody
  decided the proposal. „Prompt ansehen" stands beside „Prompt kopieren"
  everywhere, and what is shown is drawn from what is copied
  (`promptText.ts`).
- **No prompt forbids a website** (maintainer; `VISION_PROMPT_REGELN`). What we
  do not ask is our rule for a program that comes again and again, not a rule
  for a reader's one look, and a ban read as if nobody should check us. The
  rules, the same in every prompt, ask for the address of whatever is looked
  up and forbid made-up addresses and figures. A day in a pattern is „[Tag]",
  or a made-up one ends up in somebody's letter. No private person is named,
  not even in the sentence that sums up a wish.
- **At a box closed to programs the prompt asks for the leave and never says
  „fehlt".** It says how the site excludes programs, as measured and when
  (`WODURCH`). An entry on data.gv.at opens no such box by itself: Kärnten's
  can be read, but its files lie on a host whose `robots.txt` gave no answer.

## What the monitor does not read is ours to close

- **What the monitor reads of each source is an internal record, shown nowhere
  as a table** (maintainer; `shared/utils/datenlage.ts`). It is work of ours
  not done yet, and a reader has no use for it. It serves the lists' notice of
  which Länder are not held in full (`landsIncompleteFor`), the list of what
  is not read yet (`pnpm corpus:datenlage -- --todo`), and the count of our own
  lists held against its states (`measuring.md`). Rejected: a page for it,
  which `/datenlage` was: one mark for the source's gaps and ours.
- **What a reader needs of it stands where the gap is met:** in the list
  itself, with its lead word (`LAND_LIST_GAP_DE`, `oneLandGapDe`,
  `listCoverageParts`; `lists.md`). A Land without a sentence there lacks
  nothing a list needs.
- **A cell answers for the source and for the monitor apart**
  (`DatenlageCell`). A tie the source does not publish is the source's; what
  the monitor leaves out by its own rule (a private person's name, a
  statement's text) reads whole, with the rule in its words. A limit of our
  parser on a complete document stays ours, or the record would blame the Land
  for it.
- **What makes the fill „veröffentlicht" or „teilweise"** (maintainer). A cell
  is asked of every draft the step concerns, Gesetze and Verordnungen, running
  and closed; another form than the wished one goes into the words, not the
  fill. „Veröffentlicht" is a source with no known gap, resting on a count or a
  sample whose size stands in the comment. One proven gap makes it „teilweise",
  with the draft that lacks it in the comment: stricter than the vision's rule
  on slips. „Nicht veröffentlicht" names the pages that were read. Without
  either the cell is „nicht erhoben". Rejected: a threshold, which would be a
  yardstick of our own and a cliff between two Länder a few drafts apart.
- **What a program may not read is „für Programme gesperrt"** (maintainer): a
  `robots.txt` that excludes programs, a 403, a CAPTCHA, or a `robots.txt`
  that fails (RFC 9309 reads an unreachable one as excluding everything).
  Never „nicht erhoben" and never „nicht veröffentlicht": it is published for
  people. A source already read keeps its cells while the monitor asks
  (`foundations.md`) and turns with a no, or when the monitor stops of its own
  accord. A source whose terms only demand an application shuts no program
  out: its cell says that the monitor does not read it.
