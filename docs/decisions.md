# Decisions

What binds future work and cannot be read off the code: standing rules, the
measurements that carry the product's claims, and alternatives that were
tried and rejected. One file per area under `docs/decisions/`; its
frontmatter names the code it governs, and `.claude/rules/` links to it, so
Claude Code loads the whole file as soon as a session reads that code. **Every
sentence in these files is paid for in every such session.** That is why they
stay short.

## What earns an entry

Most changes earn none. An entry is written when a future session **without
it would plausibly do something wrong**:

- break a legal, privacy, licence, framing or accessibility rule;
- undo a choice of the maintainer that looks arbitrary or like a mistake;
- build again what was tried and failed for a reason that is not obvious;
- lose a figure that a claim on the site or a rule stands on;
- fall into a trap of someone else's system.

What the code, a type or a test shows by itself, how a page is laid out, the
wording of UI copy, what a change moved and how it came about are not entries.
They belong in the code's comment or in the commit message.

## How an entry reads

- The rule as one bold sentence, one reason in a sentence or two, a pointer to
  the code or the measurement. 25 to 70 words, 110 at most.
- Today's state in the present tense: no „until then", no „first built as". A
  date only where the fact ages (a measurement, a source's state, a legal
  reading). „(maintainer)" marks a decision nobody changes without asking.
- **A new entry replaces what it overrules.** The old one goes in the same
  change; git keeps it. Two entries on one subject become one.
- Each rule has one home. Another file points to it or stays silent, and what
  CLAUDE.md says is not said again.
- A figure stands under „Measured figures" with its day and its script, and
  only where the product or a rule stands on it.

GP = Gesetzgebungsperiode, ME = Ministerialentwurf, RV = Regierungsvorlage.

## The areas

| File | What it holds |
|---|---|
| `docs/decisions/foundations.md` | What the product runs on, how sources may be asked, addresses and redirects, caches and memory, language models, feeds and calendars, alarms |
| `docs/decisions/legal.md` | Who is named, what is read and what is only linked, licences and open licence questions, the prose pages' jobs, what is stored and counted, feedback to the monitor |
| `docs/decisions/framing.md` | Framing and what the page may claim; the procedure's figures |
| `docs/decisions/ui.md` | The detail pages, design and accessibility, the gap lead words |
| `docs/decisions/lists.md` | The lists and the homepage: what a row is, what filters and counts mean, topics, the span select, search |
| `docs/decisions/parliament.md` | „Ohne Begutachtung" in the Bund, the joins, Parliament's items and how they are read |
| `docs/decisions/comparison.md` | The § comparison, the Begründungen, Erläuterungen read from a PDF, a new law's text |
| `docs/decisions/lesefassung.md` | The consolidated reading: engine and oracle |
| `docs/decisions/annex.md` | The ministry's Textgegenüberstellung: principles, readers, gate |
| `docs/decisions/draft-check.md` | The annex held word for word against the draft, the Vermerk, the check's known limits |
| `docs/decisions/vision.md` | `/vision` with its three parts; what the monitor reads of each source, kept internal |
| `docs/decisions/measuring.md` | The harnesses and the bench, what a round must pass, `/genauigkeit` |
| `docs/decisions/laender.md` | The Länder |
| `docs/decisions/eu.md` | EU law and federal law carried out by the Länder |
| `docs/decisions/eu-feedback.md` | Who gave feedback on the Commission's portal |
| `docs/decisions/routes.md` | Routes to a norm, and what the monitor follows |
| `docs/decisions/anliegen.md` | Anliegen an den Bund |
| `docs/decisions/watch.md` | What each reader assumes about someone else's format, how it breaks, and what tells us |

Procedures (committing, a measuring round, handing over a UI change,
researching a source) are skills in `.claude/skills/`, not entries here.

## Older texts

On 26.12.2026 the area files were cut to what passes the test above. The long
versions, with the history and the figures of each change, are in git:

```sh
git show 585a4a8c:docs/decisions/ui.md
git show architecture-archive-2026-11:docs/architecture.md   # the change log before that
git show ris-join-archive-2026-11:docs/ris-join.md
git show api-exploration-archive-2026-11:docs/api-exploration.md
```
