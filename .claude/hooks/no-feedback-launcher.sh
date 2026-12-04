#!/usr/bin/env bash
# PreToolUse hook for Bash: a session never starts the reading of
# „Feedback zum Monitor" (04.12.2026, maintainer). `pnpm feedback:month`
# refuses under CLAUDECODE, but `Feedback lesen.command` and
# `Feedback lesen.app` start it in Terminal, where that variable is not
# set, and the readers' originals would reach the session
# (`docs/decisions/legal.md`, `.claude/skills/feedback-round`, section 0).
#
# Blocks a command that opens either of them (`open`, `osascript`) or runs
# the launcher or the app's script, by path or through a shell. Reading,
# grepping, staging and committing the files stay allowed. A guard against
# a slip, not against intent: a command built to get round it can.
#
# Exit 2 blocks the tool call and hands stderr to Claude.
set -u

cmd=$(jq -r '.tool_input.command // empty')
[ -n "$cmd" ] || exit 0

# Where a simple command starts, with the prefixes that still run it.
start='(^|[;&|(`{]|\$\(|[[:space:]](then|do|else)[[:space:]])[[:space:]]*((exec|command|nohup|time|sudo|env)[[:space:]]+)*'
# Either launcher by name, the space plain or escaped.
name='Feedback(\\[[:space:]]|[[:space:]])lesen'
# A path to the launcher or the app's script: quoted, or with escaped spaces.
target="(\"[^\"]*(${name}\\.command|MacOS/feedback-lesen)\"|'[^']*(${name}\\.command|MacOS/feedback-lesen)'|([^[:space:];&|\"'\\\\]|\\\\[[:space:]])*(Feedback\\\\[[:space:]]lesen\\.command|MacOS/feedback-lesen))"

opens="${start}(/usr/bin/)?(open|osascript)[[:space:]][^;&|]*${name}"
runs="${start}((/bin/|/usr/bin/)?(sh|bash|zsh)[[:space:]]+([^;&|[:space:]]+[[:space:]]+)*|(source|\\.)[[:space:]]+)?${target}"

if printf '%s\n' "$cmd" | grep -Eq -e "$opens" -e "$runs"; then
  echo "Blocked: this would start the reading of „Feedback zum Monitor\" outside the session's CLAUDECODE check, and the readers' originals would reach this session. The maintainer starts it, from the Dock or a plain terminal (.claude/skills/feedback-round, section 0)." >&2
  exit 2
fi
exit 0
