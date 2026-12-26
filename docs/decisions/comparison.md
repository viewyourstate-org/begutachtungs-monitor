---
paths:
  - "server/utils/{diff,lawtext,explanations}/**"
  - "shared/utils/{lawStations,figureMark,diffKey,paragraphNumber,unitName}.ts"
  - "app/components/compare/**"
  - "app/utils/{diffSides,diffBadges,lawDiffCredits,reasoningNotes,lawPackage,newLawGroups}.ts"
  - "app/composables/{useDiffFilters,useLawDiffStep,useExplanations}.ts"
  - "scripts/harness/{station,units}.ts"
  - "scripts/lib/{stationMutations,stationChecks,unitCensus}.ts"
  - "server/utils/text/**"
  - "scripts/audit/paraTitle.ts"
  - "server/utils/parliament/takenUp*.ts"
  - "shared/utils/takenUpSearch.ts"
  - "app/components/draft/TakenUpFact.vue"
---

# The § comparison and the Begründungen

The comparison of a law's text between two stations, the comparison of the
Begründungen, what the Erläuterungen say about the Begutachtung, and a new
law's text on its draft page.

## Stations and pairs

- **Each comparison runs between adjacent stations by default,** so that every
  change belongs to one actor: ministry, committee, plenary. There is no pair
  Plenarfassung → Bundesgesetzblatt, because nobody changes the text between
  them (`shared/utils/lawStations.ts`).
- **Stations are recognised by a measured whitelist of exact document
  titles,** never by keyword (`diff/stationDocuments.ts`).
- **Each side of a comparison carries its own licence credit.** RIS documents
  are CC BY 4.0, parliamentary documents free works; the Ministerialentwurf
  carries no licence claim (`app/utils/lawDiffCredits.ts`).
- **The draft's text is read from Parliament's HTML first, from the RIS XML
  only where that is missing** (`readDraftUnits`). The later stations exist
  only as Parliament's HTML; XML against HTML shows differences the format
  made. The Textgegenüberstellung reads RIS first, for the licence. Neither
  order moves while the licence question is open.
- **One function decides which texts are compared and when a pair is
  refused,** for the page and for the harness (`compareStationPair`). The
  harness counts a refused pair instead of skipping it.
- **The station „Bundesgesetzblatt" falls back to RIS's key where Parliament
  links no law** (maintainer; `kundmachungOfItem`). The order: Parliament's
  link, the law after the Bundesrat's Einspruch, then RIS by the item's exact
  key. RIS is asked only after a Beschluss, never for a treaty. Check:
  `pnpm harness:bgbl-reach`.
- **RIS's key overrides a link Parliament sets to another law** (maintainer;
  `risSetsAsideLink`). Three Anträge of GP XXVII carried links to unrelated
  laws. The link stands where RIS names the linked law too, names none, or
  does not answer: only a record naming the item on another law disproves it.
  Every place that names the law follows this, and where a link is set aside
  the page names both. The lists' station map still reads Parliament's link;
  no list row differs.
- **A first text that is no Regierungsvorlage is named by its kind** wherever
  a comparison names it: „Ausschussantrag", „Gesetzesantrag des Bundesrates"
  (`firstTextNameOf`).
- **What is not compared, and the page says so:** a motion filed only as
  „Gesetzesantrag" or „Antrag", since that document can hold the Begründung
  and no measured rule cuts it off (`MOTION_TEXT_TITLES`); the text of a
  treaty or an Art.-15a-Vereinbarung (`treatyComparisonGapDe`); a committee's
  own motion against a draft. These gaps are the monitor's, never „nicht
  veröffentlicht".
- **A draft an Initiativantrag carries whole is compared on its own path**
  (Entwurf → Antragsfassung → Ausschuss → Plenum → Bundesgesetzblatt). That
  an Antrag bundles several drafts is read off the wording
  (`bundledByWording`); the page never says that Parliament links them.
- **After an Einspruch of the Bundesrat, the comparison of Parliament's last
  step says that it ends at the first Beschluss** (`OBJECTION_STEPS_NOTE_DE`).
  The comparison over the whole way reads the promulgated text.
- **A later station is cut to the draft's own laws only where Parliament's
  `preconst` says the Vorlage bundles other drafts.** Judged by the size of
  the package it was wrong in 90 of 126 cases (GP XXVI–XXVIII). An Artikel
  „Inkrafttreten" that only one side carries is shown as inserted or removed
  unless the page says that only the common laws are compared
  (`mergedLawsNote`); otherwise the gap would be silent.
- **An inferred station shows how it was inferred.** That a draft became law
  as an Initiativantrag is our conclusion from the overlap of the texts, so
  the Antrag and the share stand beside it. The claim is about time, never
  about cause.
- **A draft whose period ended without a Vorlage is never called lost** („nicht
  mehr möglich"): it can still get one in the next period, and the page gives
  the figure for how often that happened (`gpEndedBodyDe`).
- **No pair „Geltendes Recht → Ministerialentwurf".** It would mean applying
  the draft, not comparing two texts, with one left side per amended law. The
  Textgegenüberstellung and the Lesefassung answer that question.

## Units

- **Units are aligned by Artikel and heading, never by § number alone.** One
  inserted § shifts all numbers behind it. The number stays out of the
  compared text, so a renumbered § counts as unchanged. Nor are Artikel paired
  by the Stammnorm's BGBl number alone: one BGBl often creates several laws,
  and the cited numbers contain typos.
- **Every instruction line lands in exactly one unit** (`lawUnits.ts`,
  `pnpm harness:units`). A dropped line is on no side of the comparison and in
  no list of the engine, and can make a kept line look removed. A number the
  source gives twice is kept as `#dup`: a key, never a designation, so pages
  print `displayId`.
- **Both readers (Parliament's HTML, RIS's XML) make the same units of the
  same text:** Artikel line and name as two blocks, a schedule's designation
  as text, images as „[Abbildung]", signs read in `stripMarkup`. What only one
  of them drops shows as a change nobody made. A new form goes into both.
- **A unit carries the later text's own heading, or none** (`toUnit`). The
  earlier heading is never lent to it: the comparison shows only what the
  text it shows says.
- **A removed and an inserted Anweisung become one „geändert" only with two
  witnesses, never by the address alone** (`pairSameInstruction`): alike
  wording (0.8 or more), the same §§ edited, one Artikel and one candidate
  each. Crossing is checked among the new pairs only.
- **What the comparison cannot carry is said at the unit:** a table read as
  running text (`TABLE_AS_TEXT_DE`), an image, whose change it does not see
  (`figureMark.ts`). A text that parses into no § is „Nicht lesbar", asked
  before the cut to the draft's laws, which may rightly empty a side.

## The verdict

- **„Redaktionell" is decided by what changed, never by how much**
  (`isEditorialChange` in `diff/wordDiff.ts`). Editorial are punctuation, an
  article's form, the same day written differently, a filled blank and a
  renumbered reference. „und" → „oder", „6 Wochen" → „4 Wochen" and a moved
  date are not. A similarity threshold was tried: of 26 units above 0.95 only
  3 were editorial, and 13 hid a changed term.
- **A changed reference is editorial only where this comparison itself paired
  the old and the new number.** Taking every changed number beside „§" or
  „Abs." for a renumbering hid changes of the norm, such as § 48 → § 48a BAO.
- **The comparison key may fold typography, the displayed text never does.**
  One function decides what is only spacing, for the key and for the badge
  (`foldSpacing` in `lawtext/normalize.ts`). A minus sign and a separator
  between two digits are not: „-18 °C" is not „18 °C", „1 3" not „13".
- **A changed sign is a changed word** (`WORD_SIGN_RE`): „5 %" → „5 ‰" and
  „> 50 mg" → „< 50 mg" are no editorial changes.
- **A blank filled with its number is editorial** („LGBl. Nr. […]",
  „xxx/2025"; `isPlaceholder`), **a blank filled with a written-out date is
  not:** in 53/ME § 6 the committee chose the day of entry into force there.
- **Long texts: what only shows the word diff goes past its size limit, what
  decides on it does so only once measured** (`beyondCeiling` in
  `diff/wordDiff.ts`). The § comparisons, the Lesefassung, its guard and its
  oracle do. The rows of a Textgegenüberstellung, the Bund's and a Land's, do
  not: there a missing diff stays a refusal. Where no word diff exists, the
  change stands unmarked and says why (`NO_WORD_DIFF_DE`), never with both
  versions marked as wholly changed.

## The Begründungen

- **The Begründungen are compared only from the Entwurf to the
  Regierungsvorlage, and only where both sides give one.** „Unchanged" means
  the same words in the same order; there is no percentage
  (`explanations/reasoningDiff.ts`).
- **A Begründung is attached to a § only where the law is certain: a wrong
  one is worse than none.** A passage under another law's Artikel is left out.
  A heading over several laws counts for each of them where the Begründungen
  are compared (`ofLaw`), and is left out beside the Textgegenüberstellung of
  a package, where a passage stands at one law's § (`namesSeveralArticles`).
  The forms of heading that
  mislead („Zu den Art. 16 bis 26", a bare „Zu Z 5:" under a §, „§§" lists)
  are documented at their functions in `reasoningDiff.ts`,
  `explanationsHtml.ts` and `risExplanations.ts`.
- **A Begründung printed under the neighbouring Ziffer is attached only with
  witnesses beyond the number** (`offsetPassage`): the §§ it names are the
  ones this change amends and no other, and the other document agrees.
- **A change whose Begründung could not be attached says so, at the change,
  and names whose gap it is** (maintainer; `provesAbsence`). Where our join
  failed it is „Nicht lesbar", ours, with a reason only where one is proven.
  Where the document demonstrably has no passage it is a fact about the
  document, without a lead word and never „Nicht veröffentlicht": prose
  elsewhere may still touch the change. An inserted or removed change gets the
  line only on such proof.
- **Missing Erläuterungen are said above the comparison, as „nicht gelesen",
  never „nicht veröffentlicht"** (`explanationsMissingNote`). Parliament's
  record proves only what it lists; a Vorlage may carry them inside its one
  document.
- **Erläuterungen that exist only as a PDF are read from it, and refused whole
  where the reading cannot be vouched for** (`explanationsPdf.ts`): no text, a
  font without letters, a page without text between others. Only a Vorlage's
  are read; an Antrag's Begründung and a draft's PDF at Parliament are not.
  The credit is „freies Werk".

### What the Erläuterungen say about the Begutachtung

- **What the Erläuterungen say about the Begutachtung stands as one fact on
  the draft's page** (maintainer; `TakenUpFact`, `takenUpView`). The yardstick
  is the Entschließung 200/E XXV. GP, Punkt 2e (`docs/decisions/framing.md`);
  labels and sentences are the same as on `/zahlen`. „Nothing" is an answer
  too: the Nationalrat asked every Vorlage, so the row appears for every
  Vorlage tabled on or after 16.05.2017 that has a Ministerialentwurf.
- **Three ways to know, never mixed.** *Read by hand*
  (`data/bedingungen-gp<n>-klassen.json`, skill `taken-up-reading`): the class
  and the passages quoted from the document as it is now. *Searched, not read*
  (`takenUpFinder.ts`): passages marked „nicht gelesen", never a class and
  never „sagen nicht". *Not searchable*: a gap sentence, never „nothing
  found".
- **A passage nobody read that names, or might name, a natural person is not
  quoted** (`takenUpGuard.ts`; it uses the submitter classifier of
  `privacy.ts`). In doubt it is withheld; it still counts, and the fold says
  how many were left out and why.
- **The page says who read it: „Gelesen hat ein KI-Assistent."** That a person
  checked the class is said only where it rests on a passage; the Vorlagen
  that say nothing were checked by a person only in samples (maintainer). The
  product itself calls no model.
- **No word on what a Stellungnahme achieved,** no link from a passage to a
  single Stellungnahme, no colour or symbol.

## A new law's text

- **A draft that creates a law shows that law's text by § on its page**
  (`NewLawSection`, `enactedText.ts`), because none of those drafts has a
  readable Textgegenüberstellung. Vorlagen and Anträge without a Begutachtung
  are not in it: their text has not been measured, and they need Parliament's
  credit.
- **The print is a layer over the parse, and the parse does not move for it.**
  `segmentUnits` drops the structure's headings and reads a schedule as text
  of the last § on purpose: every comparison is keyed on that.
- **A table prints as a table only where each block of the parse is one of its
  cells** (`risTables`); otherwise the cells run on under „Nicht lesbar". An
  empty cell carries meaning: it says which column a value stands in.

## Measured figures

| What | Value | Sample, date |
|---|---|---|
| Vorlagen whose Erläuterungen are a PDF only | XXVIII 12 of 155, XXVII 21 of 365, XXVI 8 of 117; all 41 shown | 23.11.2026 |
| The PDF reader against the HTML reader | 200 of 592 Vorlagen with both formats: 195 read, 5 refused; of 5,556 §§, 3 differ | 23.11.2026 |

The figures of the § comparison and its fault injection come from the
measuring round (`shared/data/genauigkeit.json`, skill `harness-round`).
