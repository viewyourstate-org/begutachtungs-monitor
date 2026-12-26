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
Begründungen, and what the Erläuterungen say about the Begutachtung. How units
are paired and when a change is editorial stands at the functions of
`server/utils/diff/`.

## Stations and pairs

- **Each comparison runs between adjacent stations by default,** so that every
  change belongs to one actor: ministry, committee, plenary. No pair runs from
  the Plenarfassung to the Bundesgesetzblatt, because nobody changes the text
  between them (`shared/utils/lawStations.ts`).
- **Each side of a comparison carries its own licence credit.** The line names
  who published each document, and the claim follows from publisher and
  station (`shared/utils/provenance.ts`): RIS documents are CC BY 4.0,
  parliamentary documents free works, a Ministerialentwurf read at Parliament
  carries no claim.
- **The draft's text is read from Parliament's HTML first, from the RIS XML
  only where that is missing** (`readDraftUnits`). The later stations exist
  only as Parliament's HTML; XML against HTML shows differences the format
  made. The Textgegenüberstellung reads RIS first, for the licence. Neither
  order moves while the licence question is open.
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
- **An inferred station shows how it was inferred.** That a draft became law
  as an Initiativantrag is our conclusion from the overlap of the texts, so
  the Antrag and the share stand beside it. That an Antrag bundles several
  drafts is read off the wording (`bundledByWording`); the page never says
  that Parliament links them. The claim is about time, never about cause.
- **A draft whose period ended without a Vorlage is never called lost** („nicht
  mehr möglich"): it can still get one in the next period, and the page gives
  the figure for how often that happened (`gpEndedBodyDe`).
- **No pair „Geltendes Recht → Ministerialentwurf".** It would mean applying
  the draft, not comparing two texts, with one left side per amended law. The
  Textgegenüberstellung and the Lesefassung answer that question.

## Units

- **Both readers (Parliament's HTML, RIS's XML) make the same units of the
  same text:** Artikel line and name as two blocks, a schedule's designation
  as text, images as „[Abbildung]", signs read in `stripMarkup`. What only one
  of them drops shows as a change nobody made. A new form goes into both.

## The Begründungen

- **A Begründung is attached to a § only where the law is certain: a wrong
  one is worse than none.** A passage under another law's Artikel is left out.
  A heading over several laws counts for each of them where the Begründungen
  are compared (`ofLaw`), and is left out beside the Textgegenüberstellung of
  a package, where a passage stands at one law's § (`namesSeveralArticles`).
- **A change whose Begründung could not be attached says so, at the change,
  and names whose gap it is** (maintainer; `provesAbsence`). Where our join
  failed it is „Nicht lesbar", ours, with a reason only where one is proven.
  Where the document demonstrably has no passage it is a fact about the
  document, without a lead word and never „Nicht veröffentlicht": prose
  elsewhere may still touch the change. An inserted or removed change gets the
  line only on such proof.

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
  quoted** (maintainer; `takenUpGuard.ts`, which uses the submitter classifier
  of `privacy.ts`). In doubt it is withheld; it still counts, and the fold says
  how many were left out and why.
- **The page says who read it: „Gelesen hat ein KI-Assistent."** That a person
  checked the class is said only where it rests on a passage; the Vorlagen
  that say nothing were checked by a person only in samples (maintainer). The
  product itself calls no model.
- **No word on what a Stellungnahme achieved,** no link from a passage to a
  single Stellungnahme, no colour or symbol.
