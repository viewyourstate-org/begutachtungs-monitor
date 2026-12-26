# Decisions

What binds future work and cannot be read off the code. One file per area
under `docs/decisions/`; its frontmatter names the code it governs, and
`.claude/rules/` links to it, so Claude Code loads the whole file as soon as a
session reads that code. **Every sentence in these files is paid for in every
such session.** That is why they stay short.

## What earns an entry

Most changes earn none. An entry is written only where **all three** hold; in
doubt, none is.

1. **It binds**, for one of four reasons:
   - the maintainer decided it;
   - it is a rule of law, licence, privacy, framing or accessibility;
   - the way was tried and failed;
   - it is a trap in someone else's system that more than one place in the
     code has to know.
2. **The code cannot carry it.** What concerns one file stands in that file's
   comment, and in a test where a test can hold it. „(maintainer)" in a
   comment binds as it does here: nobody changes it without asking.
3. **The mistake can be named.** One sentence says what a future session would
   do wrong without the entry.

How a page is laid out, the wording of UI copy, what a change moved and how it
came about are never entries. They belong in the code's comment or in the
commit message.

A session names each new entry to the maintainer in its closing message, with
the sentence from 3, and `branch-review` holds it against this list.

## A measurement is no decision

A figure ages; a decision holds until someone changes it. So an entry gives the
**yardstick, not the result** („shown once at most one pair in 20 is wrong")
and points to the script that measures it. The figure has a home of its own:

| The figure | Its home |
|---|---|
| stands on the site | the data file the page reads, with its day and script (`docs/routines.md`) |
| is a threshold in the code | at the constant, with day and script |
| is a run the next one is held against | at the head of the script or test that measures it |
| comes from a study done once | the research memo |

When a figure changes, its home changes and the entry stays. When it crosses
the yardstick, the decision is taken again. One exception: a way that failed
may carry the figure that showed it, with its day, because it tells of a trial
back then.

## How an entry reads

- The rule as one bold sentence, one reason in a sentence or two, a pointer to
  the code or the measurement. 25 to 70 words, rarely over 110; a table and the
  points under an entry are not counted.
- Today's state in the present tense: no „until then", no „first built as". A
  date only where the fact ages (a source's state, a legal reading, a failed
  trial). „(maintainer)" marks a decision nobody changes without asking.
- **A new entry replaces what it overrules.** The old one goes in the same
  change; git keeps it. Two entries on one subject become one.
- Each rule has one home. Another file points to it or stays silent, and what
  CLAUDE.md says is not said again.

GP = Gesetzgebungsperiode, ME = Ministerialentwurf, RV = Regierungsvorlage.

## The areas

| File | What it holds |
|---|---|
| `docs/decisions/foundations.md` | What the product runs on, how sources may be asked, addresses and redirects, caches and memory, language models, feeds and calendars, alarms |
| `docs/decisions/legal.md` | Who is named, what is read and what is only linked, licences and open licence questions, the prose pages' jobs, what is stored and counted, feedback to the monitor |
| `docs/decisions/framing.md` | Framing and what the page may claim; what each of the procedure's figures counts |
| `docs/decisions/ui.md` | The detail pages, design and accessibility, the gap lead words |
| `docs/decisions/lists.md` | The lists and the homepage: what a row is, what filters and counts mean, topics, search |
| `docs/decisions/parliament.md` | „Ohne Begutachtung" in the Bund, the joins, Parliament's items and how they are read |
| `docs/decisions/comparison.md` | The § comparison and the Begründungen |
| `docs/decisions/lesefassung.md` | The consolidated reading: engine and oracle |
| `docs/decisions/annex.md` | The ministry's Textgegenüberstellung: what it may be used for, what its check does not see |
| `docs/decisions/draft-check.md` | The annex held word for word against the draft, and the Vermerk |
| `docs/decisions/vision.md` | `/vision` with its three parts; what the monitor reads of each source, kept internal |
| `docs/decisions/measuring.md` | The harnesses and the bench, what a round must pass, `/genauigkeit` |
| `docs/decisions/laender.md` | The Länder |
| `docs/decisions/eu.md` | EU law and federal law carried out by the Länder |
| `docs/decisions/eu-feedback.md` | Who gave feedback on the Commission's portal |
| `docs/decisions/routes.md` | Routes to a norm, and what the monitor follows |
| `docs/decisions/anliegen.md` | Anliegen an den Bund |
| `docs/decisions/watch.md` | Where a reader can break in silence, and what would tell us |

Procedures (committing, a measuring round, handing over a UI change,
researching a source) are skills in `.claude/skills/`, not entries here.

## Older texts

On 26.12.2026 the area files were cut to what passes the test above. The long
versions, with the history and the figures of each change, are in git:

```sh
git show fbcd02c0:docs/decisions/ui.md
git show architecture-archive-2026-11:docs/architecture.md   # the change log before that
git show ris-join-archive-2026-11:docs/ris-join.md
git show api-exploration-archive-2026-11:docs/api-exploration.md
```
