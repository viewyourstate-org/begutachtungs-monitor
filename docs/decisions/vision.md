---
paths:
  - "app/pages/vision.vue"
  - "app/components/vision/**"
  - "app/utils/vision*.ts"
  - "shared/utils/visionAddress.ts"
  - "shared/utils/{datenlage,datenlageCell,laenderCoverage}.ts"
  - "shared/utils/draftList/coverage.ts"
  - "scripts/corpus/datenlage.ts"
  - "docs/research/vision-bestandsaufnahme.md"
---

# The vision, and what the monitor reads

`/vision` says what it would take to follow every law, what the Bund and the
nine Länder publish today, and who could change what. What the monitor itself
reads of the sources is kept inside the repository and shown nowhere as a
table. What an entry holds, and the other areas: `docs/decisions.md`.

## The page

- **`/vision` took the place of `/datenlage`** (maintainer, 23.12.2026). The
  old page answered two questions in one mark: what a source publishes and
  what the monitor reads of it. The second is work of ours not done yet, and
  the aim is that it is never open: what is published is read. A reader has
  no use for our list of open work, so it left the site (below, „What the
  monitor does not read is ours to close"). The first question stays, asked
  of what a reader wants to know, seven questions at every station, and in
  one frame with what the goal is. The sheets of the EU and of the Anliegen
  went without a successor: the page is about how the Bund and the Länder
  make laws, and both may come later. `/datenlage` answers with a 301 for
  good; `?quelle=tirol#tirol` opens the same Land in the new overview, so an
  address already sent keeps its meaning (`visionAddress.ts`).
- **It is found from the homepage** (`lists.md`, „The homepage is search
  first") and stands in the list of `/daten` where „Datenlage der Quellen"
  stood. It is called „Vision", not „Fahrplan" or „Zielbild": it names no
  steps and no date, because nobody agreed on any, and the page says so
  under „Woran man anknüpfen kann". The framing exception it needs, and its
  edge: `framing.md`, „One page states a goal".
- **„Handlungsfähig bleibt, wer sich koordinieren kann" is the page's large
  line** (maintainer, 23.12.2026), under the page's name and in one h1 with
  it. The name stays, small: the doors and the window's title use it, and
  the large line alone does not say that this is about laws. It took the
  place of „Den Weg jedes Gesetzes verfolgen können", which the first
  sentence says anyway and the homepage's door still does. It stood over the
  answer to the worry of losing control; that part is headed „Selbst
  entscheiden, gemeinsam veröffentlichen", so no heading is there twice.
- **The opening is the goal, the trouble, and the proof that it works**
  (maintainer, 23.12.2026): the finished laws of all ten stand in the RIS
  because each Land decided so itself, and most changes of the example are
  one institution's own decision. A paragraph that said what the page holds
  stood there; the list of its sections under it does that, in two columns
  at every width, so the text above it keeps the whole column.
- **The Bund and the nine Länder first, the example last.** What holds for
  all ten stands in `visionTexte.ts` and `visionBestand.ts`; what belongs to
  one Land in `visionBeispiel.ts` and `visionAenderungen.ts`. A second Land
  gets a pair of modules of that shape and the page a choice between them.
  Not built for one: a chooser with a single entry promises what is not
  there. Salzburg is the example because its whole way could be read, not
  because it lacks most; the page says what it does well.
- **No ranking, no sum** (`framing.md`). The overview's rows keep the order
  of `LAND_CODES`, the Bund first; „Was am häufigsten fehlt" counts per gap
  how many of the ten have it, never per Land how many gaps. Offered and not
  built, 23.12.2026: a teaser on the homepage of how far each Land is. It
  would be the ranking. What may stand there is which of the ten has
  committed to the goal, once one has: by its government or its parliament,
  in public, with a date and a link. Until then nothing is said about it,
  since „noch niemand" would read as a reproach.
- **Under each gap stands everyone who has closed it** (maintainer,
  23.12.2026; `VISION_HAEUFIG`), and each name opens the cell of the table
  that says how. A paragraph under the list praised three Länder; one of its
  three facts answered no gap of the list, the Bund was not in it, and what
  it said of Salzburg stands on the page three more times. One example per
  gap was proposed and dropped: it chooses, and a Land that does the same
  could ask why it is not named. The names come from the inventory, so a gap
  that closes changes the figure and the names at once. **„Gelöst" stands
  only where it is proven,** on every case a list holds or on many: a name
  read on one or two is read further before it goes there, and one case
  without it makes the gap. A first version set such names behind „soweit
  wir sehen auch"; that claims and takes back in one line. Read on
  23.12.2026, Vorarlberg's tie to the draft held in 18 of 18, and two others
  turned into gaps: Niederösterreich's tie, and what Vorarlberg keeps after
  the Frist. A page that is linked and answers with an error is a fault of
  the site, not a gap: Oberösterreich keeps its name with one such page in
  94, and the evidence says so. **A register closed to programs is neither a
  gap nor a closed one:** its cell in the meter is struck through. Left empty, „8 von 10" read as two that have it, where one
  was Tirol and nobody could look.
- **What is laborious is said for two sides, three findings each**
  (maintainer, 23.12.2026; `VisionWarum`): who lives with laws and who makes
  them, under the same two headings as „Wem es nützt", so trouble and gain
  answer each other. The page is meant to win over the ones who would
  publish, and three findings from a reader's side alone did not say what it
  costs them. A finding belongs to the side whose work it is: the 140
  reports to the EU are an administration's, the 105 Vorlagen that say
  nothing about the Begutachtung are a trouble of who wrote a Stellungnahme.
  A figure stands on the page once: told here, it left „Wem es nützt". „10
  von 24" names no Land, because the official list names none, and says
  „auch Sache der Länder", since a ministry is responsible for each as well.
- **An answer is published, a proven gap, or closed to programs, and each has
  its evidence** (`docs/research/vision-bestandsaufnahme.md`, one row per
  answer; `tests/vision.test.ts` holds the page against it). One proven gap
  makes a station „teilweise". A register that excludes programs is
  „gesperrt", never „fehlt": nobody could look. Laws only: the
  Verordnungsentwürfe have no such inventory, and the line under the table
  says so.
- **Every answer names in its evidence how many cases it rests on, and one
  case without it is a gap** (maintainer, 23.12.2026: the page has to be right
  about who would have to change what). Counted where the monitor holds the
  whole set, else read on about ten cases of different years. Four answers
  did not stand that (24.12.2026): Oberösterreich's committee report, which
  one law of twelve lacks on its page, its enacted text and Steiermark's, and
  the EU act at the Bund, where two drafts of 155 say they carry out or
  accompany a directive and name none. The words say that it is few, so one
  case of seventeen does not read as seventeen. Rejected: a threshold, as for
  our own record (below, „What makes the fill"). A missing annex
  (Erläuterungen, a Textgegenüberstellung) is no gap, since the text itself
  answers the question; the words say „fast immer", „meist" or „teils". Where
  one or two cases are all there is to read, the words say so. The line under
  the table says both. A year a register claims to begin with is opened or
  put down as its claim: Niederösterreich's „1921" had nothing behind it.
- **The licence is a column of its own and never decides a station.** It is
  missing or unclear nearly everywhere before the Gesetzblatt; counted in, it
  would grey every station and hide the rest. The words say what stands
  where, never what is allowed: a legal reading belongs to `/quellen`.
- **„Wer was ändern kann" names only the goal, and by institution**
  (maintainer, 23.12.2026). A change stands there only if it still holds
  once everything is done; an interim step (an entry on data.gv.at until
  the RIS holds the draft) is left out. Every gap of the example has a
  change that closes it and every change a gap (`visionOffen`, held by the
  test), so the page cannot show a goal without saying who could reach it.
  A reference goes back to the station before, never ahead: nobody knows the
  next one's address yet.
- **A question without a standard says the goal in its place** (maintainer,
  23.12.2026). „Wie kann ich mitreden?" is the only one of the seven. Its
  mark stays „Standard fehlt", which is the fact; under it one sentence says
  what would take the standard's place, with a link that opens the change
  with every detail (Nr. 13). Until then the goal stood only further
  down the page, and nothing led there. It is not called a standard or the
  ideal one: ELI‑DL is the frame, has no field for where one writes to, and
  who keeps it today is open (`docs/research/mitreden-formate-europa.md`,
  section 6). The full list of details stays at the change, or it would
  stand on the page twice.
- **Its words:** „Station", never „Schritt"; „Datenstruktur", never „Form"
  or „Schema"; no comparison from another trade; nothing „nicht geprüft",
  since what was not checked is not on the page; no Land named as the bad
  example. The page is Austria's; the ten and their addresses come from the
  registries (`LAND_CODES`, `quellenAdressen.ts`).
- **Heute and Ziel are one table and a switch** (`VisionBeispiel`): client
  state and no address, because it changes the picture and not what the page
  holds. An opened row says both at once, so nothing is missing without
  JavaScript.
- **The ten that make laws share one sheet, with one arrow in and one out**
  (maintainer, 23.12.2026; `VisionEbenen`). With a sheet each for the Bund
  and the Länder, the sentence on how one level's law reaches the next stood
  beside the right one of two arrows and spoke of both; on a phone the one
  arrow led to the Bund alone. A forked arrow was rejected: the sentence
  would stand at one branch again, and two lines that meet mean something
  else in the next figure.
- **The two ways into the parliament stand side by side and meet there**
  (maintainer, 23.12.2026; `VisionWege`). Their rows are shared, so the
  Antrag stands level with the Regierungsvorlage, and the way over members
  of parliament is dashed where the other passes the draft and the
  Begutachtung. It says „meist ohne": of the 67 federal laws from an Antrag
  most had provably no Begutachtung, some had one (`tests/vision.test.ts`
  holds the words against the record). The marks are `/wege`'s.
- **`/wege` and `/vision` stay two pages** (looked at 23.12.2026, because
  both draw how a law comes about). `/wege` is the lookup of every route,
  with the doors to what is open on it; `/vision` is an argument that is
  sent on its own and needs the two main ways to be followed. It keeps that
  small picture and links to the other. One page would put a goal into the
  header's „Wege", where everything else is a statement of fact.
- **A change is a bar over the stations it takes effect on, and its line
  opens it** (maintainer, 23.12.2026; `VisionStrecken`). A bar fills whole
  columns, so one station and two stand in proportion; drawn from station
  to station, a change at one of them was a dot. The thirteen cards below
  the figure went: each named its change a second time, on a phone 5,950 px
  of it. `?aenderung=7` opens one, and „Nr. 13" in a text links there.
- **Text stands on the page's ground, a sheet holds rows or one figure.**
  Who gains and the hurdles were six sheets of running text one after the
  other, and the figures between them did not stand out. A figure of its own
  has the site's form for one (`StatTiles`): serif, on a line above its words.
- **Where a station answers every question in the same words they stand
  once**, under „Alle Fragen" (`VisionStelleDetail`): Tirol's closed register
  said one sentence up to six times per station.

## What the monitor does not read is ours to close

- **What the monitor reads of each source is an internal record**
  (maintainer, 23.12.2026; `shared/utils/datenlage.ts`, checked cell by cell
  last on 14.12.2026). It was `/datenlage`'s content until then. It keeps
  three uses: the level pages' notice which Länder are not counted in full
  (`landsIncompleteFor`), the list of what is not read yet
  (`pnpm corpus:datenlage -- --todo`), and the count of our own lists held
  against the states (`measuring.md`). It covers the drafts of Bund and
  Länder; the tables of the EU and the Anliegen went with the page.
- **What a reader needs of it stands where the gap is met.** The list of one
  Land says itself what it lacks and whose gap it is (`LAND_LIST_GAP_DE`,
  `oneLandGapDe`), with its lead word; a list of several Länder names the
  ones it does not hold in full, each linked to its own list
  (`listCoverageParts`). Until 23.12.2026 both linked the Land's row on
  `/datenlage`, a page away from the gap. A draft's page keeps its own gap
  sentences. Burgenland and Salzburg have no sentence: their lists lack
  nothing a list needs.
- **A cell answers for the source and for the monitor apart**
  (`DatenlageCell`). Work not done yet is the monitor's; a tie the source
  does not publish is the source's; what the monitor leaves out by its own
  rule (a private person's name, a statement's text) reads whole, with the
  rule in its words; a limit of our parser on a complete document stays ours,
  or the record would blame the Land for it.
- **What makes the fill „veröffentlicht" or „teilweise"** (maintainer,
  14.12.2026). A cell answers its step's question, never what the monitor
  would like: another form than the wished one goes into the words, not the
  fill. It is asked of every draft the step concerns, Gesetze and
  Verordnungen, running and closed. „Veröffentlicht" is a source with no
  known gap, resting on a count or a sample whose size stands in the comment;
  one proven gap makes it „teilweise", with the draft that lacks it in the
  comment; „nicht veröffentlicht" names the pages that were read. Without
  either the cell is „nicht erhoben". Rejected: a threshold (80 or 90 per
  cent would be a yardstick of our own, and a cliff between two Länder a few
  drafts apart).
- **What a program may not read is „für Programme gesperrt"** (maintainer,
  04.12.2026): a `robots.txt` that excludes programs, a 403, a CAPTCHA, or a
  `robots.txt` that fails (RFC 9309 reads an unreachable one as excluding
  everything). Never „nicht erhoben" and never „nicht veröffentlicht": it is
  published for people. A source the monitor already reads keeps its cells
  while it asks (`foundations.md`); with a no they turn too.

## Rejected and replaced

- **A page that shows what the monitor reads** (`/datenlage`, 14.11.2026 to
  23.12.2026): three sheets, for the drafts of Bund and Länder, the EU's
  lawmaking and the Anliegen, with a mark whose fill was the source and whose
  frame was the monitor. 1,333 views from 31.10. to 23.12.2026, the homepage
  5,286. Its texts, marks and the two sheets that went are in the history
  (`git show d2944c84:shared/utils/datenlageEu.ts`, `datenlageAnliegen.ts`).
- **The need of the monitor in place of a goal** (04.12.2026 to 23.12.2026):
  each step ended in „Was der Monitor dafür bräuchte", because „Ziel für die
  Länder" read as the monitor giving orders. The goal is stated now, on one
  page, as the monitor's own, for the Bund as for the Länder and with who
  decides (`framing.md`).
