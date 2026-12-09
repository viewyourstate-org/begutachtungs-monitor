#!/usr/bin/env bash
# Makes, previews and removes a working copy of this repository: a linked
# git worktree beside the main checkout, ready for the checks, a measurement
# or a dev server, without touching the main checkout's files.
#
#   scripts/dev/worktree.sh new <branch> [--base <ref>] [--dir <parent>]
#   scripts/dev/worktree.sh at <ref> [--staged] [--install] [--dir <parent>] [--name <folder>]
#   scripts/dev/worktree.sh preview <path> [--port <n>]
#   scripts/dev/worktree.sh rm <path> [--force]
#
# Progress and errors go to stderr. stdout carries only the copy's absolute
# path, as its last line, so `copy=$(scripts/dev/worktree.sh at HEAD)` works.
#
# Why it exists: since 25.11.2026 sessions built such a copy by hand 164
# times, each from prose and each a little differently. Two of the
# differences did damage. Until 08.12.2026 the usual recipe linked `.nuxt`
# as well, and `nuxt prepare` in the copy then wrote through the link into
# the main checkout's build folder, under the maintainer's running dev
# server (two type files of the main checkout named a scratch copy). And a
# `pnpm install` in a copy whose `node_modules` is a link purges the main
# checkout's modules through that link (pnpm 10.33 asks first at a terminal,
# with yes as the default answer, and refuses on its own without one; a
# `pnpm:devPreinstall` guard runs only after the purge, tried on 09.12.2026,
# so there is none). So this script links exactly one
# thing, `node_modules`, and only when the modules installed there were
# installed from the copy's own lockfile; otherwise the copy installs its own.
#
# The dependency signal: pnpm keeps the lockfile it installed from in
# `node_modules/.pnpm/lock.yaml`, byte for byte (checked on 09.12.2026 with
# a clean `pnpm install --frozen-lockfile`). Equal to the copy's
# `pnpm-lock.yaml` means the main checkout's modules are the copy's modules.
#
# Copies live outside the main checkout (default: a sibling folder named
# `<main checkout>-copies`, or `$BM_WORKTREE_DIR`). Inside it, vitest, eslint
# and the house-rule test of the main checkout would read the copy as well.
#
# The main checkout is the repository's primary working tree, found from
# git's common directory, whichever worktree the script is called from.
set -euo pipefail

say() { printf '%s\n' "worktree: $*" >&2; }
die() { printf '%s\n' "worktree: $*" >&2; exit 1; }

usage() {
  cat >&2 <<'EOF'
usage: scripts/dev/worktree.sh new <branch> [--base <ref>] [--dir <parent>]
       scripts/dev/worktree.sh at <ref> [--staged] [--install] [--dir <parent>] [--name <folder>]
       scripts/dev/worktree.sh preview <path> [--port <n>]
       scripts/dev/worktree.sh rm <path> [--force]
new: a copy on a branch (created from --base, default main, if it does not exist).
at: a detached copy at <ref>; --staged applies the index of the checkout you call it from.
preview: the copy's dev server on the first free port from 3111. rm: remove a copy, never a branch.
EOF
}

# The one line `preview` writes into a copy's `.nuxtrc`, and `rm` recognises.
NUXTRC_MARK='# written by scripts/dev/worktree.sh preview: the vite cache stays in this copy'
NUXTRC_LINE='vite.cacheDir=.nuxt/cache/vite'

# The staged diff `at --staged` carries from the caller to the copy.
STAGED_PATCH=""

common_dir=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null) \
  || die "not inside a git repository"
case "$common_dir" in
  */.git) MAIN=${common_dir%/.git} ;;
  *) die "cannot tell the main checkout from git's common directory $common_dir" ;;
esac
MAIN=$(cd "$MAIN" && pwd -P)

# Physical path of an existing folder.
phys() { (cd "$1" && pwd -P); }

# The parent folder for a new copy, created if needed; never inside MAIN.
parent_dir() {
  local parent=$1
  if [ -z "$parent" ]; then
    parent=${BM_WORKTREE_DIR:-$(dirname "$MAIN")/$(basename "$MAIN")-copies}
  fi
  case "$parent" in /*) ;; *) parent="$PWD/$parent" ;; esac
  # Resolve the deepest folder that exists, before anything is created.
  local existing=$parent rest=""
  while [ ! -d "$existing" ]; do
    rest="/$(basename "$existing")$rest"
    existing=$(dirname "$existing")
  done
  parent="$(phys "$existing")$rest"
  case "$parent/" in
    "$MAIN"/*) die "the copy would sit inside the main checkout ($parent); choose a --dir outside $MAIN" ;;
  esac
  mkdir -p "$parent"
  phys "$parent"
}

# Give a fresh copy its dependencies and its own `.nuxt`.
dependencies() {
  local copy=$1 install=$2 installed="$MAIN/node_modules/.pnpm/lock.yaml" reason
  if [ "$install" = yes ]; then
    reason="--install was given"
  elif [ ! -f "$installed" ]; then
    reason="the main checkout has no installed modules ($installed is missing)"
  elif ! cmp -s "$installed" "$copy/pnpm-lock.yaml"; then
    reason="the main checkout's modules were installed from another lockfile than the copy's"
  else
    say "linking the main checkout's node_modules: it was installed from this copy's lockfile"
    ln -s "$MAIN/node_modules" "$copy/node_modules"
    say "running nuxt prepare, so the copy has a .nuxt of its own"
    (cd "$copy" && pnpm exec nuxt prepare) >&2
    return
  fi
  say "installing the copy's own modules: $reason"
  (cd "$copy" && pnpm install --frozen-lockfile --prefer-offline) >&2
}

# Is this path a linked worktree of this repository? Prints its physical path.
linked_worktree() {
  local want line path first=yes
  [ -d "$1" ] || die "$1 is not a folder"
  want=$(phys "$1")
  [ "$want" != "$MAIN" ] || die "$want is the main checkout, not a copy"
  while IFS= read -r line; do
    case "$line" in
      'worktree '*)
        path=${line#worktree }
        if [ "$first" = yes ]; then first=no; continue; fi
        if [ -d "$path" ] && [ "$(phys "$path")" = "$want" ]; then
          printf '%s\n' "$want"
          return 0
        fi
        ;;
    esac
  done < <(git -C "$MAIN" worktree list --porcelain)
  die "$want is not a linked worktree of $MAIN"
}

cmd_new() {
  local branch="" base="" dir=""
  while [ $# -gt 0 ]; do
    case "$1" in
      --base) base=${2:?--base needs a ref}; shift 2 ;;
      --dir) dir=${2:?--dir needs a folder}; shift 2 ;;
      -*) die "unknown option for new: $1" ;;
      *) [ -z "$branch" ] || die "new takes one branch"; branch=$1; shift ;;
    esac
  done
  [ -n "$branch" ] || { usage; exit 2; }
  local parent copy start=""
  if git -C "$MAIN" show-ref --verify --quiet "refs/heads/$branch"; then
    # An existing branch stands where it stands: a caller who names a base
    # would get another one than they asked for, and not notice.
    [ -z "$base" ] || die "the branch $branch exists already; leave out --base to check it out as it is"
  else
    # Resolved here, in the folder the script is called from, as `at` does:
    # `HEAD` is the caller's, not the main checkout's.
    start=$(git rev-parse --verify --quiet "${base:-main}^{commit}") || die "${base:-main} is not a commit"
  fi
  parent=$(parent_dir "$dir")
  copy="$parent/wt-${branch//\//-}"
  [ ! -e "$copy" ] || die "$copy exists already"
  if [ -z "$start" ]; then
    say "checking out the existing branch $branch in $copy"
    git -C "$MAIN" worktree add "$copy" "$branch" >&2 || die "git refused to check out $branch (message above)"
  else
    say "creating the branch $branch from ${base:-main} in $copy"
    git -C "$MAIN" worktree add -b "$branch" "$copy" "$start" >&2
  fi
  dependencies "$copy" no
  printf '%s\n' "$copy"
}

cmd_at() {
  local ref="" staged=no install=no dir="" name=""
  while [ $# -gt 0 ]; do
    case "$1" in
      --staged) staged=yes; shift ;;
      --install) install=yes; shift ;;
      --dir) dir=${2:?--dir needs a folder}; shift 2 ;;
      --name) name=${2:?--name needs a folder name}; shift 2 ;;
      -*) die "unknown option for at: $1" ;;
      *) [ -z "$ref" ] || die "at takes one ref"; ref=$1; shift ;;
    esac
  done
  [ -n "$ref" ] || { usage; exit 2; }
  local sha parent copy
  sha=$(git rev-parse --verify --quiet "$ref^{commit}") || die "$ref is not a commit"
  # The index of the checkout the script is called from, taken before the
  # copy exists. `apply --index` below writes it into the copy's index and
  # files alike: new files are tracked and deletions staged, as in the commit
  # that would be made, so `git diff --cached` in the copy shows the same.
  # The file holds the whole staged diff; the trap takes it away on every
  # way out, a refused folder name included.
  if [ "$staged" = yes ]; then
    git diff --cached --quiet && die "nothing is staged in $(git rev-parse --show-toplevel)"
    STAGED_PATCH=$(mktemp "${TMPDIR:-/tmp}/worktree-staged.XXXXXX")
    trap 'rm -f "$STAGED_PATCH"' EXIT
    git diff --cached --binary > "$STAGED_PATCH"
  fi
  parent=$(parent_dir "$dir")
  copy="$parent/${name:-wt-$(git rev-parse --short "$sha")}"
  [ "$staged" = no ] || [ -n "$name" ] || copy="$copy-staged"
  [ ! -e "$copy" ] || die "$copy exists already"
  say "creating a detached copy at $(git log -1 --format='%h %s' "$sha") in $copy"
  git -C "$MAIN" worktree add --detach "$copy" "$sha" >&2
  if [ -n "$STAGED_PATCH" ]; then
    say "applying the staged changes (git apply --index)"
    git -C "$copy" apply --index "$STAGED_PATCH" >&2 \
      || die "the staged changes do not apply on $ref; the copy is at $copy, remove it with: scripts/dev/worktree.sh rm $copy --force"
  fi
  dependencies "$copy" "$install"
  printf '%s\n' "$copy"
}

port_in_use() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }

# Two dev servers do not share the app's state: `.data/` (BM_STATE_DIR's
# fallback) resolves from each server's own folder. They do share the vite
# dependency cache when `node_modules` is linked: Nuxt puts it under
# `<root>/node_modules/.cache/vite`, which is then the main checkout's, and
# vite's cache hash includes the root folder, so each server would rebuild
# the other's optimised dependencies under it. A linked copy therefore gets
# its own cache folder through `.nuxtrc` (Nuxt keeps `.nuxt/cache` when it
# clears the build folder). The Nuxt CLI's port hint in the same linked
# folder (`node_modules/.cache/nuxt/dev-server.json`) needs nothing: it
# records `nuxt.config`'s port, never a `--port`, and is not rewritten when
# unchanged (read in @nuxt/cli 4.0.1).
cmd_preview() {
  local path="" port=""
  while [ $# -gt 0 ]; do
    case "$1" in
      --port) port=${2:?--port needs a number}; shift 2 ;;
      -*) die "unknown option for preview: $1" ;;
      *) [ -z "$path" ] || die "preview takes one path"; path=$1; shift ;;
    esac
  done
  [ -n "$path" ] || { usage; exit 2; }
  path=$(linked_worktree "$path")
  [ -e "$path/node_modules" ] || die "$path has no node_modules; make copies with this script"
  if [ -n "$port" ]; then
    case "$port" in *[!0-9]*) die "--port needs a number" ;; esac
    [ "$port" != 3000 ] || die "port 3000 belongs to the main checkout's dev server"
    ! port_in_use "$port" || die "port $port is in use"
  else
    port=3111
    while port_in_use "$port"; do port=$((port + 1)); done
  fi
  if [ -L "$path/node_modules" ]; then
    if [ ! -e "$path/.nuxtrc" ]; then
      printf '%s\n%s\n' "$NUXTRC_MARK" "$NUXTRC_LINE" > "$path/.nuxtrc"
      say "wrote .nuxtrc: this copy's vite cache stays in .nuxt/cache/vite"
    elif [ "$(head -n 1 "$path/.nuxtrc")" != "$NUXTRC_MARK" ]; then
      die "$path/.nuxtrc exists and is not ours; the vite cache would be shared with the main checkout"
    fi
  fi
  say "http://localhost:$port"
  cd "$path"
  exec pnpm dev --port "$port"
}

cmd_rm() {
  local path="" force=no
  while [ $# -gt 0 ]; do
    case "$1" in
      --force) force=yes; shift ;;
      -*) die "unknown option for rm: $1" ;;
      *) [ -z "$path" ] || die "rm takes one path"; path=$1; shift ;;
    esac
  done
  [ -n "$path" ] || { usage; exit 2; }
  path=$(linked_worktree "$path")
  # The `.nuxtrc` that `preview` wrote is ours, not a change of the copy.
  # `.gitignore` hides it; a copy of an older commit shows it as untracked,
  # so it is left out of the count here. It is deleted only once the removal
  # goes ahead: a refused `rm` leaves the copy as it found it.
  local changes ours=no
  if [ -f "$path/.nuxtrc" ] && [ "$(head -n 1 "$path/.nuxtrc")" = "$NUXTRC_MARK" ] \
    && [ -z "$(git -C "$path" ls-files -- .nuxtrc)" ]; then
    ours=yes
  fi
  changes=$(git -C "$path" status --porcelain)
  if [ "$ours" = yes ]; then
    changes=$(printf '%s\n' "$changes" | grep -v -x -F '?? .nuxtrc' || true)
  fi
  if [ -n "$changes" ] && [ "$force" = no ]; then
    printf '%s\n' "$changes" >&2
    die "$path has the changes above; remove it anyway with --force"
  fi
  if [ "$ours" = yes ]; then
    rm "$path/.nuxtrc"
  fi
  # The link itself, never what it points to: no -r, no trailing slash.
  if [ -L "$path/node_modules" ]; then
    rm "$path/node_modules"
  fi
  # Ignored build output (.nuxt, a node_modules of its own) does not stop
  # `git worktree remove`; only changes do, and those needed --force above.
  if [ "$force" = yes ]; then
    git -C "$MAIN" worktree remove --force "$path" >&2
  else
    git -C "$MAIN" worktree remove "$path" >&2
  fi
  git -C "$MAIN" worktree prune >&2
  say "removed $path"
  printf '%s\n' "$path"
}

[ $# -gt 0 ] || { usage; exit 2; }
command=$1
shift
case "$command" in
  new) cmd_new "$@" ;;
  at) cmd_at "$@" ;;
  preview) cmd_preview "$@" ;;
  rm) cmd_rm "$@" ;;
  -h|--help|help) usage ;;
  *) usage; exit 2 ;;
esac
