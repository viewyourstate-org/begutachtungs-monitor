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
  what it is about, why it matters and whom it helps), „Was noch fehlt" (`/vision/luecken`:
  which stations are in one data structure already, the seven questions,
  which answers are missing; below, „The second part"), „Wer was ändern
  kann" (`/vision/aenderungen`: what brings the most, the checklist, our
  proposal with its standards, what has been decided). Each ends with
  „Was kann ich tun?" (below), the third with the worries behind it. On one page it was 17,800 px at a desktop and 29,800 on a phone, for
  three readers who each need a part: a
  layperson the first, a Land the second, whoever is to do something the
  third. The third is the link one sends to a ministry, so it stands on its
  own: it links back for the why and for the gaps instead of repeating them.
  One frame for all three (`VisionRahmen`): the part's name in the h1 under
  „Vision für die österreichische Gesetzgebung", the three parts as one row of cells, the
  way on at the end, and only the sources that part rests on
  (`VISION_QUELLEN`). The row of parts took the place of the list of
  sections at the top; it numbers the three, which says how much there is to
  read. At the end of a part stand two doors, to the part before and to the
  next (maintainer, 24.12.2026): until then the way on led ahead only, since
  the row leads back, but the row is far above by then, and the third part
  ended without any. Every such way is one door (`VisionTuer`), and they lead
  only within the vision. „Selbst mitreden", two doors to the open
  Begutachtungen at the end of the first part, is gone (maintainer,
  24.12.2026): it drew attention away from what the page is for. `/wege`,
  linked under the two ways, has the doors to what is open.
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
  good, to `/vision/aenderungen`, where one publisher's own list is;
  `?quelle=tirol#tirol` opens the same Land there, so an address already
  sent keeps its meaning (`visionAddress.ts`).
- **It is found from the homepage** (`lists.md`, „The homepage is search
  first"; the door is hidden for now, since 24.12.2026) and stands in the list of `/daten` where „Datenlage der Quellen"
  stood. It is called „Vision", not „Fahrplan" or „Zielbild": it names no
  steps and no date, because nobody agreed on any, and the third part says
  so under „Der Weg dorthin hat schon begonnen". The framing exception it needs, and its
  edge: `framing.md`, „One place states a goal".
- **The trouble first, the civics last** (24.12.2026, read from the homepage
  to the third part in seven roles, from a Landtagsdirektion to a layperson).
  The first part began with who makes laws and how one comes about. Who works
  there could have written it, and everyone else learned how a law is made
  before they knew why it should matter to them. Now it opens with one task
  all ten share (`VISION_BEISPIEL_DE`: a directive, and what one finds when
  one asks who has carried it out), then why the way is hard to follow, whom
  it helps if that gets easier, and only then the ten and the two ways.
- **„Handlungsfähig bleibt, wer sich koordinieren kann." is in bold at the
  head of the lead's second paragraph, and the text after it gives the
  reason** (maintainer, 24.12.2026; the place since the reading above). It is
  the one to remember. As the page's large line it stood before anything that
  explained it, and three readers in a row took nothing from it. As the first
  sentence of the lead it still came before the trouble it answers. So the
  first paragraph says what the trouble is, for who wants to take part and for
  who makes laws, and the second begins with the sentence.
- **The head has one size of text** (maintainer, 24.12.2026), title and lead
  as on every other page of text. Before, the name, the part's name, the
  sentence, a large first paragraph and a normal second one made five kinds
  of type before the first section. The sentence stands out by weight and
  ink alone.
- **The opening is the trouble and the reason, and no more** (maintainer,
  24. and 26.12.2026). The reason is his: who cannot see what the others
  do can hardly answer for a decision of their own, so more to see takes
  nobody's power away, it is what lets each keep it. It stands in the first
  part's lead, in the third's, and first in the answer to „Geben Länder und
  Landtage damit Kontrolle ab?". For two days a third paragraph said that it
  can be done: the rule and the RIS as the two things that take an agreement,
  the Bundeskanzleramt as the one who can move the most, and 114 entries the
  Bund or a Land can add alone. It was hard to read, and it answered who has
  to do what, the third part's question, before the page had explained an
  entry or the RIS. Who has to do what stands on the third part: the two
  agreements with who they take, the RIS first because it closes the most
  gaps, and at each list how many boxes that one can fill alone. The sum of
  114 is in the memo only. That it can be done is said where the proof is,
  under the two pictures of the data structure („Bei den fertigen Gesetzen
  ist es schon so"), and the RIS is spelled out where the first part first
  names it. The third part's lead keeps the two things, in plain words,
  because it is sent on its own. It says „vom ersten Entwurf oder Antrag an",
  not „als Entwurf": a law from members of parliament begins with an Antrag,
  and the Bund's Anträge and enacted texts are missing in the RIS too.
- **A mark means one thing on all three parts** (24.12.2026; `VisionMark`):
  ink is there, an empty frame is missing in whole or in part, a dashed one
  waits for a solution for all ten, struck through is closed to programs. The
  sign comes from one function (`visionZeichen`), so a name in the second part
  leads to a box drawn the same. For some hours the second part drew „wartet"
  as an empty frame: its first figure showed 38 gaps as if each could be
  closed by the one it stood under, and none can (maintainer).
  The grey „in part" went with the table that needed it (below, „The second
  part"). A row of ten (`VisionZehn`) says how many of the ten, in the same
  marks. Only what a figure draws is in its legend: the questions of the second
  part ask about entries, and no entry waits for the others, so „wartet" is
  not in theirs. The checklist has boxes of its own (`VisionKaestchen`): as a square,
  a box is not read as one of the ten bars.
  It alone marks what to begin with (below): on the second part the same box is
  empty, because there it is a state and nothing one can act on.
- **No order by figures, and comparing is fine** (maintainer, 24.12.2026;
  `framing.md`). The ten stand in the order of `LAND_CODES`, the Bund first,
  at every question and in the checklist. The checklist counts ticked boxes at
  a line („The checklist", below); no box weighs more than another, and nothing
  sorts by the count. Who wants to compare can:
  it is the same page for everyone, and an open line stays open when another
  Land is chosen. That it may read like a ranking is no reason to show less.
  The day before, a figure said only per gap how many of the ten have it („Was am
  häufigsten fehlt"); it went with the checklist, which says under each open
  box who has it. Offered and not built, 23.12.2026: a teaser on the homepage
  of how far each Land is, which would need a score.
- **A register closed to programs is neither a gap nor a closed one:** its
  mark and its box are struck through. Left empty, a figure read as two that
  have it, where one was Tirol and nobody could look. A page that is linked
  and answers with an error is a fault of the site, not a gap:
  Oberösterreich keeps its answer with one such page in 94, and the evidence
  says so.
- **What is laborious is said for two sides** (maintainer, 23.12.2026;
  `VisionWarum`): who lives with laws and who makes them, under the same two
  headings as „Eine gemeinsame Datenstruktur nützt allen" (`VISION_WER_DE`),
  so trouble and gain answer each other. The page is meant to win over the
  ones who would publish, and findings from a reader's side alone did not say
  what it costs them. Three for the first, two for the second, whose third
  is the example the part opens with: the 140 reports to the EU are an
  administration's work. A finding belongs to the side whose work it is: the
  107 Vorlagen that do not say what they took over are a trouble of who wrote
  a Stellungnahme. A figure stands in a part once. „10 von 24" names no Land,
  because the official list names none, and says „auch Sache der Länder", since
  a ministry is responsible for each as well.
- **107 and not 105 Vorlagen say nothing of what was taken over** (24.12.2026).
  105 do not mention the Begutachtung, and two name it without saying what
  came of it. The sentence asks for the second, so both count. The 105 stand in
  the memo alone since 25.12.2026: beside 107 and the other twelve, a third
  figure made one do sums.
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
  answer; `tests/vision.test.ts` holds the page against it). A register that
  excludes programs is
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
- **At the Gesetzblatt a field counts, not the text** (24.12.2026). It is in
  the RIS for all ten, so what is left to ask is whether a query finds the
  Vorlage and the directive. The page says so under the station's name.
- **The licence is one question for everything before the Gesetzblatt.** It is
  missing or unclear nearly everywhere there, and asked at each station it
  would say the same five times. The words say what stands where, never what
  is allowed: a legal reading belongs to `/quellen`.
- **Its words:** „Station", never „Schritt"; „gemeinsame Datenstruktur",
  never „Form" or „Schema" (next point); no comparison from another trade; nothing „nicht geprüft",
  since what was not checked is not on the page; no Land named as the bad
  example. The page is Austria's; the ten and their addresses come from the
  registries (`LAND_CODES`, `quellenAdressen.ts`).
- **One term on all three parts: „gemeinsame Datenstruktur"** (maintainer,
  24.12.2026), with the first part's own explanation, „dieselben Angaben in
  derselben Ordnung". It is what the page asks of a publisher. Two other
  wordings went the same day. „Was ein Programm lesen kann" was wrong:
  programs read a PDF and a website too by now. „Aufbereitete Daten" said
  nothing to a layperson, for whom a PDF or a website is prepared as well,
  and a bare „als Daten" is no clearer. The EU's structure and the RIS's are
  two, so the checklist names each document's by its name, and what a
  publisher has of its own is called that („eigene Datenstruktur").
  „Gemeinsam" stays with its noun: „Gemeinsam ist eine Datenstruktur, wenn
  …" made no sense as a statement (maintainer, the same day), and the two
  sentences that began or ended the same way went with it.
- **The ten that make laws share one sheet, with one arrow in**
  (maintainer, 23.12.2026; `VisionEbenen`). With a sheet each for the Bund
  and the Länder, the sentence on how one level's law reaches the next stood
  beside the right one of two arrows and spoke of both; on a phone the one
  arrow led to the Bund alone. A forked arrow was rejected: the sentence
  would stand at one branch again, and two lines that meet mean something
  else in the next figure. The sheet of the Gemeinden under it became a
  sentence under the figure (maintainer, 24.12.2026): they make no laws and
  have no list on the third part, and a sheet as large as the Länder's made
  one ask what is missing there. Without a word, a level everybody knows
  looked forgotten.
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
- **Text stands on the page's ground, a sheet holds rows or one figure.**
  Six sheets of running text one after the other hid the figures between
  them. A figure of its own has the site's form for one (`StatTiles`): serif,
  on a line above its words.
- **Of a closed register the page says what was read there before it closed**
  (24.12.2026): „Steht in der Landtagsevidenz" for the documents, the
  Stellungnahmen and the text the Landtag passed, which the monitor read until
  14.12.2026, and that programs may not look for the rest. „Steht allenfalls"
  sounded as if the Landtag might publish nothing.

## The second part (`/vision/luecken`)

- **It asks for the reader, question by question; the third part answers for
  the publisher** (maintainer, 24.12.2026: the page mixed what a station
  should say with what each responsible body still lacks). Until then its
  last section was a table, the ten by the stations, with four to six answers
  summed up in one mark. Opened at Salzburg's Begutachtung it said „Bleibt
  alles auffindbar: fehlt", and nobody could do anything with that: neither
  who is responsible nor where it should stand was said, and no way led on.
  29 of the 40 cells before the Gesetzblatt were grey, so the table said
  little before a click either. Now each line is one concrete question
  (`VISION_STATIONSFRAGEN`, `VisionStationen`), with ten marks and the count,
  and who is responsible stands under each station's name.
- **Every answer is a box of the checklist,** state and words
  (`visionZuFrage`), and a name leads to that very line there, opened. So the
  two parts cannot contradict each other, and nobody ends at a gap without
  the body that can close it. Those that answer in the same words stand
  together, the words once: Tirol's closed register said one sentence up to
  six times per station.
- **Only what at least one of the ten leaves open is a line.** What all ten
  publish stands under the station in one sentence (`ueberall`), so that the
  list is short and still fair about what is there.
- **A short name stands over each mark** (24.12.2026; `VisionZehnKopf`,
  `LAND_SHORT`). „Bund" and „neun Länder" were enough while a figure only said
  how many. Read by two in different roles, a layperson and a
  Landtagsdirektion, both looked for their own Land and would have had to open
  fourteen lines. Under 375 px the names do not fit, and the two words stay.
- **A question asks whether the answer is given, not the thing itself, where
  the two can be mistaken** (24.12.2026). „Kann man noch mitreden? 1 von 10"
  was read as if nine shut people out; it is „Steht dabei, ob man noch
  mitreden kann?", and the line above says that a No would do.
- **What „für Programme gesperrt" means is said once, over the list**
  (24.12.2026), with the two registers it is about: people can read them,
  programs cannot. A reader took the mark for secrecy.
- **It opens with the stations in one data structure, ten marks each**
  (`VisionRis`; its caption and legend say „im RIS", since what one
  publisher does alone is not yet common, 24.12.2026): draft 1, Stellungnahmen 0, Vorlage 1, parliament 0,
  Gesetzblatt 10. The page is about the ten being able to coordinate
  (maintainer, the same day: the monitor is not the main reason), and this is
  the figure that says it. The monitor is named as proof only. Before, two
  lines showed the Gesetzblatt beside the Entwurf, after the questions. Its
  heading is the subject alone, „Eine gemeinsame Datenstruktur"; „… gibt es
  erst am Ende des Weges" discouraged, over a section that begins with what
  all ten have done already (maintainer).
- **Under each question a line says whether there is a standard for it
  already** (maintainer, 24.12.2026), in plain words first and the name last,
  which leads to that standard in our proposal. Each says whose it is,
  Austrian, European or international, or none would. It is the argument for who
  makes laws: five of the seven are solved. The first version was a column
  „Offener Standard" with the names on top, and a layperson gave up at
  „ELI‑DL" and „DCAT‑AP". For some hours one sentence under all seven took
  its place; which standard is for which question then stood nowhere. For
  „Wie kann ich mitreden?" no finished one was found: ELI‑DL is the frame,
  has no field for where one writes to, and who keeps it today is open
  (`docs/research/mitreden-formate-europa.md`, section 6).
- **What the table alone said moved, it was not dropped** (maintainer,
  24.12.2026). Where a document lies today and since when, with the
  publisher's own pages, stands in an opened line of the checklist, under
  „Heute" at the structure (`wo`). The test holds that every answer of the
  inventory stands somewhere on the third part.
- Rejected: keeping the table and adding who is responsible and a link to
  each cell. It ends the dead end, but not the grey.

## The checklist (`/vision/aenderungen`)

- **One list per publisher, for all ten** (maintainer, 24.12.2026;
  `visionHaekchen.ts`, `VisionListe`). It says what is there and what is
  open, to an institution about itself and to everyone else about all of
  them, and it is meant to be used: an institution, or its assistant, opens
  its own address (`?quelle=tirol`) and sees what is left. It took the place
  of thirteen changes at the example of Salzburg, of a table of that Land's
  laws today and in the goal, and of „Was am häufigsten fehlt": all three
  told one Land's or no Land's story, and a second Land could not find
  itself.
- **What brings the most stands before the lists** (maintainer, 24.12.2026:
  show a priority, which are the biggest pieces of work; `visionBrocken.ts`).
  It opens the third part, so its lead says first what was looked at and what
  a „Lücke" is, and the boxes come with the list below (maintainer, the same
  day): it began with „drei von vier Kästchen ohne Häkchen", before anybody
  had seen one. The figure is explained by one example and by no sentence
  about figures; the example is the RIS, which closes the most gaps
  (25.12.2026; the missing licence until then): „Drei von vier Lücken hängen
  an sechs Dingen … Die Zahl sagt, um wie viele Lücken es geht" was still hard
  to grasp (maintainer, the same day). Six things carry about seven of ten
  boxes without a tick, in two groups, since that is what one has to know
  first: two take an agreement, four each can do on its own. Within a group by
  how many boxes a thing would fill, counted over the ten lists and held by
  the test, none counted twice. It orders work and never publishers; the two
  that turn programs away are named as the ones who can change that. How much
  work a thing is stands in its words alone, because nobody has measured it.
  Rejected: the total beside it („211 Kästchen"), which read as a second
  figure against the missing entries the first part counted then; a bar per
  row, which would have made sentences on a licence look like more work than
  opening the RIS.
- **The structure first, then what stands in it** (maintainer, 24.12.2026).
  A line is a document, and its first box asks whether the document is in
  the common data structure. It says what should be („RIS‑Format"), and
  never the word „Ziel": a box without a tick says so itself. Then the
  entries, a box each. A version of 21 tasks („Fertig, wenn …") hid the
  structure among them, though it is what the whole page asks for. What the
  document is in today stood behind the structure in brackets („heute
  Website und PDF"), and went once the opened line set „Heute" beside „Es
  braucht" (maintainer, 24.12.2026): it said the same twice. The brackets
  with a figure stay („in 9 von 10 Vorlagen"), since an empty box alone would
  not tell nine from none.
- **When a box is ticked:** the structure, when the document can be fetched
  in the named format. An entry, while the structure is open, when it stands
  anywhere programs may read; once the structure is there, only the right field
  counts. Without the first half all nine Länder would look alike; the
  second has a price, that a Land that moves to the RIS and leaves fields
  empty loses ticks. A slip takes no tick away (above, „A gap is what is
  missing always"); the opened line names it and out of how many.
- **Most boxes are answers of the inventory** (`visionBestand.ts`), state and
  words (`aus`). Where the list asks something
  else or more strictly, the box stands in `VISION_EIGENES` with a row of
  evidence in the memo (section 5), and the test holds both ways and names
  the ones that differ. The Bund's „Wohin man schreibt" and „EU‑Richtlinie"
  at the draft are open though Parliament and the Vorblatt say them, since
  the Bund's drafts are in the structure already and the RIS has no field.
  The closed line says in brackets that the answer is published, and where
  („steht nur beim Parlament"; 25.12.2026): an empty box alone read as if the
  Bund told nobody where to write.
- **Nobody looks by hand where programs are turned away** (maintainer,
  24.12.2026). The page asks for what machines can read, so such a box stays
  struck through, and what it takes is the permission. Until that day the
  mail texts on the page promised that we would look ourselves.
- **An Antrag von Abgeordneten has a line of its own** (maintainer,
  24.12.2026), under the Landtag or Parliament, which publish it. It is how a
  good part of the laws begin (71 of 219 at the Bund, 31 of 63 in Wien), and
  the inventory, which follows a Vorlage, does not ask about it. Only motions
  that carry a law's text count, so its boxes ask whether one can tell them
  from a mere request to the government, which Klubs its movers come from and
  what became of it, also when it became no law. The members who moved it are
  no box: we name none of them.
- **The documents stand in two lists, not in three** (maintainer,
  24.12.2026: the page said the same things too often). The checklist says what is
  there, our proposal what belongs in each. A third stood over both for some
  hours of that day, a table of the end state: four places, their structure,
  their documents. It was built so that the ideal end would be clear, and he
  could do little with it: it named five standards before anything explained
  them, and its documents came again right under it. What it alone said, where
  each document lies in the end, stands in the proposal under the standard's
  name. A sentence on the end itself („Am Ende ist bei allen zehn jedes Kästchen
  angehakt …“) took its place over the list for some hours and went too
  (maintainer, the same day): the head of the page and the proposal say it.
- **The text's structure is the „RIS‑Format", and Akoma Ntoso comes from
  it:** the RIS holds every Gesetzblatt in its own format already, and can
  give out the international one once for all ten, a box of the
  Bundeskanzleramt's. Both pages name both. Until 24.12.2026 the seven
  questions named only Akoma Ntoso and the list only the RIS‑Format, and a
  reader looked for one in the other's place. The sentence above the
  questions leaves the RIS‑Format out where it says what the EU uses too.
- **„Eintrag auf data.gv.at" stands only where a document is not in the RIS**
  at the end: the Stellungnahmen and the Verfahren. The RIS has its entry,
  which covers whatever is in it, and has a ticked box to say so. Rejected:
  a line of its own under every Landesregierung and Landtag, which would
  have asked for entries nobody needs once the RIS is open.
- **Nor does the list ask for a licence where the RIS can bring one**
  (maintainer, 25.12.2026; he had asked whether what the list asks for has
  to be done again once there is a common structure). It is asked for at the
  Stellungnahmen and the Verfahren alone. At the draft, the Vorlage, the
  Antrag and the enacted text a Land would have written a sentence nobody
  needs once they stand in the RIS and its licence holds for them. **That it
  will is a condition, not a fact:** CC BY 4.0 holds for the data in the RIS
  today, and nobody has promised it for documents the Länder and the
  Parliament would only then deliver. So the agreement that opens the RIS
  has to say it, and the page says that wherever it speaks of this licence
  (maintainer, 25.12.2026; until then it stood there as a fact). Forty boxes
  went, 30 of them empty. That these documents carry none today the second
  part still says, once for all ten. Of what is left, two entries change
  their place later, the start of the Frist and the reference to the draft
  (what a Landtag enters stays in its register and goes to the RIS from
  there), and „Muss ein Land warten, bis alle mitmachen?" says so: new
  documents are entered in the RIS then instead of on the website. Old ones
  are carried over (below, „What is online today belongs to it"). Rejected:
  the box dashed, as one that waits for the RIS. Anybody can write that
  sentence today, so it would be untrue.
- **What came of the Begutachtung is two boxes** (maintainer, 24.12.2026):
  „Ergebnis der Begutachtung", a section that sums up what changed, and
  „Antworten auf die Stellungnahmen", what became of each and why. One box ticked
  Salzburg for the section, though our proposal asks for the answers; one
  strict box would have hidden that only Salzburg has such a section in
  every Vorlage. Both belong to the end: the first for who wants the sum,
  the second for who looks for their own suggestion. When the second is
  ticked stands below.
- **„Bleibt auffindbar" is a box of its own.** As „☐ Ende der Frist" the
  same gap read as if a Land named no end at all.
- **A gap that kept coming back is closed once the five cases after it are all
  in order** (24.12.2026). The page is about who has something left to change.
  Niederösterreich left the EU's directive out of its Gesetzblatt four times
  up to February 2026 and has filled it in five times out of five since, so
  its box is ticked and says since when; Oberösterreich the same since 2025.
  Tirol's last gap is of August 2026, with four after it, and stays open.
  Rejected: twelve months without a gap, by which a Land that changed its
  practice in spring would read as if it had not. What counts as a gap there
  is the same for all ten: the law itself names the directive it carries out.
- **Four groups, by who is responsible:** Landesregierung, Landtag (at the
  Bund Bundesregierung and Parlament, which publishes the Stellungnahmen
  too), Bundeskanzleramt, Bund und Länder gemeinsam. The last two are the
  same for all ten and are a list of their own right under the publisher's,
  „Einmal für alle zehn" (maintainer, 24.12.2026), and the publisher's is
  headed „Bund und Länder einzeln": with one heading for two lists, the
  second looked like the only one with a subject. What a Land waits for has
  to be seen where it looks. As two more groups of its list they read as that
  Land's own open work, and under a band at its end they needed a sentence
  saying that this part is the same in every list. Who runs a system adds a
  field, who writes fills it in.
- **The table of one publisher has no words over it** (maintainer,
  24.12.2026). Two paragraphs over both lists explained the first alone; then
  one under the heading said what the first box of a line is, what the others
  are and that a line opens. The columns' names, the legend and the arrow say
  all three.
  When a box is ticked stood in a paragraph under both and went (maintainer,
  the same day): the legend says it as far as a reader needs it, and the rule
  in full is in the memo. The credit line leads there, „Belege zu jedem
  Kästchen“, where sources stand on every page.
- **What a box waits for stands at the box, and who can fill how many at their
  own lines** (maintainer, 24.12.2026; `visionWerKann`, `visionWartetAuf`). A
  sentence under the choice counted it for the whole sheet, its government,
  its parliament and the rest: the right figures in the wrong place, and
  nothing said which boxes the rest are. Now „8 von 11 leeren Kästchen kann
  sie allein füllen. Der Rest braucht eine Lösung für alle zehn, die sie
  anstoßen kann" (the end since 25.12.2026: „erst nach einer Lösung" told ten
  bodies to wait and none to begin) stands under „Landesregierung" and under
  „Landtag", and each box of the rest names the line of „Einmal für alle zehn"
  it waits for, as a link that opens it. None of a Land's missing entries
  waits, only its structure does. Five of the Bund's need a new field in the
  RIS, and wait for nobody (24.12.2026; `visionAllein`): the Bundeskanzleramt
  adds it, and that is the Bund. For some hours they were drawn as waiting,
  and the page excused the one who can move the most. Their sentence says that
  the Bund fills them itself, and how many take a new field. The test holds
  what a box waits for against its own words. Because two of the Bund's boxes
  wait for the RIS too, that line is „RIS für weitere Dokumente öffnen" and no
  longer „für die Länder".
- **A box that waits has a frame of its own, dashed** (24.12.2026;
  `visionZeichen`; that it is seen at the box is the maintainer's wish, the
  sign our proposal), in the closed line, the opened one and the legend:
  „wartet auf eine Lösung für alle zehn". Whether one can begin at
  once was seen only by opening a line. A sign and not a word at each box:
  the words would have stood six times in every Land's list. It is no fourth
  state of the data; the memo and the counts know three, and a dashed box is
  an empty one. The plain one keeps „fehlt ganz oder teils" and does not say
  „geht allein", since the second list has the same boxes, and there an
  agreement can still be needed.
- **ELI‑DL needs the common rule too** (24.12.2026): it leaves to each state
  which kinds of event and document there are, so ten registers without one
  would make ten dialects. Until then the list said a Landtag's own decision was enough.
- **The rule comes first in „Einmal für alle zehn"** (24.12.2026), before what
  the Bundeskanzleramt does: the fields, the Stellungnahmen and the Verfahren
  rest on it. It stood last.
- **Who looks after the rule is said for the way before the Gesetzblatt
  alone** (24.12.2026). „Wir haben niemanden gefunden, der in Österreich dafür
  zuständig ist" would have been read by the very office that gives the fixed
  addresses for finished laws.
  **The rounds that could talk about it are named** (25.12.2026): the BLSG, in
  which Bund, Länder, Städte and Gemeinden set the standards of the digital
  administration, and the conference of the Landtage's presidents. A goal for
  ten bodies that names no table to sit at leaves each of them alone with it.
  They are named as places that exist, not as responsible, and the sources say
  that we found no decision of theirs on this.
- **An entry has one name in the list and in the proposal** (24.12.2026;
  `tests/vision.test.ts`). „Antworten" there and „Antwort je Anregung" here
  kept a reader from laying the two side by side; both, and the RIS field,
  are „Antworten auf die Stellungnahmen" now.
- **The heading is „Der Stand bei Bund und Ländern"** (maintainer,
  24.12.2026): „Häkchenliste" did not sound professional to him, and the word
  is gone from the pages. The row of parts has the same words. „Was vorhanden ist und was noch
  fehlt" was nearly the second part's name.
- **On one page a standard is explained in the same words** (maintainer,
  24.12.2026; `VISION_STANDARD_DE`). Parts 2 and 3 may each explain it their
  own way: what matters is that a reader understands the standards and what
  they are good for, and seeing them more than once helps. On the third part
  the opened line and the proposal had two sentences each for the RIS‑Format
  and for ELI‑DL.
- **The answers to the Stellungnahmen are counted, by a rule of their own**
  (maintainer, 24.12.2026): they come with every Vorlage, while most boxes are
  ticked by setting something up once. Four points of the proposal say when a
  Vorlage has them (time, origin, completeness, content), each to be checked
  without a judgement. The box is ticked when the last five Vorlagen with
  Stellungnahmen meet all four, the same five as with the EU's directive.
  Until then the closed line says in how many of the last ten an answer stands
  at all („in 9 von 10 Vorlagen"), so that a Land that does it for the most
  part does not look like one that never does. What is counted are
  Stellungnahmen, not Anregungen: how many wishes one holds is already an
  interpretation. Whether each wish got its answer and whether a reason is
  good the monitor does not judge, and the page says so. Wien has no number,
  since ten cannot be counted there, and Tirol none, since its register is
  closed to programs. For some hours the box only said that it was a
  practice, which told nobody when it is reached. The box says the rule in one
  sentence, five Vorlagen in a row with such a list: without it nobody
  understands why nine out of ten leave it empty. What makes it lose the tick
  again stands in the memo alone, as long as nobody has one.
- **A button beside the choice copies the chosen list's address**
  (24.12.2026), since the list is there to be passed on. A line below both
  lists said until then that the browser's address could be.
- **The legend heads the sheet, over the choice** (maintainer, 24.12.2026),
  as on the second part and `/wege`, with every box there is for every publisher:
  shown only where a list holds it, „für Programme gesperrt" moved the choice
  under the reader's finger.
- **Without a choice the sheet asks whose list** (24.12.2026), with ten
  links. It opened with the Bund's, the first in the order, and who had
  followed a link about the Länder took the Bund's ticks for all ten.
- **The choice is a select at every width, the names alone** (maintainer,
  24.12.2026). Ten tabs wrapped into three rows on a phone. The chosen name
  is in the select, so no heading repeats it.
- **A line says how many of its boxes are ticked, and nothing sums up a
  publisher** (maintainer, 24.12.2026; „3 von 8, 3 gesperrt"), the
  structure's among them, so that one sees where most is missing. The ones
  nobody could look at are named, or they would read as missing. For some
  hours the select had such a count at every name („Tirol (12 von 39, 17
  gesperrt)"). It went because ten of them in a list are hard to read, and with
  it what spoke against it from the start: the licence counted seven times,
  and a Land that moves to the RIS and leaves fields empty would have lost
  ticks while it gains.
- **What is easiest to do stands on blue, its box empty** (maintainer,
  24.12.2026; `ANFANG`, `visionListenzeichen`, `VISION_ANFANG_CLASS`): with up
  to twenty empty boxes, who read them for their own house asked where to
  start. Three things at most for each one responsible, and what one entry
  settles at two boxes (data.gv.at and the licence in it) is marked at both.
  In this order since 25.12.2026: first what is entered at its final place (the
  Gesetzblatt in the RIS, the register, data.gv.at), then keeping what is
  online, since what is deleted never comes back, then what moves into the RIS
  with the document. Only what a sentence, a field, a link or one entry fills
  is marked, so a group can have nothing on blue: the ministries lack fields in
  the RIS and the answers, and a blue ground there would say that answering
  every Stellungnahme is easy. The order is our own reading, and no body has
  told us its hours. The legend
  gives the reason, „fehlt, am einfachsten umzusetzen": „fehlt, damit anfangen"
  left open why, and neither „am wichtigsten" nor „Quick Win" is what it means.
  For some hours a line of links under each name said it („Damit anfangen: …"):
  with the count over it that was much text before the first box, and one had to
  look for the box it meant. For an hour the box itself was blue with a plus: a
  box with something in it reads as filled. So the box says what is there, and
  the ground around the entry that one can begin here, as every blue ground on
  the site does. The licence of Stellungnahmen stays unmarked, since each
  person who writes one has to be asked.
  The shared list has no such mark: there the order counts, the rule first, and
  how much work a change to the RIS is, we cannot tell.
- **Where boxes are closed to programs, the group says who can open them**
  (24.12.2026; `SPERRE`). They need no solution for all ten, only a leave.
  **The sentence stands on the blue ground where the one whose boxes they are
  can give that leave** (maintainer, the same day): in Tirol all closed boxes
  hang on one permission, more than on anything else one body can decide. In
  the other group it stays grey, since nobody there can do it. The boxes
  themselves are never blue: with so many more, none would stand out, and
  whether one can be ticked is known only once it may be read.
- **Both lists name their columns, and the names stay in sight** (maintainer,
  24.12.2026): the head is sticky, as in every table on a sheet. The shared
  list's says „Was" and „Im Einzelnen", since its lines are no documents and
  have no structure; „Aufgabe" would make a tick a task worked off (below).
  On a narrow sheet the boxes stand under one another, and there is no head.
- **The standards are the headings of our proposal, in sight** (maintainer,
  24.12.2026; `VISION_VORSCHLAG`, `VisionVorschlag`): what each is, where what
  is in it stands, a link to its own description, and under it the documents
  that use it. Before, they lay folded under the list's table and the
  proposal repeated „RIS‑Format" at five documents. That a reader meets the
  name „RIS‑Format" in the list first is settled by the opened line, which
  says what it is, and by the link to the proposal over the list. „gemeinsame
  Felder" stands among them, with the word that no standard was found, and
  DCAT‑AP without a document: what is in the RIS has its entry already.
- **What it takes stands at each open box** („Es braucht …"), not once per
  line (24.12.2026). Three readers in different roles looked for what could
  be done alone, and one sentence per line mixed
  „a sentence beside the document" with „an agreement with the
  Bundeskanzleramt". Only the shared lines, which one body does as a whole,
  keep one for the line.
- **An opened line has two columns, „Heute" and „Es braucht"** (maintainer,
  24.12.2026). Both stood under one another in one cell, after the
  explanation of the structure and before who has it already, and only the
  second had a word before it: that the first sentence is the state of today
  had to be guessed. Turning the order round would have moved the question,
  not answered it. Now neither comes first, and the right column alone is
  what there is to do. A box struck through names what it takes in its own
  row, as an empty cell there would read as nothing to do. On a phone each
  stands behind its word.
- **An opened line keeps the closed one's two parts, „Gemeinsame
  Datenstruktur" and „Angaben"** (maintainer, 24.12.2026), each with „Heute"
  and „Es braucht" over it, and what the structure is stands at its box. As a
  sentence over the table it named „RIS‑Format" twice, one line apart. The
  column is narrow, so the list says one short sentence of each standard; the
  proposal opens with the same and says the rest. A shared line has no
  structure and stays one part without a name.
- **A ticked box is „vorhanden", never „erledigt"** (maintainer,
  24.12.2026), in the legend, the opened line, the words for a mail and the
  memo's rows. A box says what can be found, not that somebody worked off a
  task we set.
- **An empty box is „fehlt ganz oder teils", never „offen"** (maintainer,
  24.12.2026), in the legend, for a screen reader, in the text for an
  assistant and in the memo's rows. „Offen" went with „erledigt", and beside
  „für Programme gesperrt" it read as its opposite, open to programs, on a
  page that speaks of open standards and of opening the RIS. „Fehlt" is the
  second part's word. Alone it would claim too much: a box is also empty
  where three laws left a field blank (Tirol), or where a licence stands on
  the page and nobody says whether it covers the drafts (Wien). The heading
  says „was noch fehlt", as the second part's name does: „was fehlt" alone
  read like a list of faults, and the list is there for a Land to act on.
  The legend goes without „noch": it names a box's state, and a screen
  reader reads it at every empty one.
- **An opened line says who has it already,** each name a link to the
  same line in their list, and at the end what it looks like once done. That
  nobody has it yet is said only where one can begin alone (maintainer,
  24.12.2026): „Noch nirgends vorhanden" stood under „Wartet auf: RIS für
  weitere Dokumente öffnen" and read as if it were about the RIS. A box that
  waits for a solution for all ten nobody can have, so there it said nothing.
  Where it stays it names whom it means, „bei keinem der zehn", and at the
  answers „Gefunden haben wir das noch nirgends", since Tirol's Vorlagen are
  closed to programs. What a box waits for is said in the legend's words.
  Where the document is in the structure here and nowhere else, nobody is
  named: the Bund's „Wohin man schreibt" is open for want of a field in the
  RIS, and a Land that names the address on its website has not done that. No legal basis per line: what we read of
  Salzburg's laws stands in the answer on new laws.
- **The yardstick is named before the first box** (24.12.2026): our proposal,
  no rule anybody is bound by. Without it an empty box reads like a duty that
  was neglected.
- **Under the list a link leads to the evidence** in the public repository.
  A journalist will not take a tick, or its absence, on our word.
- **Every line's words are in the page, open or not** (`hidden`, not
  `v-if`): a program that fetches the address gets the whole list. Before,
  an assistant that opened the page saw thirteen titles.
- **„Was kann ich tun?" ends every part, and a link under its lead leads
  there** (maintainer, 24.12.2026; `VisionRahmen`, `VisionMitmachen`). For some
  hours the box stood over the three parts, right under the lead. It asked for
  something before the page had said what the trouble is, and pushed the first
  section a screen down. At the end of the third part alone nobody met it who
  read only the first. The link keeps it one click away for who is convinced
  already.
  **On the first two parts the doors back and on stand before it, on the
  third after it** (maintainer, the same day; `VisionNachbarn`): after the
  first part one does not know yet what is missing, so the next thing to do is
  to read on, and under the large blue box that door was easily missed.
- **It has an answer for each who may ask** (24.12.2026): who works in a
  government or a parliament opens their own list, who sits in one asks or
  moves, everyone else gets sentences to send, and an AI assistant can help
  all of them. **Each leads to the common structure too, not only to a better
  list of one's own** (25.12.2026): bring it up where one's house meets the
  others, ask the government whether it will
  deliver to the RIS, two questions in the mail, one of three things from the
  assistant. Until then all four asked for missing entries alone, and ten
  complete lists are still ten. Before, a private person got the text for an
  assistant and no word of their own. The sentences link the list one has
  open, and say no address: those of the nineteen bodies are not checked. No
  mail opens by itself (`ui.md`, „A mail link's words are the address"). On
  the third part one can also talk about the structure with us or write to us.
  „Uns schreiben" has our address and the two occasions, nothing more
  (maintainer, 25.12.2026): what happens to a mail stands on `/datenschutz`,
  and who runs the monitor on `/ueber`, which every page's foot leads to.
- **The text to copy for an AI assistant is in the person's own voice**
  (maintainer, 24.12.2026; `VisionAssistent`): a guide to what one can do
  where one works.
  The line over it says what the prompt is for, and only then what the
  assistant does (maintainer, 24.12.2026): it listed the assistant's questions
  before, and one had to guess the purpose. „Im Beruf oder privat" stays in it: with
  the workplace alone, a layperson took the box for one meant for officials.
  It has it ask one question at a time, name three things at most, those
  first that one can set going alone, help with the one chosen, and send
  nothing. It spells out how each list is addressed: tried with an
  assistant, it saw the Bund's boxes alone, which stood there when nobody
  had chosen. Who decides nothing is helped to ask the body in charge: a
  private person was first told to write to us, which moves nothing. It asks
  for no mail to us: what it sets going takes months. The address is in it
  for questions. With a list chosen it names that one, and says that one's own
  may be another (maintainer, 25.12.2026); without one Salzburg stays the
  example of an address, as in the mail.
  Each paragraph opens with a keyword in bold („Zuerst lesen", „Dann mich
  fragen"), copied along: seven alike were slow to take in. The addresses
  in it are links, in a new window: who checks where the text leads is
  about to copy it, and one of them can be the page they are on, where a
  plain link does nothing. The mail address is words alone here.
  Nothing on the page speaks to the assistant itself. Orders to an
  assistant on a page someone else wrote were proposed and dropped: a good
  one treats a page's text as content, because that is how fraud works.
- **Every open box has a request of its own to copy** (maintainer,
  25.12.2026: one opens „Verweis auf den Entwurf" and wants to know how to do
  just that; `visionPrompt.ts`). It holds all we know of the box, so an
  assistant that cannot open the page can work from it: today, what it takes,
  who has it, the publisher's own pages. One thing is written for it and stands
  nowhere on the page: what the entry could look like, as words to copy
  (`VISION_MUSTER`). A line for all ten has one request for the line, as what
  it takes is said once. The buttons are quiet and stand under „Es braucht": the
  page's own words come first, and dozens of blue ones would outshout „Was
  kann ich tun?". **„Prompt ansehen" stands beside „Prompt kopieren"**
  (maintainer, the same day; `VisionPromptKnoepfe`), as at the other texts to
  copy: some do not dare to copy what they could not read. For an hour there
  was none, since the text is read where it is pasted, but whether one trusts
  it is decided before that. It opens across the whole line, not in the narrow
  column, and what is shown is drawn from the copied text itself
  (`promptText.ts`), so the two cannot differ. Rejected: „Prompt ansehen" alone
  with the copy button inside, a click more for everyone and unlike the pair
  below. What a prompt is stands once, over both lists. As the last row of
  every opened line it came after the buttons it explained, and thirteen times.
  A box closed to programs has one too, but nothing in it says „fehlt": it asks
  for the leave, and says how many boxes that one leave is about, and that only
  then one sees what is there already. An
  entry on data.gv.at opens none by itself. Kärnten's can be read, but the
  files they name lie on a host whose `robots.txt` gave no answer.
  **Tried in five roles before it was kept, and three of them again after.**
  Most who work there decide nothing, so a few sentences for who does come
  before a plan. Who asks from outside is asked two things and gets a letter
  of a hundred words. It says where it comes from, as of when, and that nobody
  decided the proposal, because whoever is handed the text asks that first. It
  forbids made-up addresses and figures. Days in a pattern are
  „[Tag]", or a made-up one ends up in somebody's letter. Private persons are
  counted there too, never named, not even in the sentence that sums up what
  they asked for.
- **A request is written for the person who has to check it** (maintainer,
  25.12.2026: „Papier" for a text of one page is no German, and the prompts
  are to be good German a person can follow). It is read before it is copied,
  by people who never saw the list. So: whole sentences, conditions that begin
  with „Wenn ich", questions in reported speech („ob ich … arbeite", not „Bin
  ich …?"), the box called „Punkt" and explained, the publisher called by what
  it is („die Landesregierung"), and each technical term explained where it
  occurs, in a short list of its own. What a box says on the page is often a
  phrase, so it is introduced as the list's words. None of the page's own words
  stands in it: „Kästchen", „alle zehn". `tests/vision.test.ts` holds this.
  **The rules stand near the top and are the same in every request**, the
  general one's too (`VISION_PROMPT_REGELN`). **None of them forbids a
  website** (maintainer, the same day). For some hours each said that no
  publisher's site is to be opened, as we do not open those that exclude
  programs. That is our rule for a program that asks again and again, not our
  reader's for one look, and beside „these pages of the monitor you may open"
  it read as if nobody should check us against the source. It kept an assistant
  from finding out whom to write to, too. The request asks for the address of
  whatever is looked up, and to be told where a source says something else. The
  publisher's pages stand beside ours, only where they show the document in
  question, and the two that exclude programs say so behind their name.
  Kärnten's Landtag has no register, so its list and its requests ask for
  nothing „im Register", and the page named is the Land's website.
  Where nobody can do it alone, the request promises no plan for doing it, but
  asks what can be prepared. Our proposal is quoted only where it is a list,
  at a structure with the entries of „Immer dabei" too, since the request does
  not have the page around it; elsewhere the pattern says it, and twice in
  other words confused.
  **Tried in four roles once more after the rewriting** (25.12.2026). A closed
  box had named three ways a page can be closed and left the person to find out
  which; it now says what was measured, and when (`WODURCH`), and in Tirol that
  the Landtag was asked and said no. Who does not know
  who decides writes to their own superior. A paper for a round of Bund and
  Länder comes with a note to whoever can bring it in there, since hardly a
  reader sits in one. Where the Landesregierung answers for a document that
  lies in the Landtag's register, the Land's own page is named too, or a letter
  from outside goes to the wrong house.
- **Our proposal for the structure stands right below the list**
  (`visionDatenstruktur.ts`, `VisionVorschlag`; reasons and the mapping to
  ELI and ELI‑DL: `docs/research/vision-datenstruktur.md`): it is the list's
  yardstick. Then what has been decided already. For a day the proposal came
  last, as the part for who builds it. A list that asks
  for a common structure nobody has written down asks for nothing one could
  do. It takes the RIS's fields, says at every entry whether the RIS has it
  today, and says that nobody decided it. An
  entry stands once. The EU's directive stands at the draft and in the
  Gesetzblatt, because it says two things there: what the draft is meant to
  transpose („umsetzen soll") and what the law passed does („das beschlossene
  Gesetz"). The text may change in between, and a law that began with an
  Antrag often has no draft. At the Vorlage it stands only when there was no
  draft.
- **The proposal opens with what it rests on** (maintainer, 25.12.2026;
  `recherche`): the Bund and the nine Länder, the EU's standards, the states of
  Europe, each with the memo as its source. Without it the proposal read as one
  opinion among many. It says what was looked at and what came of it, nothing
  of how much work it was, and never „Stand der Technik": for taking part we
  found no common format to follow, and the page says that too. Seven states,
  not nine: the memo knows two of them from second hand, and the sources on the
  same page name seven.
- **„Gemeinsam über die Datenstruktur reden" is a row of „Was kann ich tun?"
  on the third part** (maintainer, 24.12.2026; the place 25.12.2026;
  `gespraech`): the structure takes an agreement of ten, and a page alone
  brings nobody together. For a day it stood under the proposal, where it was
  lost, and „Was kann ich tun?" led back up to it. The proposal links to it
  now. For an hour the row stood on all three parts, while „Uns schreiben"
  stood on the third alone (maintainer, the same day): both are about the
  proposal and the boxes, and who has read only the first two does not know yet
  what one would talk about. It names no date and no series:
  a date is worth proposing once several bodies have written. Our proposal is
  called a starting point there: a talk about a finished paper would not be one.
- **Parliament's data are described by what a reader can do with them**
  (maintainer, 24.12.2026). „Das Parlament hat eine Datenstruktur, aber eine
  eigene" told nobody what follows from it. The page now says that programs
  can read them, that they are built differently from the RIS and that no
  common number joins the two. What Parliament would have to change stands in
  its list alone, after the common rule it waits for.
- **An opened document of the proposal is rows and no closing sentence**
  (maintainer, 24.12.2026; `hier`, `grenze`). „„Tag“ ist hier der Eingang,
  „Station davor“ die Vorlage oder der Antrag" stood under the entries of
  Verfahren and spoke of two entries that stand in „Immer dabei", another
  closed row far above. Six of the seven documents ended in such a sentence,
  and most held entries of their own. Each is a row now: „Ausschussbericht und
  Protokoll", „Name", „Erläuterungen", and the directive with „nur, wenn es
  keinen Entwurf gab". „Immer dabei" holds the five entries that mean the
  same everywhere. „Tag" and „Station davor" mean something else at each
  document and open its own entries (maintainer, 25.12.2026). For a day they
  stood in both places, the second time under „Angaben jedes Dokuments, hier
  genauer", and nobody could tell what that was who had not opened the first.
- **„Dokument" is what one opens** (maintainer, 25.12.2026: „Wann ist etwas
  ein Dokument?"): a PDF, or a text in the RIS. The rest of the site uses the
  word that way, after Parliament („Dokumente (4)" at a draft). The proposal
  used it for the thing with all its entries too, so that a Stellungnahme, the
  Verfahren and the PDF beside a draft were all one. No new word took its
  place. What all have is „Immer dabei", a point on the way is a „Station",
  and everything else is called by its name. Rejected: „Eintrag", which on
  this page is the one on data.gv.at; „Datei" for the text, which the site
  keeps for data a program reads; „Jede Station", since a Stellungnahme is
  none.
- **What the RIS has today is a column, filled in every row** (maintainer,
  25.12.2026; `imRis`): „ja", „nein", „nur beim Gesetzblatt". Before, only a
  missing field had a note under its name, „im RIS neu", and a row without one
  was read as „gibt es schon". That was wrong for the text of an Antrag and of
  a beschlossener Text, which the RIS does not hold, for the day a draft was
  sent out and for the Ergebnis der Begutachtung. Better words for the two
  notes would have left the empty rows as they were. Of drafts and Vorlagen
  the RIS holds the Bund's alone, so a row there says „nur beim Bund" and
  never „ja". For some hours one sentence over the rows said it, and the
  maintainer had to ask whether the column was about the Bund (25.12.2026).
  Of Anträge and beschlossene Texte it holds none, and every row says „nein".
  One sentence stood there in place of the column for some hours: the same
  answer in another form, so that these two looked like an exception
  (maintainer, the same day). A sentence on what a „ja" covers went too.
  Stellungnahmen and Verfahren are not meant for the RIS and have no column.
  It is headed „Bereits im RIS", which its values answer (maintainer, the same
  day; „Im RIS heute" before). The other two columns are named too, at every
  document: „Angabe" and „Erklärung" (maintainer, the same day). Where the rows are stacked, on a
  phone, no names stand over them.
- **The „Text" of the beschlossene Text and of the Gesetzblatt say what sets
  them apart** (maintainer, 25.12.2026, who asked what the difference is): the
  one is what was voted on and does not apply yet, the other the official
  version, without which the law cannot come into force. Both said „in
  Paragraphen gegliedert" and little else.
- **The place to act is blue** (maintainer, 24.12.2026; `ACT_CARD_CLASS`):
  „Was kann ich tun?" wears the card of a door without a Frist, in its calm
  tone, and the link to it is blue too. As a white sheet it looked like the
  content around it, and blue means „you can do something here" on the whole
  site. The two texts to copy have solid buttons, the mail to us a quiet one:
  solid are the ways into lawmaking, and a mail to us is none.
  „Prompt kopieren" and „Prompt ansehen" stand in one row under
  the words, as the buttons of a door do (maintainer, the same day), and so do
  „Mail kopieren" and „Mail ansehen" (`VisionKopiertext`): the mail's
  text stood open while the prompt's was folded, and two of a kind are to
  work the same (maintainer, the same day). The button
  stood alone at the far right before, and the toggle at the bottom left,
  though both are about the same text. „Prompt" is the maintainer's word for
  it: „Text kopieren" did not say what kind of text. The line above says it
  too, and that it goes into an assistant, which explains the word to who does
  not know it. Not „Anweisung": on this site that is what a draft orders, and
  in an administration an order from above, as in the list below.
- **The ten lists are links in it** (maintainer, 24.12.2026), since the
  select is far above by then. The time line leads to it too. Its last point
  says since 25.12.2026 that the common rule is what is missing. Until then it
  called the next point one institution's to set, which no single list does.
- **A tick or a remark comes by e-mail, with a public address as proof**
  (maintainer, 24.12.2026; `VisionMitmachen`). A box changes when we have
  checked it there, whoever wrote; who wrote is not shown. No form: it
  would need storage and a filter. The address stands written out, with a
  button that copies it, then what belongs in a mail about a box and in one
  about the proposal. For some hours it was three links that opened a prepared
  mail each; without a mail program a click on them did nothing (maintainer,
  the same day; `ui.md`, „A mail link's words are the address"). „Feedback zum
  Monitor" is no way for this either: it gives no answer, and what comes in is
  deleted and published only as a rewrite, the proof with it.
- **A tick that comes after 2026 carries its month** (`seit`); for most of
  what is ticked today nobody knows since when, and the credit line says the
  day the list was read.
- **Few forms, each used again** (maintainer, 23.12.2026: after the table
  every section was „something new, a new structure I have to learn").
  Eleven kinds of figure, list and card became five: the pair of pictures,
  a table of who and what, the checklist, lines that open, a time line. A new
  section here takes one of them or replaces one.
- **What the institutions already do among themselves is said** (24.12.2026).
  Ministerien and Länder enter what they transpose, planned measures too, in
  a database of the Bundeskanzleramt (EUREP), which reports it to the
  Commission. The page had read as if nobody knew who still has to act; who
  works there would have put it away at that sentence. What is missing is
  the public side, and the page says that much and no more.
- **The worries stand behind „Was kann ich tun?"** (25.12.2026; the
  maintainer asked whether the page needs them at all). They stay because the
  third part is the link one sends to a ministry, and who works there asks just
  these before doing anything. They made the way to the blue box longer for
  everyone who has none. Closed, each is one line with its answer. The row for
  who works there leads to them from every part, and a sentence over them says
  what „dafür" is, since the proposal no longer stands right above.
- **Eleven worries, one line each** (`VISION_EINWAENDE_DE`): the answer is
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
  what stops a plan). For some hours the page said that programming goes faster
  with AI and that this monitor came about that way. It went the same day: no
  study we found shows a whole project getting cheaper by the same measure,
  who runs a register pays for ordering, testing and operating it, and in an
  answer on cost the sentence made a reader doubt the rest. The figure there
  is an official one, for the register on data.gv.at that the same ten feed.
  Rejected: „weniger, als man denkt", which nothing proves.
- **„Wer legt die gemeinsame Datenstruktur fest?" took the place of „Gibt es
  für das Mitreden überhaupt einen Standard?"** (24.12.2026): the second is
  said at the seventh question, the first is what a Land, a Landtag and the
  Chancellery each ask.
- **What is online today belongs to it, the old as well as the new**
  (maintainer, 25.12.2026: without a migration it would be half a job;
  `aeltere-texte`, `aeltere-verfahren`). For some hours our proposal was a day
  from which the new documents are entered, while the old ones stay where they
  are, as the Bund does it, whose drafts in the RIS begin in 2004. But then
  every program needs its ten readers for good, and „one search is enough" and
  „one reader for all" on the same pages hold for new laws alone. The precedent
  is the Gesetzblatt: the RIS holds Bundesgesetzblätter from 1945 and
  Landesgesetzblätter from 1946, which came in long after they were printed.
  **The line is what is online, no year:** how far back that goes differs from
  body to body, and a year would leave out what one of them has already. A
  document is carried over as it is, as a PDF too; nobody structures old texts
  or answers old Stellungnahmen, and what nobody can find out any more is „nicht
  bekannt", which is not „keine". What was taken down comes along where the
  body still has it, said as that and not as an order to the three Länder that
  take drafts down. What it costs we do not know, and the answer on cost says so.
- **Each carries over its own, so the old documents stand in every list**
  (maintainer, the same day: why should a migration need an agreement?). For
  some hours they were one line of „Einmal für alle zehn" that asked Bund and
  Länder to agree on what belongs to it. We say that ourselves: what is online.
  What is common is where it goes, and that was a line of its own already, the
  RIS for the Länder's documents and the rule for the entries. So each group
  of each list ends in a line for what is older. Its first box is the place,
  and waits where the new documents wait too; the Bund's drafts and Vorlagen
  wait for nobody, since the RIS has a place for them. Its second box is what
  everyone can begin with, all of them in one file a program can fetch at once:
  it helps to find them before anything has moved, and shows afterwards whether
  something is missing. A page that lists them all is not enough for the tick
  (Salzburg's drafts), an interface asked once per Gesetzgebungsperiode is
  (Steiermark's Landtag). The Bund keeps its tick at the new draft. One line
  per group and not a box at each document, which would have been empty
  seventy times.
- **Data protection and copyright are no worry about a data structure**
  (maintainer, 24.12.2026): who may be named and what may be used again is
  asked of every Stellungnahme that is published, with one structure or ten.
  The question went. The rule stands in the proposal, at the Stellungnahme's
  fields, with what happens when someone takes the consent back: no longer
  named, still counted. Without it, consent and a text that stays findable for good
  would contradict each other.
- **What has been decided is a time line that ends open**
  (`VISION_BEGONNEN_DE`), each with whom it binds; the end is named as the
  goal, without a year. What an item does not say of drafts stands in it. Three
  joined on 24.12.2026, each a case of the ten agreeing on something of the
  same kind: the Landesgesetzblätter in the RIS (2014 and 2015), the
  parliament's open data (2021), the common entries of data.gv.at (2024).
- **What else a Land's own Landtag writes about being late is left out**, as
  is any figure that needs a table to be read: the page wins nobody over by
  a quote against them.
- **Replaced on 24.12.2026** (in `git show
  8d94922f:app/utils/visionTexte.ts` and `visionAenderungen.ts`; the thirteen
  changes as they last stood in `git show
  05a723c4:app/utils/visionAenderungen.ts`, the example beside it; the table
  of tasks in `git show 58864ef3:app/utils/visionZiel.ts`): who gives and
  who gets what, a list per institution; the table of places a law stands
  in; „Was es schwer macht", four cards; clearing out old law (the figures 5,000 and 2,450), another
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
  while it asks (`foundations.md`); with a no they turn too, and so they do
  where the monitor stops reading of its own accord (Kärnten, 24.12.2026:
  what stands on the Land's website alone, thirteen answers and seven boxes).
  A gap that was proven before stays a gap: opening the website would not
  fill it.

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
