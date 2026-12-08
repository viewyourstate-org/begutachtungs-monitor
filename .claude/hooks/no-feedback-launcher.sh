#!/usr/bin/env bash
# PreToolUse hook for Bash: a session never starts the reading of
# „Feedback zum Monitor" (04.12.2026, maintainer). `pnpm feedback:month`
# refuses under CLAUDECODE, but `Feedback lesen.command` starts it in
# Terminal, where that variable is not set, and the readers' originals
# would reach the session (`docs/decisions/legal.md`,
# `.claude/skills/feedback-round`, section 0). `Feedback lesen.app`, which
# opened the launcher, was removed on 08.12.2026; it is still blocked
# because a checkout of an older commit carries it.
#
# Blocks a command that opens either of them (`open`, also by a glob or
# the app's id, and `osascript`), or runs the launcher or the app's
# script, by path or through a shell, also inside `bash -c '…'`. Reading,
# grepping, staging and committing the files stay allowed. A guard
# against a slip, not against a command built to get round it. The price:
# a quote counts as the start of a command, so a commit message that says
# „open … Feedback lesen" is blocked too; reword it.
#
# Exit 2 blocks the tool call and hands stderr to Claude.
set -u

# Bash's own read: the fallback below must not depend on a tool either.
IFS= read -r -d '' input || true
blocked() {
  echo "Blocked: this would start the reading of „Feedback zum Monitor\" outside the session's CLAUDECODE check, and the readers' originals would reach this session. The maintainer starts it, from the Dock or a plain terminal (.claude/skills/feedback-round, section 0).$1" >&2
  exit 2
}

if ! command -v jq >/dev/null 2>&1; then
  # Without jq the command cannot be read: block whatever names a launcher.
  [[ $input =~ Feedback.{0,3}lesen|feedback-lesen ]] && blocked ' (jq is missing, so this hook could not read the command.)'
  exit 0
fi
cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty')
[ -n "$cmd" ] || exit 0

# Where a simple command starts, with the prefixes that still run it. A
# quote counts, so a command inside `bash -c '…'` is read too.
start='(^|[;&|(`{"'"'"']|\$\(|[[:space:]](then|do|else)[[:space:]])[[:space:]]*((exec|command|nohup|time|sudo|env)[[:space:]]+)*'
# Either launcher by name, the space plain, escaped or a glob.
name='Feedback(\\[[:space:]]|[[:space:]]|\?|\*)lesen'
# What `open` must not be handed: a launcher by name or glob, or the app's id.
openable="(${name}|Feedback\\*|feedback/\\*|feedback-lesen)"
# A path to the launcher or to the app's script (`feedback-lesen`), as the
# command itself: quoted, or with escaped spaces.
target="(\"([^\"]*${name}\\.command|([^\"]*/)?feedback-lesen)\"|'([^']*${name}\\.command|([^']*/)?feedback-lesen)'|([^[:space:];&|\"'\\\\]|\\\\[[:space:]])*(Feedback\\\\[[:space:]]lesen\\.command|feedback-lesen)([[:space:];&|)\"']|$))"

opens="${start}(/usr/bin/)?(open|osascript)[[:space:]][^;&|]*${openable}"
runs="${start}((/bin/|/usr/bin/)?(sh|bash|zsh)[[:space:]]+([^;&|[:space:]]+[[:space:]]+)*|(source|\\.)[[:space:]]+)?${target}"

if printf '%s\n' "$cmd" | grep -Eq -e "$opens" -e "$runs"; then
  blocked ''
fi
exit 0
