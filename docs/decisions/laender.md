---
paths:
  - "server/utils/laender/**"
  - "server/api/laender/**"
  - "app/components/land/**"
  - "app/utils/{landLaw,landReasons,landUnchecked,landWithheld}.ts"
  - "shared/utils/{laender,laenderCoverage,landRecent,landUnreadEntries,pageNumbers}.ts"
  - "scripts/harness/land*.ts"
---

# The Länder

The nine Länder: their drafts, Textgegenüberstellungen, Erläuterungen and
Landesgesetzblätter. The draft check the Länder share with the Bund is in
`docs/decisions/draft-check.md`; the span select in `docs/decisions/lists.md`.
What an entry holds, and the other areas: `docs/decisions.md`.

## Länder

- **Tirol is read from the Land's list alone; the Landtagsevidenz is
  linked, never read** (15.12.2026; the list neither since 26.12.2026, „A
  Land whose Gesetzesentwürfe alone are not read" below, so this describes
  the reader until that day, and again once the Land agrees). The Tiroler Landtag does not allow
  programs to read its Landtagsevidenz (`foundations.md`, „A `robots.txt`
  that excludes everything …"). Until then each list entry took its
  station from the Landtag's record, and a draft's page read the record's
  documents, Stellungnahmen, steps and votes. Now a draft is the list's
  entry: no stage, so the title search joins it to its Landesgesetzblatt as
  Salzburg's and Wien's (`matchLgbl`); no documents, no procedure, no
  Landtag; the Stellungnahmen are a row that names the draft's page in the
  Landtagsevidenz (`statementsElsewhere`), and so are the documents, in the
  place of the list (`documentsElsewhere`, the same `tirolLandtagPage`;
  ui.md, „What exists elsewhere is a row of the facts frame", maintainer
  15.12.2026, over a gap sentence without the link); the Textgegenüberstellung's and the
  Erläuterungen' sections are not drawn there, so no row blames a reading
  that never happened. A number the Land no longer lists answers 410 with the reason, as for
  Vorarlberg and Wien. The
  Verordnungsentwürfe from the Informationsregister are read as before.
  `LAND_FOLLOWED_STATIONS.t` is the Begutachtung and the
  Landesgesetzblatt. The entries below that describe Tirol's record, its
  decided text and its votes describe the reader until 15.12.2026; its
  parser, `LAND_PLENUM_TEXT.t` and `LAND_COMMITTEE_TEXT.t` stay, without
  effect, for the tests and for the day the Landtag allows it.
- **A Land whose drafts are not read is a state of its own, never an
  outage** (24.12.2026, maintainer; the reason in `foundations.md`, „A
  `robots.txt` that excludes everything …"). Kärnten is the first:
  `entwuerfe-ktn` in `closedSources.ts` closes its host, and
  `LAND_DRAFTS_CLOSED` names the Land. No request goes out (`readerOf`
  refuses before the reader is asked, the fetch refuses the host), and
  `LandSourceState.state` is `outOfScope`: „Nicht im Monitor: Entwürfe aus
  Kärnten. Die Website des Landes Kärnten ist für Programme gesperrt.", with the
  Land's own list linked where the list's note links it. Every place that
  names an unreadable Land takes the state from there, so none says „Gerade
  nicht abrufbar", offers to try again or counts the Land as none open, and
  the Uptime probe passes over it.
  - **The Land's page stays and its laws come from RIS** as rows of their
    own. With the drafts unread their route is „nicht feststellbar", never
    „ohne Begutachtung"; under „Ohne zugeordneten Entwurf" they are named
    as missing rather than listed, and the list's words speak of laws alone.
  - **A draft's address answers 404** with the reason and the way to the
    Land's list, never „not found": the monitor cannot tell. Its feed and
    calendar answer and say why they are empty (`foundations.md`, „An
    unreadable Land …").
  - **A sentence about all nine Länder names the Land as left out**
    (`laenderReadDe`, `EXCEPT_CLOSED_DE`), and the pages of EU acts and
    Grundsatzgesetze say that its drafts are missing.
  - **What the two maps read of its drafts leaves the server too**
    (25.12.2026, `isClosedLandKey` in `eu/euMapStore.ts`). The EU map and
    the Bund-zu-Land map keep a draft's fact until a new reading replaces
    it or a new reader version drops the file. Of a closed Land no reading
    comes: after the deploy both files still held Kärnten's facts, served
    nowhere. They are dropped as a file is loaded, and the next build of
    its period writes it without them.
  - **Our own account of the sources** (`shared/utils/datenlage.ts`) marks
    the cells of its host „für Programme gesperrt"; the counts beside it
    and on `/genauigkeit` keep their day. The measuring
    tools leave the Land out, also from copies saved before, as Tirol.
  - **Switched on again** by removing the entry, all but those cells,
    which are read anew (`tests/closedSources.test.ts`). The
    reader, its fixtures and its tests stay. The entries below that
    describe Kärnten's documents describe the reader until that day.
- **A Land whose Gesetzesentwürfe alone are not read answers with the rest,
  and says what is missing beside it** (maintainer, 26.12.2026; the reason in
  `foundations.md`, „A publisher is asked where its terms demand consent").
  Tirol is the first: `gesetzentwuerfe-t` in `closedSources.ts` closes the
  Land's list, `LAND_LAW_DRAFTS_CLOSED` names the Land, and its
  Verordnungsentwürfe go on, from the Informationsregister on data.gv.at.
  - **Where only a running draft counts, Tirol is `outOfScope`** like
    Kärnten: the homepage, `/laender`, the choice „Land", „Frist läuft".
    None of its Verordnungsentwürfe names a Frist, so nobody can say from
    them what runs. The box for enacted laws too (`recent.ts`): it holds
    Gesetze alone.
  - **In a list over a period it is `ok`** with its Verordnungsentwürfe and
    its laws as rows, and the list says once: „Nicht im Monitor:
    Gesetzesentwürfe aus Tirol. Das Land Tirol verlangt für die
    Weiterverwendung einen Antrag, und seine Zustimmung steht noch aus."
    Its feed and its calendar say it in their description.
  - **A Gesetzesentwurf's address answers 404** with the reason and the
    Land's list, whatever its number; a Verordnungsentwurf's page stays
    (`isLandDraftClosed`: the register's id has a form of its own). The
    same test drops its facts from the EU and the Bund-zu-Land map.
  - **`/abonnieren` offers no Tirol**: a calendar without a Frist is
    empty. The addresses go on answering.
  - **A sentence about all the Länder's drafts leaves Tirol out by name**
    (`EXCEPT_CLOSED_DE`), and none of its laws is called one without a
    draft (`landJoins`). The list of all Länder, which holds its
    Verordnungsentwürfe, says so instead (`laenderListedDe`).
  - **Under „Verordnungen" none of it is missing**, so the sentence on the
    Gesetzesentwürfe goes. With „Frist läuft" beside it the gap is the
    Land's: „Nicht veröffentlicht: die Begutachtungsfrist der
    Verordnungsentwürfe aus Tirol. …" (`verordnungenWithoutFristDe`).
  Rejected: closing Tirol as a whole, which would have taken away 15
  Verordnungsentwürfe that stand under CC BY 4.0; and `outOfScope` beside
  rows in the period's lists, a state every caller reads as „no rows".
- **Vorarlberg is read from its page per Gesetzesvorhaben**
  (26.12.2026, `vbgVorhaben.ts`, `sources.ts`). The Land keeps one page
  per law, from the Entwurf over the „Externe Stellungnahmen", the
  Vorlage and the Gesetzesbeschluss to the Landesgesetzblatt, and lists
  them under „Laufende und kürzlich abgeschlossene Gesetzesvorhaben".
  Until then only the page of the running Begutachtungen was read, and a
  draft was gone with its Frist. That page stays the source of a draft
  whose project page is not there yet (two of two running ones on that
  day); a draft on both is the project's.
  - **Read by the links' labels, not by the headings.** Over 35 pages a
    heading was misspelt twice and missing once, a label never. A link is
    a document only under one of the Land's own labels. Any other is
    counted (`documentsUnread`), and neither its label nor its address
    goes anywhere, for it could be a person's; the page says that there is
    one, and claims no „no Stellungnahmen" beside it, nor „nothing yet" once
    the Frist is over. While it runs, nothing came of the draft, whatever the
    document is, and the draft stands in „Begutachtung" like any other.
    A named organisation links its file only where the file's name says no
    more than the row (`legal.md`, „The file's address"): 151 of 163.
  - **A page that does not read is that entry's gap alone**
    (`LandSourceState.unreadEntries`): the others stand, and whatever counts
    or lists a Land's drafts names it (`landsNotWhole`: lists, search, feed,
    calendar, the maps to the EU and the Bund, „Zuletzt Gesetz geworden"),
    „Nicht lesbar" for a page the gate refuses, „Gerade nicht abrufbar" for
    one that did not answer. The latter keeps its last good reading for a
    day (`vbgLastRead`): one 403 in the middle of a renewal ends every
    request for six hours, and 36 rows became eleven.
  - **How far a draft came** is the Land's own line. Its Landesgesetzblatt
    is held against RIS where RIS has the number (the same Vorlage, or the
    same matter); one that is neither, or that RIS holds as a Verordnung,
    says nothing. A Vorlage whose page names no Landesgesetzblatt yet is
    looked up in RIS by its number.
  - **Where nobody can say how far a draft came, the page says why**
    (`stageGap`, `LAND_STAGE_GAP_DE`): the Land closes the project and names
    no Landesgesetzblatt, or has no page for it yet („Nicht
    veröffentlicht"), or its page contradicts itself („Nicht lesbar"): one
    document under two numbers, a Bericht without its Vorlage, a Beschluss
    or a Landesgesetzblatt of another law. Where another page did not read
    that could be the draft's, the rail, the list and the Stellungnahmen say
    by the same lead word whether it answered (`pageUnread`). A Beschluss
    while RIS is silent is „beschlossen", never „noch nicht kundgemacht",
    and nor is a second law, whatever station it reached.
  - **A day the Land's page does not show is a link, not a gap.** When the
    Vorlage arrived, and the day of a Beschluss that RIS does not hold yet,
    stand in the Landtagsinformationssystem, one click away: the row keeps
    its label and leads there (`ui.md`, „What exists elsewhere is a row of
    the facts frame"). The first form was a „Nicht im Monitor" sentence per
    day, on the page of a draft of which nothing was missing.
  - **One Begutachtung with two laws** (30112569: LGBl. Nr. 44 and 73/2025,
    each with a page of its own under the one draft's folder) is one draft
    page. It follows the first law; row and rail name both numbers, a
    section of its own says what became of the second
    (`LandConsultation.furtherLaws`), and the second law's page leads to
    the draft (`secondOf`). The comparisons are the first law's. Above both
    stands that another law came of the draft, since what they show as
    removed can stand there: seven provisions of the draft's Artikel VI. A
    second law whose first has left the list keeps its draft, without the
    Frist and the Stellungnahmen, which stood on the first one's page. Only
    while that page is listed and did not read is the draft left out, and
    the list names the page.
  - **A project from a Selbstständiger Antrag** (5 of 35) had no
    Begutachtung and brings no row.
  - **Which laws the list covers**: from the oldest Landesgesetzblatt among
    the closed projects on (`vbgCoversFrom`), on that day LGBl. Nr. 29/2025
    of 10.06.2025; all 23 laws since stood in it, each under the number and
    day RIS has. The Land does not say how long it keeps a closed project,
    so older drafts are „Nicht veröffentlicht". With a page unread the list
    covers nothing, nor with one that does not say what became of its draft
    (`vbgLawUntold`): a law without a draft could be that one's.
  - **The pace**: one request at a time, 1.5 s apart (`robots.txt` asks for
    one second), six hours of silence after a 403. 36 requests for the list
    and its pages, each page held six hours, the list half an hour and
    renewed behind the answer. Documents and lists go through the same
    pacer (`readVbg`), so a refusal of one stops all. The first read after a
    start takes about a minute (52 s); a visitor waits two seconds of it, the
    prewarm all of it. Until it is in, Vorarlberg is „Gerade nicht abrufbar"
    but for its running drafts, never a shorter list; the uptime probe passes
    that over and takes a failed read for a failure, as with Steiermark's
    periods (`coldReads`). What is held carries no
    Stellungnahme; a draft's page reads its project page anew, at most half
    an hour old, and with it the addresses of its documents
    (`foundations.md`, the Land's condition).
  - **Compared** are Entwurf → Vorlage, Vorlage → Gesetzesbeschluss and
    Entwurf → Landesgesetzblatt. Seven projects were compared through the
    page's own modules and every change read by eye; no provision
    is called new or gone that the other text has. The Beschluss against the
    Landesgesetzblatt, which the page does not offer, differed in 2 of 65
    provisions, both editorial.
  Rejected: a file on disk for the list, since a cold read takes a minute;
  the Land's Stellungnahmen by the folder they lie in, since the Land files
  some in the draft's folder and some in another.
- **A Land's running list is empty only where the page shows no trace of
  an entry** (09.12.2026). Tirol's reader had the rule since 23.11.2026;
  Niederösterreich, Vorarlberg and Burgenland now share it: a list link
  beside the general information (told by its address or its heading), a
  Frist or a link into a numbered document folder under Vorarlberg's
  heading (an image is none), a Frist or `computedField1` on Burgenland's
  running list, with no draft read, throws `LandSourceError`. Burgenland's
  archive views are not held to it: none was measured for the case, and
  one throw would sink the whole archive. The page then says „Nicht
  lesbar" and the Uptime probe opens a `land-quelle` issue, instead of „no
  draft in Begutachtung" without proof.
- **A Land that failed says whose failure it was** (09.12.2026, the
  maintainer's decision in the branch review). A reader throws
  `LandEntryError` where it recognised the list (its heading, its count)
  and an entry on it could not be read: the source state is `unreadable`
  and the sentence opens „Nicht lesbar". Every other failure (no answer, a
  page without the list's heading, an empty list without proof that the
  page is the list) stays `unavailable`, „Gerade nicht abrufbar": a
  maintenance page served with HTTP 200 is the Land's gap, not ours. The
  services that only ask whether a Land was read (`euMapService`,
  `bundLandMapService`, the Uptime probe) test for `ok`, so both states
  count as unread there; to the probe `outOfScope` is no failure (entry
  above). The check
  sits in the reader, not in the probe: a probe that compares today's
  count with yesterday's needs state between runs and cannot tell an
  honest drop to zero from a broken one. Only the empty list is caught; a
  single entry in a new form beside readable ones is still skipped where
  the reader skipped it before. Measured before: in the 37 daily lists of
  the server's archive (02.11. to 09.12.2026) none of the three was ever
  empty, so the honest empty page is a test's, not a sample's.
- **An entry a Land's list names without the number a draft is carried
  under is named beside the Land's rows, not read as a failure**
  (23.12.2026, the maintainer's decision; `LandSourceState.withoutNumber`,
  `shared/utils/landWithoutNumber.ts`). Tirol's list gives a draft's
  Landtag number as its link into the Landtagsevidenz. On 22.12.2026 an
  entry stood there without one, the first in the 51 daily lists the
  server keeps; as a `LandEntryError` it took all of Tirol offline, its
  Verordnungen too. Such an entry, its title and Frist read, has no row
  and no page, since its id and address are the number, but the Land
  reads, and the entry is named wherever the Land's rows or its number
  stand: in a list's head and in the list's feed by title and Frist
  („Nicht im Monitor: „…“, Frist bis 25.01.2027. Die Liste des Landes
  Tirol nennt für diesen Entwurf noch keine Geschäftszahl des Landtags,
  und erst mit ihr nimmt ihn der Monitor auf – beim Land nachsehen."),
  under the choice „Land" and on the homepage in short, in the
  description of the Land's own feed, and in its calendar as an event at
  the Frist whose description says why it has no page (its identity the
  Land, the Fassung and the title; once the number comes the draft's own
  event replaces it in a subscription, and a file imported once keeps
  both). „Geschäftszahl des Landtags", as the site says „Geschäftszahl des
  Entwurfs" for Kärnten and Steiermark; the homepage too says only what
  the list does not name, never that the draft has no number. It is cut as the Land's drafts are: by window and
  tab on the server (`readLaenderInWindow`), and on a list by the rows'
  own test (`landAdmitsAt`: the Land applying, Art, search, span) and, a
  running one, by the station Begutachtung; an ended Frist is worded as a
  row words it („Frist endete am …"). **Only what the Land's list says of
  an entry leaves it out** (23.12.2026): how far a closed one came and
  whether it carries out EU law nobody has read, so under a station tab
  the closed one is named, with „Wie weit er nach der Frist kam, ist nicht
  bekannt", and under „Setzt EU-Recht um" every entry is, with „Ob er
  EU-Recht umsetzt, ist nicht bekannt". Until then both dropped it in
  silence. `/suche` names it too, in the list's sentence
  (`landWithoutNumberGaps`), and where nothing else matches says „Sonst
  passt nichts zu …", not „Nichts passt". It is open, though no count holds it: where a
  Land's count is 0, the choice does not say that none is open, and the
  words for none leave the Land out as they leave out an unread one
  (`laenderOpenEmptyDe`); where no Land is left to say them of, the box on
  `/laender` says the failure (`laenderOpenBoxWithoutRows`). „Nicht im
  Monitor": carrying a Tirol draft under its number is our rule for every
  such entry, and „Nicht veröffentlicht" would claim a number that may
  well stand in the Landtagsevidenz. Only an entry with no link at all, in
  it or around it (`hasNoLink`), is named so: a link that leads elsewhere,
  a Landtag link without a number, or a link whose address the reader
  cannot read still fails, as a new markup, not a late number. A Landtag link outside the entries is no sign
  of one: the list of 23.10.2026 holds one under „aktuelle Fassung". A
  list whose entries all lack their link reads too: Tirol's list held one entry on 17 of 23 days
  in December 2026, and failing a list with no numbered entry would take
  Tirol offline whenever its one new entry came late. The price: if Tirol
  dropped every link at once, each entry would stand as a sentence and no
  alarm would fire. The state reads `ok`, so the Uptime probe opens no
  issue. Rejected: a provisional page keyed by
  title and Fassung (a second id scheme for a rare case, an address that
  changes and a feed item seen twice once the number comes, and no
  document to link), and waiting for the Land (all of Tirol „Nicht
  lesbar" meanwhile).
- **Precision before coverage.** A § of a Land's Textgegenüberstellung is
  shown only where RIS confirms its current wording on the document's date
  (≥ 0.98 word match) or the § is new; the rest is withheld and counted
  (§12.45, §12.52). The match runs both ways for a § printed unchanged and
  without omissions: it must also hold every word of RIS's law text, from
  its first to its last, numbers and citations included (`cutShort`,
  `risLawText`, 19.11.2026), or a § cut short in both columns reads
  „unverändert". RIS's notes, fields and headings are not its law text, nor
  is the § designation Wien's records lead the first Absatz with
  (`<gldsym>`). Not seen: a § printed with omissions, the § heading, and a
  new text lost only where it differs, so that both columns read as the
  old. An omission is read as the Land prints it: Salzburg marks an
  unchanged Absatz or Ziffer by its bare designation („(1) (2) …",
  „1. 2. …"), read as „…" for Salzburg only, and only where the next
  designation follows or a pair ends the § (14.11.2026).
- **The left column of a changed Land § is held by RIS alone, at 98 %**
  (21.11.2026, measured, no rule): a misread number, word or citation in a
  stretch both columns share passes in three of four one-column cases
  (Oberösterreich, Tirol) and in one of four two-column ones.
- **A Land's Textgegenüberstellung confirms text, it never supplies it**
  (12.11.2026), as the Bund's annex does. A § it shows as changed or new is
  held against the draft's own Gesetzestext with the Bund's thresholds,
  unchanged; where part of its new text is not in the draft it is withheld,
  said as the monitor's own finding. Below the word floor nothing is said. A
  draft that could not be read disarms the rule, and the answer is not
  stored. Kärnten is not asked: its right column is the Novelle's
  instructions. Extraction noise is answered in the reader, never by
  loosening thresholds.
- **Kärnten's instructions below a whole Absatz are carried out by the
  Bund's engine** (13.12.2026, `landTguKaerntenWording.ts`). A § such an
  instruction touches goes with every instruction on it to `kons/novao.ts`
  and `kons/lawApply.ts`, on the left column's § read into its Absätze,
  Ziffern and Literae. It is shown only where the tree gives back the
  printed words in order, every line is read, every verb outside the quotes
  has its operation and every „Abs.", „Z" and „lit." an address, a range
  („bis") an operation that spans one, a punctuation mark named in words an
  operation that holds one, the engine refuses nothing and its plausibility
  guard passes. Refused besides: new text that carries an instruction of
  its own or runs past the column's edge (the page cut it off), a § in
  force with an Absatz run on into the line before („sind.(4) Die"), and
  replacing, repealing or adding behind the last unit of a list whose lines
  come back to the margin, where the column does not tell the unit from the
  Schlussteil. Anything
  else stays out as `wording`, never guessed. No second text holds the
  result at draft time, unlike the Bund's Lesefassung
  (`docs/decisions/lesefassung.md`); every such § carries „nicht geprüft",
  as every changed Kärnten § does. Held once against RIS's later versions
  of each § (Measured figures); each of the eight kinds of error that check
  found is closed, by the tree's reading or a refusal above. The branch's
  review read every § that differs from RIS by hand (13.12.2026: 39, then
  the remaining 116) and found eight shown wrong, of four kinds (a range of
  sentences read as its last sentence, the run-on Absatz, the cut-off
  text, a comma named and left standing); each is closed by a refusal
  above. Three of them had slipped past the first two refusals: „zweiter
  bis vierter Satz … durch folgende Sätze ersetzt" (a replacement „durch
  folgende" spans a range only where it replaces units), and a Beistrich
  placed by a quoted word („nach dem Wort „Wild“ der Beistrich und die
  Wortfolge „…,““), where the Wortfolge's own comma had passed for it.
  Not counted as errors, because the page compares each side of a § as
  one running text: a payload's Litera after a lead-in without a colon, or
  its Schlussteil, filed in the unit before (four §§). The harness is
  `scripts/harness/ktnWording.ts`. The reader's own heads still decide the
  whole-§ and whole-Absatz kinds: the rejected alternative below stands.
  Where the engine carries out a whole-Absatz instruction on a § it
  composes, its reading must name the Absätze the reader's head reads, the
  same way, or the § stays out.
  Both read an Absatz printed off its indent alike (`absatzOffIndent`):
  „(6)" at the margin or set in further opens the next Absatz where its
  number follows the open one's and the line before ends a sentence. Until
  13.12.2026 the whole-Absatz path took it as the open Absatz's text, so
  „Abs. 5 lautet" would have replaced both; over the 121 cached
  Textgegenüberstellungen it reached no § shown (of the 13 §§ whose left
  column prints such an Absatz, six are composed below the Absatz, one is
  repealed whole, six withheld for other causes).
- **The right column is held word for word where the draft quotes the
  wording** (20.11.2026, `landTguStrict.ts`). The bag rule cannot see a
  wrong word, a changed number or a lost sentence. So a § is first aligned,
  in order, with the payloads of the draft's instructions for it; a stretch
  quoted in an instruction's line must stand in the column as one stretch.
  A number is a word, one word is a finding, and only typography is
  normalised (case, quotes, dashes, punctuation, a broken word, where a
  space stands). Where the two differ the § is withheld as `draftDiffers`,
  said without saying whose deviation it is. A § that cannot be held this
  way — no instruction names it, a quotation's role is not read, a payload
  for several §§ without designations — is never passed for having been
  asked: the bag rule decides, and the harness counts it apart. Rejected: a
  tolerance of one or two words (a Wien fine „3 000"/„2 500" is one word).
  Open: the Tirol font residue („fl" for ß) is answered in this module, not
  in the reader.
- **What the draft check takes for the draft's on the Länder** (21.11.2026):
  a single new word only where an instruction quotes or prints it, never
  from its address; a part of a quoted wording only where the whole stands;
  a block after a line that runs on (`RUNS_ON_RE`) opens no § in a payload;
  and where the draft's wording for the § is missing, the § differs, even
  if the rest is written elsewhere. Blind spots: a seam word shared with old
  text, a one-word quotation that stands again inside a payload, a payload
  word the alignment finds again further down; of the RIS check, a heading
  lost in both columns.
- **A Land's § whose new text the draft check did not hold carries „nicht
  geprüft" at the §** (21.11.2026, `notHeld` in `landTguGuard.ts`), decided
  on the server, the reason said once per law. An unread draft marks every
  changed § and keeps the answer out of the cache. A § the check objects to
  is withheld there (`draftDiffers`), not marked: the second pill („nicht
  bestätigt", `docs/decisions/draft-check.md`) is the Bund's.
- **„Entfallen" only where the draft says so.** An empty right column can be
  text the reader missed (§12.52). „Entfallen" in Oberösterreich's
  one-column form and in Tirol's is not held against the draft (21.11.2026,
  measured): all 42 removed §§ are real repeals, 14 of them in forms
  `draftDeletes` cannot read (a division, a range, a renumbering). Nor in
  Vorarlberg's (03.12.2026): every „neu" and „entfallen" of its five
  drafts read against the instructions by hand, all backed.
- **A one-column Textgegenüberstellung shows the changes as the Land marks
  them** (03.12.2026, `landTguMarks.ts`, `withDocumentMarks`): Oberösterreich,
  Tirol, Vorarlberg. The words the Land leaves unmarked are fixed, and the
  word diff no longer aligns across them: where several instructions met in
  a sentence it showed kept words as new, and the draft check withheld the
  § (Vorarlberg's Landesbedienstetengesetz § 57). Inside a stretch the Land
  strikes and writes anew the word diff still says which words differ. The
  marks are taken only where they rebuild both compared texts word for
  word; elsewhere the diff stays. Rejected: the marks as blocks — a struck
  and rewritten sentence where the draft changes two words put „nicht
  geprüft" on 21 sound §§.
- **A division heading printed at the start of a §'s new text is no text
  of it for the draft check** (03.12.2026, the maintainer's decision;
  `LawDiffUnit.leadingDivision`, `divisionLayout` in `landTguGuard.ts`), as
  the Bund's annex reads one: the draft's reader leaves quoted division
  headings out, so no wording held them, and the § was withheld for its
  heading alone. The heading is shown unheld, without a Vermerk; only where
  its words stand exactly where the text opens.
- **What a draft's instructions change and the comparison does not print
  is withheld as `unprinted`** (21.11.2026, `unprintedInstructed`), only for
  a law the comparison holds and never for an anchor („Nach § N wird …
  eingefügt"). A law the comparison has nothing of is not listed: it may be
  printed under a new name. A missing Textgegenüberstellung is „Nicht im
  Monitor" with what was searched, never „Nicht veröffentlicht" on titles
  alone.
- **A document a Land files as the draft but that is not one is not read as
  the draft;** the page says so (§12.63). Among several candidates the
  content decides, not the title: where the first holds no law text, the
  first of the next that does is the draft (at most eight read, a failed
  read fails the choice); where none does, the first stays (14.11.2026).
- **A Land draft's own documents are told from the Vorlage's by one rule**
  (20.11.2026, `draftExplanationsDocument` in `texts/read.ts`): Kärnten and
  Tirol list „Regierungsvorlage, Erläuterungen" in the draft's record. An
  answer that rests on a failed read of the draft's PDF is served and not
  kept (`onlyComplete`), as the Bund's is.
- **A Landtag's motions are read once per Landtag period, and every
  window cuts from those reads** (branch review, 19.12.2026;
  `server/utils/laender/antraege/antraegeService.ts`, `outcome.ts`). Until
  then each span asked was a cache key of its own, held 30 minutes, and
  each refresh read every period it touched with every motion page: 70 to
  95 requests per Land per half hour (Vorarlberg 72 on 19.12.2026, 50 of
  them for motions before the span). Now a reader reads one period
  (`AntragPeriod` from `LAND_PERIODS`) and the service keeps it per Land
  and period: the running period fresh three hours, then stale up to six
  while it refreshes (motions move at the pace of the Landtag's sittings);
  a closed period a week, stale to two. A read that fails is held 30
  minutes per Land and period and asks nothing meanwhile; a 403 keeps the
  pacer's own two hours. Each reader names the first period it follows
  (`floor`: Burgenland XXII, Niederösterreich XX, Oberösterreich XXIX,
  Salzburg 16, Steiermark XVII, Vorarlberg 31, Wien 21); a window before
  it asks nothing and says „Nicht im Monitor" with that period's first
  day. Burgenland's XXII is read down to the first item on the register's
  old page form, a stub that sends a browser on (22 - 859 of 2021), and
  the answer says from which day the period is whole. A read past the
  list's eight seconds is `pending`, not `unavailable`: the list asks
  again. Where RIS's index of Landesgesetzblätter does not answer, the
  answer says so and joins nothing, never silently; where the drafts'
  join misses its three seconds, the motions tied to a law stay out of
  that answer rather than stand beside the draft's row. The list and a
  motion's page join over the same whole period. A motion's page reads
  only the periods its id names (Wien's names none, so both of its
  followed periods) and answers 404 where none holds it, 503 while a read
  is on its way or did not answer, 502 („nicht lesbar") where a register
  answered and could not be read. A new Landtag period is read only once
  it stands in `LAND_PERIODS`; until then its motions are missing, said
  by nothing (`watch.md`). The service asks the readers of Burgenland,
  Oberösterreich, Steiermark and Vorarlberg (`LAND_ANTRAG_READERS`,
  `closedSources.ts`; the first two not from 24.12. to 26.12.2026): the
  other three stay in the code (`ALL_LAND_ANTRAG_READERS`), and their
  Länder answer `notFollowed` (`foundations.md`, „A publisher is asked
  where …").
- **A motion's state passes only in the forms read** (branch review,
  19.12.2026), as a Landtag's vote does (next entries): Burgenland's
  Beschluss as a vote word, with Klubs only from `BGLD_KLUBS`, else
  „Beschluss" alone; its committee report dated by „Zuweisung an
  Landtag", not by the plenary's later step; an adjournment as „Im
  Ausschuss vertagt", never the committee's reason. Niederösterreich's
  „Behandlung im Ausschuss" is open, no report. Oberösterreich's
  Abänderungs- and Zusatzantrag steps set no outcome of the motion. Wien's
  Erledigung passes only as a vote word, and a motion of a closed period
  without one is `unknown` with the register's last word, never „erledigt"
  at the period's end; Wien reads the next period's Gesetzesentwürfe for a
  period it reads, where a motion's outcome can stand.
- **A motion's Klub has one name on the site, whatever its register writes**
  (26.12.2026, `klubNameOf` in `shared/utils/clubs.ts`): Vorarlberg's
  register prints „VP; FPÖ; ÖVP", and the Greens stand as „Die Grünen",
  „Grüne" and „GRÜNE" across the Länder. A spelling is mapped only once it
  has been read in a register; a vote's words stay the record's own.
- **Landtag motions name the party only where the committee report does;**
  the members who move them are not named: a motion is a group's act
  (§12.61; since 08.12.2026 the rule for every Landtag document is `legal.md`,
  „A holder of public office is named …", which replaced „No deputy of a
  Landtag is named"). In Land submitter data only
  unambiguous organisation and authority abbreviations are expanded (§12.64).
- **A Landtag's vote stands in the record's words, and where the monitor
  has none, the row says why** (05.12.2026, `landVoteGapDe`,
  `LAND_VOTE_GAP_DE` in `shared/utils/laender.ts`). Once a Beschluss is
  known the row „Abstimmung" stays. The lead word by evidence: „Nicht im
  Monitor" where the monitor does not read the place the vote is published
  (Kärnten, Tirol's plenary, a law page from RIS: the Landtag's protocols),
  „Nicht lesbar" where it read the document that carries the vote and found
  none (Salzburg's report, Steiermark's Beschluss), „Nicht veröffentlicht" only with proof that the
  Land publishes no vote — no Land has given it. A committee's vote is its
  own row, „Abstimmung im Ausschuss", never the plenary's (Tirol,
  `tirolCommitteeVote`). A deputy is named for their own act (08.12.2026,
  `legal.md`, „A holder of public office is named …"): Tirol's rapporteur
  stays in the committee's step (`tirolDecisionText`), Salzburg's deputies
  without a Klub stand by name after „der Abg. ohne Fraktionszugehörigkeit"
  (`checkedVote`). From 05.12.2026 until then both were cut
  (`withoutRapporteur`, `withoutDeputies`). Only the forms read are passed:
  a Tirol decision that names a person outside the rapporteur's clause is
  cut after its vote, and a Salzburg vote with any word that is neither a
  vote's, a Klub's nor a name after that phrase is said as „Mehrstimmig"
  alone. Steiermark's vote is read from the head of the Beschluss the
  chain finds in PALLAST (17.12.2026, `stmkVoteOf`), by Klub only: „Der
  Beschluss wurde einstimmig angenommen." → „Einstimmig", „… mehrheitlich
  (mit den Stimmen von FPÖ und ÖVP) angenommen." → „Mehrheitlich (mit den
  Stimmen von FPÖ und ÖVP)", and a vote taken per part of the law (one
  sentence per part, „– hinsichtlich der restlichen
  Novellierungsanordnungen –") as the parts joined by „; ", as
  Oberösterreich keeps a split vote. Every such sentence must be of these
  forms, its Klubs among the Landtag's (`STMK_VOTE_KLUBS`) and its part of
  the law made of articles, numbers and their joining words
  (`STMK_PART_WORD`); anything else, or a vote word outside them, gives no
  vote, and the row says „Nicht lesbar" — never half a vote, never a name.
- **Where the Landtag publishes the text it passed, the Vorlage is held
  against that text, not against the Kundmachung** (12.12.2026; for Tirol,
  without effect since 15.12.2026, first entry above; for Steiermark since
  17.12.2026, the Landtagsbeschluss's „Gesetzestext", entry „Steiermark is
  followed through its Landtag" below; `LAND_PLENUM_TEXT` in
  `shared/utils/laender.ts`, `texts/stations.ts`).
  The station is `plenum`, named „Plenarfassung" as the Bund's: one word
  for one thing. Tirol's record links „Gesetz nach Beschlussfassung im
  Landtag am …" at the plenary's step; the pair Vorlage → Plenarfassung
  takes the place of Vorlage → Kundmachung, which mixes the Landtag's
  changes with the editing for publication (filled-in LGBl. numbers, a
  missing dot after an instruction's number), and no Plenarfassung →
  Kundmachung is offered, which would show the editing alone. A Tirol draft
  whose record links no decided text keeps Vorlage → Kundmachung, and its
  „Methode" says so. Anlagen a record files apart („Regierungsvorlage/
  Anlage 1", „… - Anlage 1"; 2 of 20 decided texts, each with the Vorlage's
  own) are linked above the comparison under a „Nicht im Monitor" note,
  which says it compares the law text without them, each by its short name
  („Anlage 1") under its text; no step renders them, and no reader opens
  them, in this pair or in any other. Kärnten publishes the Landtag's
  Beschlüsse too and can join by its entry, once measured. Rejected: the
  pair beside Vorlage → Kundmachung (two answers to one question), and not
  offering it where Anlagen stand apart (the fallback is as silent about
  them).
- **The title search takes no law passed on or before its draft's Frist**
  (04.12.2026, `lawDecidedAt` in `lgblSearch.ts`): a Landtag does not pass
  the outcome of a Begutachtung still running. The day is RIS's
  `BeschlussDatum`, else the title's „Gesetz vom …"; the two agree on 850
  of the 851 laws that carry both. Laws only, and only where the draft has
  a Frist (rejected alternatives, below). A law that matched the whole
  title and was passed too early ends the search: the looser one without
  the title's brackets would find another law. Such a law is no candidate,
  so a find can become the single one (`unique`).
- **What keeps the Länder's drafts for hours drops them once their
  Kundmachungen are decided otherwise** (26.12.2026, `onCurrentVerdicts` in
  `verdicts.ts`, `tests/landVerdictsKept.test.ts`). A list waits two seconds
  for the decisions by text about the title search's finds and says the bare
  search until they are in; it asks again with the next request. The EU map,
  the Bund-zu-Land map and the newest laws on `/laender` took such a list
  for a whole one. Seen on the live site an hour after a restart, on 14 EU
  acts read of the 21 with a Salzburg draft: all nine drafts with a
  Landesgesetzblatt stood undecided while the Länder's list had decided
  them, sbg-35707 as „Kundgemacht" by LGBl. Nr. 143/2026, which is
  sbg-35491's. Each now keeps with the drafts which decisions they rest on.
  That covers a decision that failed and a draft newer than the last
  decisions, too: a later build that decides them sends the kept answer away.
  - Rejected: keeping an undecided answer a minute. The decisions take
    minutes after a restart (Salzburg's 157 s for 144 drafts, measured with
    replayed answers), every assembly meanwhile waits its two seconds, and
    a draft's page waits one for the map: most would have lost their related
    drafts and their link to the Grundsatzgesetz, without a word.
  - The price is one assembly: the next reader after such a build waits for
    it, twice after a restart (Salzburg, Oberösterreich).
  - A kept answer is as good as the lists, not better: a build whose reads
    failed loses a decision for a while, and the kept answer follows it.
  - Decisions by text alone. A title search that failed leaves „nicht
    abrufbar" in the kept answer until it expires.
- **Burgenland's own line says what became of a draft, held against the
  titles** (26.12.2026, `bgldKundmachung.ts`). The archive prints
  „Beschluss des Landtags, vom …, LGBl. Nr. …" under a closed draft, for a
  Verordnung „Beschluss der Landesregierung" or „Verordnung des
  Landeshauptmannes"; the reader dropped the line until then, and every
  Kundmachung was the title search's. Now:
  - **The line stands, but not blindly.** Eight of the 714 lines whose
    Landesgesetzblatt RIS holds name another draft's: five the number
    beside the right one, three an earlier or later one of the same matter.
    A line gives way only where a rival's title fits the draft better, and
    a tie is the Land's. The rivals are the title search's find and, only
    where the named one is about another matter, the Landesgesetzblätter
    decided on the day the Land names: that day without the other matter
    replaced two right lines. What replaces a line is the monitor's
    finding (`via: 'suche'`), and the page names the number the Land gives
    (`LandStage.named`).
  - **A draft without the line keeps the title search** (67 of 1,166, 32
    of them of 2026: the Land adds the line months after the
    Kundmachung, so the archive of the year just past is read again after
    six hours, not after a week). RIS not answering, a number from 2015 on
    that RIS's index does not hold (a misprint, or newer than the index),
    and a line in a form not read are `unknown`, never „no Kundmachung"
    and never „not in RIS". The last says „gerade nicht abrufbar" like the
    others, though it is our reading that failed: no line is in such a
    form, and a second state for all lists would serve none.
  - **Only what a source names is a station** (`LandDraftDetail.enacted`).
    A law's way comes from RIS's fields about the Landesgesetzblatt
    (Regierungsvorlage or Initiativantrag, report, Beschluss), as on a
    law's own page, and the shared rail rule that marks a Vorlage reached
    behind every Kundmachung does not hold here: six drafts came to the
    Landtag as an Initiativantrag. A Verordnung passes no Landtag; who
    enacted it and when is a row before its Kundmachung, credited to the
    Land, whose line names the body. What RIS files as a law was passed by
    the Landtag, whatever the line says: one of 1,099 names the
    Landesregierung for a law (LGBl. Nr. 84/2024).
  - **Before 2015 RIS holds no Burgenland Landesgesetzblatt:** 385 drafts
    show the Land's number and file, and the page names what is missing
    (the day of the Kundmachung, a law's way into the Landtag).
  - **The day of the Beschluss is RIS's for a law** (seven of 306 lines
    misstate it); for a Verordnung, which has it in its title alone, the
    later of line and title that is not after the Kundmachung (they differ
    in three of 408).
  - **Entwurf → Landesgesetzblatt is not offered yet**
    (`LAND_LGBL_NOT_COMPARED`), and the page says so. Since 26.12.2026 both
    sides are read for all 205 pairs measured, but in two fresh random
    samples of 20, read by eye against both documents, two pairs each still
    show as new or as gone what both documents print („Measured figures").
    The bar for switching it on is at most one in 20. What is left is not
    the reading alone: two texts of one § that `diffAtSamePlace` does not
    pair, a table's header, a word broken in a cell of the
    Landesgesetzblatt, and a passage the draft prints without a §. The
    harness still compares it (`pnpm harness:bgld-archive -- --details
    <dir>`, then `landStations.ts --server <dir> --land bgld`), so the entry
    goes when the figures allow it.
- **Oberösterreich's Verordnungsentwürfe come from its list and its archive,
  and one Landesgesetzblatt carries out one of them** (26.12.2026,
  `ooeVerordnungen.ts`; the figures below). The Land keeps the closed ones
  on a page per year since 2017, built like its running list. Not every
  one: the draft of the Oö. Fischereiverordnung with the Frist 16.04.2024
  (`v528628`) stood on the running list on 22.10.2026 and stands on none of
  its pages on 26.12.2026.
  - **A draft is told by the nesting, not by its Frist.** The entry with the
    draft's PDF is the draft, the entries inside it are its documents. 18 of
    151 entries name no Frist; the reader before it took them for documents
    of the draft above.
  - **No Frist, no period.** 14 drafts name neither start nor Frist. They
    have a page and are counted beside the list, and no day is guessed from
    the archive's year: it is the year the Land filed the draft under, and a
    Frist of November 2024 stands under 2025.
  - **A revised version belongs to its original** where the Land says so
    („Überarbeitete Version der nachstehend angeführten Verordnung") and the
    two titles agree: its files stand among the original's, marked so. One
    whose original the page does not list is a draft of its own, with the
    Frist its own remark names. The page says either (`revision`): a row
    after the Frist, that the two texts are not compared; or, in the
    Entwurf's place, that the text that was in Begutachtung is not
    published. No day is given for the revision, since the Land names none.
  - **Only what the Land opens with „Hinweis:" is its remark.** It is shown
    as „Hinweis des Landes", quoted. Any other grey text is left out and
    logged with the entry's id alone (none so far but two short titles in
    brackets).
  - **A file belongs to the latest entry that links it.** The Land files a
    new draft's PDF under a name already in use, and the older draft's link
    then opens the newer one's text. Of two drafts with different Fristen
    that link one address as Entwurf or Erläuterungen, the higher link id
    (it rises with each new entry) keeps it, and the other's page says that
    the address holds another draft's document; the reading for the EU act
    and the Bundesrecht goes on without that text and says so
    (`landReplaced.ts`). Only a shared Frist counts as sharing on purpose,
    never two missing ones. Right for both addresses read. Not seen: a file
    overwritten by a draft no page lists any more, and one replaced under an
    older entry. The Land does change an entry in place: 276206 (Frist
    10.05.2022) has a lower link id than 276224 and 277100, whose Fristen
    are earlier. A shared address where the lower id holds the newer file
    would name the wrong one of the two; the rule stays, since the page
    holds nothing better to tell them by.
  - **No Stellungnahme is published under a Verordnungsentwurf**, and the
    page of a running one says so. One would be counted and never listed by
    its title (`statements.ts`). „Fachliche Stellungnahme" (`v194074`) is
    none: its link id lies in the unbroken run of the draft's own files, so
    it was filed with the draft. It names nobody and stands among the
    documents; only that bare label is taken so.
  - **One Landesgesetzblatt, one draft** (`ONE_DRAFT_PER_LGBL`), for
    Oberösterreich alone. The Land names no Kundmachung under a Verordnung,
    so nothing on its pages contradicts a wrong find. Of two claims the
    better title keeps it, at a tie the nearer Frist, and the other draft
    searches on without it; finding none it says „keine Kundmachung
    gefunden", never the doubtful one. Both double claims were wrong finds,
    and both drafts then found their own. The Gesetze are not touched: the
    Landtag names theirs. Where a Verordnung had two Begutachtungen, one
    of its two drafts will lose the find; of the seven such Verordnungen
    since 2017 none did, since the search does not reach the first draft
    (six undated, one more than two years before the Kundmachung). As a rule
    for every Land it stays rejected (head of `lgblSearch.ts`).
  - **What it costs:** eleven pages cold, one after the other, under one
    deadline for all of them (31 seconds, `readDeadlineOf`). Past it the
    archive counts as not read, and the pages under way fill their caches
    for the next request. A settled year is held a week, the year just past
    and the running one for two hours.
  - **Who waits for it.** The tab „Frist läuft" and the running lists never
    ask it (`open`). A listed draft's page gives it 1.5 seconds, as any
    other extra; the whole list and an archived draft's page wait up to the
    deadline. The search for the Landesgesetzblatt, which needs the whole
    list, is asked only where it can answer: not for the running tab, not
    for a running draft, not for one without any date. A closed draft's page
    waits for it 31 seconds at most, then says „Gerade nicht abrufbar", and
    the search goes on behind.
  - **Either place may fail alone.** A draft's page needs the one that holds
    it; a draft neither answer holds is „gerade nicht abrufbar" while one of
    them is missing, and gone only where both were read.
  - **An archive that does not read takes nothing with it.** The archive's
    drafts are missing then, all of them, and a sentence of their own names
    it wherever the Land's drafts are listed (`LandUnreadEntry.archiveOf`,
    the way of Vorarlberg's pages). The Gesetzesentwürfe, their laws and the
    listed Verordnungsentwürfe stand. Until 26.12.2026 (never deployed) one
    failed page took the whole Land off the lists and every law its draft.
    No Verordnungsentwurf is searched for in the Landesgesetzblatt
    meanwhile, for the missing draft can be the one it belongs to; each says
    „Gerade nicht abrufbar", and that answer is kept five minutes, not a
    day. The lists' own map of what the draft pages decided
    (`landVerdictMap`) counts as incomplete meanwhile, too: kept six hours,
    it would have shown a refuted find after the archive was back. „Zuletzt
    Gesetz geworden" names no such archive: it holds no law.
  - Our own copy of the Länder's documents leaves the archive's out
    (`fromArchive`, `deploy/bin/laender-archive.mjs`): the Land keeps them.
- **Steiermark is read through PALLAST's REST interface, with its Frist
  since 14.12.2026 at the latest** (07.12.2026, `steiermark.ts`). The web
  pages answer the monitor with 403 since 25.11.2026; the operator named
  the interface as the way (auf Anfrage, 01.12.2026). It gives the search,
  a draft with its Beilagen, and each Beilage; its `uuid` is the web page's
  `ref`, so numbers and links stayed. The Frist is `datEvaluation`, left
  out by mistake on 07.12.2026 and delivered with the interface's next
  version (3 of 3 drafts read on 14.12.2026, one of the XVII. GP; a
  recorded answer is the fixture). A Beilage labelled only „Stellungnahmen Teil N"
  (a number, a range, the bare plural) bundles several Stellungnahmen
  (zip files, 14.12.2026): it is counted as a file, never as a submitter,
  never opened, and the page names it in the list's head or, alone, in
  the rows' place (`statementBundles`); a label with anything after the
  part goes to `classifySubmitter` as a single Stellungnahme. A draft of the XIX. GP that comes
  without it is `fristUnknown`, a closed period's keeps the
  Frist stored from the web pages (`stmkPastStore.ts`) or is closed with
  its period. The search names no count and will not (its shape is fixed
  for other users); it is asked without `pageSize` and `first`, as the
  operator advised, and answers a period whole (40 and 90 rows, the same
  as paged, 07.12.2026). The gate: every row a Begutachtungsverfahren with
  a UUID, none twice, at least one. A
  connection dropped without an HTTP answer is tried again twice at the
  usual pace: the resets come from the Land's network, not PALLAST, and the
  operator asked for retries (auf Anfrage, 07.12.2026). An HTTP answer is
  never retried; a 403 still pauses two hours. Rejected: the Frist from the
  cover letter's PDF, a parser made useless the day the field is filled.
- **Steiermark is followed through its Landtag on a draft's page: the
  Vorlage by its title and by the Geschäftszahl's Akt, the Beschluss by
  the Vorlage's EZ, the Landesgesetzblatt by the Beschluss's day**
  (17.12.2026, `stmkLandtag.ts`). No document names another: the
  Begutachtung's answer names no Vorlage, the Vorlage no Begutachtung.
  Two routes find the Vorlage, each on its own (`stmkVorlageOf`):
  by title, the first law Vorlage filed after the Begutachtung began,
  within 365 days, whose title equals the draft's once both are
  normalised (`stmkTitleKey`: no „Entwurf eine[rs]" lead, „Gesetzes" →
  „Gesetz" at the start, a number glued to its word set apart,
  lower case, other signs one space), and not filed after another
  Begutachtung of the same title began (a Begutachtung held twice,
  ABT10-110898/2017-22 and -32, one Vorlage EZ 1923/1); by Akt, a Vorlage
  one of whose Akten (`stmkAkten`: a Geschäftszahl can list several) is
  the draft's, filed after the Begutachtung began, its title not foreign
  (`stmkTitleCheck`: at least one distinctive word shared), no other
  Begutachtung of the Akt begun between, not taken by another draft's
  title route, and of sibling Begutachtungen begun together the one whose
  title grades better (ABT06-530/2020-23 and -31; alike, neither) — the
  earliest left, by day, not by Stück (ABT04-6767/2014-134 of 09.10.2017 →
  Vorlage -126 of 25.10.2017). The same Vorlage from both, or one route
  alone: found, with the route kept (`titel`, `akt`, `beide`). Different
  Vorlagen, or two of one day: none is taken, the page names their EZ
  („Nicht lesbar"). Neither: the page says the monitor found none, never
  that there is none. WHY TWO ROUTES (measured on the full read of the
  three periods, 17.12.2026): the Akt alone missed much and was once
  wrong. The Verfassungsdienst often runs the Begutachtung under its own
  Akt and the department files the Vorlage under another (Leichenbestattung
  ABT03VD-7413/2012-23 → EZ 3379/1 ABT08-75344/2018-71); a draft's
  Geschäftszahl carries typos („ABT10-44177/201-87", „ABT03VD-1404-2012-171";
  not repaired); and the Akt gave the Fleischuntersuchungsgebührengesetz
  draft ABT03VD-113394/2017-19 of 2018 the Akt's Vorlage of 2022 (EZ
  2253/1), while its own, EZ 2685/1 of 20.09.2018 under the same title,
  was filed under ABT08-43943/2017-90 — that draft is now ambiguous. The
  exact title, first after the start, chose the Akt's Vorlage 118 of 119
  times where both could answer; the one other time it was right. Lag from
  start to Vorlage: median 62 days, 90 % within 148, at most 1,257 (an
  Akt-backed Landesgrenze). The Beschluss is the document of type
  BESCHLUSS under the Vorlage's EZ whose title is not foreign to the
  Vorlage's, one of the same law before one merely like it (an EZ also
  holds the Entschließungsanträge moved on it); its „Gesetzestext" is the
  text the Landtag passed, and the page holds the Vorlage against it
  (`LAND_PLENUM_TEXT.stmk`, „Plenarfassung", as Tirol's was). The
  committee's „Bericht (§ 36 GeoLT)" stands under the same EZ and is not
  read (`LAND_COMMITTEE_TEXT.stmk`: `reportNotRead`). The Vorlage's own
  „Erläuterungen" (a Word Beilage) stand on the Vorlage's step
  (`LandProcedureStep.explanations`): linked in „Die Regierungsvorlage"
  under the Vorlage, credited to the Landtag, and read by the
  Begründungsvergleich for the Vorlage's side, its credit line naming
  them (17.12.2026: until then it read the Vorlage's law text for them and
  said „Nicht lesbar … keine Erläuterungen"; EZ 1409/1's read as 43
  entries, 41 tied to their §§ by „Zu Z 4 (§ 9):"). Not among the draft's
  documents, as Kärnten's „Regierungsvorlage, Erläuterungen" are: there the
  Land publishes draft and Vorlage on its own pages, here the Landtag
  publishes the Vorlage, and the draft's list carries the Land's credit.
  The Begründungsvergleich's answer is keyed by the Vorlage's text and
  Erläuterungen too (in `land-reasoning`), or one cached before the chain
  was in stood for a day. The
  Landesgesetzblatt is the one law RIS dates to the Beschluss's day whose
  title holds 80 % of the Vorlage's words (`lgblOfBeschluss`, Kärnten's
  rule by RIS's `BeschlussDatum`), `certainBy: 'beschluss'`; then the page
  also compares the draft with the Kundmachung; the note under it names
  the Beschluss as found by the monitor in the Landtag and the Vorlage's
  title as the one searched (`lgblByBeschlussDe`; Kärnten's names the
  Beschluss the Land records and the draft's title). The vote stands in the
  Beschluss's head and is read by Klub since 17.12.2026 (`stmkVoteOf`, entry
  „A Landtag's vote stands in the record's words"); until then the row said
  „Nicht im Monitor".
  Where the join stops, the section of that station says why
  (`LandDraftDetail.chainGap`, its `kind` for the rail): a read not in yet
  „Gerade nicht abrufbar", our join deciding nothing — several fit, or the
  draft's Geschäftszahl unread so the Akt route could not start — „Nicht
  lesbar", a draft without the day its Begutachtung began not searched at
  all (both routes start from that day). A pure miss is a state of our
  search, no gap (maintainer, 17.12.2026): „Keine gefunden." in the
  Vorlage's row, „Keiner gefunden." in the Landtag's „Stand", each with how
  the monitor searches, without a lead word and set as plain text, not
  through `GapNote` (kind `notFound`); until then both opened „Nicht
  lesbar". The rail's Landtag row says „Beschluss:
  gerade nicht abrufbar" or „mehrere Beschlüsse, keiner zugeordnet" where
  the search did not answer or found several, „kein Beschluss gefunden"
  only for a miss; the rows past it say nothing, to a screen reader
  neither. A Beschluss whose Landesgesetzblatt index could not be read
  keeps its stage, and the Landesgesetzblatt row says „gerade nicht
  abrufbar".
  Both routes need every Begutachtung and every law Vorlage with its
  Geschäftszahl and day, which no search row carries, so everything is
  read once (`stmkLandtagIndexOf`): per period the searches for
  Begutachtungen and Vorlagen, every Begutachtung's answer and every
  Vorlage whose title names a law (`isLawVorlageRow`) — about 500
  requests, some 85 minutes at PALLAST's pace, one at a time. In the
  background, as the closed periods' drafts are (`stmkLandtagIndex`,
  started by the lists and by a draft's page, never waited for longer than
  three seconds), each fact on disk as it arrives (`stmkLandtagFact`): a
  fill a block or a restart breaks off goes on where it stopped. A single
  document PALLAST does not serve (404, 410, too large, refused by the
  gate) is left out and logged; a search, a block, an outage or an answer
  that is no JSON fails the index, to be read again (`stmkSkipsRead`).
  Every draft's find is worked out once per build (`stmkVorlageFinds`,
  16 to 25 ms for all 213; until then each list worked it out anew, some
  300 ms) and looked up by the lists and pages. A
  closed period's facts for good, the current period's documents for seven
  to thirteen days, spread by UUID (`stmkCurrentMaxAgeMs`), and gone from
  the disk at the next read of its file after that, as is what a period
  since closed left there; its searches for hours. The Beschluss is read
  only when a draft's page asks (`readLandDraft` with `chain`), never by
  the maps or the calendar file. Only a closed Gesetz is joined. The page's
  stage follows the lists' rule (`stmkStageOn`): the chain's stage over the
  title search's only where the title search found none, or where the
  chain's is the Kundmachung dated by the Beschluss. A list row takes the
  Vorlage from the index,
  where it is warm (two tenths of a second, `stmkListStages` through the
  reader's `listStages`), where the title search found no Kundmachung: the
  later of the two, never an earlier stage over a later (most matched
  drafts are law already, and a row that said „Gesetz geworden" would have
  dropped to the Vorlage); never the Beschluss, which only the page reads
  (`LAND_FOLLOWED_STATIONS.stmk`: Begutachtung, Vorlage, Landesgesetzblatt).
  A row whose Vorlage the index does not decide keeps the title search. Not
  in `all()`: there a stage would take the draft out of the title search
  that joins Landesgesetzblätter to drafts (`landJoins`).
  Measured on 17.12.2026: the search flag `indOnlyLaws` restricts the
  Vorlagen (43 of 136, 121 of 440, 103 of 412) but drops real law
  Vorlagen (three of the XVII. period, among them EZ 1496/1 „14.
  STLAO-Novelle"); a title naming „gesetz" keeps all it keeps and those
  three (47, 128, 114). Over the full read (213 Begutachtungen, 289 law
  Vorlagen; `pnpm harness:stmk-chain`), the rule finds XIX 32 of 41
  (both routes 24, title 6, Akt 2; 1 ambiguous, 8 none), XVIII 74 of 82
  (60, 4, 10; 7 none, 1 without a readable Geschäftszahl), XVII 69 of 90
  (36, 9, 24; 1 ambiguous, 17 none, 3 without one): 175 of 213. No
  Vorlage goes to two drafts. The Akt alone before (rule 2): 156, one of
  them wrong; every „aehnlich" Akt match read by hand was right (15).
  Rejected: the Akt alone (above); the title as the only key, strict or at
  80 % (renamed laws and the Akt's Vorlagen under changed titles); the
  Stück for order (it does not follow time); `indOnlyLaws` (it drops law
  Vorlagen); and reading the chain inside a page's request (a cold read is
  hundreds of requests).

### Reading a Land's PDFs

- **A Land's Word document is read where its PDF is, a line per
  paragraph** (17.12.2026, `text/docxText.ts`, `pagesOfBytes`): the Landtag
  Steiermark publishes the law texts of its Vorlagen and Beschlüsse as
  .docx only (the maintainer's decision: `fflate`, `word/document.xml`).
  Told by its bytes, a zip, and PALLAST's media type
  (`stmkReadableBeilage`; the bundled Stellungnahmen are zips too, and
  never fetched). The body alone: headers and footers („1 von 4"),
  footnotes and the document's properties, which name its authors, are
  never opened. A tab is a space („20.⇥Öffentlichkeit"), a no-break hyphen
  „-"; what Word does not print is not read (tracked deletions, hidden
  text, a field's instruction, a drawing's fallback copy). A paragraph Word
  numbers itself — by its own properties, its style, a style that one is
  based on, or, naming none, the default paragraph style — is refused, the
  whole document read as one without text and said „Nicht lesbar": its
  number stands in `numbering.xml`, and without it an instruction loses
  its „1.". None of the four documents read numbers so. A part over 4 MB
  (twenty times the largest read) is refused before it is inflated. Measured on the fixtures: the Seveso Vorlage reads as 6
  instructions, the StKBBG/StKBFG-Novelle's as 66 (44 and 22 in two
  Artikel); against the Beschluss's text 6 of 6 and 65 of 66 unchanged, the
  one change a „§" the Landtag added in § 33, read as editorial.

- **Vorarlberg's Textgegenüberstellung is read by colour and rule**
  (03.12.2026, `landTguColour.ts` over Tirol's flow, `landTguColourFlow.ts`).
  The form is decided once per document: ruled, where the coloured text
  stands underlined (5 % or more); colour only, where nothing is underlined
  but something is struck. A hue's side is the rule it keeps to; its rule
  must touch the character. A third colour (Vorarlberg's green: another
  draft's changes) withholds the § as `foreign`. The Steiermark's one-column
  form is read by the same rules (23.12.2026, next entry).
- **Steiermark's Textgegenüberstellung is read in both its forms**
  (23.12.2026, `readSteiermark`), told apart by the header pair, as
  Oberösterreich's are. One column in colour goes to Vorarlberg's reader;
  „Geltende Fassung | Vorgeschlagene Fassung", the Bund's template, to the
  Bund's (`landTguSteiermark.ts`), with the check stretch by stretch every
  Land has. The survey of 24.11.2026 had met five documents, all in one
  column; since the XIX. period of the Landtag 29 of 36 have two. Read as one
  column, the two ran together line by line and §§ the draft changes came out
  „unverändert", so the form is never guessed from the period or the date.
  What this form needs beside Salzburg's settings: a § opens only where its
  designation is alone on its column's line, because a table of contents
  prints „§ 5 Titel" on one; a division's heading both columns print alike is
  taken out of the § below it, because RIS prints it over the division's
  first § only, and one the columns print differently stays, because the
  draft changes it. PALLAST delivers PDFs alone: all 83 files fetched (57
  Textgegenüberstellungen, 26 Entwürfe) were PDF, so there is no Word file
  with tracked changes to read instead of the colours. Rejected: taking
  „§ 5 Titel" for a § outside the contents too — in the 29 documents it is a
  citation wherever it is no entry of a table.
- **What the measurement of Steiermark's documents changed for every Land**
  (23.12.2026). RIS sets parts of a text bold, italic or spaced („der
  <b>17. Juli 2024</b>, in Kraft", a species' Latin name), and the tags
  split the words beside them: `comparableWords` now drops them as it drops
  a superscript's. „[…]" counts as an omission as „…" does (`ELISION_RE`).
  A title's declined name is turned back into the one RIS knows („das
  Steiermärkische Baugesetz" → „Steiermärkisches Baugesetz",
  `amendedLawsOf`). Against the baseline of 13.12.2026 three §§ moved, all
  from withheld to shown, each read by hand: K-DRG 1994 § 168, Oö. Jagdgesetz
  2024 § 4, Oö. Umweltschutzgesetz 1996 § 1a.
- **A § is asked of the law the document files it under, and of no other**
  (23.12.2026, `attribute` in `landTguService.ts`). RIS is asked by that
  law's name and, where it knows none, by the §'s own words, which find a
  law under the name RIS has for it; a hit in another law the same draft
  changes is refused, and so is a hit where RIS has more of them than its
  first page shows (`paragraphByPhrase`), because the page proves nothing
  about the rest. The § is then named as not confirmed. Until then a § not
  found in its own law was tried against every other law of the package.
  The sentence that every designation of persons holds for all genders
  stands word for word in dozens of Steiermark's laws, so a package of 278
  pages showed three §§ under laws they do not belong to, one of them a law
  the draft does not change; with both rules the same §§ stand under their
  own. Over the cached documents of Oberösterreich, Salzburg, Wien,
  Vorarlberg and Kärnten neither rule moves a single §. A § the document
  files under no law is still looked for in all of them.
- **An official signature's stamp in the margin is no law text**
  (23.12.2026, `texts/signatureStamp.ts`). Steiermark prints „Das
  elektronische Original dieses Dokumentes wurde amtssigniert …" upright in
  the right margin; pdf.js reads it on the page's last line, inside the
  sentence that runs over the page's end, and 19 §§ were withheld as „weicht
  ab" for it. A page's text loses it by its wording, a page's runs by its
  wording and its place; 60 pages of 14 documents among 802 cached files
  carry it, all Steiermark's.
- **Steiermark's documents cost one call each, and the running drafts'
  comparisons are read ahead** (23.12.2026). PALLAST names a document's file
  only in the draft's answer, so each document took two calls at ten seconds'
  distance; the answer is now held in the process as long as the page's own
  reading of the draft and serves them all (`holdStmkAnswer`; since
  25.12.2026 the page's answer itself, one call less). A cold comparison
  took 31 s, so `prewarm-pages.sh` asks for those of the running drafts after
  the pages, nightly and after a deploy. For the nightly run to find anything
  to refresh, a comparison is fresh for 20 hours, not a day, and served up to
  two days (`landLawDiffService.ts`, 25.12.2026). A closed draft's first reader still
  waits; the comparison is a section of its own, and the page stands without
  it.
- **A Textgegenüberstellung's bytes are held a day under their URL**
  (13.12.2026, `texts/tguBytesService.ts`, `LAND_TGU_BYTES_TTL_S`), for
  every Land whose form is read. A comparison with a § unchecked for want
  of RIS is not kept (`onlyComplete`), and until then each view of it
  fetched the document from the Land again: during a RIS outage one request
  to Vorarlberg, Oberösterreich, Kärnten or Tirol per view. Now it is one
  per document and day; the pages are parsed fresh, so a reader's fix shows
  at once. The bytes, not the pages, because each Land loads its pages its
  own way. In the fetched layer, in a memory mount of its own (8 MB,
  `nuxt.config.ts`), so that a run of opened comparisons cannot push the
  RIS corpus out of `cache`; a document over 4 MB is read and not kept
  (measured: 2,2 MB the largest of 124). A failed fetch is not kept. The
  URL is taken from the list as last read, never from the cache, so
  Vorarlberg's condition holds (`foundations.md`): an old version's bytes
  are not read once the Land no longer links them. Where the address names
  a document by its label (Tirol's), a replacement under the same label is
  seen after the day, as the complete comparison is. Not chosen: keeping the incomplete
  comparison for minutes (`keepIncompleteFor`), which would show „nicht
  geprüft" for those minutes after RIS is back.
- **Oberösterreich's marks are read where the page puts each letter**
  (20.11.2026, `landTguPdf.ts` `textState`, `landTgu.ts` `placedCentres`).
  A run's width shared out over its glyphs put a letter after a space up
  to half a letter off and moved letters across the edge of an underlined
  and a struck stretch. The glyph positions come from the page's text
  operators, with the text state restored at Q; the estimate remains only
  where a run is not found letter for letter. An internet address
  underlined on its own is a link, not an addition. Rejected: computing the
  spaces from the run's leftover width, and anchoring at rule ends — each
  broke a § the estimate had right.
- **A misread font in a Land's PDF is repaired run by run** (21.11.2026,
  `repairMisreadFonts` in `texts/read.ts`): a font whose runs carry the
  Mac-Roman signs and no real umlaut or §. Its text is read unnormalised, so
  that its „ﬂ" is still the ß, and normalised afterwards as pdf.js would.
  The line-level repair (`repairMacRoman`) is a fallback. A „ß" standing
  alone before a number is a „§".
- **The draft reader drops only real division headings:** a Roman numeral
  in capitals with a capitalised title, never one the next word declines
  („des I. Teiles") or counts („I. Dienstklasse"), and never a line opening
  „lit.".
- **A bare „§ 8." after a line that runs on is the sentence's end, not a
  §** (19.11.2026, `RUNS_ON_RE` in `landTgu.ts`, in the draft reader and the
  Textgegenüberstellung reader alike): a citation the column wrapped
  („… gemäß" / „§ 8.") split the § it stands in. No test of the number's
  order: a contents list echoed before the law numbers below the § before
  it too.
- **Where a § ends in a Land's Textgegenüberstellung** (21.11.2026). A line
  that opens like a paragraph joins the sentence above only where that line
  runs on (`RUNS_ON_RE`) and the line is a cited § or a date, never a
  numbered list item. A heading of what follows closes the § before it: a
  Roman numeral with a letter („VIIa. ABSCHNITT"), Oberösterreich's bare law
  name after a sentence's end, in Kärnten a title line that opens a
  „(Kärntner … gesetz" bracket. An Anlage the document marks (struck,
  underlined, renamed) ends once, withheld with the annex reason, in every
  Land reader; one printed unchanged stays out.
- **A bare number is a page's own only at the page's edge** (19.11.2026,
  `pageLines` in `draftPdfLaw.ts`): a table value on a line of its own is
  law text. Salzburg's running head is known by its path or its save stamp,
  each line on its own, so a head wrapped onto two lines is no law text
  either.
- **A scan's text recognition is not text, in the text a Landtag passed**
  (12.12.2026, `isOcrPage` and `withoutOcr` in `texts/read.ts`). A page whose
  every glyph is drawn invisible (render mode 3 or 7) is the recognition a
  scanner's software lays over the image; read as a page without text, a
  scanned decided text has no unit and the comparison says „Nicht lesbar".
  Before, Tirol's 2025-5 showed 21 of 30 units changed for „Wettuntemehmer"
  and „LGB1.". Font names are no signal (ABBYY names its fonts as Word
  does). Measured over the 1,465 cached Land PDFs: invisible text in four,
  each a scan — Tirol's decided texts 2025-5 and 2025-445, a letter of the
  Kärntner Landtag, and 26 scanned ÖNORM pages behind ooe-2026-16124's
  Word draft. Asked for by the decided text only: elsewhere it would change
  that Oberösterreich draft's reading, which was not measured for it.
  The gap names the scan („… hat der Landtag als Scan veröffentlicht;
  maschinell erkannte Schrift vergleicht der Monitor nicht"), and the pair
  stays Vorlage → Plenarfassung: no fallback to the Kundmachung, whose
  comparison would mix in the editing for publication (maintainer,
  12.12.2026). Rejected the same day: falling back to Vorlage →
  Kundmachung once the decided text is read and found a scan.
- **The Landtag's certification ends the text it passed** (12.12.2026,
  `withoutCertification`): „Das verfassungsmäßige Zustandekommen wird
  beurkundet." at a line's start and the rest of its page (the signatures'
  place) are cut. Glued to the last §, it made four of the measured
  comparisons show a change that is none. The sentence stands in the 20
  decided texts read and in none of the other 1,445 cached Land PDFs. In 18
  of the 20 it is the last text of the last page, nothing after it (the
  signatures are no text; the other two are scans). A page with text after
  the certification's page is cut too, but counted among the pages not read
  (`droppedPages`), so the comparison says so and an Anlage there is never
  dropped unsaid.
- **Kärnten's session stamp at a page's head is the page's furniture**
  (20.11.2026, `SESSION_STAMP_RE` in `draftPdfLaw.ts`). „REG.SITZG." opens
  every page of a Vorlage for the Regierungssitzung; joined to the line
  before it, it read as text the Landesregierung inserted and the Landtag
  removed. Dropped only as a page's first line, where all measured lines
  stand. Kärnten's Textgegenüberstellung drops it by the same rule
  (13.12.2026, `ktnLines`), on either side of the gutter: of the 121 cached
  ones only 15860/2024 prints it, over every page, across the gutter, and
  read into the left column it stood in §§ 5, 7 and 8 of the
  Landessymbolegesetz as law, in force and in the new text („zu widerrufen,
  REG.SITZG. wenn"). Without it § 8 equals RIS's later version word for word.
- **A line under „§ N" that closes with a full stop or a colon, or that
  fills the measure with no numbered Absatz under it, is the §'s first line
  of text and not its title** (20.11.2026, `isFirstTextLine` in
  `draftPdfLaw.ts`). Read as the title, it stood on the page as a heading
  the Landesgesetzblatt inserted. No real title closes with such a mark. A
  semicolon was one of the marks until 26.12.2026; of the 1,973 cached Land
  PDFs it held in one, against a real title („Zweites Ermittlungsverfahren;
  wahlwerbende Gruppen, …").
  At 60 to 84 characters a line does not tell its kind by itself; since
  26.12.2026 the law does (next entry).
- **Where a new law's titles stand is told by all its §§ together, per
  Artikel** (26.12.2026, `titlePlace` in `draftPdfLaw.ts`): above „§ 2", as
  in Salzburg and Steiermark, below it, or nowhere. By itself a line between
  two §§ is as well the last of the one as the title of the next. Until then
  a tariff's last row and the end of a list of Gemeinden stood as the
  next §'s title in 31 drafts, 17 of them Burgenland's, and were missing
  from their own §. Above only where at least six in ten §§ have a line
  there that can be a title. Two things a law's own form settles as well: in
  one without any title a long first line is text from 60 characters on (ten
  drafts, most of them Burgenland's on the borders of a Gemeinde), and
  between a „§" and its „(1)" stands nothing but the title, over up to three
  lines (22 drafts, `titleLinesToAbsatz`).
- **An instruction is known by what it says, where the draft's form
  fails** (26.12.2026, `instructs`, `opensInstruction` and the rules that
  ask them in `draftPdfLaw.ts`). A paragraph that names a place and what is
  done to it opens a unit also where the draft leaves out the amending
  clause (seven drafts, all of which read as empty; only right under the
  enacting clause or the Artikel, for a list of what is repealed names both
  as well), where it skips a number while a quote stands open (three), and
  where it counts one number twice: 19 drafts do, most of them Salzburg's,
  and in 63, most of them Kärnten's, the number had gone to an item of a
  list the draft quotes without marks („2. durch Verzicht."), which kept the
  real instruction 2 as part of instruction 1. Such items are told by how
  they open: in lower case or with their noun, an instruction with its place
  or with „Im", „Die", „Nach". Inside an open quote that opening is asked of
  every number; a place right behind the number, asked there instead,
  lost instructions in 17 drafts.
- **A draft's signature is no law text either** (26.12.2026,
  `lawUnsigned` in `draftPdfLaw.ts`; the Landesgesetzblatt has a rule
  of its own, `lgblSignature.ts`, below). „Für die Landesregierung:" and the
  names under it go: in 162 of the 1,973 cached Land PDFs, every line read.
  Not where law follows, for a form a Novelle quotes has a signature too.
  Kept apart from the Landesgesetzblatt's rule because a PDF gives lines,
  not elements; the offices that sign are one list (`SIGNING_OFFICE`). An Anlage behind the signature stays in the last § (two
  drafts have one). The Landesgesetzblatt has it as a document of its own,
  so there it can show as struck; left out, it would be missing and no
  sentence of the page says so.
- **The law ends at the Erläuterungen in every form the word is printed
  in** (26.12.2026, `AFTER_LAW_RE` in `draftPdfLaw.ts`): „Vorblatt:",
  „ERLÄUTERNDE BEMERKUNGEN", „E r l ä u t e r u n g e n". Five drafts, three
  of them Salzburg's, had their Erläuterungen in the last unit.
- **A paragraph that only names the Inhaltsverzeichnis is no instruction
  on it** (26.12.2026, `amendsContents` in `draftPdfLaw.ts`). Under an
  instruction on the table of contents the reader leaves out the „§ N"
  lines, its entries; an in-force clause names the same word („1. das
  Inhaltsverzeichnis, § 5 Abs. 2," / „§ 7 mit 1. Jänner 2025;"), and 16
  drafts of Steiermark, Salzburg and Burgenland had lost up to 178 words
  of their list of what comes into force when.
- **What the draft reader leaves as it is, because one document alone has
  it** (26.12.2026): the placeholder „Fertigungsklausel" printed in the
  signature's place, and a table's header printed again after a page break.
  Each shows as one false change in its own comparison.
- **A sub-instruction of any depth or form is part of its instruction, on
  both sides** (19.11.2026, `SUB_INSTRUCTION` in `draftPdfLaw.ts`; in the
  Landesgesetzblatt the shared parser joins it, so its reader has no rule
  for it since 26.12.2026): „15.1.1.", „26a.1.", „18.1a.", „2.1 Abs",
  „19.1.Nach". The §§ such a sub-instruction names before its quoted wording
  are instructed (`subInstructionHeads`). An ordinal division after the
  number is an address, not a sub-instruction: „2. 3.Teil Z 16 lautet:" is
  instruction 2.
- **The Landesgesetzblatt is read by what a heading says, not by the type
  RIS gives it** (26.12.2026, `lgblUnits.ts`, one named pass per habit of a
  Land). The Länder set their law otherwise than the Bund: Burgenland and
  Steiermark number a § in an Artikel heading, Vorarlberg types its Artikel
  as divisions, Kärnten and Salzburg let a § open with a list or a type of
  paragraph the reader did not know. Such a § was gone or ran into the one
  before it, and its title stood over the next. Measured over the 775 cached
  Landesgesetzblätter, 461 of them distinct laws: 20 laws read as nothing, 12
  more lacked 99 §§ and instructions, and in two six instructions stood under
  an Artikel the Novelle only quotes; after it, none, and no unit was lost.
  What a rule needed to stay safe stands at the rule: an Artikel a
  Novelle quotes needs two signs, an open quotation and a number that breaks
  the count, because RIS loses closing marks. A § whose text is the clause
  „… wird wie folgt geändert:" opens instructions, as in the draft's PDF; no
  cached one does. Rejected: teaching the shared parser the Länder's types,
  which renamed 105 units of federal drafts.
- **The law's page prints the whole law, the comparison only its §§ and
  instructions** (26.12.2026, `lgblText.ts`). An Artikel without either
  („Dieses Gesetz tritt am … in Kraft.", in 97 of the 461 laws), a law of one
  sentence (three; their page was empty), a Präambel and what an instruction
  quotes of a table of contents or a division's heading are text of the law
  and no unit of a comparison. The raw text of every element was held against
  the page: it still leaves out, as before, the tables of contents and the
  division headings of a new law.
- **What of a Landesgesetzblatt was not read is named, by its own headings**
  (26.12.2026, `namedInHeadings`, `lgblReading`). The §§ and Artikel its
  headings name are read off RIS's XML apart from the reader's rules and held
  against what was read; missing ones stand first in the fold („Nicht lesbar:
  Artikel I § 28. …") and over every comparison with the Landesgesetzblatt,
  which would show them as removed or as a change of the § before; while one
  is missing, no § is said to be named by no instruction. A law none
  of whose text was found says so in the fold's place; until then the page
  showed nothing there. A heading with nothing under it („§ 12 entfällt") is
  not named. Not built: a witness by the instructions' numbers, since the
  Länder themselves leave some out (Salzburg LGBl. Nr. 61/2024, Z 38 to 40).
- **„m²" is one sign, on the page and in a comparison** (26.12.2026,
  `raisedPowers.ts`). RIS raises the 2 in an element of its own, which read
  as „30 m 2"; a Land's PDF prints „30 m2". Only right behind a metre, and in
  a PDF only unspaced: „über 1.000 m 2,5 %" and „70 km 3 v.H." are two
  numbers. Read over 1,973 cached texts, every unspaced one is an area or a
  volume.
- **The signature that closes a Landesgesetzblatt is taken out by one rule,
  anchored to the end** (26.12.2026, `lgblSignature.ts`). RIS has an element
  for it that the parser does not read; Burgenland, Vorarlberg,
  Oberösterreich, Wien and sometimes Salzburg set it as paragraphs, a list's
  end, a table or headings, and the law's last § ended in it. Only the last
  run of lines counts, at the end of the document or right before its
  Anlagen, and a line only by its whole text: an office that signs, with its
  colon or below the end of a sentence, or names, no more of them than
  offices. Any other word, a digit or a quotation mark stops it, so a short
  provision, an Anlage's heading and a signature a Novelle quotes stay. The
  offices are those RIS's own signatures name, exported for the draft's side
  (`SIGNING_OFFICE`). Read over the 775 cached
  Landesgesetzblätter: 32 distinct texts go, each one a signature. The two
  rules before it knew a form each, and the one for tables took any table
  naming a Präsident: eleven with the pay of the Landtag's presidents were
  missing from their §§ (Salzburg LGBl. Nr. 41/2026 § 5).
- **An instruction whose announced text a reader did not find in its place
  is not compared as if it had none** (19.11.2026, `announcedText.ts`,
  `settleAnnounced` in `landLawDiffService.ts`). A Land's PDF sets a
  schedule's row or a table-of-contents entry as a table; its text layer
  puts it elsewhere, or the reader drops it (table-of-contents entries by
  design, on both sides), and the Landesgesetzblatt's reader loses an
  announced heading the same way; the station comparison then showed it as
  new or as gone. Such a unit is **withheld** („Nicht gezeigt", reason
  `announced`); where both sides lack the text alike the unit is shown and
  named in a „Nicht lesbar" line (`unreadAnnounced`): the rest of the
  instruction is compared, that text is not. Checked only in an instruction
  (in a §, a colon before a list is the law's own); a row of figures after
  the colon is the text, not a sub-instruction („2.3 43 80 59"); trailing
  quotations count as displaced only where they are row-like and the
  instructions before left exactly as many announcements empty. Since
  26.12.2026 an entry announced by its § („lautet der Eintrag zu § 20:"),
  a list of contents „vorangestellt" and Burgenland's lettered items count
  too: 13 more places are named in Oberösterreich's comparisons, and seven
  instructions of Burgenland's 205 pairs no longer show an entry both
  documents print. Reading the tables in place, from the page's geometry,
  is the fix that would show these instead; not built.
- **Address normalisation lives in the guard, not in the draft reader**
  (21.11.2026, `readableBlocks` in `landTguGuard.ts`). A rule that rewrites
  how the reader prints text belongs where that text is not compared with
  another source: the station pages hold the draft PDF's text against the
  Landesgesetzblatt, which also prints „§ 24 b".
- **A Land's station comparison passes the word diff's ceiling**, as the
  Bund's does (21.11.2026, `diffLandDraft`): below it changed units stood
  unmarked; at most 70 ms per pair.

- **Untitled Artikel are paired by what they say before their number**
  (26.12.2026, `landArticlePairs`). A Land's Artikel often carry a number
  alone. Where the Vorlage takes one out of the package, every later one
  moves up, and the number pairs each with its neighbour: in Vorarlberg's
  30112569, 35 provisions stood as new or gone that both texts have word
  for word. The check on the §§ (`numberHolds`) does not see it, because two
  small Artikel address the same §§ by chance. A pair made by the number is
  now a guess the content can refute, but only from both sides: where half of
  the instructions (`SAME_CONTENT_SHARE`) of each of two Artikel stand in the
  other, they are one law. The larger share goes first, and the number decides
  what is left. One side alone refutes nothing: the single instruction of a
  small Artikel („Der § 5 entfällt.") stands in a large one of another law as
  well, and the first form of this rule tore two rightly numbered pairs apart
  there. For an Artikel no rule paired, one side stays enough (33388). An
  instruction's line without the text it quotes counts for the number's own
  pair alone: „Der § 2 Abs. 1 lautet:" stands in any law, so it can keep a
  pair and never make one. Where the pairing leaves two laws under one number, the
  comparison says so at the group (`replacedArticles`: in 30112569
  Artikel XXI, in Vorarlberg's other four none); one put into the package
  is named as added under the number the next one left. A pair
  by title, by §§ and name, or of the only two stands as before. Every stored
  comparison of the other Länder that could be read came out as it was, 486 of
  Burgenland (121), Kärnten (93), Oberösterreich (69), Salzburg (200) and
  Tirol (3), in 20 of them with Artikel paired by number; Niederösterreich,
  Steiermark and Wien had none stored.

### Erläuterungen and the Begründungsvergleich

- **Page furniture in a Land's Erläuterungen is a line at the same place of
  three pages**, within two lines of the top or the bottom (21.11.2026).
  Rejected: any short line met three times — it dropped „Zu Abs 1:" and
  „werden.".
- **What belongs to a § entry of a Land's Erläuterungen** (21. and
  22.11.2026, `landExplanations.ts`). „Zu Abs …" under an entry that names a
  § is part of that entry. A „§§ a bis b" heading names every § of the
  range; behind a heading that names its §, the bracket is a title and names
  none. A document's bare „Zu Z n:" headings are the Ziffern of the § above
  only where every one stands under a heading titled by § alone
  (`ziffernOfParagraphs`, the Bund's rule, decided per document); most
  documents use them to head instructions.
- **A Land Vorlage's particular part ends at the Landesregierung's motion**
  („Die Landesregierung stellt sohin den Antrag", „Die Oö. Landesregierung
  beantragt, …"; 21.11.2026); no draft's Erläuterungen carry such a line.
- **In a Land package a Begründung stands only at its own law's §**
  (21.11.2026): an entry with no known law, or a § under no law, attaches
  nowhere and is listed at the end under „Ohne Zuordnung zu einem Gesetz".
  The Begründungsvergleich keeps the § join's own guard
  (`ambiguousParagraphs`): the same filter there removed correct
  attachments and fixed none.
- **A Land's Begründungsvergleich joins a § of a law enacted anew by its
  own designation** (21.11.2026, `joinOwnParagraph`), after the § join. A §
  heading that runs on into prose behind its colon joins nothing (a
  Vorlage's answers to the statements). A grouped instruction „Im § N
  werden folgende Änderungen vorgenommen:" is joined at its head's §
  (22.11.2026, `groupedHead`): read whole, such units named another § through
  the citations of their payloads, or none. A change on both sides whose
  Begründung the join could not attach carries the 'unread' line, only
  where the comparison compared any Begründung.

### What a Landesgesetzblatt changed

- **A Land law's changed laws come from RIS's consolidated Landesrecht,
  filtered by the Landesgesetzblatt** (`Kundmachungsorgannummer`), never from
  an Artikel heading or a title: genitives („Änderung des NÖ
  Pflichtschulgesetzes") and Sammelnovellen would need guessing.
- **What a Land law changed is compared per §, and only where three sources
  agree** (`landLawChanges.ts`): the new wording is a version RIS ties to
  the Landesgesetzblatt (named last in its Kundmachungsorgan); the old one is
  the same §'s version that ended the day before (none at all → „neu"; a
  gap, several candidates, no date → not compared); and an instruction of
  the Landesgesetzblatt names the §. A version that began before the
  Kundmachung and has since been replaced is not taken — RIS Kärnten names
  the amendment on the wording it replaced. RIS's notes on
  Landesgesetzblätter („(Anm: LGBl.Nr. …)", „*) Fassung LGBl.Nr. …") are not
  the law's wording and are dropped. What is not compared is counted and
  named in the frame, never dropped. More than 150 §§ → the Landesgesetzblatt
  is the place to read it. Rejected: old against new as a set per law — the
  changed § set matches the instructions in only 57 of 176 laws
  (10.11.2026).
- **Which instructions of a Landesgesetzblatt amend which of RIS's laws**
  (22.11.2026, `instructionLawsOf` in `landLawChanges.ts`). An Artikel
  titled with its number alone („Artikel I") is matched by the law its
  promulgation clause names (`lgblArticleClauses`). Then a law still
  unmatched and an Artikel no law took are paired only where each is the
  other's only candidate, by the Kurztitel without RIS's own abbreviation or
  by the Stammnorm the clause cites; two candidates, or none, stay
  `lawUnmatched`. The instructions are a guard, not content: what the page
  shows are RIS's two versions of the §.
- **A Land law page compares RIS's two versions of a § with their headings
  where the headings differ** (21.11.2026): RIS keeps the heading out of
  the text, and by text alone a heading-only change read „unverändert".
- **Within 60 days of its Kundmachung a Landesgesetzblatt RIS ties no
  version to is „Im RIS noch nicht eingearbeitet"** (21.11.2026,
  `LAND_CONSOLIDATION_DAYS`), on the § comparison as on the list, and not
  cached; „Nicht veröffentlicht" only after.
- **A § of a law the Landesgesetzblatt enacts anew is named in a sentence
  true of it** (19.11.2026, `enactedUnread` in `landLawChangesService.ts`):
  where RIS holds it in no single version whose text the monitor reads, it
  is listed — never as „eine Anweisung nennt ihn", and never dropped.
- **A § a Landesgesetzblatt repeals, of which RIS holds no earlier
  version, is withheld as `unpaired`** (20.11.2026,
  `landLawChangesService.ts`): neither side was read, and the § fell out
  of both lists.
- **A law a Landesgesetzblatt repeals as a whole is stated once, not listed
  § by §** (23.11.2026, `lgblRepealedLaws`, `LandRepealedLaws`). One row
  per law: it says that the Landesgesetzblatt repeals the law as a whole,
  and how many §§ RIS records as repealed by it. It is what the
  Landesgesetzblatt does, so the row takes no gap lead word and no „nicht
  gezeigt". It needs both witnesses: every version RIS ties is „aufgehoben
  durch" this Landesgesetzblatt, and one of its own sentences puts that law
  out of force by the Stammnorm RIS gives it, never a § or an Artikel of it,
  never „mit Ausnahme". RIS alone is not enough: it records two Verordnungen
  as repealed by Salzburg's LGBl. Nr. 64/2018 that the Landesgesetzblatt
  does not name, and those §§ stay `lawUnmatched`.
- **A „lautet:" wording RIS's version lacks withholds the §** (22.11.2026,
  `lautetMissing`, reason `wordingNotInRis`). Wien LGBl. Nr. 45/2020 lets a
  wording expire, RIS ties the version after the expiry to it, and the page
  showed the Landesgesetzblatt's own words as removed by it. Words, not
  sequence; where the instruction quotes its wording, only the quoted text
  (Wien goes on behind it: „der bisherige § 143 erhält die Absatzbezeichnung
  „(1)"; diesem wird … angefügt"). One direction only: RIS's number, heading
  or division lines, which the Landesgesetzblatt prints outside the §, stay
  a count.
- **A § a Landesgesetzblatt renumbers is withheld** (22.11.2026,
  `lgblRenumberedParagraphs`, reason `renumbered`). RIS files a § under its
  number, and after „Die bisherigen §§ 2a, 3 und 4 werden als §§ 3, 4 und 5
  bezeichnet" the two versions under „§ 3" are two paragraphs. Every § such
  an instruction names, under the old number and the new, is withheld and
  says why. The two phrasings read are the ones the cached
  Landesgesetzblätter use: „… werden als §§ … bezeichnet" and „… erhält die
  (Paragraphen)bezeichnung „§ …"". Rejected: pairing the § with the history
  of its old number — a second history read per § and a mapping of two
  lists, for a handful of Landesgesetzblätter.

## Ohne Begutachtung

- **Salzburg, the one Land with a statement, in this order of evidence:** a
  draft of the register joined to the law (the Land's record or the title
  search) — consulted; the Regierungsvorlage's Erläuterungen carry
  „Ergebnis(se) des Begutachtungsverfahrens" and do not also say there was
  none — consulted, shown as a win; then silent for a budget law
  (Landeshaushaltsgesetz, not the Allgemeines Landeshaushaltsgesetz), a law
  older than the register's reach, a draft with a similar title before the
  Beschluss, a document not read, no route in RIS; „ohne Begutachtung" only
  last, with the Vorlage read in full without the heading — or the
  Initiativantrag read in full without the word „Begutachtung" — and a
  committee report that names none except to say there was none.
- **Every other Land says „nicht feststellbar"** and why: its register keeps
  drafts too briefly to be joined (a draft may have existed and been taken
  down), or no Landtag document RIS links is read for this question.
  Rejected for Burgenland: its register does not carry the key Salzburg's
  Vorlagen do, and the hand sample of „none" laws found 1 of 25 wrong.

## Measured figures

| What | Value | Sample, date |
|---|---|---|
| Oberösterreich Textgegenüberstellung: §§ confirmed / new / withheld | 1,301 / 239 / 213 | 73 drafts · 22.10.2026 (§12.45) |
| Salzburg title search against the Land's own link | laws 262 of 267, Verordnungen 355 of 357 | 22.10.2026 (§12.47) |
| Salzburg Textgegenüberstellung: §§ shown / withheld | 1,716 / 451 | 147 drafts, 140 with a comparison · 14.11.2026 |
| Vorarlberg Textgegenüberstellung: §§ compared / shown / withheld | 269 / 266 / 31; „weicht ab" 3, another draft's colour (`foreign`) 15; of 174 changed or new §§ shown, 153 held word for word, 21 with „nicht geprüft"; every injected fault withheld or marked, none shown without the mark | 5 drafts of the survey, from the cache · 03.12.2026, the same on 13.12.2026 (the round of 036e5c43) |
| Steiermark Textgegenüberstellung: §§ compared / shown / withheld | 1,412 / 1,315 / 544; of 1,170 changed or new §§, 977 held word for word, 96 „weicht ab" and withheld, 97 not checkable so; every fault injected into a new text (3,633) withheld or marked, none shown without the mark | 57 Textgegenüberstellungen, 56 with a comparison (29 in two columns, 27 in one): all 36 of the XIX. period and every sixth older one, one package of 278 pages holds more than half of the §§ shown · 23.12.2026 |
| Steiermark drafts with a Textgegenüberstellung | 160 of 214 | PALLAST's list · 23.12.2026 |
| Changed §§ with a per-§ reasoning | Oberösterreich 88 %, Salzburg 65 % | 25 drafts each (§12.53) |
| Land Textgegenüberstellung, right column found in the draft | 552 of 552 judgeable §§ | 63 documents, Oberösterreich, Salzburg, Tirol, Wien, 1,160 §§ shown, GP XXVIII · 19.11.2026 |
| The same check under fault injection, caught | another § of the same draft appended 57.0 % (312/547), another draft's sentence 76.4 % (422/552); with the word-for-word rule (`landTguStrict.ts`), where the draft quotes the wording: a number changed 611 of 652, one word swapped 876 of 934, a sentence dropped 315 of 348. The Bund's annex gate has no such rule | same · 20.11.2026 |
| Land station pairs, with the Bund's checks | hits 0, breaches 0, symmetry 0, 3 accepted (`landStationsAccepted.json`), in 362 compared pairs with 8,461 units; Kärnten 93 of 99 pairs compared, Oberösterreich 69 of 69, Salzburg 200 of 201, Tirol 0 of 3 (PDFs not in the cache) | 372 cached pairs, GP XXVIII · 20.11.2026 |
| Länder LGBl title match (Oberösterreich oracle) | 77 of 83 right, at most 2 wrong | (§12.43) |
| Burgenland's line on Beschluss and Landesgesetzblatt | carried by 1,099 of 1,166 closed drafts, none in a form not read; 714 of the named ones in RIS, 385 before 2015. Against the title search: 14 drafts with another number; the texts (`containedIn`) side with the Land in 6, with the search in 7, and leave one open. With the same-day rival 8 lines are replaced, each replacement holding 0.69–0.90 of the draft, the named one at most 0.22 | the whole archive 2007–2026 (`pnpm harness:bgld-archive -- --texts`) · 26.12.2026 |
| Oberösterreich's archive of Verordnungsentwürfe | 151 entries with 809 files on ten year pages; 148 drafts: 134 with a Frist, 14 without (13 of 2017, 1 of 2018); 4 revised versions, 3 of them joined to their original; 3 files overwritten by a later draft's (1 Entwurf, 2 Erläuterungen) | the pages of 26.12.2026 through `ooeVerordnungen.ts` |
| Oberösterreich's Verordnungsentwürfe: Landesgesetzblatt by title | 112 of 134 found, no Landesgesetzblatt twice; read by hand, none of the finds wrong. Before the rule of one draft per Landesgesetzblatt 2 were (LGBl. Nr. 31/2020 and 58/2020, each claimed twice). Of the 22 misses 20 have a Landesgesetzblatt in RIS under a title worded differently, 1 was not realised, 1 got a second Begutachtung | the same drafts against RIS's index of 26.12.2026 (`matchLgbl`) |
| Burgenland Entwurf → Landesgesetzblatt, not shown | 205 of 205 pairs compared (121 before the readers of 26.12.2026, 193 with the Landesgesetzblatt's alone); units 2,844: 1,084 unchanged, 1,296 changed, 289 new, 175 gone; 39 pairs without one unchanged unit; the signature shown as struck in no unit (before in 64, over 121 pairs); missed mutations 0; `#dup` in 4 pairs, drafts that count a number twice. Read by eye against both documents, two random samples of 20 pairs, none of them read before: in the first 4 pairs with a false mark, 2 of them cured since; in the second 2. Counted more strictly, with an instruction shown as gone and new at once although it says the same, 2 pairs more in each | drafts whose PDF is on disk (`landStations.ts --server`) · 26.12.2026 |
| Land drafts read as law text (`draftPdfLaw.ts`), before and after the rules of 26.12.2026 | 1,486 PDFs with a unit, before 1,464; 315 read differently (Burgenland 158, Kärnten 73, Salzburg 43, Steiermark 16, Oberösterreich 15, Tirol 8, Niederösterreich and Vorarlberg 1 each); of 72 of them read by eye, 12 each of the three largest and 36 of the other Länder's 42, none lost on balance, and in two one title or list item came to stand in the wrong unit. `landStations.ts`: 17 of 529 comparisons moved; for a law's Vorlage → Landesgesetzblatt new units 49 → 25, gone 53 → 7 (LGBl. Nr. 82/2017 had 15 and 15, now none; LGBl. Nr. 15/2024 28 gone, now none). `landGuard.ts`: §§ shown without a check against the draft 139 → 118, withheld 139 → 135, faults set into the new text caught as often as before or more often. Salzburg Verordnungen whose Kundmachung the text confirms 66 → 69 of 100 | the 1,973 cached Land PDFs (drafts, Vorlagen, texts passed) and the harness's cached pairs · 26.12.2026 |
| Known Land Kundmachungen passed after their draft's Frist | 83 of 83, the nearest 13 days after | Oberösterreich oracle with RIS's BeschlussDatum, index recorded 22.11.2026 · 04.12.2026 |
| Oberösterreich draft → promulgation comparable | 83 of 83 | 22.10.2026 (§12.44) |
| Tirol: Vorlage → Plenarfassung (`landStations.ts`, Landtag records) | 20 pairs, 17 compared, 944 units, 5 changed (2 editorial: a directive's number filled in; 3 real: 2026-131 Z 22, 2026-271 Z 84 and Art. III Z 74), 0 new, 0 removed; 2 scans „Nicht lesbar", 1 Vorlage without a unit (2026-9); invariants, breaches and missed mutations 0. The same 14 records against the Kundmachung: 20 changed (8 editorial), 2 new, 14 removed | 24 cached Landtag records with a decided text, 20 of them with a Vorlage · 12.12.2026 |
| Landtag votes read | Oberösterreich 81 of 81 Beschlüsse (64 name the Klubs, 17 say „mehrstimmig" alone); Salzburg 53 of 54 reports (22 name the Klubs, 29 „einstimmig"; 7 named deputies without a Klub, now withheld); Tirol's committee 22 of 22 decisions written out, its plenary 0 of 20; Kärnten 0 of 35 Beschlüsse; Steiermark (17.12.2026) 2 of 2 recorded Beschlüsse (EZ 363/3 „einstimmig", EZ 1409/6 two parts by Klub), the rest unmeasured | the caches (86 Oberösterreich records, 54 Salzburg reports, 26 Tirol Gesetzesvorlagen, Kärnten's pages of 2021 and 2026) · 05.12.2026 |
| Salzburg „ohne Begutachtung" | 41 of 452 laws, all Initiativanträge | GP XXV–XXVIII · 10.11.2026 |
| Salzburg Vorlagen joined by title that carry the heading | 264 of 264 | laws since 2016 · 10.11.2026 |
| Salzburg: how much of a draft its Regierungsvorlage holds (`containedIn`, five-word runs, law text against law text) | median 0.95, lower quarter 0.92; 23 of 45 at ≥ 0.95, 37 at ≥ 0.90, 4 at 0.80–0.90, 3 at 0.60–0.80, 1 below (Teilhabegesetz, sbg-31514: 0.38). The other way, how much of the Vorlage was in the draft: median 0.92, lowest 0.17 (sbg-31514) and 0.36 (sbg-33388, the whole draft kept and much added). Against the whole Vorlage PDF, as `resolveGesetz` scores: the right Vorlage 0.61–0.96 (median 0.87), every other candidate 0.00–0.08 (8 in 6 drafts) | the 45 cached Gesetze of GP XXVIII with a title find and a Vorlage, `pnpm harness:sbg-vorlage`, cached only · 22.12.2026 |
| Land laws with ≥ 1 law at its geltende Fassung in RIS | 98.0 % of amending laws (2,720 of 2,776), 97.5 % of all | all nine Länder since 2016 · 10.11.2026 |
| First text → Kundmachung comparison shown | Salzburg Initiativantrag 87 of 103, Oberösterreich Beilage 181 of 201 | since 2016 · 10.11.2026 |
| Kärnten Textgegenüberstellung, §§ an instruction below a whole Absatz touches, composed by the engine | 838 shown (before: none, 1,197 withheld as `wording`), 419 still withheld as `wording`; of the 838 held against every RIS version of the § after the one the left column prints: 467 equal to one word for word, 57 with every change of ours in one, 148 differing, 90 with no later version, 76 not measurable (§ or law not found). Every differing § read by hand (155, among them five since refused): eight were ours and are now refused (above); the others differ where the Landtag or a later law changed the wording, where the draft prints a typo or placeholder that RIS does not carry, or where RIS keeps a repealed unit as „(entfällt)"; `scripts/harness/ktnWording.ts --oracle`, cached only | 121 cached Textgegenüberstellungen, 2011–2026; RIS titles matched with a bracketed abbreviation („(K-LSG 2002)") too · 13.12.2026 |
| Land law „Was das Gesetz geändert hat": laws with ≥ 1 § compared / named §§ compared | Burgenland 19 / 86 %, Wien 14 / 77 %, Tirol 17 / 69 %, Niederösterreich 16 / 60 %, Steiermark 18 / 58 %, Oberösterreich 15 / 49 %, Vorarlberg 17 / 43 %, Salzburg 13 / 34 %, Kärnten 10 / 23 % | 20 laws per Land since 2016, 5 per Land checked against the instructions · 12.11.2026 |
| Steiermark: Begutachtung → Vorlage (`stmkVorlageOf`, rule 3: title and Akt) | 175 of 213 found (by both routes 120, title alone 19, Akt alone 36), 2 ambiguous, 32 none, 4 without a readable Geschäftszahl; per period XIX 32 of 41, XVIII 74 of 82, XVII 69 of 90; no Vorlage given to two drafts. The Akt alone: 156, one wrong | every Begutachtung and law Vorlage of the XIX., XVIII. and XVII. period (213, 289), `pnpm harness:stmk-chain` from its cache · 17.12.2026 |
| Steiermark: Vorlage → Beschluss → text | Beschluss found under the Vorlage's EZ 2 of 2 (Nr. 39 as 363/3, Nr. 477 as 1409/6); Vorlage → Plenarfassung: 6 of 6 units unchanged (the same file) and 65 of 66 (one editorial, a „§" added) | the fixtures of 16. and 17.12.2026: two Vorlagen, two Beschlüsse, three Word texts · 17.12.2026 |
| Niederösterreich: a draft's law text found (`ENACTING_RE`: „hat am …… beschlossen:", „…, verordnet:") | 10 of 10 (0 before); the tenth wraps „verordnet:" onto a line of its own after a comma and is read across the break by the same rule (`enactingLineOf`), as since 26.12.2026 the 8 Burgenland and 4 Salzburg Verordnungen that wrap „… wird" / „verordnet:"; on 13.12.2026 only that draft moved of 615 cached Land PDFs, every other Land's 476 drafts read block for block the same, the station pairs byte for byte | the 10 cached drafts, GP XXVIII · 13.12.2026 |

## Rejected alternatives

- **An index over all Regierungsvorlage PDFs.** A standing obligation, not a
  query (§12.47).
- **Headings detected by text alone.** Mostly wrong; font weight is used for
  Wien only (§12.62).
- **The date check for drafts without a Frist, or for Verordnungen.**
  Each removed right finds (04.12.2026). Salzburg's register date is not
  always the start of its Begutachtung: two of its 2015 drafts, whose
  Regierungsvorlage holds the draft, are dated two weeks after their law's
  Beschluss (sbg-18223, sbg-18225). Burgenland issued Verordnungen before
  its own Frist ended: the Ortsklassen-Verordnung (LGBl. Nr. 20/2015) a
  week before, five drafts on Tourismusverbände in December 2015 three or
  four days before. And a Verordnung's title date can be a year off (LGBl.
  Nr. 10/2024).
- **Character similarity for LGBl matching.** The boilerplate („Gesetz, mit
  dem das … geändert wird") dominates; distinguishing words are used
  (§12.43).
- **A first text from the Landtag item RIS links** (Wien, Niederösterreich,
  Tirol). Wien's Beilagen read as law text 3 of 10, Niederösterreich's 0 of
  10 (10.11.2026).
- **Kärnten's instruction heads read through the Bund's `novao` grammar.**
  It would show one § wrong and withhold two correct ones, for about 40
  lines saved (12.11.2026). Since 13.12.2026 the grammar carries out what
  the reader's own heads do not perform, behind the gate of
  `landTguKaerntenWording.ts`; a whole-Absatz head on the same § it must
  read as the reader does.
- **A weekly drift alarm for the Länder.** It would fetch nine sites from a
  runner every week: an obligation to operate, and a Land's site does not
  reliably answer a runner. In its place the Land guard with its baseline,
  its floor and its page accounting, run with each round, and
  `tests/landTguGolden.test.ts`, which pins the draft rules' verdicts on six
  real documents on every push (21.11.2026).
- **`coverOfRis` for the changed §§ of a Land.** Neither the comparison's
  spacing rule nor `foldSpacing` clears its refusals without passing a real
  difference or keeping the format refusals (RIS notes, tables, a lost
  exponent) (21.11.2026, measured twice).
- **Scoring a Salzburg draft against the Vorlage's law text alone**
  (`landDraftUnits`) instead of the whole PDF in `resolveGesetz`. It
  raises the right Vorlage's share (median 0.87 → 0.95) but nothing
  needed raising: every other candidate holds at most 0.08 either way, so
  the runner-up margin never bites. And it loses the one draft only the
  whole PDF holds above the threshold: the Teilhabegesetz (sbg-31514)
  falls from 0.61 to 0.38, because its Vorlage rewrote the law text and
  only the rest of the PDF still carries the draft's wording. Above
  `REFUTED_BELOW` it would not be refuted, only left undecided, its law no
  longer found. The other 44 drafts get the same Landesgesetzblatt either
  way (22.12.2026).
