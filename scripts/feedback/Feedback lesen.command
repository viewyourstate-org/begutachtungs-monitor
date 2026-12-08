#!/bin/zsh
# „Feedback lesen": the monthly reading of „Feedback zum Monitor" by a
# double-click (03.12.2026, maintainer). macOS opens a .command file in
# Terminal and runs it there, so the command's questions are answered by a
# person at a real terminal, as `pnpm feedback:month` demands. For the
# Dock, drag this file into the Dock's right-hand side once, from the
# checkout the reading runs in. An app bundle that opened it with a name
# and an icon of its own (04.12.2026) was removed on 08.12.2026: an
# unsigned app whose program is a shell script is a pattern security tools
# flag, and the name and icon were not worth that.
#
# The server comes from BM_FEEDBACK_HOST in the shell profile, never from
# this file: no server detail in the repository, and a copy of the monitor
# reads its own server.
#
# Not for an AI session: it neither runs nor opens this file
# (`.claude/skills/feedback-round`). The command refuses under CLAUDECODE,
# but a file opened through Finder or `open` starts without it.

cd "${0:A:h}/../.." || exit 1

if [[ -z ${BM_FEEDBACK_HOST//[[:space:]]/} ]]; then
  print -r -- 'Abgebrochen: Es fehlt, welcher Server gelesen wird. Eine Zeile in ~/.zshrc setzt ihn:'
  print -r -- '  export BM_FEEDBACK_HOST=<ssh-Ziel>'
  print -r -- 'Danach „Feedback lesen“ noch einmal starten (im Dock oder per Doppelklick).'
  code=1
else
  # Ctrl+C belongs to the command, which then closes the reading cleanly
  # and may still ask whether to commit. This script must not end with it.
  trap ':' INT
  pnpm feedback:month
  code=$?
fi

# Terminal may close the window as soon as this script ends; the last lines
# (committed, or a warning) stay until a key is pressed.
print
print -n -- 'Zum Beenden eine Taste drücken.'
read -rsk1
print
exit $code
