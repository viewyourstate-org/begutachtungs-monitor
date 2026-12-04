---
name: branch-review
description: Review a finished branch of the Begutachtungs-Monitor before it ships, fix what is clearly wrong, and ask the maintainer only about fixes someone would notice. Covers bugs, code quality and architecture, performance, licences and sources, privacy, the legal pages, gaps, framing, words and accessibility, held against CLAUDE.md and the branch's areas in docs/decisions/. Use when the maintainer says "review the branch", "self review", "is it done?", "check it before we ship", "review before commit" or "/branch-review", and at the end of every branch's work before the `ship` skill's commit or merge.
---

# Branch review

The end of a branch, before `ship`. Independent reviewers read the branch
against the project's rules; this session checks every finding against the
code, fixes what is clearly a fix, and brings the maintainer only the
decisions that are his.

The bar for code quality is high: the code should read as if it had been
written well from the start. Long-term over quick.

## 0. Scope

1. `git branch --show-current`. Never review `main`; the work is on a branch
   (`ship`, step 0). If the branch lives in a worktree, run everything there.
2. Run the scope script from the repository root:

   ```sh
   node .claude/skills/branch-review/scripts/scope.mjs [--base main]
   ```

   It lists the changed files (committed, uncommitted, untracked), the
   decision areas that govern them, the duties a change carries (a moved
   file, `privacy.ts`, a legal page, a new source, a dependency) and hints:
   added lines that match a rule in `scripts/lib/houseRules.ts`. A hint
   marked „fails check:rules" breaks an enforced rule and fails
   `pnpm test`: fix the line, or give the rule a reviewed exception with
   its reason. Any other hint is a lead, not a finding.
3. **Whose changes are these?** Others edit this checkout at the same time.
   Uncommitted and untracked files may be someone else's half-done work.
   Review only the branch's commits and the files you changed in this
   session; name the others in the report and leave them alone (`ship`,
   step 1).
4. Read the whole diff yourself (`git diff <base>` for your files). You
   brief the reviewers and verify their findings; you cannot do either from
   a summary.
5. Run the checks before the review, so a red check is a finding and not a
   surprise at the end:

   ```sh
   pnpm lint
   pnpm typecheck && pnpm typecheck:server && pnpm typecheck:tools
   pnpm test
   pnpm build      # when the scope script says so
   ```

## 1. Review

Two kinds of reviewer, started in one message so they run in parallel.

**Bugs:** invoke the built-in `/code-review` without `--fix`, at `high` for
a branch over about 200 added lines and `medium` below. Pass the branch as
the target. If your own changes are still uncommitted, run it without a
target as well, which reviews the working tree's diff. Its findings join
the others in step 2; nothing is applied yet.

**Project rules:** reviewer agents (`general-purpose`, model `opus`),
read-only. Each gets the checklist sections of `checklists.md` it owns:

| Branch size | Agents |
|---|---|
| up to ~200 added lines, one or two areas | one agent with A, B, C and D |
| larger | four agents: A (quality and architecture), B (performance), C (legal, sources, privacy), D (gaps, framing, words, accessibility) |

Skip B for a branch that changes only docs, copy or tests. A full run at
`high` with four agents is about one wave of the five-hour session limit;
say so before starting a large one.

**The brief** carries the material, never your view of it. A reviewer that
is handed the author's reasoning tends to confirm it. Each brief holds:

- the repository root, the branch, the base, and the files to review (from
  the scope script, without other people's files);
- the decision files the scope script named, to read in full;
- the duties and hints the scope script printed;
- „Read `.claude/skills/branch-review/checklists.md`, section(s) X, and
  return findings in the format at its end. Read-only: edit nothing, run
  no command that writes, start no server.";
- the rule from CLAUDE.md that a Land's or the EU's site is never asked by
  hand.

It does not hold why the change was made this way, what you think of it, or
which parts you are unsure of.

## 2. Verify every finding

A reviewer's finding is a claim, written as confidently when it is wrong.

- Open the code at each finding and confirm the defect yourself: the input,
  the path, the wrong result. Where a test can show it, write the test and
  watch it fail.
- Re-measure every number a reviewer reports (payload size, call count,
  contrast ratio) through the production module or the page itself.
- Merge duplicates across reviewers. A finding that does not hold goes to
  the list of dismissed findings with one line of reason; it is not
  silently dropped.
- A hint from the scope script that no reviewer raised is judged here too.

## 3. Fix now, or ask

The one question: **would someone comparing before and after notice a
difference, other than the bug being gone?** Someone is a reader of the
site, a subscriber of the feed or calendar, a caller of the API, or the
maintainer reading the page.

**Fix now, without asking:**

- a bug: the code does not do what it plainly intends, and the fix makes it
  do that. That the page now works is not a noticeable difference;
- a break of a decided rule (CLAUDE.md, `docs/decisions/`), where the fix
  restores exactly what the rule prescribes: a gap shown through
  `GapNote`, „Paragraph" instead of „Paragraf", a missing 301;
- quality: naming, duplication, dead code, types, structure, comments,
  tests, within the code the branch touched;
- performance that leaves the output as it was;
- a rule the change set that belongs in its `docs/decisions/` area file.

**Ask at the end, and do not apply before the answer:**

- any other noticeable change: what a page shows or hides, copy beyond a
  decided rule, layout, order, a default, a figure, a URL, a field in an
  API response, a feature removed;
- every edit to `/impressum`, `/datenschutz`, `/quellen` or `/ueber`,
  always with the old and the new wording (CLAUDE.md, „Legal");
- anything where the intended behaviour is itself unclear: if you cannot
  say what the code should do, it is not a bug fix;
- a refactor that reaches beyond the branch's own code, however good: name
  it with its size and reason;
- a change to `server/utils/parliament/privacy.ts`, which needs the corpus
  comparison first.

A reviewer's „Noticeable" field is a suggestion; the decision is yours, by
the question above.

## 4. Fix

- The fix the code should have had from the start, not a patch beside it.
  Grep for the same defect elsewhere in the branch's code and fix every
  instance.
- A bug fix gets a test that fails without it, where the repository tests
  that kind of code.
- A rule-restoring fix a reader can see is checked as the `ui-handoff` skill
  says (screenshots at desktop and phone width), and its text goes into the
  report's list of texts to read.
- Touch only your own files and hunks. Never `git stash`, reset, restore or
  check out over someone else's work.
- Afterwards, run the checks of step 0 again. Fix what turned red.
- Do not commit. Committing follows `ship` and needs the maintainer's word.

## 5. Report and ask

In this order, in plain words:

1. **Verdict** in one line: ready to ship, ready after the decisions below,
   or not ready (and why).
2. **Fixed:** one line per fix, with a link to the place, what was wrong and
   the test that now covers it.
3. **Decisions:** numbered. Each says where, what changes for whom (old →
   new behaviour or wording), why, what you recommend, and the alternative.
   Then ask with `AskUserQuestion`, up to four per call, your
   recommendation as the first option. Apply the answers, check again, and
   report what was applied.
4. **Texts to read:** every new or changed text a reader sees, with its
   wording and place (`docs/decisions/legal.md`, „A person reads every
   text"). Say so when there is none.
5. **Dismissed findings:** one line each with the reason, so the maintainer
   sees what was considered.
6. **Checks:** what ran and its result; what was not checked (a real phone,
   a screen reader, a live upstream source, the corpus comparison).
7. **State:** uncommitted, other people's files left alone, worktrees or
   servers still running. Close with one question a single „yes" answers,
   usually „Should I commit?".
