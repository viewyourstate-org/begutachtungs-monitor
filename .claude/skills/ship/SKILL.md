---
name: ship
description: Commit, review, merge, clean up, push and deploy changes to the Gesetzgebungsmonitor. Use before every git commit in this repo, even a one-line one, before starting work that will be committed (it opens the local branch), and whenever the maintainer says "commit", "merge", "merge to main", "push", "commit push", "commit push deploy", "ship", "deploy", "is it live?" or "is it in?". "Ship" means commit, review, merge and clean up, never push or deploy; "deploy" pushes main and then deploys. Covers working on a local branch, staging only your own changes in a checkout other people edit at the same time, the checks, the commit message, the review before the merge, the local merge into main, removing the merged branch and its worktree, the push of main and the deploy with its checks afterwards.
---

# Ship

Work happens on a local branch. The steps run in this order. The commit
needs no word from the maintainer; each of the others needs its own:

1. **Commit:** when a piece of your own work is finished and the checks are
   green, commit it on the branch without asking, say what you committed,
   then stop (maintainer, 09.12.2026: the commit is local, the branch is
   never pushed, and the review comes before the merge; in two weeks 47
   questions „may I commit?" had been answered with a bare „yes"). Where a
   skill has the maintainer read the result before it is committed
   (`feedback-round`, `taken-up-reading`), that reading comes first. This
   covers your own changes only. A change in the tree that you did not
   make is committed only when the maintainer names it: on 04.12.2026
   „commit and bring it on main" was read as covering a file another
   process had changed, and the commit had to be undone.
2. **Merge:** merge the branch into `main` locally (step 5), then clean up
   (step 5a).
3. **Push:** push `main`. If the work is still on an unmerged branch,
   "push" includes the merge. Say so in one line, then do both.
4. **Deploy:** push `main` (step 6), then put live what it holds (step 7).
   „Deploy" is the go-ahead for both (maintainer, 04.12.2026).

**"Ship" is the go-ahead for commit, review, merge and clean-up** in one
run, without stopping between them (maintainer, 04.12.2026): commit the
branch's work, run `branch-review` if the newest commit carries no review
note (the branch's change entry, step 4a, is written before it), merge
into `main` locally, then remove the merged branch and its worktree. It never pushes `main` and never deploys; both wait for
„deploy", which pushes and then deploys.
It still stops at a red check, a foreign commit on `main`, a refused branch
switch, and at the review's decisions, which are the maintainer's.

Otherwise a step that went well is no licence for the next one. The
maintainer reviews between steps, and some weeks have a deploy freeze.

## 0. The branch

Before the first edit of a piece of work, check `git branch --show-current`.
If it is `main`, open a local branch named after the work, in short
kebab-case (`git switch -c land-steiermark-tgu`), and say so. Keep one topic
per branch. If the work continues something already on a branch, stay on
it. `scripts/dev/state.sh` (shown at the start of every session) lists the
branches that exist and where each is checked out.

When the checkout is on another branch or holds someone else's uncommitted
work, do not switch it: open the branch in a working copy of its own,
`scripts/dev/worktree.sh new <branch> --dir <scratchpad>`, and work there.

## 1. Whose changes are these?

The maintainer edits this checkout from his IDE while Claude works, and a
second Claude session may be working in it too. The most frequent mistake in
this repo's history is a commit that swept someone else's half-done work in
under Claude's message, so this step comes before everything else.

1. `git branch --show-current` and `git log -1 --oneline`: is HEAD where it
   was when you started? Another session may have switched branches or
   committed.
2. `git status --short` and `git diff --stat`. Name the files you changed in
   this session, from memory of the session, not from the status list.
3. Stage by path, only your files. Never `git add -A`, `git add .` or a bare
   `git commit -a`.
4. A file with your hunks and someone else's: stage hunks, not the file.
   `git diff -- <file> > /tmp/p.patch`, delete the foreign hunks from the
   patch, `git apply --cached --recount /tmp/p.patch`.
5. `git diff --cached --stat`: does the size match what you wrote? A 50-line
   commit for a 5-line change has swept something in. Also make sure nothing
   that someone else staged is in the index.
6. Never `git stash` (the stash is shared by every worktree and by the
   maintainer's tree), never `git checkout -- <file>` or `git restore` on a
   file you did not write.

When you staged hunks, the working tree is not what gets committed. For
anything beyond a trivial split, run the checks on the staged state in a
working copy of its own:

```sh
copy=$(scripts/dev/worktree.sh at HEAD --staged --dir <scratchpad>) \
  && (cd "$copy" && pnpm lint && pnpm test)   # and the typechecks
[ -n "$copy" ] && scripts/dev/worktree.sh rm "$copy" --force
```

Keep the `&&`: when the script fails it prints no path, and `cd ""` stays
where it is, so unchained the checks would run on the checkout's working
tree and report green for something that is not the staged state.

**Every working copy is made and removed with `scripts/dev/worktree.sh`,
never by hand:** `new <branch>` for work on a branch, `at <ref>` for a
check or a measurement, `preview <path>` for its dev server, `rm <path>`.
Pass your scratchpad as `--dir`. The script links the main checkout's
`node_modules` only when they were installed from the copy's lockfile,
installs the copy's own otherwise, gives the copy a `.nuxt` of its own and
links nothing else; its header has the reasons and the incidents. Two rules
stay yours:

- Never link `.nuxt` into a copy afterwards. Through a linked `.nuxt`,
  `nuxt prepare` and `pnpm typecheck` wrote into the main checkout's build
  folder, under the maintainer's running dev server (08.12.2026). The
  caches a measuring copy shares are linked as `harness-round` says.
- Never run `pnpm install`, `add` or `remove` in a copy whose `node_modules`
  is a link. Without a terminal pnpm refuses by itself; at a terminal it
  asks, with yes as the default, and then purges the main checkout's
  modules. A copy that needs its own modules is made with `at <ref>
  --install`.

A build goes elsewhere. Where a `.nuxt` exists, `pnpm build` keeps its
build folder in `node_modules/.cache/nuxt/.nuxt`, and with `node_modules`
linked that is the main checkout's: one folder for every linked worktree.
Nuxt locks it while a build runs (read from the source of Nuxt 4.6.4 and
its CLI 4.0.1, not tried here), so of two builds at once the second should
fail, not mix.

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

A rule that outlives the change goes into its area file in `docs/decisions/`
(the index `docs/decisions.md` lists them) in the same commit.

## 4. Commit

- Commit on the work's branch, never directly on `main`.
- The message is English. German subject terms stay German
  (Regierungsvorlage, Textgegenüberstellung). The subject says what changed
  for someone using the site. The body tells why, and what was left out. Read
  `git log -5` for the house style before writing.
- No `Co-Authored-By` trailer and no "Generated with" line.
  `.claude/settings.json` turns them off. If the harness still reminds you
  to add one, the project rule wins.
- One topic per commit. A session that did three things makes three commits.
- Commit whole files with `git commit -F <msg> -- <paths>`. This commits the
  working-tree state of exactly those paths. A new file must be added by path
  first (`git add <path>`), because `-- <paths>` only takes files git already
  tracks. After hunk staging, use a plain `git commit -F <msg>` instead,
  because `-- <paths>` would commit the whole files.
- Afterwards, say what you left unstaged and whose it is.
- If the commit carries the fixes of a finished `branch-review`, mark it as
  reviewed, as that skill's step 5 says.

## 4a. The change entry

`/feedback` lists under „Was sich geändert hat" what changed on the
monitor (`shared/data/site-changes.json`; the rule in full:
`docs/decisions/ui.md`, „Was sich geändert hat"). Nobody writes it by
hand: before every merge into `main`, decide from the branch's diff and
commits (`git log main..<branch>`, `git diff main...<branch> --stat`)
whether the branch earns an entry, and if it does, write it. It is part
of the branch's work: written and committed **before `branch-review`
runs**, so the review reads its wording and its note lands on a commit
after it.

- **The test is a reader's:** would a citizen, an NGO, or someone in a
  Ministerium or a Landtag notice this in the UI and want to know it?
  Does it make following a law easier? Yes: better text comparisons,
  better data and so a fuller account of a law, a new list, filter or
  page, a reworked view. No: a bug fix, a refactor under the surface,
  tooling, tests, docs, skills, a wording nobody would miss, the list
  of changes itself (22.12.2026, maintainer), and a source that is not
  read for the time being or is read again: the lists and `/quellen` say
  so at the gap (26.12.2026, maintainer). In doubt, no entry.
- **One exception:** a branch that does what a concern on `/feedback`
  asked gets an entry even when it is a fix, and names the concern in
  `concerns`. Look through the concerns under „Vorgemerkt"
  (`shared/data/site-feedback-groups.json`) for one the branch answers.
  It names a concern only when it did what the concern asked; then take
  `status`, `reason` and `since` out of that concern, for the change is
  now its answer. Part of the way names none.
- **At most one entry per branch.** `id` a short slug, `day` from
  `date +%F` on the day of the merge, `where` the page a reader sees it
  on (a path, checked by `tests/siteFeedbackRounds.test.ts`), `title` a
  noun phrase that names the thing, without a full stop, 60 characters at
  most (where the change is no arrival, the noun says so: „Umbenennung
  in …"; a Land's change opens with the Land: „Steiermark: Vergleich mit
  dem geltenden Recht"), `text` one
  or two plain German sentences in the past tense, from a reader's side:
  what they can do or see now, not what the code does. No „jetzt",
  „neu" or „besser", no praise, no promise, no internal name; the same holds
  for the title. The page
  puts „Geändert auf der Seite „…“" on a line of its own under it, so the
  text does not name the page again.
- Commit it on the branch as a commit of its own (`Change entry: …`),
  before the review, and run
  `pnpm vitest run tests/siteFeedbackRounds.test.ts`.
- **Name it in the report**, with its wording, or say in one line that
  the branch earns none and why. It is published with the deploy, so the
  maintainer reads it before saying „deploy"; a correction is one more
  commit on `main` before the push.

## 5. Merge into main (local)

0. **Was the branch reviewed?** A branch is reviewed once, after its work
   is committed and before this merge (`branch-review`). The review marks
   the commit it reviewed with a local git note, which is never pushed:

   ```sh
   git notes --ref=branch-review show <branch>
   ```

   No note on the branch's newest commit means it was not reviewed, or a
   commit came after the review. Say so, with the commits since the last
   note (`git log --show-notes=branch-review --format='%h %s%n%N' main..<branch>`),
   and ask: review now, or merge anyway. Under „ship" there is no question:
   run `branch-review`, commit its fixes with the note, then merge. The
   review's decisions still go to the maintainer before the merge.
1. `git switch main && git pull --ff-only`, so the merge lands on what the
   remote has.
2. `git merge --ff-only <branch>`. If `main` has moved, rebase the branch
   onto it first, carrying the notes along
   (`git -c notes.rewriteRef=refs/notes/branch-review rebase main`), and
   re-run the checks. Use a merge commit only when the maintainer asks for
   one.
3. Clean up (step 5a).

The maintainer may be editing in this checkout. Switching branches carries
his uncommitted changes along, which is fine. If git refuses the switch
because one of his changes would be overwritten, stop and tell him; never
force the switch.

**The switch, the merge and the push are three commands, never one line.**
Each has succeeded before the next is run: after the switch,
`git branch --show-current` says `main`; before the push,
`git log origin/main..main` lists your commits and no others. On 30.11.2026
a chained `switch; pull; merge; push` ran on after a refused switch: the
merge did nothing, and the push sent what `main` held, a commit another
session had merged minutes before, which nobody had asked to push.

## 5a. Clean up after the merge

Part of a merge and of „ship"; no separate go-ahead.

1. `scripts/dev/state.sh` lists the working copies and the branches `main`
   lacks. A copy that holds the merged branch is removed with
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
- If the pre-push hook rejects the push, fix it on the branch and merge
  again. Amend only commits that were never pushed.
- The hook runs the five checks on the pushed commit itself, in a temporary
  copy it makes and removes (since 09.12.2026; about a minute). What the
  folder the push starts from holds, its branch, its uncommitted work, its
  `.nuxt`, no longer matters, so a push may start from any working copy and
  nobody has to restart a dev server first. A refusal is therefore about
  the commit. `--no-verify` needs the maintainer's word.
- If `gh` holds several accounts, run each `gh` command with the repo owner's
  token, as in `GH_TOKEN=$(gh auth token -u <owner>) gh …`. Never run
  `gh auth switch`, because it changes the account for every checkout on the
  machine.
- Check CI on the pushed commit: `gh run list --commit <sha>`.

## 7. Deploy

The runbook is `deploy/README.md`. The host is in `deploy/infrastructure.md`.

Before you start:

- **Show the change entries that go live.** `git diff
  <live revision>..main -- shared/data/site-changes.json` (the live
  revision from `deploy/live.sh revision`): name every added, changed
  or removed entry with its wording, page and concerns. They were written by a
  session, and `/ueber` says a person read every text, so each one has
  been read by the maintainer before the deploy. If he has not seen one,
  stop and show it (`docs/decisions/legal.md`, „A person reads every
  text").

- **No harness may be running against a server.** Check your own background
  tasks and subagents. A build stalls the dev server and kills a running
  measurement. Let it finish, or deploy first.
- **Deploy from a clean copy of the pushed `main`.** `deploy.sh` refuses a
  dirty tree, and the maintainer's usually is dirty. Make the copy with
  `scripts/dev/worktree.sh at origin/main --install --dir <scratchpad>`,
  run `deploy.sh` in it, and remove it afterwards with `worktree.sh rm`.
  `--install` gives the copy its own modules: `deploy.sh` runs
  `pnpm install` itself, which must never meet a linked `node_modules`. Use
  `--allow-dirty` only when the maintainer says so.
- **Note the live revision** (`SERVER=… ./deploy/live.sh revision`) so a
  rollback has a target. `deploy/live.sh` holds the read-only checks of the
  server as fixed commands (`-h` lists them); use it for every check below
  that it covers, instead of an ssh line typed by hand.
- **A change to how documents are read, to a cache or to how a list is
  read** needs its heap measured first: `deploy/README.md`, "Every later
  deploy".

Run `SERVER=root@<hostname> ./deploy/deploy.sh`, with the hostname and not an
IP.

Afterwards, run these checks yourself instead of listing them as the
maintainer's to-dos:

1. `REVISION` on the server equals the pushed commit. `deploy/live.sh`
   without a subcommand prints it together with what the next check needs:
   the service state with its restarts, and memory.
2. Check memory against the `MemoryMax=` that `bootstrap.sh` sets. The alarms
   are the ones defined in `deploy/infrastructure.md` ("Memory: is it
   thrashing"): `workingset_refault_file` climbing, a growing `full` in
   `memory.pressure`, or `anon` near the ceiling. A `max` count in
   `memory.events` counts page-cache reclaim and is no alarm. Count the
   restarts in the app's journal (`deploy/live.sh log --since <when>`).
3. The prewarm finished. `deploy.sh` waits for it. A bump of a reader version
   costs a cold rebuild of several minutes. A failed prewarm does not fail the
   deploy, so read the output.
4. Open the changed pages on the live site.
5. **If the annex pipeline changed**, the drift baseline must follow. The
   rules are in the header of `.github/workflows/annex-drift.yml`. There are
   two cases:
   - **An engine change you meant to make:** the baseline is pulled up in the
     same commit as the change. Measure in a clean scratch worktree at HEAD
     plus exactly the change, never the dirty checkout, with a
     before-worktree on the same `.harness-cache`. Check that exactly the
     drafts you expected moved.
   - **The weekly run opened an issue:** write the new baseline from that
     run's artifact (`gh run download <id> -n annex-reports`), not from a
     local run. Before you accept a move, show where it comes from. Check out
     the baseline's commit and HEAD in two scratch worktrees, run both on the
     same cache, and compare. Same cache with different numbers means our
     code. Same code with different numbers means a changed document, which
     is what the alarm exists for.
6. Report the live commit, the memory figures, what you checked, and what you
   did not check.
