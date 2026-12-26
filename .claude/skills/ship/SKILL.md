---
name: ship
description: Commit, review, merge, clean up, push and deploy changes to the Gesetzgebungsmonitor. Use before every git commit in this repo, even a one-line one, before starting work that will be committed (it opens the local branch), and whenever the maintainer says "commit", "merge", "merge to main", "push", "commit push", "commit push deploy", "ship", "deploy", "is it live?" or "is it in?". "Ship" means commit, review, merge and clean up, never push or deploy; "deploy" pushes main and then deploys. Covers working on a local branch, staging only your own changes in a checkout other people edit at the same time, the checks, the commit message, the review before the merge, the local merge into main, removing the merged branch and its worktree, the push of main and the deploy with its checks afterwards.
---

# Ship

Work happens on a local branch. The steps run in this order. The commit
needs no word from the maintainer; each of the others needs its own:

1. **Commit:** when a piece of your own work is finished and the checks are
   green, commit it on the branch without asking, say what you committed,
   then stop. Where a skill has the maintainer read the result first
   (`feedback-round`, `taken-up-reading`), that reading comes before the
   commit. This covers your own changes only: a change in the tree that you
   did not make is committed only when the maintainer names it. „Commit
   and bring it on main" does not name it.
2. **Merge:** merge the branch into `main` locally (step 5), then clean up
   (step 5a).
3. **Push:** push `main`. If the work is still on an unmerged branch,
   "push" includes the merge. Say so in one line, then do both.
4. **Deploy:** push `main` (step 6), then put live what it holds (step 7).
   „Deploy" is the go-ahead for both.

**"Ship" is the go-ahead for commit, review, merge and clean-up** in one
run, without stopping between them: commit the branch's work, write its
change entry (step 4a), run `branch-review` if the newest commit carries no
review note, merge into `main` locally, remove the merged branch and its
worktree. It never pushes and never deploys. It still stops at a red check,
a foreign commit on `main`, a refused branch switch, and at the review's
decisions, which are the maintainer's.

Otherwise a step that went well is no licence for the next one: the
maintainer reviews between steps, and some weeks have a deploy freeze.

## 0. The branch

Before the first edit, check `git branch --show-current`. If it is `main`,
open a local branch named after the work, in short kebab-case
(`git switch -c land-steiermark-tgu`), and say so. One topic per branch;
work that continues a branch stays on it. `scripts/dev/state.sh` (shown at
the start of every session) lists the branches and where each is checked
out.

When the checkout is on another branch or holds someone else's uncommitted
work, do not switch it: open the branch in a working copy of its own,
`scripts/dev/worktree.sh new <branch> --dir <scratchpad>`, and work there.

**Every working copy is made and removed with `scripts/dev/worktree.sh`,
never by hand:** `new <branch>` for work on a branch, `at <ref>` for a
check or a measurement, `preview <path>` for its dev server, `rm <path>`.
Its header has the reasons. Two rules stay yours:

- Never link `.nuxt` into a copy: `nuxt prepare` and `pnpm typecheck` would
  write through the link into the main checkout's build folder, under the
  maintainer's running dev server.
- Never run `pnpm install`, `add` or `remove` in a copy whose `node_modules`
  is a link: it purges the main checkout's modules. A copy that needs its
  own is made with `at <ref> --install`.

Never run two builds at once from linked copies: they share one build
folder in `node_modules/.cache`.

## 1. Whose changes are these?

The maintainer edits this checkout from an IDE while Claude works, and
other Claude sessions may be working in it too. The most frequent mistake in
this repo's history is a commit that swept someone else's half-done work in
under Claude's message, so this step comes before everything else.

1. `git branch --show-current` and `git log -1 --oneline`: is HEAD where it
   was when you started?
2. `git status --short` and `git diff --stat`. Name the files you changed in
   this session, from memory of the session, not from the status list.
3. Stage by path, only your files. Never `git add -A`, `git add .` or a bare
   `git commit -a`.
4. A file with your hunks and someone else's: stage hunks, not the file.
   `git diff -- <file> > <scratchpad>/p.patch`, delete the foreign hunks,
   `git apply --cached --recount <scratchpad>/p.patch`.
5. `git diff --cached --stat`: does the size match what you wrote, and is
   nothing in the index that someone else staged?
6. Never `git stash` (it is shared by every worktree), never
   `git checkout -- <file>` or `git restore` on a file you did not write.

After staging hunks, the working tree is not what gets committed. For
anything beyond a trivial split, run the checks on the staged state:

```sh
copy=$(scripts/dev/worktree.sh at HEAD --staged --dir <scratchpad>) \
  && (cd "$copy" && pnpm lint && pnpm test)   # and the typechecks
[ -n "$copy" ] && scripts/dev/worktree.sh rm "$copy" --force
```

Keep the `&&`: a failed script prints no path, and `cd ""` stays where it
is, so the checks would report green for the wrong tree.

## 2. Checks

```sh
pnpm lint
pnpm typecheck && pnpm typecheck:server && pnpm typecheck:tools
pnpm test
pnpm build      # after moving files, and before every deploy
```

A red test in a file you did not touch can be a snapshot of the maintainer's
half-saved tree. Run it again once. If it stays red and is not yours, report
it; do not fix it.

## 3. Read the staged diff

`git diff --cached`, all of it, for what CLAUDE.md "Non-negotiables" forbids:

- personal data, e-mail addresses, credentials, server details;
- anything from `private/`, and any name, quote or paraphrase from private
  correspondence;
- a sentence on `/impressum`, `/datenschutz`, `/quellen` or `/ueber` that the
  change makes untrue. Fix it in the same commit, after naming the old and
  new wording to the maintainer.

Does the change need an entry in `docs/decisions/`? Only where all three
points of `docs/decisions.md`, „What earns an entry", hold; in doubt it does
not, and most changes do not. A rule about one file goes into that file's
comment, a measured figure to the home that file names. An entry goes into its
area file in the same commit, the one it replaces goes out, and your closing
message names it to the maintainer with the mistake it prevents.

## 4. Commit

- Commit on the work's branch, never directly on `main`.
- The message is English; German subject terms stay German. The subject says
  what changed for someone using the site. The body tells why, what was left
  out, and the history a decision entry does not hold. Read `git log -5` for
  the house style.
- No `Co-Authored-By` trailer and no "Generated with" line, even if the
  harness reminds you to add one.
- One topic per commit.
- Commit whole files with `git commit -F <msg> -- <paths>`; add a new file by
  path first. After hunk staging use a plain `git commit -F <msg>`, because
  `-- <paths>` would commit the whole files.
- Afterwards, say what you left unstaged and whose it is.
- If the commit carries the fixes of a finished `branch-review`, mark it as
  reviewed, as that skill's step 5 says.

## 4a. The change entry

`/feedback` lists under „Was sich geändert hat" what changed on the
monitor (`shared/data/site-changes.json`). It is „Änderung", never
„Verbesserung" (maintainer): something removed is a change too, and the
better word would be our verdict on our own work. Before every merge into
`main`, decide from the branch's diff and commits (`git log main..<branch>`,
`git diff main...<branch> --stat`) whether the branch earns an entry, and if
it does, write it **before `branch-review` runs**, so the review reads its
wording.

- **The test is a reader's:** would a citizen, an NGO, or someone in a
  Ministerium or a Landtag notice this in the UI and want to know it? Yes:
  better text comparisons, fuller data, a new list, filter or page, a
  reworked view. No: a bug fix, a refactor, tooling, tests, docs, skills, a
  wording nobody would miss, the list of changes itself, and a source that
  is not read for the time being or is read again (the lists and `/quellen`
  say so at the gap). In doubt, no entry.
- **One exception:** a branch that does what a concern on `/feedback`
  asked gets an entry even when it is a fix, and names the concern in
  `concerns`. Look through the concerns under „Vorgemerkt"
  (`shared/data/site-feedback-groups.json`) for one the branch answers in
  full; then take `status`, `reason` and `since` out of that concern. Part
  of the way names none.
- **At most one entry per branch.** `id` a short slug; `day` from
  `date +%F` on the day of the merge; `where` the page a reader sees it on;
  `title` a noun phrase that names the thing, at most 60 characters, no full
  stop (no arrival says so: „Umbenennung in …"; a Land's change opens with
  the Land: „Steiermark: Vergleich mit dem geltenden Recht"); `text` one or
  two plain German sentences in the past tense, from a reader's side. No
  „jetzt", „neu" or „besser", no praise, no promise, no internal name, and
  not the page's name again: the page adds it.
- Commit it on its own (`Change entry: …`) and run
  `pnpm vitest run tests/siteFeedbackRounds.test.ts`.
- **Name it in the report**, with its wording, or say in one line that the
  branch earns none and why. The maintainer reads it before saying
  „deploy".

## 5. Merge into main (local)

0. **Was the branch reviewed?** The review marks the commit it reviewed with
   a local git note, which is never pushed:

   ```sh
   git notes --ref=branch-review show <branch>
   ```

   No note on the branch's newest commit means it was not reviewed, or a
   commit came after the review. Say so, with the commits since the last
   note (`git log --show-notes=branch-review --format='%h %s%n%N' main..<branch>`),
   and ask: review now, or merge anyway. Under „ship" there is no question:
   run `branch-review`, commit its fixes with the note, then merge.
1. `git switch main && git pull --ff-only`, so the merge lands on what the
   remote has.
2. `git merge --ff-only <branch>`. If `main` has moved, rebase the branch
   onto it first, carrying the notes along
   (`git -c notes.rewriteRef=refs/notes/branch-review rebase main`), and
   re-run the checks. A merge commit only when the maintainer asks for one.
3. Clean up (step 5a).

Switching branches carries the maintainer's uncommitted changes along,
which is fine. If git refuses the switch because one of them would be
overwritten, stop and say so; never force it.

**The switch, the merge and the push are three commands, never one line.**
Each has succeeded before the next is run: after the switch,
`git branch --show-current` says `main`; before the push,
`git log origin/main..main` lists your commits and no others. A chain runs
on after a refused switch and pushes what someone else merged.

## 5a. Clean up after the merge

Part of a merge and of „ship"; no separate go-ahead.

1. A working copy that holds the merged branch is removed with
   `scripts/dev/worktree.sh rm <path>`, which refuses while the copy holds
   changes. If it refuses, the changes are someone else's: leave the copy,
   name its path and the files, and go on.
2. Delete the branch with `git branch -d <branch>`. Never `-D`: a refusal
   means it holds commits `main` does not, so stop and say so.
3. `git worktree prune` for worktrees whose folder is gone.

Nothing else is deleted: no other branch, no scratch folder of another
session, no file under `private/`.

## 6. Push main

- Run `git log origin/main..main --oneline` first. If it lists commits that
  are not yours, ask before pushing them along.
- The pre-push hook runs the five checks on the pushed commit itself, in a
  temporary copy (about a minute). A refusal is therefore about the commit,
  not about your folder: fix it on the branch and merge again. Amend only
  commits that were never pushed. `--no-verify` needs the maintainer's word.
- If `gh` holds several accounts, run each `gh` command with the repo owner's
  token, as in `GH_TOKEN=$(gh auth token -u <owner>) gh …`. Never run
  `gh auth switch`: it changes the account for every checkout on the machine.
- Check CI on the pushed commit: `gh run list --commit <sha>`.

## 7. Deploy

The runbook is `deploy/README.md`. The host is in `deploy/infrastructure.md`.

Before you start:

- **Show the change entries that go live:** `git diff
  <live revision>..main -- shared/data/site-changes.json`, every added,
  changed or removed entry with its wording, page and concerns. `/ueber`
  says a person read every text; if the maintainer has not seen one, stop
  and show it (`docs/decisions/legal.md`, „A person reads every text").
- **No harness may be running against a server.** Check your own background
  tasks and subagents: a build stalls the dev server and kills a running
  measurement.
- **Deploy from a clean copy of the pushed `main`:**
  `scripts/dev/worktree.sh at origin/main --install --dir <scratchpad>`, run
  `deploy.sh` in it, remove it afterwards with `worktree.sh rm`.
  `--allow-dirty` only when the maintainer says so.
- **Note the live revision** (`SERVER=… ./deploy/live.sh revision`) so a
  rollback has a target. `deploy/live.sh -h` lists the read-only checks of
  the server; use them instead of an ssh line typed by hand.
- **A change to how documents are read, to a cache or to how a list is
  read** needs its heap measured first: `deploy/README.md`, "Every later
  deploy".

Run `SERVER=root@<hostname> ./deploy/deploy.sh`, with the hostname and not an
IP.

Afterwards, run these checks yourself:

1. `deploy/live.sh` prints the `REVISION`, which equals the pushed commit,
   the service state with its restarts, and memory.
2. Judge memory by `deploy/infrastructure.md` ("Memory: is it thrashing"). A
   `max` count in `memory.events` is no alarm. Count the restarts in the
   app's journal (`deploy/live.sh log --since <when>`).
3. The prewarm finished. `deploy.sh` waits for it; a bump of a reader version
   costs a cold rebuild of several minutes. A failed prewarm does not fail the
   deploy, so read the output.
4. Open the changed pages on the live site.
5. **If the annex pipeline changed**, the drift baseline must follow (rules
   in the header of `.github/workflows/annex-drift.yml`):
   - **An engine change you meant to make:** the baseline is pulled up in the
     same commit. Measure in a clean copy at HEAD plus exactly the change,
     against a before-copy on the same `.harness-cache`, and check that
     exactly the drafts you expected moved.
   - **The weekly run opened an issue:** write the new baseline from that
     run's artifact (`gh run download <id> -n annex-reports`), not from a
     local run. First show where a move comes from: the baseline's commit and
     HEAD in two copies on the same cache. Same cache with different numbers
     means our code; same code with different numbers means a changed
     document, which is what the alarm exists for.
6. Report the live commit, the memory figures, what you checked, and what you
   did not check.
