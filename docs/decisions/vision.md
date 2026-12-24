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

`/vision` says why one data structure for the whole way of a law matters,
`/vision/luecken` what the Bund and the nine Länder publish today,
`/vision/aenderungen` who could change what. What the monitor itself
reads of the sources is kept inside the repository and shown nowhere as a
table. What an entry holds, and the other areas: `docs/decisions.md`.

## The page

- **Three parts, a question each** (24.12.2026): „Worum es geht" (`/vision`:
  what it is about and why it pays), „Was noch fehlt" (`/vision/luecken`:
  the seven questions, the overview, Salzburg as the example), „Wer was ändern
  kann" (`/vision/aenderungen`: the RIS as the shared place, the thirteen
  changes, worries, what has been decided). On one page it was 17,800 px at
  a desktop and 29,800 on a phone, for three readers who each need a part: a
  layperson the first, a Land the second, whoever is to do something the
  third. The third is the link one sends to a ministry, so it stands on its
  own: it links back for the why and for the gaps instead of repeating them.
  One frame for all three (`VisionRahmen`): the part's name in the h1 under
  „Vision für die Gesetzgebung", the three parts as one row of cells, the
  way on at the end, and only the sources that part rests on
  (`VISION_QUELLEN`). The row of parts took the place of the list of
  sections at the top; it numbers the three, which says how much there is to
  read. „Weiter" goes ahead only, since the row leads back. Every way on, to
  the next part, to the places to take part and to us, is one door
  (`VisionTuer`).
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
  good, to `/vision/luecken`, where the overview is; `?quelle=tirol#tirol`
  opens the same Land there, so an address already sent keeps its meaning
  (`visionAddress.ts`).
- **It is found from the homepage** (`lists.md`, „The homepage is search
  first") and stands in the list of `/daten` where „Datenlage der Quellen"
  stood. It is called „Vision", not „Fahrplan" or „Zielbild": it names no
  steps and no date, because nobody agreed on any, and the third part says
  so under „Der Weg dorthin hat schon begonnen". The framing exception it needs, and its
  edge: `framing.md`, „One place states a goal".
- **„Handlungsfähig bleibt, wer sich koordinieren kann." is the first
  sentence, in bold, and the text after it gives the reason**
  (maintainer, 24.12.2026). It is the one to remember. As the page's large
  line it stood before anything that explained it, and three readers in a
  row took nothing from it. In bold before a lead about looking a law up it
  read as a label: nothing said who has to coordinate. So the lead goes on
  from it: ten make laws, often on the same task; they can only coordinate
  if they know of each other, and only who hears of a draft in time can
  take part; therefore the way of every law should be one to follow.
- **The head has one size of text** (maintainer, 24.12.2026), title and lead
  as on every other page of text. Before, the name, the part's name, the
  sentence, a large first paragraph and a normal second one made five kinds
  of type before the first section. The sentence stands out by weight and
  ink alone.
- **The opening is the reason, the goal, the trouble, and the proof that it
  works** (maintainer, 23.12.2026): the finished laws of all ten stand in
  the RIS because each Land decided so itself. How many changes one institution
  decides alone stands on the third part, where they can be read.
- **The Bund and the nine Länder first, the example last.** What holds for
  all ten stands in `visionTexte.ts` and `visionBestand.ts`; what belongs to
  one Land in `visionBeispiel.ts` and `visionAenderungen.ts`. A second Land
  gets a pair of modules of that shape and the page a choice between them.
  Not built for one: a chooser with a single entry promises what is not
  there. Salzburg is the example because every station could be read there,
  not because it lacks most, and the page says so.
- **The example is a Land's laws, not one law** (maintainer, 24.12.2026).
  The table followed one law of 2025, with its dates and numbers over the
  stations and its story before it, while 30 of its 38 answers spoke of the
  Land in general. What one law lacks by chance would have become a gap, and
  a change on the third part to close it. The same rule holds as in the
  overview (below, „A gap is what is missing always"). The story of the six
  Stellungnahmen went, with the fold on what became of them: who has less to
  read gets to what matters sooner, and why a missing reference hurts is
  said on the first part. It would have come back as an aid to memory only;
  the examples at the seven questions are that, all of one law, since an
  example needs a real address and a real day. Rejected: every answer strict
  about the one law, which says nothing about the next.
- **A mark means one thing on all three parts** (24.12.2026; `VisionMark`):
  ink is there, grey is there in part, dotted is missing, struck through is
  closed to programs. A row of ten (`VisionZehn`) says how many of the ten,
  in the same marks. Until then „Was am häufigsten fehlt" filled in what
  was missing, a table above it what was there.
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
  three facts answered no gap of the list, the Bund was not in it, and what it
  said of Salzburg stands on the page three more times. One example per gap
  was proposed and dropped: it chooses, and a Land that does the same could
  ask why it is not named. The names come from the inventory, so a gap that
  closes changes the figure and the names at once. **„Gelöst" stands only
  where it is proven,** on every case a list holds or on many: a name read on
  one or two is read further before it goes there, and a slip that keeps it
  from being a gap (below) keeps the name too. A first version set such names
  behind „soweit wir sehen auch"; that claims and takes back in one line. Read
  on 23.12.2026, Vorarlberg's tie to the draft held in 18 of 18, and two
  others turned into gaps: Niederösterreich's tie, and what Vorarlberg keeps
  after the Frist. A page that is linked and answers with an error is a fault
  of the site, not a gap: Oberösterreich keeps its name with one such page in
  94, and the evidence says so. **A register closed to programs is neither a
  gap nor a closed one:** its mark is struck through. Left empty, „8 von 10"
  read as two that have it, where one was Tirol and nobody could look.
- **What is laborious is said for two sides, three findings each**
  (maintainer, 23.12.2026; `VisionWarum`): who lives with laws and who makes
  them, under the same two headings as „Eine gemeinsame Datenstruktur nützt
  allen" (`VISION_WER_DE`), so trouble and gain answer each other. The page
  is meant to win over the ones who would publish, and three findings from a
  reader's side alone did not say what it costs them. A finding belongs to
  the side whose work it is: the 140 reports to the EU are an
  administration's, the 105 Vorlagen that say nothing about the Begutachtung
  are a trouble of who wrote a Stellungnahme. A figure stands in a part
  once. „10 von 24" names no Land, because the official list names none, and
  says „auch Sache der Länder", since a ministry is responsible for each as
  well.
- **One structure is drawn as ten that look alike, never as a middle**
  (maintainer, 24.12.2026; `VisionAufbau`). A circle of ten joined to a box
  „dieselbe Datenstruktur" read as if everything were run centrally, and a
  data structure is no place: it is how each of the ten publishes. So the
  ten keep a sheet each in both pictures, and what changes is the order on
  it. One detail is marked, the end of the Frist, which all ten name while it
  runs: ten strokes today, one in the goal, and those are the two figures.
  No sheet goes without a stroke: at five the end is gone once the Frist is
  over, but the picture is of a running one, and what goes missing later is
  the second part's. The goal's stroke runs through, for it is the one
  query. What the yellow marks is said by the sentence under today's sheets,
  where „das Ende der Frist" wears it; a line above said it a second time.
  Only the Bund and „neun Länder" are named, since how a sheet is laid out
  says nothing about the one it stands for. The sentence under it says who
  decides, with the RIS as the proof: a shared place, run by the Bund, and
  each Land decides what stands in its own Gesetzblatt.
- **What helps a group has to come from the data structure** (maintainer,
  24.12.2026; `VISION_NUTZEN_DE`). How short the Frist is went, since data
  makes none longer, and so did products a company could build, which
  convinced nobody who read it. Words with a quarrel in them („streiten")
  stay out of what is to be gained.
- **An answer is published, a proven gap, or closed to programs, and each has
  its evidence** (`docs/research/vision-bestandsaufnahme.md`, one row per
  answer; `tests/vision.test.ts` holds the page against it). One proven gap
  makes a station „teilweise", a word that needs no explanation on the page
  (maintainer, 24.12.2026). A register that excludes programs is
  „gesperrt", never „fehlt": nobody could look. Laws only: the
  Verordnungsentwürfe have no such inventory. The page speaks of laws
  throughout and says no more about it: a line under the table that did
  („Gesetze, keine Verordnungen") told its reader nothing.
- **A gap is what is missing always, repeatedly, or every time in the same
  situation; a slip is none** (maintainer, 24.12.2026). The page is about who
  would have to change what, and for one forgotten annex nobody has to. So an
  answer stands as given where one case read lacks it, or one or two of more
  than a hundred, without a pattern, and its words name the case and the
  count. Three do: the EU act at the Bund (two drafts of 155 carry out or
  accompany a directive and name none), Oberösterreich's committee report
  (one law of twelve) and Steiermark's enacted text (one of 17). Rare with a
  pattern stays a gap: Oberösterreich shows no enacted text whenever the
  Landtag amends after the committee (two of twelve), the Bund no reference
  whenever a draft goes on as an Antrag. So does what comes back without one:
  Burgenland's enacted text (three of 22). This revises the rule of the day
  before, by which one case made the gap. Rejected: a threshold in per cent.
  Where 8 to 25 cases were read, one slip is 4 to 12 per cent, and one or two
  drafts would decide between two marks. Our own record keeps its stricter
  rule (below, „What makes the fill").
- **Every answer names in its evidence how many cases it rests on.** Counted
  where the monitor holds the whole set, else read on about ten cases of
  different years. A missing annex (Erläuterungen, a Textgegenüberstellung) is
  no gap, since the text itself answers the question; the words say „fast
  immer", „meist" or „teils". Where one or two cases are all there is to read,
  the words say so, and nothing announces it: it stands in the opened answer.
  A year a register claims to begin with is opened or put down as its claim:
  Niederösterreich's „1921" had nothing behind it.
- **The licence is a column of its own and never decides a station.** It is
  missing or unclear nearly everywhere before the Gesetzblatt; counted in, it
  would grey every station and hide the rest. The words say what stands
  where, never what is allowed: a legal reading belongs to `/quellen`.
- **The changes name only the goal, and by institution**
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
  with every detail (Nr. 13), on the third part. Until then the goal stood
  only there, and nothing led to it. It is not called a standard or the
  ideal one: ELI‑DL is the frame, has no field for where one writes to, and
  who keeps it today is open (`docs/research/mitreden-formate-europa.md`,
  section 6). The full list of details stays at the change, or it would
  stand twice.
- **Its words:** „Station", never „Schritt"; „gemeinsame Datenstruktur",
  never „Form" or „Schema" (next point); no comparison from another trade; nothing „nicht geprüft",
  since what was not checked is not on the page; no Land named as the bad
  example. The page is Austria's; the ten and their addresses come from the
  registries (`LAND_CODES`, `quellenAdressen.ts`).
- **One term on all three parts: „gemeinsame Datenstruktur"** (maintainer,
  24.12.2026), with the first part's own explanation, „dieselben Angaben in
  derselben Ordnung". It is what the page asks of a publisher, and the
  example's table asks for it. Two other wordings went the same day. „Was
  ein Programm lesen kann" was wrong: programs read a PDF and a website too
  by now. „Aufbereitete Daten" said nothing to a layperson, for whom a PDF
  or a website is prepared as well, and a bare „als Daten" is no clearer.
  The table's head says what a website or a PDF lacks: each is built in its
  own way, so a program too has to look for every answer, with errors. The
  EU's structure and the RIS's are two; the note under the table names each
  with what it holds, and an own one is called that („Bund, in eigener
  Datenstruktur").
- **An answer partly in the common data structure is not in it**
  (maintainer, 24.12.2026): the example's legend has three words, with it,
  without it, „fehlt". „Oder nur zum Teil" stood there for one cell of
  twenty, the RIS's references at the Landesgesetzblatt. They follow the
  structure, so „ohne" would have been wrong too; what is missing is the
  reference to the draft and to the directive. The cell says „fehlt" and
  names what is there, as the one at the Regierungsvorlage does.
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
  opens it** (maintainer, 23.12.2026; `VisionStrecken`; what a line says:
  below, „Who can do what"). A bar fills whole columns, so one station and
  two stand in proportion; drawn from station to station, a change at one of
  them was a dot. The thirteen cards below the figure went: each named its
  change a second time, on a phone 5,950 px of it. `?aenderung=7` opens one,
  and „Nr. 13" in a text links there.
- **Text stands on the page's ground, a sheet holds rows or one figure.**
  Six sheets of running text one after the other hid the figures between
  them. A figure of its own has the site's form for one (`StatTiles`): serif,
  on a line above its words.
- **Where a station answers every question in the same words they stand
  once**, under „Alle Fragen" (`VisionStelleDetail`): Tirol's closed register
  said one sentence up to six times per station.

## Who can do what (`/vision/aenderungen`)

- **Few forms, each used again** (maintainer, 23.12.2026: after the overview
  every section was „something new, a new structure I have to learn").
  Eleven kinds of figure, list and card became five: the pair of pictures,
  a table of who and what, the bars, lines that open, a time line. A new
  section here takes one of them or replaces one.
- **One list says who does what, and it is the figure** (24.12.2026;
  `VISION_INSTITUTIONEN`). A line holds the number, what to do as an action
  („Das Ergebnis jeder Abstimmung eintragen"), who does it already, the bar
  and the standard; opened, seven rows in a fixed order. For a day a table
  of twelve tasks stood above it, by who runs which system: it said the same
  thirteen things a second time in other words, and a reader had to match
  the two. The groups are the institutions of Salzburg, each with who does
  the same at the Bund, or a Ministerium does not find itself.
- **Who does it already comes from the inventory** (`geloest`) wherever that
  holds the answer; what they do only in part is said with them („in eigener
  Datenstruktur", „noch ohne feste Adresse"). „Schon heute:" stands in every
  line, though it repeats: said once in the head, a bare „Bund" under a
  change of the Landtag was read as the one who has to act.
- **An opened change says whose today it tells** („Heute in Salzburg",
  `desLandes`): who opens it from another Land would read it as their own.
  Where the others stand is the overview's to say, and the lead links it.
- **What a change hangs on names the other's number and who it is**
  („als Daten erst mit Nr. 13 (Bund und Länder)"): a number alone left open
  who has to be asked.
- **What the institutions already do among themselves is said** (24.12.2026).
  Ministerien and Länder enter what they transpose, planned measures too, in
  a database of the Bundeskanzleramt (EUREP), which reports it to the
  Commission. The page had read as if nobody knew who still has to act; who
  works there would have put it away at that sentence. What is missing is
  the public side, and the page says that much and no more.
- **Who runs a system puts a standard in place, who writes fills in its
  fields.** „A Ministerium makes ELI‑DL" is wrong, and a reader from the RIS
  sees it at once; what each has to do stands in the opened line.
- **„Neue Regel" stands where no standard exists** (24.12.2026): for where
  one writes to, for a Stellungnahme's consent, for the answer to a
  suggestion. ELI‑DL has a frame and no field for any of the three, so its
  name alone would promise what a reader would not find. The line under the
  figure says who sets it (Nr. 13).
- **How far a change reaches is counted by who decides.** „One institution
  alone" holds only if nobody else has to give anything: the enacted text
  (Nr. 7) is put together by the office that promulgates it, so publishing
  it is an arrangement and the count is eight of thirteen. „Works at once"
  is narrower still, the changes that hang on no other (Nr. 4, 6 and 9).
  Both are computed (`visionZahlDe`, `VISION_UNABHAENGIG`).
- **Ten worries, one line each** (`VISION_EINWAENDE_DE`): the answer is
  readable closed, and what it rests on opens. The first is why what
  is published is not enough (24.12.2026): the third part is the link one
  sends, and who starts there asks that before anything else. Then what a
  reader stands to lose, to pay and to do: control, the cost, the upkeep. The Bund has a question of its own („Ist der Bund
  nicht schon am Ziel?"), or the page reads as addressed to the Länder alone.
- **The closed line settles its worry and raises no other** (24.12.2026,
  read in six roles, from a Landtagsdirektion to a layperson). „Dieselben Angaben auch in der
  gemeinsamen Datenstruktur" was heard as entering everything twice, by the
  maintainer too; it says now that each is entered once and the website shows
  it from there, as the Parlament's does. „Gemeinsam ist, wie sie es
  veröffentlicht" gave away the very control the question asks about.
- **What it costs is answered by what there is to do** (maintainer's point,
  24.12.2026: code has become cheap, and a program to change is no longer
  what stops a plan). The page says that programming goes faster with AI and
  that this monitor came about that way, and no more: no study we found shows
  a whole project getting cheaper by the same measure, and who runs a
  register pays for ordering, testing and operating it. The figure beside it
  is an official one, for the register on data.gv.at that the same ten feed.
  Rejected: „weniger, als man denkt", which nothing proves.
- **„Wer legt die gemeinsame Datenstruktur fest?" took the place of „Gibt es
  für das Mitreden überhaupt einen Standard?"** (24.12.2026): the second is
  said under the figure and at Nr. 13, the first is what a Land, a Landtag
  and the Chancellery each ask.
- **Data protection and copyright are no worry about a data structure**
  (maintainer, 24.12.2026): who may be named and what may be used again is
  asked of every Stellungnahme that is published, with one structure or ten.
  The question went. The rule stands at Nr. 13, where the fields for it are,
  with what happens when someone takes the consent back: no longer named,
  still counted. Without it, consent and a text that stays findable for good
  would contradict each other.
- **What has been decided is a time line that ends open**
  (`VISION_BEGONNEN_DE`), each with whom it binds; the end is named as the
  goal, without a year. What an item does not say of drafts stands in it.
- **What else a Land's own Landtag writes about being late is left out**, as
  is any figure that needs a table to be read: the page wins nobody over by
  a quote against them.
- **Replaced on 24.12.2026** (in `git show
  8d94922f:app/utils/visionTexte.ts` and `visionAenderungen.ts`; the table
  of tasks in `git show 58864ef3:app/utils/visionZiel.ts`): who gives and
  who gets what, a list per institution; the table of places a law stands
  in; „Was es schwer macht", four cards; the RIS as a section of its own;
  the list of the example's gaps under its table, which the table says
  itself; clearing out old law (the figures 5,000 and 2,450), another
  subject; the six-week Regelfrist of 2013, a rule on time and not on data;
  how many federal laws had a Begutachtung, a bar that stands on `/zahlen`
  and says nothing about why the data matters.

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
