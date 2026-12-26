# How much legislation never sees a Begutachtung?

**As of 16.09.2026: built.** The site lists these laws and counts them on
`/zahlen`, with a newer and stricter count (62 of 205 laws of GP XXVIII without
a Begutachtung and 8 with an Ausschussbegutachtung, 28.11.2026;
`docs/decisions/parliament.md`, „Measured figures"). This memo is the first
measurement, its method and the reasons for the wording; its shares are not
the ones to quote.

The question: the monitor shows what happens *inside* the Begutachtung. How
much lawmaking happens entirely *outside* it?

**Finding.** In GP XXVIII, 80 of 166 enacted laws (48.2 %) had no Begutachtung
by a ministry; in the complete GP XXVII, 485 of 809 (60.0 %). The larger part
are not Regierungsvorlagen without a Ministerialentwurf but **Initiativanträge**,
and most of those are the coalition's: 48 of 64 in GP XXVIII and 429 of 473 in
GP XXVII were filed by members of the governing parties alone. Government and
coalition bills without a Begutachtung come to 65 of 166 laws (39.2 %) and
442 of 809 (54.6 %).

**Say „Begutachtung", not „public consultation".** Since § 23b GOG-NR
(01.08.2021) Parliament publishes bills and accepts statements on them, and
people use it (§4c).

## 1. Why „Regierungsvorlagen without a Ministerialentwurf" is the wrong unit

That count is 32 of 117 for GP XXVIII (27 %). It misses the route a government
bill can take through its own members of Parliament: an Initiativantrag is a
legitimate instrument, needs no ministerial draft and is not a
Regierungsvorlage. So the unit is the **BGBl. I number**: of the laws that
passed, how many had a Begutachtung first?

| Route | Begutachtung |
|---|---|
| Regierungsvorlage **with** a Ministerialentwurf | yes |
| Regierungsvorlage **without** one | no |
| Initiativantrag (selbständiger Antrag, `ART=A`) | no, by construction |

**The objection:** Initiativanträge are Parliament using its own right of
initiative. Correct, as long as it is the members' own business. Who filed the
Initiativanträge that became law:

| Filed by | GP XXVIII | GP XXVII |
|---|---:|---:|
| **governing parties alone** | **48 (75.0 %)** | **429 (90.7 %)** |
| cross-party | 10 | 21 |
| all Klubs together | 6 | 12 |
| opposition alone | 0 | 11 |

Two caveats. `names[]` lists only the named proposers, not the „Kolleginnen und
Kollegen" of the motion's text. And between 24.10.2024 and 02.03.2025 the
ÖVP-Grüne government was a caretaker without a majority in the house, so a bill
of those two Klubs could not pass on their votes; 14 Anträge fall into that
window, 6 of them by the coalition alone.

## 2. Method

All on Parliament's filter API; the script is
`scripts/corpus/begutachtungSkipped.ts`, the text join
`scripts/corpus/meAntragJoin.ts`.

- List 101 gives the Regierungsvorlagen and the selbständige Anträge on a
  Bundesgesetz (`ART=A`; `A(E)` and `AMIN` cannot become law), list 81 the
  Ministerialentwürfe.
- Each item's detail JSON says whether it became law
  (`content.status.bgbllinks`), whether a Ministerialentwurf preceded it
  (`content.preconst[]`) and who proposed it (`content.names[]`). Which Klubs
  were in government is supplied by hand: there is no field for it.
- One BGBl. number can be reached from two items. It counts once, and where one
  route had a Begutachtung, that one wins.

**The column trap.** List 81 and list 101 do not share a column layout: in list
81 the title is column 4 and column 6 is the ministry; in list 101 column 6 is
the title. Comparing the two by index matches law titles against ministry
abbreviations and returns a clean, confident zero. Take titles from the detail
JSON, and give every matching pass a control that is supposed to produce hits.

**`preconst` is not proof on its own.** 126 d.B. carries no `preconst` key at
all, so its absence says nothing. Cross-checked against list 81 by title and
date: of the 32 Regierungsvorlagen without a `preconst` Ministerialentwurf, 28
have no matching draft before them, and the other 4 match only on a generic ASVG
title, i.e. different laws.

**What the base is.** „Laws reachable from the period's items", not „everything
published in BGBl. I in those months": laws enacted early in GP XXVIII that
originated in GP XXVII are outside. Consistent between periods, wrong for „share
of all law in year X".

## 3. Laws exempt by design

Bundesfinanzgesetze and Bundesfinanzrahmengesetze follow the constitutional
budget timetable and never go to Begutachtung. Calling one „skipped" is wrong.

**There is no field for this.** On GP XXVIII, list 101's `Gruppe` column is
`null` on all 117 Regierungsvorlagen, and the tag „Budget und Finanzen" covers
the Bundesfinanzgesetz 2026 as well as the Anti-Mogelpackungs-Gesetz and the
Preisauszeichnungsgesetz. A rule by keyword or topic would exempt precisely the
cases that are the finding. So the exemption is a table with a reason per entry
(`shared/utils/budgetExempt.ts`): seven items for GP XXVIII, 21 for GP XXVII,
picked by reading all 535 titles without a Begutachtung.

**Two classes stay in the count,** open until someone who knows the procedure
rules on them:

- **Budgetprovisorium** (71/A, 123/A; two items in GP XXVII): budget matter, but
  filed as an Initiativantrag.
- **Parliament's own organisational law** (Geschäftsordnungsgesetz,
  Informationsordnungsgesetz, Bundesbezügegesetz, Klubfinanzierungsgesetz,
  Parteienfinanzierung, Parlamentsmitarbeitergesetz, about six items). Here the
  Initiativantrag is arguably the correct route: these are the Nationalrat's own
  affairs.

Both move the share by a few points, not by half.

## 4. Results

| | GP XXVIII (running) | GP XXVII |
|---|---:|---:|
| Enacted laws reachable from the period's items | 173 | 830 |
| exempt by design | 7 | 21 |
| **Base** | **166** | **809** |
| Without Begutachtung, by the records | 87 (52.4 %) | 514 (63.5 %) |
| Initiativanträge that continue a consulted draft (§4a) | 7 | 29 |
| **Without Begutachtung, corrected** | **80 (48.2 %)** | **485 (60.0 %)** |
| of those, government or coalition bills | 65 (39.2 %) | 442 (54.6 %) |

COVID does not explain GP XXVII: 83 of its 473 Initiativantrag laws carry a
pandemic title, and without them on both sides the share by the records is still
about 63 %.

The count leaves out one kind of consultation it did not know: a committee of
the Nationalrat can itself invite written Stellungnahmen. Such a law had an
**Ausschussbegutachtung**, and the site says so (8 laws in each period, 10.11.
and 28.11.2026).

## 4a. Drafts that were consulted and came back as an Initiativantrag

A ministry can send a draft to Begutachtung and then have members of its party
introduce it as an Initiativantrag. Those laws **were** consulted. In the data
the route does not exist: 96 of 132 drafts of GP XXVIII carry a pointer to their
successor, and every one names a Regierungsvorlage, never an Antrag.

- **Titles do not find it.** Of 91 pairs known to belong together, a quarter
  fell below any usable threshold („Einkommensteuergesetz, Änderung"), and over
  GP XXVII the same titles gave 170 candidates against 37 real ones.
- **The text does.** Both sides publish a „Gesetzestext";
  `scripts/corpus/meAntragJoin.ts` compares five-word shingles, by containment
  of the shorter text, and explains there why not by Jaccard. At a 25 % floor it
  caught 99 % of the known pairs in both periods with no false positive.
- **Where it stays silent:** 6 Anträge in GP XXVIII and 59 in GP XXVII are
  shorter than about 250 words. They count as skipped, which for them is an
  assumption.

**Eight Anträge were filed while the Begutachtung of the matching draft was
still running:** two in GP XXVIII (763/A and 764/A on 23.03.2026, one day before
the deadline) and six in GP XXVII, among them **2173/A, the
COVID-19-Impfpflichtgesetz**, whose text is fully contained in 164/ME.

## 4b. Prior art: Parliament's own Fachdossier

The Rechts-, Legislativ- und Wissenschaftlicher Dienst (RLW) of the
Parlamentsdirektion published
[*Wie haben sich Gesetzesinitiativen in der XXVII. GP verändert?*](https://www.parlament.gv.at/fachinfos/rlw/Wie-haben-sich-Gesetzesinitiativen-in-der-XXVII.-GP-veraendert/)
on 31.10.2024, with a [press release](https://www.parlament.gv.at/aktuelles/pk/jahr_2024/pk1033)
on 11.11.2024. For GP XXVII it reports:

- 53 % of Gesetzesbeschlüsse rested on selbständige Anträge, 38 % on
  Regierungsvorlagen: the first period in which motions outweighed government
  bills.
- In the session 2023/24, 93 of 99 successful motions came from ÖVP and Grüne
  members; of roughly 50 filed by SPÖ, FPÖ and NEOS, none succeeded.
- **19 of those 93 began as a Ministerialentwurf,** the route §4a measures.
- It names the empty-vehicle pattern, *Trägerraketen*: motions changing a
  punctuation mark that are filled with content in committee. The dossier page
  and the press release give different counts (14 and 19 of 99); read the dossier
  before quoting either.

The RLW counted initiative types among one period's Beschlüsse. This memo counts
promulgated laws over two periods, with an exemption list and a correction for
the route of §4a.

## 4c. Skipping the Begutachtung is not disappearing from view

**§ 23b GOG-NR, in force since 01.08.2021:** Parliament publishes a bill and
accepts statements on it for as long as it is before the house. The provision
names Vorlagen der Bundesregierung, selbständige Anträge von Abgeordneten *oder
Ausschüssen*, Gesetzesanträge des Bundesrates and Volksbegehren; Abs. 2 adds
Petitionen and Bürgerinitiativen. Not every Vorlage takes statements: Parliament
refuses them on Staatsverträge („Keine Begutachtung bei dem Doktyp "RVS"
möglich"; 0 statements on 131 such Vorlagen). Details:
`wege-zu-einer-rechtsnorm.md`, „§ 23b GOG-NR: wofür das Fenster gilt".

On the laws counted here as without a Begutachtung:

| | laws with statements | statements |
|---|---:|---:|
| GP XXVIII (of 87) | 43 | 960 |
| GP XXVII (of 514) | 139 | 139,501 |

The distribution is extreme: in GP XXVIII the Waffengesetz-Novelle alone has
466; in GP XXVII the COVID-19-Impfpflichtgesetz has 96,064 and an amendment of
the Epidemiegesetz 27,312. (Ask list 142 per bill and read `count`; the query per
period is capped without a word, `docs/api-exploration.md`, „The filter lists of Parliament".)

**This is not the same procedure:**

| | Begutachtung by the ministry | § 23b statements |
|---|---|---|
| deadline | yes, six weeks recommended | none, open while the bill is in the house |
| who is asked | an invited circle (Länder, Kammern, courts) | nobody; you have to find it |
| who receives it | the drafting ministry, before it files | the Klubs, and it is published; nobody is obliged to read it |
| when | before the bill exists as a bill | after it is already in Parliament |

So the accurate sentence is **„ohne Begutachtung"**, never „ohne Öffentlichkeit"
and never „nie öffentlich konsultiert". These bills skipped the stage where input
can still cheaply change a draft; they stayed visible in the stage where it
mostly cannot.

### Petitionen and Bürgerinitiativen: what becomes of the input there

They take statements through the same list, `BEZUG_ITYP: "PET"` or `"BI"`. What
became of those of GP XXVII, by `status.description` (16.09.2026):

| | Bürgerinitiativen (74) | Petitionen (148) |
|---|---:|---:|
| Ausschussbericht **zur Kenntnis genommen** | 50 | 115 |
| carried into the next GP (§ 21 Abs. 1a GOG) | 18 | 0 |
| Sammelbericht of the Petitionsausschuss | 3 | — |
| still on a committee's agenda, or a Mitteilung | — | 18 |
| assigned to a subject committee, **Beratungen nicht aufgenommen** | — | ~5 |
| **a subject committee reported** | **3** | **4** |

About 4 to 5 % move something; one of the seven reports carries an angenommene
Entschließung. The 18 carried over link their successor in GP XXVIII: ten ended
in Kenntnisnahme a second time, four in a Mitteilung, three were still on the
Petitionsausschuss's agenda and one had reached the Bildungsausschuss.

## 5. What this is *not*

An Initiativantrag is a legitimate instrument, not a trick, and the finding is
not „64 laws were smuggled past the public". It is narrower: **the Begutachtung
is optional, roughly half of enacted law does not pass through it, and most of
that is government business.** Whether it should be so is a political question
this memo does not answer. What constitution and law require of a Begutachtung
is read provision by provision on `/rechtslage`.

„The governing parties file their bills this way" describes a practice; it is no
charge. So the number belongs on the site as a fact about one procedure and as a
figure about the system, **never as a ranking of ministries** (`CLAUDE.md`,
„Framing").
