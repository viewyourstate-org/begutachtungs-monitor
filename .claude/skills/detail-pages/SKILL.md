---
name: detail-pages
description: Change, add or align a detail page of the Gesetzgebungsmonitor — the page of one draft (Ministerialentwurf, RIS record, a Land's draft), a Regierungsvorlage or motion, a Land's Landtag motion, a law (Land law, Bundesrecht), an Anliegen, or an EU act, proposal, initiative or Citizens' Initiative. Use for any change to what such a page shows or how (a section, a fact, a door, a credit line, a gap sentence, the header or state card), for a new page kind or a new country, and whenever the maintainer says "all draft pages the same", "why does the Land page not have …", "align the pages", "also on the EU pages" or "do it everywhere". Covers the skeleton (DetailPage, DetailSection, DoorCard, PageDoor), carrying a change to every page family, the checks that hold the pages together, and the screenshots of each family.
---

# Detail pages

Every detail page stands on one skeleton. The maintainer's
standing wish: all draft pages, across their categories, are treated the
same, so a reader meets one page and not ten. The skeleton makes the shared
parts impossible to forget; what stays the page's own (its facts, its
sections' content) is where pages drift, and this skill is the check for it.

The rules: `docs/decisions/ui.md`, „The detail pages". Read it first; this
skill says how to work, not what the rules are.

## 1. The skeleton

| Part | Where | What it holds |
|---|---|---|
| `DetailPage` | `app/components/detail/DetailPage.vue` | width (`max-w-3xl`), loading gate, `<article>`, back link, `#header`, `#state`, the door cards, `#notes`, the chapters |
| `DetailSection` | `app/components/detail/DetailSection.vue` | one chapter: `<section id>`, h2 with `#` link, `space-y-8` body, the short door cards of its doors at its end |
| `PageDoor` | `app/utils/pageDoors.ts` | one open window as data: its `section`, Frist or heading, note, gap, quote, expectation, groups, actions |
| `DoorCard` | `app/components/detail/DoorCard.vue` | draws a door, full under the state card or `compact` at a section's end |
| `SectionDoors` | `app/components/detail/SectionDoors.vue` | the short cards of a chapter: at its end, or under its list where the chapter is `doorsInline` |
| `DatedRecord` | `app/components/detail/DatedRecord.vue` | a dated record folded at a chapter's end („Alle Schritte im Landtag", an EU procedure's steps); the page fills each row's text |

A page never writes `<section class="page-section">`, a `SectionHeading`, a
door card, a `DoorButton` row or a `max-w-*` of its own: the house rules
`detail-section-shell`, `detail-door-card` and `detail-page-width` fail
`pnpm check:rules` on it, and `tests/detailPages.test.ts` fails a page with
a dynamic route segment that does not render `DetailPage`.

## 2. The families

A change reaches every family it applies to. Before calling it done, walk
this list and say for each: changed, not applicable (why), or left (why).

| Family | Page | Its own components |
|---|---|---|
| Ministerialentwurf | `app/pages/bund/entwuerfe/[gp]/[inr].vue` | `DraftStatementsBlock`, `RvStationSection`, `ParliamentStationSection`, `BgblStationSection` |
| RIS record (Gesetz, Verordnung of the Bund) | `app/pages/bund/entwuerfe/[id].vue` | `RegulationBgblSection` |
| Regierungsvorlage, Antrag, motion, Staatsvertrag | `app/pages/bund/[kind]/[gp]/[inr].vue` | `ItemOwnBlocks`, the two station sections above |
| A Land's draft (one thin route, `app/pages/laender/[land]/entwuerfe/`) | `app/components/land/LandDraftPage.vue` | `LandStationSections`, `LandStatements` |
| A Land's law (one thin route, `…/gesetze/`) | `app/components/land/LandLawPage.vue` | `LandStationSections` (shared with the Land's draft; `law` carries what only RIS adds) |
| A Land's Landtag motion (one thin route, `…/antraege/`) | `app/components/land/LandAntragPage.vue` | one section „Im Landtag" of its own; no `LandStationSections` |
| Anliegen | `app/components/anliegen/AnliegenPage.vue` (four thin routes under `app/pages/bund/`) | `app/utils/anliegenView.ts` builds its door |
| EU act, proposal, initiative, Citizens' Initiative | `app/pages/eu/…` (four routes) | `EuStationSection`; the views in `app/utils/eu*.ts` build their doors |
| Grundsatzgesetz (Bundesrecht) | `app/pages/bund/gesetze/[year]/[number].vue` | — (no state card) |

The shared station components serve several families: a change to
`ParliamentStationSection` lands on the Ministerialentwurf and on the
Vorlage at once, a change to the Land's equivalent (`LandStationSections`)
on a Land's draft and a Land's law at once; neither reaches the other side.
Name both sides. A Land's Landtag motion uses neither, but its section „Im
Landtag" keeps the row titles and the order of `LandStationSections`: carry
such a change there by hand.

## 3. Common changes

- **A door** (a window to take part in). Build a `PageDoor` in the page's
  `doors` computed, or in its view where the view is unit-tested (EU,
  Anliegen). Only open windows. Its `section` is the id of the chapter
  where the decision to take part is made. The short card follows. An
  action that would be no action at the section's end gets `repeat: false`
  and a comment with the reason. A door's body beyond the fields (a
  sentence with a link) goes into the `#door-<id>` slot. Where the list a
  reader decides at is followed by further blocks in the same chapter, the
  chapter takes `doorsInline` and the body places `<SectionDoors />` under
  the list (a motion's „Im Parlament"); in development a chapter that
  forgot the marker warns in the console.
- **A chapter.** `<DetailSection id heading>`, opening with its facts
  (a `FactList` or `EntwurfFrame`, a credit line under it). Its id is the
  rail's anchor: add it to the page's anchors computed exactly where the
  section renders. An id in circulation never changes (or keeps a
  redirect, CLAUDE.md).
- **A sub-section.** `PageSubsection` with an id where something links to
  it. A fold of documents is a `FoldSection`.
- **A gap.** `GapNote` with one of the four lead words; a state of the
  procedure is no gap and stays a sentence (ui.md).
- **A credit line.** `SectionCredits` under the frame or list it credits,
  with `sources` where the provenance helpers know the source.
- **A header item** (Zitieren, a byline, a summary lead): every family
  whose source has the thing gets it; say for each family that has none
  why not.
- **A new page kind or country.** A route with a dynamic segment rendering
  `DetailPage` (or a component that does, added to `SKELETON_COMPONENTS` in
  `tests/detailPages.test.ts`), and its files added to `DETAIL_FILES` in
  `scripts/rules/houseRules.ts`.
- **A change to the skeleton itself** changes every page: screenshot every
  family (step 4), and update ui.md and this skill in the same change.

## 4. Check

```sh
pnpm check:rules
npx vitest run tests/detailPages.test.ts
pnpm lint && pnpm typecheck && pnpm test
```

Then the pages, through the running dev server (never a Land's or the EU's
site by hand): find live examples through our API, e.g.
`/api/drafts?status=open` (an open Ministerialentwurf),
`/api/dashboard/zweite-runde` (an open Regierungsvorlage or motion),
`/api/laender` and `/api/laender/<land>/…` (a Land's draft with a form,
with an e-mail address, a closed one with Landtag stations),
`/api/laender/antraege` (a Landtag motion; one that became a law redirects
to the law's or the draft's page),
`/api/anliegen` (an open one with Unterstützen and Stellungnahme), the EU
endpoints under `server/api/eu*`. Screenshot every family the change
touches at 1280 and 390 px with
`node .claude/skills/ui-handoff/scripts/shot.mjs <url> <scratchpad dir> --widths=1280,390 --full`,
and look at them. A door must appear twice: under the state card and at
its section's end. In development `DetailPage` warns in the browser
console when a door's section does not render; the screenshot script
prints those warnings.

Hand over with `ui-handoff`, listing the families from step 2 and what
became of each.
