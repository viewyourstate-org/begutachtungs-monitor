# Branch review: the reviewers' checklists

One section per reviewer. Each item is a question to put to the branch's
diff, with the rule behind it. The rules themselves stand in `CLAUDE.md` and
`docs/decisions/`; where an item and a decision file disagree, the decision
file wins and the item is out of date.

Every reviewer reads the code around a change, not only the changed lines:
the caller of a changed function, the component that renders a changed
field, the test that should have caught it.

## A. Code quality and architecture

The bar: code that reads as if it had been written well from the start, not
a patch beside the code it changes. Long-term over quick.

**Clarity**

- Does every name say what the thing is, in the domain's words (`Draft` for
  the Entwurf, the station names of the source)? One word for one thing:
  does a new name duplicate a concept that already has one?
- Does a function or component do one job? A function that needs „and" in
  its name, or a component whose template carries logic beyond display,
  wants splitting.
- Do comments say why, and point to the rule or measurement (`docs/decisions/…`,
  a constant's calibration)? A comment that repeats the code, or describes
  a state the code no longer has, goes.
- Dead code, unused exports, commented-out code, a parameter nobody passes,
  a branch that cannot be reached?

**Idiom**

- Does a helper, component or composable for this job already exist? Grep
  before accepting a new one. Two ways of doing the same thing in the
  codebase is a finding.
- Vue: props typed, no prop mutated, `computed` over a `watch` that sets
  state, no logic in the template that a computed or a util would name.
  Markup repeated in two components belongs in one.
- Tailwind: the site's tokens (the shared colour and type file), no
  arbitrary value where a token exists, no style a sibling component
  expresses differently.
- Copy: in one module where it is used in more than one place, and kept
  where a second language can replace it, never assembled inside logic.

**Types and errors**

- `any`, a cast that hides a mismatch, a non-null `!` without a reason, an
  `@ts-ignore` or `eslint-disable` without its reason beside it?
- Types that cross client and server live in `shared/types/`.
- An upstream failure becomes a gap that the page names, never an empty
  list, a zero or a swallowed `catch` (CLAUDE.md, „Say what cannot be
  shown").

**Architecture**

- Nothing hardcodes Austria where configuration would do; countries are
  path segments. No host name: the address comes from
  `runtimeConfig.public.siteUrl`, and nothing assumes the site sits at the
  root path.
- The current legislative period is never hardcoded without a fallback.
  A table keyed by period for measured data is fine; „the current one" is not.
- In `app/`, `shared/` is imported as `#shared/…`. A helper used only in a
  `<template>` is imported explicitly.
- A shared `useFetch`/`useAsyncData` key is never registered with
  `enabled: false` as a placeholder.
- Low-ops: no database, no accounts, no state layer, nothing that needs
  operating. A new standing cost is a finding (CLAUDE.md, „Deferred on
  purpose").
- Does the change bend around a structural problem (a third special case,
  a flag threaded through four layers, a module that knows too much)? Then
  name the refactor that would remove it, with its size. That is a proposal
  for the maintainer, not a fix.

**Tests**

- Is the new behaviour covered by a test that would fail without it? An
  upstream shape is tested against a recorded fixture, not a hand-written
  guess.
- Do the tests check behaviour, not implementation details that a refactor
  would break?
- „Changes nothing" in a measurement is suspect until the harness is shown
  to cover the path (CLAUDE.md, „Measure, then show").

## B. Performance and operations

The site runs on one small server for under €100 a year, as a caching proxy
in front of official APIs.

- **SSR payload:** does a page ship only what it renders? Upstream data is
  reduced on the server; a whole upstream record in the payload is a
  finding. Check with the page's `__NUXT_DATA__` size if in doubt.
- **Upstream calls:** cached through the Nitro proxy, with a key that
  neither collides (two meanings, one key) nor fragments (a new entry per
  request)? A request per item in a loop (N+1) where one list call would do?
  A Land's or the EU's site asked more often than before, or a source that
  answered 403 asked at all (`docs/decisions/foundations.md`, „Upstream
  blocks are respected")?
- **Memory:** a `Map`, array or cache at module level that grows with
  requests and has no bound or eviction? A large document held whole where
  it could stream? A timer or listener without cleanup?
- **Algorithms:** quadratic work over a law's full text or a list of
  hundreds of drafts, where an index or a single pass would do?
- **Request path:** no model call while a request is served; no blocking
  file read or synchronous heavy work in a handler.
- **Client:** a heavy library imported on every page where one page needs
  it; a component that could be lazy; a watcher that refetches on every
  keystroke.
- A performance finding names the cost (measured or estimated with its
  basis), not only the pattern.

## C. Legal, sources and privacy

Read `CLAUDE.md`, „Non-negotiables", and `docs/decisions/legal.md` first.

- **Legal pages:** could the change make a sentence on `/impressum`,
  `/datenschutz`, `/quellen` or `/ueber` untrue, or leave something unsaid?
  Typical causes: a new or changed source, a field or a name newly shown or
  withheld, anything stored, cached or counted, a cookie, a third party,
  hosting, money, a feature added or removed. Read the pages; quote the
  sentence that goes wrong.
- **Each fact on one page:** does the change add a fact a second page
  already states?
- **Sources and licences:** a new source ships with its licence checked and
  stated on `/quellen`, and a credit line at the content. No blanket CC BY
  claim: the licence differs per source and per kind of data
  (Parliament's Begutachtung data carries no grant; everything about
  Stellungnahmen is excluded from reuse). New dependencies: licence
  compatible with AGPL-3.0-or-later?
- **RIS first:** where a document exists in both sources, RIS is read first
  (`annexSourceFor`); `READ_PARLIAMENT_COPY` does not move.
- **Statement texts** are linked, never fetched or parsed by the product.
- **Private persons are counted, never named.** The filter runs on the
  server before anything reaches the SSR payload; in doubt a submitter is a
  person. A new field from a submitter's record, a new list that shows
  names, or a change to `privacy.ts` (which requires the corpus comparison,
  not tests) is a finding until shown safe.
- **No third-party resources at runtime:** web fonts, CDN, analytics, an
  embedded frame, a third-party cookie. The one cookie is `quellen`.
  Page views are counted, visitors are not: nothing per visitor is stored.
- **Private information:** personal data, credentials, e-mail addresses,
  server details, anything from `private/`, and any name, quote or
  identifying paraphrase from private correspondence, in code, comments,
  docs, tests or fixtures.
- **„Gelesen" on `/ueber`:** list every new or changed text a reader sees,
  with its wording and place, so the maintainer reads each before it goes
  live.

## D. Product rules: gaps, framing, words, accessibility

Read `docs/decisions/ui.md` and, where the change touches figures or
outcomes, `docs/decisions/framing.md`.

- **Gaps:** wherever the change can fail to show a step, does the page say
  so and why? Every gap sentence opens with one of the four lead words,
  written through `shared/utils/gaps.ts` and rendered with `GapNote`. A gap
  that renders as an empty result, a zero or silence is a finding.
- **Absence needs proof:** „no Regierungsvorlage yet", „not promulgated":
  without proof, the weakest state the evidence supports.
- **Comparisons** show only what is verified; an unmatched section is listed
  as such, never dropped or guessed.
- **Framing:** no ranking by outcome, no sum of points, no accusation badge,
  no figure presented as the effect of a Stellungnahme. A mark states a
  fact in the yardstick's own words and names the body the source holds
  responsible.
- **Words** in our own German text: „Paragraph", „Ministerium",
  „Anweisung", „Vermerk" for the pill at a §, „Entwurf" for the object,
  „Begutachtung" for the stage.
- **Accessibility, WCAG 2.2 AA:** semantic elements before ARIA; every
  control reachable and operable by keyboard with a visible focus; labels on
  inputs; heading order; text alternatives; target size; nothing conveyed by
  colour alone. Text contrast is 7:1 and computed, never judged by eye.
- **Design:** two hues with one meaning each (blue: you can do something
  here; yellow: the highlighter). Hierarchy from size and weight. Decoration
  that carries no information is a finding.
- **Addresses:** an address that goes away keeps a 301 to its nearest
  successor.
- **Dates** come from `date` or the data, never from text; a date later than
  today is an error.
- **Decisions:** does the change set a rule that outlives it? Then it
  belongs in its area file in `docs/decisions/` in the same change. Does it
  contradict an entry there? Then one of the two is wrong.

## The finding format

Every reviewer returns findings in this shape, most severe first, and
nothing else:

```
### <short title>
- Where: path:line (and the other places it occurs)
- Dimension: A | B | C | D
- What is wrong: <the defect, concretely: input or state → wrong result>
- Rule or reason: <CLAUDE.md section or docs/decisions/<file>, „<entry>">
- Fix: <the change, specific enough to apply>
- Noticeable: no | yes: <what a reader, subscriber, API caller or the
  maintainer would see change, other than the bug being gone>
- Confidence: certain | likely | unsure (and what would settle it)
```

No finding without a place. No style preference without a rule or a reason
that would convince the maintainer. If a dimension has nothing, say
„No findings" and list what was checked.
