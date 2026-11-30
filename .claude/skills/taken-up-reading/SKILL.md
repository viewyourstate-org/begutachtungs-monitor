---
name: taken-up-reading
description: Read by hand whether a Regierungsvorlage's Erläuterungen say which suggestions from the Begutachtung were followed (Entschließung 200/E XXV. GP, Punkt 2e), for the Vorlagen no classes file holds yet, and write the classes into data/bedingungen-gp<n>-klassen.json for the maintainer's check. Use when the maintainer asks to "read the unread Vorlagen", "class GP XXVII", "extend the reading", "the Vorlage only says 'found by search'", or when `pnpm corpus:taken-up-unread` lists Vorlagen to read. Not for the count's figures on /zahlen (those come from the record, `pnpm corpus:bedingungen-record`).
---

# Reading what a Vorlage took up

A draft's page says under „Die Regierungsvorlage" whether the Vorlage's
Erläuterungen say which suggestions were followed. Where the Vorlage is in a
classes file, the page states its class and quotes the passages
(„Gelesen hat ein KI-Assistent."). Where it is not, the page shows only what
a word search found, „Gefunden durch Suche, nicht gelesen". This skill turns
the second kind into the first. The rule behind the row:
`docs/decisions/comparison.md`, „The Begründungen", „What the Erläuterungen
say about the Begutachtung".

**No model is called by the product, and none by the script.** The reading
is a session's work, done offline, and nothing it produces is committed
before the maintainer has checked it.

## 1. The list

```sh
pnpm corpus:taken-up-unread -- --gp XXVII
```

Writes into `.cache/taken-up/<gp>/` (never the repository):

- `reading-sheet.md`: every Vorlage with a linked Ministerialentwurf that no
  classes file holds, with its drafts, its Erläuterungen and every candidate
  passage of the finder, each with its place („¶12 BT": the paragraph's
  index in `erlParagraphsOfHtml`, or the sentence's in a PDF, and its part).
  „[Person?]" marks a passage the page would not quote.
- `vorlagen.json`: the same rows, read Vorlagen included.
- `persons.md`: the passages that name, or might name, a person.

One request at a time, everything cached; a rerun is free.

## 2. Classing, Vorlage by Vorlage

Fix the classes before reading the documents. They are the count's
(`ACCOUNT_CLASS_DE` in `shared/utils/bedingungen.ts`):

1. says as a whole which suggestions were followed
2. says so at single provisions
3. mentions the Begutachtung without saying what was taken up
4. says nothing
5. not readable (the Erläuterungen are a scan or cannot be read whole)

For each Vorlage on the sheet:

- **Read every candidate in its paragraph, not only the sentence.** A
  candidate is a word hit, not a finding: „Begutachtung" also names the EU's
  peer reviews, „Stellungnahme" a body's opinion inside the procedure the
  law sets up.
- **A passage counts only if it is new against the draft's Erläuterungen.**
  The draft's own text cannot report on its Begutachtung. Open the draft's
  Erläuterungen (its page at Parliament, linked on the sheet; RIS's copy is
  the same document) and look for the passage there. If it already stood in
  the draft, it does not count, however much it sounds like an account
  (527 d.B. XXVIII, „Über Vorschlag des Österreichischen
  Rechtsanwaltskammertags", seven times, all in the draft).
- **A passage that names a suggestion and who made it, new against the
  draft, but not the Begutachtung,** is class 2 with
  `"begutachtungNamed": false` (294 and 621 d.B. XXVIII).
- **Class 4 needs more than an empty sheet.** The finder can miss a wording.
  In every tenth Vorlage of class 4 (in order of number), read every
  sentence that is new against the draft; in all of them, every new sentence
  with a word of taking up („berücksichtigt", „übernommen", „folgend",
  „aufgegriffen", „Rechnung getragen") or the name of a body that files
  Stellungnahmen. Say how many sentences that was.
- **Quote** for classes 1 to 3 the one passage that best shows it, verbatim,
  typos included; context the line before supplies goes in square brackets.
  The page checks that the quote stands in one of the listed paragraphs,
  so the places must be the sheet's.

## 3. The classes file

One file per period, `data/bedingungen-gp<n>-klassen.json` (n the period's
number: 27 for XXVII), in the format of `data/bedingungen-gp28-klassen.json`:

```json
{
  "gp": "XXVII",
  "readOn": "YYYY-MM-DD",
  "yardstick": "Entschließung 200/E XXV. GP, 16.05.2017, Punkt 2e",
  "reading": { "passages": 0, "vorlagenWithPassages": 0, "draftDocuments": 0, "sampleVorlagen": 0, "sampleSentences": 0, "sweepSentences": 0, "movedBySweep": 0 },
  "rows": [
    { "citation": "409 d.B. XXVII", "class": 2, "paragraphs": ["¶12 BT"], "quote": "…", "otherPassages": ["¶3 AT"], "note": "…" },
    { "citation": "107 d.B. XXVII", "class": 4 }
  ]
}
```

- `readOn` from `date`, never from a date in the text.
- `paragraphs`: the places that put the Vorlage in its class;
  `otherPassages`: candidates read and not counted, with a `note` saying why.
- One row per Vorlage the sheet lists, none left out. A Vorlage the reading
  could not finish stays out of the file (the page keeps the search).
- Notes say what the document says, never who said what in private.

Register the file in `CLASSES` in `server/utils/parliament/takenUpService.ts`
(an import beside `classesXXVIII`). The script reads every file in `data/`
by itself.

## 4. Check, then hand over

- `pnpm corpus:taken-up-unread -- --gp <gp>` again: the sheet must now be
  empty for the period.
- `pnpm test` (`tests/takenUp*.test.ts`), the three typechecks, a draft page
  of each class on the dev server.
- **Hand the list to the maintainer before anything is committed:** a sheet
  in the shape of the count's (`.cache/bedingungen/XXVIII/reading-sheet.md`):
  Part A the Vorlagen of classes 1 to 3 with their quotes, Part B the class-4
  sample and the sweep, each with „- [ ] ok". A draft's page and
  `/ueber` say a person checked every class that rests on a passage (Part A)
  and the rest in samples; that is only true after his check.
- The commit follows the `ship` skill. `/zahlen` counts GP XXVIII only; a new
  period's classes reach draft pages, not its figures.
