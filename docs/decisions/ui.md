---
paths:
  - "app/**/*.vue"
  - "app/assets/**"
  - "app/utils/{terms,spine,railLink,typography,pauseLines,contact,siteFeedback,siteFeedbackPage,levelPages,home,siteNav}.ts"
  - "shared/utils/{gaps,mergeGaps}.ts"
  - "scripts/feedback/app/ui/**"
---

# Design, accessibility and the detail pages

What holds across pages. How a single component does it stands in its header
comment; the lists and the homepage are in `docs/decisions/lists.md`.

## The detail pages

A detail page is the page of one draft, law, Vorlage, motion, Anliegen or EU
act. How to change one: skill `detail-pages`.

### Order and stations

- **One skeleton for every detail page** (maintainer; `DetailPage`,
  `DetailSection`). A page fills places; it draws no shell, no door card and
  no width of its own. Written by hand the frames drifted, and one page kind
  never had its second door. A change reaches every page kind it applies to,
  and the same fact has the same row title on all of them.
- **One order, top to bottom:** header, state card, door cards, then one
  section per station in the stations' order. Every section opens with its
  facts in a frame; the source's summary of a draft comes right after that
  frame, never before it. The door card is the one deliberate break with the
  stations' order: the page's action must not sink below a long comparison.
  Blocks without a station of their own (a motion's text, its
  Stellungnahmen) stand inside their station's section (`ItemOwnBlocks`).
- **The state card names the state, and nothing stands under its heading**
  (`ProcedureCard`): no sentence, no date, no count, no countdown. Whatever
  stood there delayed the answer and repeated the rail. Nothing but the
  header stands above the card.
- **What a draft is about is told in the source's words, never in ours**
  (maintainer; `SummaryLead`, `summaryLead`). The lead under the title is
  the opening of the source's own summary, its heading the label; no
  summary, no lead. It is cut in code at whole items, because a CSS cut
  hides the link „mehr" under its ellipsis. Where the page has no summary
  section, the link names the document it opens: `/quellen` promises that
  every text on a draft's page says where it comes from.
- **A long heading is set one step smaller, never cut, and never replaced by
  a short name of our own** (maintainer; `DraftHeader`). A fold hides
  information, and the source gives no such name.
- **Five stations, a vertical list at every width** (`SpineRail`): side by
  side, the German station names break in mid-word. The yellow dot and wash
  mark the station the text is on; nothing else on the rail is yellow. A new
  fact extends a row's fact line and adds no row („The five stations stay
  five", `docs/decisions/routes.md`); the law in force is a fact of the
  Entwurf, no station. A fact never links. A row links into its own
  station's section; the only links off the page name what is not on it, the
  Begutachtung a motion had on another page (`Station.followUp`) and a
  Kundmachung whose record stands only in RIS, a Verordnung's or the one
  searched for a Land's draft (`Station.source`).
- **A step not reached gets no section,** no empty one and no „ausstehend"
  one. A section renders exactly when its station has happened and has
  something to say, and the rail links exactly into the sections that
  render, never into another station's. On a Land's page every station the
  rail marks reached has its section; where the record gives nothing for it,
  the section holds the gap (`landStationView`). An Initiativantrag has no
  section of its own there: it is a row of „Im Landtag", and its rail row is
  plain text.
- **The Parlament row lists the steps** (maintainer; `parliamentStepsDe`,
  `parliamentLinesDe`), a line each with its day. Ausschuss, Nationalrat and
  Bundesrat are no stations of their own: the Bundesrat has no say on the
  budget, a Fristsetzung can skip the committee, an Initiativantrag enters
  directly, so the rail would draw „skipped" states that are false; and the
  Länder have no second chamber. A step that did not happen has no line; one
  whose day was not read stands without a day, never with a guessed one. The
  Regierungsvorlage's row does not say whether it changed the draft: that is
  our own comparison, no record.
- **„Im Parlament" has a sub-section per step** (maintainer;
  `ParliamentStationSection`, `parliamentParts`), each with its facts, its
  debates, the comparison of the text that step changed, and its articles.
  No switch between two comparisons: it hid the second step's table and
  stood apart from the step. „Im Nationalrat", never „Im Plenum": the
  Bundesrat has a plenary too. One credit line stands under the whole
  section. The committee's vote stands here only, on no rail and in no list,
  since the vote that decided is the third reading's. Whether it heard
  Auskunftspersonen is a sentence in the row „Bericht", its source, never a
  row of its own.
- **Debates are folded at their step, articles stand open** (maintainer;
  `DebateList`, `SpeechList`, `CorrespondenceList`). One fold per step and
  none inside it: one debate holds up to 52 speeches. Speeches keep
  Parliament's order; nothing is counted, ranked or filtered per person or
  Klub (`docs/decisions/legal.md`). „Wortmeldungsart" opens its definition
  first: it says how a speaker registered, not how they voted. Several
  debates of one sitting (the budget) draw their tables only once opened,
  because 444 speeches blocked a phone while the page hydrated.
- **A Landtag motion's page** claims only what the register proves
  (maintainer; `LandAntragPage`, `landAntragStations`). The Begutachtung is
  „nicht feststellbar", because the monitor follows neither a draft before
  the motion nor a Begutachtung of the motion itself. The Landesgesetzblatt
  is „ausstehend" only while the motion can still become law. Where the
  register names no Klub, a row says so and no byline stands: the motion may
  be a committee's. Where the register is not read, the address answers 404
  with the reason and says neither „nicht gefunden" nor that the motion
  exists (`sourceClosedOf`).

### Doors

- **The door stands twice** (maintainer): as the full card under the state
  card, and as the short card, with the same tone and heading, at the end of
  the section where the decision to take part is made. A page passes its open
  windows as data (`PageDoor`, `app/utils/pageDoors.ts`) and the skeleton draws
  both, so neither can be forgotten. Bare buttons at the section's end were
  tried: a reader could not tell which window they open. Where a chapter goes
  on after its list, the short card stands under the list (`doorsInline`). An
  action that would be none at the section's end stays at the top (`repeat:
  false`, with its reason).
- **One door card per open window** (`DoorCard`). Two windows open at once
  are two stacked cards, each with its own heading, tone and solid buttons,
  never the second one's buttons as outlines in the first card.
- **A door lands in the form** (`statementFormUrl`), as close to it as the
  source allows, never on a page from which the reader must find it. A
  Parliament door is therefore two buttons, one per form; a sentence that
  says where to press on Parliament's page is no substitute. An address that
  rests on an unofficial parameter must fail into a longer way, never into a
  dead link, and one that carries a source's internal ids is read from the
  source (`parseVbgFormUrl`), never written into code. Checked in a browser,
  never in CI.
- **A door quotes the receiving institution only where its sentence was
  read** (`statementQuote.ts`, `euFeedbackQuote.ts`). No quote stands on a
  Verordnung's or a Land's draft (no form), nor on a Gesetzesantrag des
  Bundesrates and a Petition an den Bundesrat (none was open to read). Their
  wording is not inferred from the other forms.

### Comparisons and checks

- **A comparison opens with its list.** Above it stands no sentence that
  repeats what the legend and the group pills count, only a rare warning
  that the list may be misread (`ComparisonCaveats`). The legend hides types
  of change; a filter that isolates one was rejected, because readers want
  to suppress types.
- **Every § of a comparison folds, can be marked „Gelesen" and has its own
  address** (maintainer; `DiffUnitFold`, `app/utils/readMarks.ts`,
  `app/utils/unitAnchors.ts`). Two controls for two questions: the header
  folds the § for this visit, „Gelesen" closes it and is kept in the
  reader's browser, so closing a § that is of no concern never claims it was
  read. For the same reason the folds are not remembered. The mark belongs
  to the text both sides show: other words, and the § is unread again. A
  closed § keeps the pills of its change and its check, and find-in-page
  still reaches its text.
- **A marked change is also spoken** (`DiffText`), through CSS generated
  content, never a hidden span, which would land in copied law text and in
  the page search.
- **A check `/zahlen` counts is recognisable where a draft's page shows it**
  (maintainer; `CountedCheck`): `/zahlen`'s question as the row's name, the
  fact in `/zahlen`'s words from the same constants (`CHECK_DE`), last a
  closed fold „Maßstab" with the yardstick and the link to the section. No
  badge, no icon, no hue.

## Gaps, notes and help texts

### The words of a gap

- **A gap sentence opens with one of four lead words that say whose gap it
  is** (`shared/utils/gaps.ts`, `GapNote`):

  | Lead word | It means |
  |---|---|
  | „Nicht veröffentlicht" | The source does not publish it. |
  | „Gerade nicht abrufbar" | No answer just now; no claim about fault. The one wording for a failed request, never „derzeit", „verfügbar" or „gerade nicht lesbar". |
  | „Nicht lesbar" | This one document: our reading failed, or a check refused it. |
  | „Nicht im Monitor" | Our scope or method, for every case of its kind. |

  The sentence says „der Monitor", not „wir". A label puts the object first
  („Kundmachung: gerade nicht abrufbar"), and so does the heading of an
  error box. No colour, no symbol. The lead word is medium in the text's own
  ink, and nothing inside its sentence outweighs it.
- **Which lead word a missing document gets.** A record that lists no
  document proves no absence: that gap is „Nicht lesbar", never „Nicht
  veröffentlicht". A kind of document the monitor does not read at a source
  is „Nicht im Monitor": every Bund text held only as a PDF that is not read
  (a Gesetzestext, a draft's Erläuterungen, a draft's or an Antrag's
  Textgegenüberstellung). A Regierungsvorlage's Textgegenüberstellung and
  Erläuterungen are read from Parliament's PDF, so there an empty result is
  „Nicht lesbar", as a scan without a text layer is everywhere.
- **What takes no lead word:** a state of the procedure („noch keine
  Regierungsvorlage", „Beschlossen – nicht kundgemacht"), which a lead word
  would turn into an excuse; a sentence that follows from a gap already
  named; the check's own leads „Nicht geprüft:" and „Nicht gezeigt:"; the
  Lesefassung's reasons at a §; a list's count line; and a line that counts
  drafts whose gaps have different owners („Nicht vollständig in der Liste:
  …", and under „Setzt EU-Recht um" „Nicht in der Liste: …", maintainer).
- **Gaps that stand together say each lead word once** (maintainer;
  `shared/utils/mergeGaps.ts`, `GapNotes`): what is missing, joined by
  semicolons, then the reasons. So what is missing is a phrase that ends in
  a full stop, and a reason is a sentence of its own that names what it
  speaks of („Die Website des Landes Kärnten …"), never „sie", „ihre" or
  „des Landes": other gaps come to stand between the two
  (`tests/mergeGaps.test.ts`). What follows for the rows is a relative
  clause at the thing. What failed just now comes before what is never
  there. Gaps at two places are not merged, nor is a gap that is the value
  of a titled row.

### Where a gap or a note stands

- **On a detail page, a gap is a row of its step's frame** (maintainer): the
  value of the row where the missing thing would stand, under a title that
  names it. A note that qualifies a fact stands under that fact's row
  (`FactList`, slot `after-<key>`). No row: a sentence in place of a whole
  block that could not load, and a note inside a comparison at its
  Paragraph.
- **What exists elsewhere is a row of the facts frame, not a gap sentence**
  (maintainer; `landDraftFacts.ts`). Where a link reaches the thing and the
  page only does not show it, the row is named after the thing and its value
  says where it stands: a lead word there reads as a failure. The gap
  sentence stays for what is not published, not readable, not answered,
  withheld by our own rule, or not followed where no single place shows it.
  A link a source gives that does not land on the item is not offered, and
  the page says why.
- **Where a list says what it lacks: three places, one meaning each**
  (maintainer; `ListBox`, `ListBoxState`). In the box's head: what the rows
  that stand do not hold. In the rows' place: why there are none. In a row:
  what that entry lacks. Nothing stands between a block's sentence and its
  box, and nothing under the box. What the page does not have at all belongs
  to no box and closes the page.
- **A request that failed as a whole is one gap sentence** with a way to ask
  again (`LaenderFailedNote`), never one per Land: without an answer no
  Land's own state is known.
- **A list shows its frame while loading** (maintainer; `ListBoxState`,
  `listBoxStatusOf`). Heading, box, column header and every control whose
  content is known without the data stand at once; the loading line or the
  gap sentence stands where the rows will be. A tab's count is data and
  waits. No fake rows, no grey bars, no spinning circle: the stripe
  (`LoadingStripe`) is the one sign for „on its way", and over an empty box
  it never stands without words, which would read as an empty list.
- **A list's notes state, they do not explain.** Above the rows stands only
  what is true of the list right now and differs from what its controls
  claim. What a row's label means is explained on that row's page; what the
  list leaves out by design stands in one „Methode" at its foot. No „nicht"
  is weakened, and a claim about absence keeps its proof. The count line
  shows one total and its word with the breakdown folded (maintainer;
  `countLineSummary`), but stands in full while a part is pending or failed:
  a bare total never passes for the whole list.

### Help

- **Help opens in place, below, as a native `<details>`.** No tooltip, no
  (i) icon, no popover, no `title` that carries meaning: a phone has no
  hover. A term opens its definition under its own row (`TermNote`,
  `app/utils/terms.ts`): one to three sentences on what the word means,
  never a list of its causes; a cause that differs per row is that row's own
  `detail`. The 4 px rule on the left means help and nothing else. A control
  is never also a disclosure.
- **A method text is the credit line in full sentences, and it is scanned,
  not read** (`SectionCredits` `#method`, `app/components/method/`): a
  `<dl>` whose terms are the answers („Der Text ist vom Ministerium"), in
  the order of the line above it. It says whose text it is, what is ours,
  how it is checked and what a withheld row means; why a document exists in
  law and exceptions inside a check stay out. Where a section stands on
  several kinds of page, the text varies with the document: a sentence true
  on one page and false on another is the fault to avoid.
- **The monitor asks for a correction where it makes a claim of its own**
  (`SectionCredits`). „Fehler melden" ends a credit line exactly when the
  line names something as the monitor's; a line that only credits publishers
  gets none. It is a muted item, never a blue button: those are the doors
  into lawmaking.

## Design and accessibility

### Colour, contrast, targets

- **Two hues, one meaning each.** Blue means „you can do something here",
  yellow is the highlighter: „look at this". Selection is ink, because a
  selected control is the one you cannot act on. Stations, ministries and
  votes get no hue: ministries and votes are led or cast by parties, and
  every hue left has a meaning (violet reads as link blue, green as inserted
  text). Yellow as the action colour was tried: a highlighter points, it
  does not invite.
- **AAA contrast (7:1), computed, never judged by eye;** 3:1 for a mark or a
  chart that carries meaning. The grey hierarchy is therefore flat, and
  hierarchy comes from size and weight. Before a text or a mark moves to
  another ground, compute it there: `app/assets/css/theme.css` holds the
  pairs, and on the blue wash the secondary ink already falls below 7:1.
- **The site promises AA and aims for AAA** (maintainer). `/ueber#a11y` says
  the two apart: a miss of WCAG 2.2 AA is a fault to fix, AAA is the
  direction. Target size is AA by decision, 44 px for coarse pointers and 36
  px for fine ones, because 44 px on a desktop made controls taller than the
  rows they sit under. The page also says that no independent audit and no
  test with people who use assistive technology has taken place, until one
  has.

### Boxes and text

- **A box says what one does with it** (maintainer; the docblock of
  `FactList`). The accent-washed box is the door you act on, the white sheet
  an instrument you operate, the grey frame a few facts to consult, bare
  text is read. A sheet holds rows or one object with a job of its own,
  never prose. A chart stands on the page in no box: it is read. Provenance
  stands under a box, never in it.
- **What a control changes sits at it or below it, never above.**
- **Text runs the full width of its column** (maintainer). The page's root
  sets the only measure; no paragraph, note, gap sentence or list inside it
  gets a `max-w-*` of its own, because a narrower text leaves a ragged band
  and reads as a layout fault. Boxes that are not text may be capped.
- **The serif names the page's structure, the sans its apparatus:** h1 and
  h2 are serif, an h3 is sans and one step larger than a box's name
  (`PageSubsection`). **Below a sub-section's h3 a heading is a label,**
  small and semibold; the element follows the outline, the face this rule. A
  heading over a single list that is already named is decoration.
- **A chapter head and each § of a comparison carry a `#` link to
  themselves** (maintainer; `AnchorLink`, `SectionHeading`), beside the
  heading and not in it, so the section's name stays clean. It shows on
  hover and keyboard focus, on a touch screen always: visible at rest it was
  too dominant, and a lighter grey would break the contrast. An h3 has none.

### Links and dots

- **One hover state for every link: a 2 px underline.** Hover never removes
  an underline. What has an edge (a row, a chip, a control) answers with the
  hover ground instead. Every link that leaves the site opens a new window
  and says so (`ExternalLink`).
- **A link that takes the reader somewhere is medium weight; a link that is
  the content keeps its surroundings' weight.** `link-nav` for a way on at
  the page's level („← Bund", „Alle … →", a document opened from a row's own
  column), `link-quiet` for a name in a table, a title in a list, a link in
  a heading, the document under a gap note, `link-inline` (underlined at
  rest, WCAG 1.4.1) inside a sentence, `link-muted` in the ink of a credit
  line or the footer. **The weight is for the page's level, not for a box of
  apparatus** (maintainer): in the „Maßstab" fold and in an opened row a
  link stays regular, so the box's own content leads.
- **A middle dot separates plain facts, and nothing else** (maintainer).
  **Never between links:** the underline marks where a link ends, so a row
  of links takes a gap and links in a sentence take commas. Never in place
  of grammar: a label takes a colon, an aside parentheses, two clauses a
  semicolon. The dot is bound to the text after it (` ·&nbsp;`), so no line
  ends on one.

### Tables, lists and figures

- **Every table is a white sheet, and its head sticks to the window**
  (maintainer; `TableFrame`, `app/utils/table.ts`, `SUBGROUP_HEAD` for
  headings between rows). On the grey frame its row lines nearly vanish. A
  head cannot stick inside a box that scrolls sideways or clips with
  `overflow-hidden`, so a table fits its column or stacks below a
  breakpoint; only a law's own wide table scrolls. A head's names are
  smaller than the data, or the head reads as one more row.
- **The rows behind a figure are the list's rows** (maintainer; `EntryItem`
  in an `EntryList`). Wherever a page lists the drafts, Vorlagen or laws a
  figure counts, each looks as it does in the list. A `dl` is for facts
  about one object, never for a list of objects. One exemption, on
  `/zahlen`: the Vorlagen left out of „Nach Ministerium", where what stands
  of each is the reason, not the Vorlage.
- **A comparison of law is a table whose rows open** (maintainer;
  `RechtslageTable`). A cell is one word, a number or a mark; conditions,
  wording and sources stand in the opened row. „Nicht geregelt" is a dotted
  ring, never an empty circle, which beside a full „alle" reads as „nobody".
  The Bund's „Wer Stellung nehmen kann: alle" takes the outline of „Praxis":
  it rests on a practice Parliament describes, not on a text. What holds for
  every row stands once at the sheet's foot; what the table leaves out
  stands under the sheet. The open row stands in the address, so it can be
  sent and opens without JavaScript.
- **Figures are drawn only with the chart components, and a page passes
  data, never a class** (maintainer; `app/components/chart/`,
  `app/utils/chart.ts`, `DataSection` for the order of a chapter). A new
  kind of chart is a new component there. Greys and shapes, no hue: classes
  and marks differ in shape as well as in shade, hollow where nothing took
  place, dashed for a gap of the sources, dotted for a check that could not
  run. One mark never answers two questions.
- **Parts of one whole are one stacked bar; rows compared with each other
  are meters** (maintainer; `StackChart`, `MeterBar`). A class of 0 has no
  segment and keeps its row, because a zero can be the finding. Ink and the
  secondary grey stand only 2.1:1 apart and stay so (maintainer): the gap
  between the segments and the legend's counts carry the difference. A
  distribution of a length is a histogram (`HistogramChart`) whose columns
  touch and which has no open class, so that a median has a place on its
  axis.
- **A yardstick an official body set is a solid ink tick, a figure from the
  data (a median) a dashed rule** (maintainer; `ScaleBar`,
  `DraftFristChart`). On `/zahlen` ink means one side of a yardstick, and a
  plain count is dark grey, so no column reads as having met something. No
  value set against a yardstick takes the highlighter.

### Names and words

- **The page says „Ministerium", never „Ressort", and „Anweisung", never
  „Anordnung"** (CLAUDE.md, „Words"). One thing, one word: two words make a
  reader ask whether they differ. The compound is „Änderungsanweisung"; the
  legal term „Novellierungsanordnung" stays out of reader copy. The
  harness's reason strings keep their words, because no page prints them.
- **A page's name stands once, in `PAGE_NAME_DE`**
  (`shared/utils/pageNames.ts`), and every place that names the page reads
  it there; typed by hand, names had drifted. It imports no page's code,
  which the footer would carry into every first load.
- **A page's search title may differ from its name**
  (`PAGE_SEARCH_TITLE_DE`, `WEGE_PAGE.searchTitle`). The `<title>` and the
  link preview say in a reader's words what the page answers, with the
  country where a search needs it (maintainer); the H1 and every link keep
  the name.
- **One heading named in running text stands in „…"; two or more stand as a
  list** (maintainer): joined by commas they read as one sentence with
  capitals in its middle.
- **A mail link's words are the address** (maintainer;
  `tests/mailLinks.test.ts`), never „E-Mail" or a label: without a mail
  program a click does nothing and says nothing, and a written address works
  by hand. What the mail should hold is said on the page. The address is
  configuration (`useContact`), and the server sends no mail.

## Around the pages

- **The header is by level, top down: „EU · Bund · Länder · Wege · Daten",
  and „Suche"** (maintainer; `AppHeader`, `SITE_LEVELS`). Readers know the
  three levels, a lay reader needed three attempts to tell „Entwurf" from
  „Anliegen", and Anliegen exist at every level. The order is the way a law
  travels, the same everywhere; the Bund first by use and the nearest first
  were rejected. A sixth label fits no phone, so a new one replaces one. No
  label opens a menu: it would be a button among links, hidden on a phone,
  without room to say what a page is. That is why „Daten" is a page that
  lists its pages.
- **Each level has a page of its own, and its lists stand one step below
  it** (maintainer; `app/utils/levelPages.ts`; the rest in
  `docs/decisions/lists.md`). It says what each list is and previews that
  list's own rows, what a reader can do first. Link rows under a level's
  first list were tried and hid the Anliegen; a switch „Entwürfe | Anliegen"
  read as one of three stacked rows of tabs, and the two lists share no
  columns, filters or feeds. A single page leads back to its level's list,
  where its siblings stand, not to the level's page.
- **Every page invites people to work with the project, in the footer**
  (maintainer; `AppFooter`, `COOPERATION_DE`): a heading, one sentence and
  the address. Rows of links there would be read as doors into lawmaking. It
  names no price and promises nothing. The footer has the header's white
  surface; a dark one, or a dark header, outweighs the draft and borrows the
  look of a state portal.
- **A missing page keeps the site around it; a failure stands alone**
  (maintainer; `app/error.vue`): a 404, a 410 and a refusal give a reader
  who followed an old link ways on; a failure depends on nothing but itself,
  since the layout may be what failed.
- **A pause line stands on the plain 404 and says nothing about a draft**
  (maintainer; `app/utils/pauseLines.ts`). It is the one exception to „no
  decoration that carries no information" and stays in one place: not on a
  410, a refusal or a failure, which say something about an item.
- **A workshop is announced in one line under the header, and the line runs
  by itself** from the days in one record (`shared/utils/workshop.ts`). It
  cannot be closed, because remembering that would store something in the
  browser. Nobody registers (maintainer). The room is a button on
  `/workshop`, never a redirect, which would connect a reader's device to
  the video service for opening a page of this site, against `/datenschutz`.
  It is a reserved room with a moderation link of its own: in an ordinary
  Jitsi room the first to enter moderates. A new provider is named on
  `/datenschutz#workshops`.

## Feedback to the monitor

What is stored, read and published: `docs/decisions/legal.md`. How a round
runs: skill `feedback-round`.

- **It is called „Feedback zum Monitor", never „Rückmeldung":** on the EU
  pages „Rückmeldung" is what a reader gives the Commission, and beside that
  list the button would read as a door into lawmaking.
- **A reader can write to the monitor from every page, and nobody answers
  directly** (maintainer; `app/components/feedback/`). One text field, no
  name and no reply address: what a form adds over a mail is a note without
  a sender, and an address would be the one identifying field in the store.
  Under „Senden" the first words say that no answer comes and where to write
  for one, because a reader who expects an answer was misled. It renders
  only where a copy switched it on (`runtimeConfig.public.siteFeedback`): an
  inbox is a promise to read it.
- **One fixed button, neutral, with words** (maintainer;
  `SiteFeedbackButton`): never blue, a link to `/feedback` without
  JavaScript. It never covers the keyboard focus or a page's last line (WCAG
  2.4.11), and on a short screen it stands at the page's end. The form opens
  in the browser's own `<dialog>`, with no focus trap of ours or of a
  library. The focus lands on the heading: on a phone a focused field brings
  the keyboard over „Senden". The typed text is never written to the
  browser's storage.
- **What became of a concern is one of three answers, and a changed answer
  replaces the old one** (maintainer; `shared/utils/siteFeedbackData.ts`).
  „Umgesetzt" is never written on a concern: it follows from a change in
  `site-changes.json` that names it, and is a record nobody re-checks.
  „Vorgemerkt" carries no sentence, except one that says what the site
  already offers, never an open question or a promise: a required sentence
  made the round invent open questions nobody had decided. „Derzeit nicht
  geplant" always has its reason, because the page promises „was nicht, und
  warum". The three are tabs in words, without colour, all in view on a
  phone too, so standstill is as visible as change.
- **„Was sich geändert hat": what a reader would notice, one entry per
  shipped branch at most** (maintainer; `shared/data/site-changes.json`;
  what earns an entry and how it is written: skill `ship`). A branch that
  does what a concern asked gets one even for a fix, or the concern could
  never become „Umgesetzt"; a source that is not read for the time being
  gets none. „Änderung", never „Verbesserung": something removed is a change
  too, and the better word would be our verdict on our own work.

## Rejected alternatives

Of `/feedback` and its form; the others stand at their rules above.

- **„Geplant" as a fourth answer.** The only status that is a promise, and
  the only one without proof.
- **„Fließt in die Weiterentwicklung ein" for the open state.** The standard
  non-answer of an office to a Stellungnahme; nobody can check it.
- **„3 Mal eingebracht" on the fold.** „Eingebracht" is the formal step in
  Parliament and makes the form look like a way to file something with the
  state. The word is „eingegangen".
- **Days, earlier answers or an owed round on the page.** The rounds are
  monthly, git keeps the old answers, and the month of the last round shows
  how current the list is without a promise.
