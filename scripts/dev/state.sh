#!/usr/bin/env bash
# Where the branches stand, on one screen.
#
#   scripts/dev/state.sh
#
# Answers the questions a session otherwise answers with a handful of git
# commands: which branch is this folder on and is it clean, is main level
# with origin/main, which branches hold work main lacks (and whether each
# was reviewed, see the skill `ship`, step 5), and which other working
# copies exist. Before a session starts work, it shows whether a branch for
# that work already exists.
#
# It also runs as a session-start hook, whose output is put in front of the
# session, so the text is short, plain and stable.
#
# It reads local git data only: no fetch, no network, no ssh. It changes
# nothing (GIT_OPTIONAL_LOCKS=0 keeps `git status` from refreshing the
# index; no prune, no gc). It always exits 0: an odd state is reported in a
# line, never died on. Runs on the stock macOS bash 3.2.
set -u

export GIT_OPTIONAL_LOCKS=0 GIT_TERMINAL_PROMPT=0 GIT_PAGER=cat LC_ALL=C
MAX=15
TAB=$(printf '\t')

g() { git "$@" 2>/dev/null; }

if ! top_git=$(g rev-parse --git-dir) || [ -z "$top_git" ]; then
  echo "Not a git repository: $(pwd)"
  exit 0
fi

# --- helpers ---------------------------------------------------------------

# Prints rows of tab-separated fields as aligned columns, indented by two.
align() {
  awk -F'\t' '
    { n = NR; nf[n] = NF; for (i = 1; i <= NF; i++) { c[n, i] = $i; if (length($i) > w[i]) w[i] = length($i) } }
    END {
      for (r = 1; r <= n; r++) {
        line = "  "
        for (i = 1; i <= nf[r]; i++) {
          if (i < nf[r]) line = line sprintf("%-" w[i] "s  ", c[r, i]); else line = line c[r, i]
        }
        sub(/ +$/, "", line); print line
      }
    }'
}

# Path for display: the home folder as ~, a long path as …/<last two parts>.
short_path() {
  p=$1
  case "$p" in "$HOME"/*) p="~${p#"$HOME"}" ;; esac
  if [ ${#p} -gt 45 ]; then
    last=${p##*/}; rest=${p%/*}; prev=${rest##*/}
    p="…/$prev/$last"
  fi
  printf '%s' "$p"
}

# Physical path of a folder, or the path as given when it does not exist.
real_dir() { (cd "$1" 2>/dev/null && pwd -P) || printf '%s' "$1"; }

# "clean" or "N changed files" for a working tree, run free of any GIT_DIR
# a hook may have set (it would point every call at the same repository).
changes_in() {
  out=$(unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE; git -C "$1" status --porcelain 2>/dev/null) || { printf 'status unreadable'; return; }
  n=$(printf '%s' "$out" | grep -c .)
  case "$n" in 0) printf 'clean' ;; 1) printf '1 changed file' ;; *) printf '%s changed files' "$n" ;; esac
}

fmt_epoch() {  # epoch -> dd.mm. HH:MM, BSD date first, then GNU
  date -r "$1" '+%d.%m. %H:%M' 2>/dev/null || date -d "@$1" '+%d.%m. %H:%M' 2>/dev/null
}

# --- 1. Here ---------------------------------------------------------------

# A session reads this without having asked for it: say what it is.
echo "Branches and working copies, from local git data (scripts/dev/state.sh):"

here_top=""
if [ "$(g rev-parse --is-inside-work-tree)" = true ]; then
  here_top=$(g rev-parse --show-toplevel)
  here_real=$(real_dir "$here_top")
  if b=$(g symbolic-ref -q --short HEAD); then here_branch=$b
  else here_branch="detached at $(g rev-parse --short HEAD)"; fi
  here_changes=$(changes_in "$here_top")
  [ -z "$here_branch" ] && here_branch="no commit yet"
  echo "Here:          $here_branch, $here_changes"
else
  here_real=""
  echo "Here:          not in a working tree (inside the .git folder or a bare repository)"
fi

# --- 2. main against origin/main -------------------------------------------

common=$(g rev-parse --git-common-dir)
case "$common" in /*) ;; *) common="$(pwd)/$common" ;; esac
fetched=""
if [ -f "$common/FETCH_HEAD" ]; then
  m=$(stat -f %m "$common/FETCH_HEAD" 2>/dev/null || stat -c %Y "$common/FETCH_HEAD" 2>/dev/null)
  [ -n "$m" ] && fetched=" (as of the last fetch, $(fmt_epoch "$m"))"
fi
has_main=no
if g rev-parse -q --verify refs/heads/main >/dev/null; then
  has_main=yes
  if g rev-parse -q --verify refs/remotes/origin/main >/dev/null; then
    set -- $(g rev-list --left-right --count main...origin/main)
    unpushed=${1:-0}; incoming=${2:-0}
    if [ "$unpushed" = 0 ] && [ "$incoming" = 0 ]; then
      state="level with origin/main"
    else
      state=""
      [ "$unpushed" != 0 ] && state="$unpushed commit$([ "$unpushed" = 1 ] || echo s) not pushed"
      if [ "$incoming" != 0 ]; then
        [ -n "$state" ] && state="$state, "
        state="${state}origin/main is $incoming ahead"
      fi
    fi
    echo "main:          $state$fetched"
  else
    echo "main:          no origin/main known locally"
  fi
else
  echo "main:          no local branch main"
fi

# The worktree list as lines "path<TAB>branch<TAB>short sha<TAB>bare", an
# empty field written as "-": tab is whitespace to `read`, so two tabs in a
# row would shift the fields. Feeds section 3 (where a branch is checked
# out) and section 4.
wt_raw=$(g worktree list --porcelain)
wt_rows=$(printf '%s\n' "$wt_raw" | awk -v OFS='\t' '
  /^worktree / { if (p != "") print p, b, h, f; p = substr($0, 10); b = "-"; h = "-"; f = "-" }
  /^HEAD /     { h = substr($0, 6, 7) }
  /^branch /   { b = substr($0, 19) }
  /^bare$/     { f = "bare" }
  END          { if (p != "") print p, b, h, f }')
main_wt=$(printf '%s\n' "$wt_rows" | head -1 | cut -f1)

where_is() {  # branch -> "here", "main checkout", a short path, or ""
  printf '%s\n' "$wt_rows" | while IFS="$TAB" read -r p b h f; do
    [ "$b" = "$1" ] || continue
    if [ -n "$here_real" ] && [ "$(real_dir "$p")" = "$here_real" ]; then printf 'here'
    elif [ "$p" = "$main_wt" ]; then printf 'main checkout'
    elif [ -d "$p" ]; then short_path "$p"
    else printf '%s (folder gone)' "$(short_path "$p")"; fi
    break
  done
}

# --- 3. Branches main lacks ------------------------------------------------

noted=$(g notes --ref=branch-review list | cut -d' ' -f2)
branch_rows=""; branch_more=0
if [ "$has_main" = yes ]; then
  count=0
  while IFS="$TAB" read -r name day; do
    [ -n "$name" ] || continue
    [ "$name" = main ] && continue
    set -- $(g rev-list --left-right --count "main...refs/heads/$name")
    behind=${1:-0}; ahead=${2:-0}
    [ "$ahead" = 0 ] && continue
    count=$((count + 1))
    if [ "$count" -gt "$MAX" ]; then branch_more=$((branch_more + 1)); continue; fi
    rel="$ahead ahead"; [ "$behind" != 0 ] && rel="$rel, $behind behind main"
    review="not reviewed"
    if [ -n "$noted" ]; then
      hit=$(g rev-list "main..refs/heads/$name" | grep -n -F -x -f <(printf '%s\n' "$noted") | head -1)
      case "$hit" in
        1:*) review="reviewed" ;;
        ?*)  since=$((${hit%%:*} - 1))
             review="reviewed, $since commit$([ "$since" = 1 ] || echo s) since" ;;
      esac
    fi
    branch_rows="$branch_rows$name$TAB$day$TAB$rel$TAB$review$TAB$(where_is "$name")
"
  done <<EOF
$(g for-each-ref --no-merged=main --sort=-committerdate --format="%(refname:short)$TAB%(committerdate:format:%d.%m.)" refs/heads/)
EOF
fi

# --- 4. Other working copies -----------------------------------------------

wt_out=""; wt_more=0; count=0
while IFS="$TAB" read -r p b h f; do
  [ -n "$p" ] || continue
  if [ -d "$p" ] && [ -n "$here_real" ] && [ "$(real_dir "$p")" = "$here_real" ]; then continue; fi
  count=$((count + 1))
  if [ "$count" -gt "$MAX" ]; then wt_more=$((wt_more + 1)); continue; fi
  if [ "$b" != - ]; then on=$b; elif [ "$f" = bare ]; then on="bare"; else on="detached at $h"; fi
  if [ "$f" = bare ]; then st="-"
  elif [ -d "$p" ]; then st=$(changes_in "$p")
  else st="folder gone (git worktree prune)"; fi
  mark=""; [ "$p" = "$main_wt" ] && mark="main checkout"
  wt_out="$wt_out$(short_path "$p")$TAB$on$TAB$st$TAB$mark
"
done <<EOF
$wt_rows
EOF

# --- output ----------------------------------------------------------------

if [ -z "$branch_rows" ] && [ -z "$wt_out" ]; then
  # Without a main nothing can be "unmerged"; claim only what was checked.
  if [ "$has_main" = yes ]; then echo "No unmerged branches, no other working copies."
  else echo "No other working copies."; fi
  exit 0
fi
if [ -n "$branch_rows" ]; then
  echo "Not in main:"
  printf '%s' "$branch_rows" | align
  [ "$branch_more" -gt 0 ] && echo "  … and $branch_more more"
elif [ "$has_main" = yes ]; then
  echo "Not in main:   nothing, every branch is merged"
fi
if [ -n "$wt_out" ]; then
  echo "Working copies:"
  printf '%s' "$wt_out" | align
  [ "$wt_more" -gt 0 ] && echo "  … and $wt_more more"
else
  echo "Working copies: none besides this one"
fi
exit 0
