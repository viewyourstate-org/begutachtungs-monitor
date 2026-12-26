# Branch review: the reviewers' checklists

One section per reviewer. The items are questions to put to the branch's
diff, not the rules: each points to where its rule stands, and a finding
cites that source, never this list. Read the named entries in full; they
carry exceptions an item does not repeat. Where an item and its source
disagree, the source wins and the item is out of date.

Read the code around a change, not only the changed lines: the caller of a
changed function, the component that renders a changed field, the test that
should have caught it.

Stay in your section. Something outside it goes into one line at the end of
your report („Outside my section: …"), not into a finding: another reviewer
owns it, and the same finding found twice is paid twice.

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
  `@ts-expect-error` or `eslint-disable` without its reason beside it?
- Types that cross client and server live in `shared/types/`.
- An upstream failure becomes a gap that the page names, never an empty
  list, a zero or a swallowed `catch` (CLAUDE.md, „Say what cannot be
  shown").

**Architecture** (CLAUDE.md, „What this is", „Working rules" and the gotchas)

- Does anything hardcode Austria where configuration would do, write a host
  name, assume the site sits at the root path, or hardcode the current
  legislative period without a fallback? A table of measured data keyed by
  period is fine.
- In `app/`, is `shared/` imported as `#shared/…`, and is a helper used only
  in a `<template>` imported explicitly? (`pnpm check:rules` and
  `tests/templateImports.test.ts` catch the usual forms, not every one.)
- Is a shared `useFetch`/`useAsyncData` key registered with options it
  should not keep?
- Does the change add a standing cost: a database, an account, a state
  layer, anything that needs operating (CLAUDE.md, „Deferred on purpose")?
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

**Procedures** (when the branch changes a skill, a script or a hook)

- Can the instructions be carried out as written, in this checkout where
  others edit at the same time? Do they agree with CLAUDE.md and the other
  skills, especially `ship`?

## B. Performance and operations

The site runs on one small server for under €100 a year, as a caching proxy
in front of official APIs (CLAUDE.md, „Boring, low-ops tech";
`docs/decisions/foundations.md`, „What it runs on", „How a source is asked",
„Caches and memory" and „Operations").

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
- **Request path:** a model call while a request is served; blocking file
  reads or synchronous heavy work in a handler?
- **Client:** a heavy library imported on every page where one page needs
  it; a component that could be lazy; a watcher that refetches on every
  keystroke.
- A performance finding names the cost (measured or estimated with its
  basis), not only the pattern.

## C. Legal, sources and privacy

Sources: CLAUDE.md, „Private information is never committed" and „Legal:
licences and data protection"; `docs/decisions/legal.md` whole, except its
rejected alternatives. Read the bullets of CLAUDE.md in
full: each carries its condition.

- **Legal pages:** could the change make a sentence on `/impressum`,
  `/datenschutz`, `/quellen` or `/ueber` untrue, or leave something unsaid?
  Read the pages and quote the sentence. CLAUDE.md lists the typical
  causes. Does the change state a fact a second page already states?
- **Sources and licences:** does a new or changed source carry its licence,
  stated on `/quellen` and at the content, in the terms CLAUDE.md gives per
  source and per kind of data? Is any licence claim broader than that? A
  new dependency: is its licence compatible with AGPL-3.0-or-later?
- **RIS first:** does the change move the order of `annexSourceFor` or
  `READ_PARLIAMENT_COPY` while the licence question in legal.md „Open
  questions" is still open?
- **Statement texts and covering letters:** does the site or any script
  that reads documents in bulk fetch or parse them, outside the research
  use under § 42h UrhG that legal.md allows?
- **Persons:** can a name, or a field from a submitter's record, reach a
  page, a feed or the SSR payload before the server's filter? A change to
  `privacy.ts` needs the steps CLAUDE.md names, not tests alone, and what is
  named changes only with the maintainer.
- **Third parties, storage, counting:** a resource from a third party at
  runtime, any cookie, anything kept in the reader's
  browser, anything counted per visitor?
- **Private information:** personal data, credentials, e-mail addresses,
  server details, anything from `private/`, and any name, quote or
  identifying paraphrase from private correspondence, in code, comments,
  docs, tests, fixtures or data files.
- **„Gelesen" on `/ueber`:** list every new or changed text a reader sees,
  with its wording and place (legal.md, „A person reads every text …").

## D. Product rules: gaps, framing, words, accessibility

Sources: CLAUDE.md, „Say what cannot be shown, and why", „Framing", „Words"
and „Accessibility and design"; `docs/decisions/ui.md` and
`docs/decisions/framing.md`. The frame binds every UI and copy change, not
only figures: read the framing.md entries above „The conditions for taking
part" for any change a reader sees.

- **Gaps** (ui.md, „A gap sentence opens with one of four lead words …" and
  „A list's notes state, they do not explain"): wherever the change can
  fail to show a step, does the page say so and why, with the right lead
  word for whose gap it is? Is a form the entry allows (a label first, an
  error box's heading, a state of the procedure, a sentence that follows a
  named gap) mistaken for a break? Is a forbidden wording used? Do gaps
  with one lead word stand unmerged in one place, or does a reason in a
  merged note not name what it speaks of (ui.md, „Gaps that stand together
  say each lead word once")?
- **Absence and comparisons** (framing.md, „„Bisher keine
  Regierungsvorlage" only when proven." and the entries after it): does a
  claim of absence have its proof, and does a comparison show only what is
  verified, listing what it could not match?
- **Framing** (framing.md, „Nachverfolgung, not pillory." through „No
  change figure is read as the effect of a Stellungnahme.", and „Club
  votes"): are changes after the Begutachtung as prominent as standstill?
  Is a yardstick one an official body set, both sides counted, the fact in
  the yardstick's words? Does a list sort by outcome, a ranking order
  actors, a word judge, a colour alarm, or a figure read as an effect?
- **Words** (CLAUDE.md, „Words"; ui.md, „The page says „Ministerium",
  never „Ressort", …" and „It is called „Feedback zum Monitor" …"): our own
  German text uses the house words; quoted sources, their regexes, API
  parameters and English comments keep theirs.
- **Accessibility** (ui.md, „Design and accessibility"; WCAG 2.2 AA):
  semantics, keyboard and visible focus, labels, heading order, text
  alternatives, the decided target size, nothing by colour alone. Contrast
  is computed, never judged by eye: 7:1 for text, 3:1 for non-text marks.
- **Design** (ui.md, „Two hues, one meaning each."): blue for what one can
  do, yellow the highlighter, selection in ink; hierarchy from size and
  weight; no decoration that carries no information, with the exception
  ui.md names.
- **Addresses:** an address that goes away keeps a 301 to its nearest
  successor (CLAUDE.md, gotchas).
- **Dates:** a date on a page comes from the data, never from a constant in
  the code. A date the change writes into docs, a decision entry or a
  comment comes from `date` and lies no later than today (CLAUDE.md,
  „Dates come from `date`").
- **Decisions:** hold every entry the branch adds to `docs/decisions/`
  against the three points of `docs/decisions.md`, „What earns an entry". One
  that fails a point is a finding: the rule moves to the code's comment, a
  measured figure to its home. Does the branch set a rule that passes all
  three and stands nowhere? Does it contradict an entry? Then one of the two
  is wrong.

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
that would convince the maintainer. If a section has nothing, say „No
findings" and list what was checked.
