#!/usr/bin/env bash
# Read-only checks of the live server, one fixed command each.
#
#   SERVER=root@<SERVER_IP> ./deploy/live.sh              # revision, status, memory
#   SERVER=root@<SERVER_IP> ./deploy/live.sh log watchdog --since -7d --grep 'HANG|RESTART'
#   ./deploy/live.sh -h                                    # the subcommands
#
# Sessions used to type the same reads by hand (journal, service state, live
# revision, memory), and every one had to pass a permission check of its own.
# This script can be allowed once because it cannot write: every subcommand
# maps to a fixed remote command, the few parameters are checked here against
# tight patterns before they are put into it, and a search pattern never
# travels to the server at all, it filters the output here. No subcommand
# writes, restarts, signals, deletes or copies anything on the server.
#
# What it deliberately never shows: the readers' original texts in
# site-feedback/inbox/ (only their number) and the page-view day files in
# zaehlung/ (only their names, sizes and dates: they hold referring hosts the
# site does not publish). The runbook is deploy/infrastructure.md, "Recurring
# commands". Its rows "What runs", "App logs" and "Memory: is it thrashing"
# give the commands of `revision`, `log` and `memory` to type by hand; a
# change to one is a change to both.
set -uo pipefail

usage() {
  cat <<'EOF'
Usage: SERVER=root@<SERVER_IP> deploy/live.sh [subcommand]

  (none) | all   revision, status and memory in one connection
  revision       the deployed commit
  status         app and caddy: active since when, restarts, app memory now and peak
  timers         the begutachtungs-monitor timers and when they fire
  memory         the app's memory pressure and page-cache refaults, free -m
  log [unit] [--since <when>] [--lines <n>] [--grep <pattern>]
                 the journal of begutachtungs-monitor[-<unit>] or caddy;
                 --since default -1h, --lines default 200; --grep filters here
  disk           df -h / and the size of each entry of the state folder
  ls <area>      file names, sizes, dates in list81, reports, laender/lists or zaehlung
  feedback       how many feedback entries wait, and the expired-unread counter
  -h             this list
EOF
}

die() { echo "$*" >&2; exit 2; }

case "${1:-}" in -h|--help|help) usage; exit 0 ;; esac

if [ -z "${SERVER:-}" ]; then
  die "Set SERVER, e.g. SERVER=root@<SERVER_IP> ./deploy/live.sh"
fi
# SERVER is an ssh argument, not part of the remote command, but a value
# starting with "-" would be read by ssh as an option.
[[ "$SERVER" =~ ^[A-Za-z0-9_][A-Za-z0-9._@:-]*$ ]] || die "SERVER does not look like user@host: $SERVER"

STATE=/var/lib/begutachtungs-monitor
APP=begutachtungs-monitor

remote() { ssh -o BatchMode=yes -o ConnectTimeout=15 "$SERVER" "$1"; }

CMD_REVISION="cat /srv/$APP/REVISION"
CMD_STATUS="for u in $APP caddy; do echo \"\$u: \$(systemctl is-active \$u)\"; done; systemctl show -p Id -p ActiveEnterTimestamp -p NRestarts $APP caddy; systemctl show -p MemoryCurrent -p MemoryPeak $APP"
CMD_MEMORY="CG=/sys/fs/cgroup/system.slice/$APP.service; echo '# memory.pressure'; cat \$CG/memory.pressure; echo '# memory.stat'; grep -E '^(anon|file|workingset_refault_file) ' \$CG/memory.stat; echo '# /proc/<MainPID>/io'; grep read_bytes /proc/\$(systemctl show -p MainPID --value $APP)/io; echo '# free -m'; free -m"

# MemoryCurrent and MemoryPeak come in bytes; add MB beside them.
mb() { awk -F= '/^Memory(Current|Peak)=[0-9]+$/ { printf "%s (%d MB)\n", $0, $2 / 1048576; next } { print }'; }

sub=${1:-all}
[ $# -gt 0 ] && shift

case "$sub" in
  all)
    [ $# -eq 0 ] || die "all takes no arguments"
    remote "echo '## revision'; $CMD_REVISION; echo; echo '## status'; $CMD_STATUS; echo; echo '## memory'; $CMD_MEMORY" | mb
    ;;
  revision)
    [ $# -eq 0 ] || die "revision takes no arguments"
    remote "$CMD_REVISION"
    ;;
  status)
    [ $# -eq 0 ] || die "status takes no arguments"
    remote "$CMD_STATUS" | mb
    ;;
  timers)
    [ $# -eq 0 ] || die "timers takes no arguments"
    remote "systemctl list-timers '$APP-*' --no-pager"
    ;;
  memory)
    [ $# -eq 0 ] || die "memory takes no arguments"
    remote "$CMD_MEMORY"
    ;;
  disk)
    [ $# -eq 0 ] || die "disk takes no arguments"
    # du reads sizes only, never content.
    remote "df -h /; du -sh $STATE/*"
    ;;
  ls)
    [ $# -eq 1 ] || die "ls takes one area: list81, reports, laender/lists or zaehlung"
    # The remote command gets the literal from this list, never the input.
    case "$1" in
      list81)        area=list81 ;;
      reports)       area=reports ;;
      laender/lists) area=laender/lists ;;
      zaehlung)      area=zaehlung ;;
      *) die "ls: not an area this script lists: $1 (list81, reports, laender/lists, zaehlung)" ;;
    esac
    remote "ls -la --time-style=long-iso $STATE/$area/"
    ;;
  feedback)
    [ $# -eq 0 ] || die "feedback takes no arguments"
    # The inbox is only counted: its files are readers' original texts.
    # expired.json holds {"count": n} and nothing else (server/utils/siteFeedback/store.ts).
    # It is written with the first entry that expires unread; until then
    # there is no file, and that is said instead of failing.
    remote "printf 'waiting in the inbox: '; ls $STATE/site-feedback/inbox/ | wc -l; printf 'expired.json: '; if [ -e $STATE/site-feedback/expired.json ]; then cat $STATE/site-feedback/expired.json; else echo 'no file yet (no entry has expired unread)'; fi"
    ;;
  log)
    unit=$APP since=-1h lines=200 pattern="" have_unit=no
    while [ $# -gt 0 ]; do
      case "$1" in
        --since) [ $# -ge 2 ] || die "--since needs a value"; since=$2; shift 2 ;;
        --lines) [ $# -ge 2 ] || die "--lines needs a value"; lines=$2; shift 2 ;;
        --grep)  [ $# -ge 2 ] || die "--grep needs a value"; pattern=$2; shift 2 ;;
        -*) die "log: unknown option: $1" ;;
        *)
          [ "$have_unit" = no ] || die "log takes one unit: $1"
          have_unit=yes
          if [ "$1" = caddy ]; then unit=caddy
          elif [[ "$1" =~ ^[a-z0-9-]*$ ]]; then unit=$APP${1:+-$1}
          else die "log: a unit suffix is lower-case letters, digits and -: $1"; fi
          shift ;;
      esac
    done
    [[ "$since" =~ ^[0-9A-Za-z\ :.+-]+$ ]] || die "log: --since takes a journalctl time such as -1h, -7d or '2026-12-09 10:00': $since"
    [[ "$lines" =~ ^[0-9]{1,5}$ ]] || die "log: --lines takes a number of up to five digits: $lines"
    if [ -z "$pattern" ]; then
      remote "journalctl -u $unit --no-pager -o short-iso --since '$since' -n $lines"
    else
      # The pattern stays here. The server sends up to $fetch lines of the
      # window, the filter runs locally, and --lines then keeps the last
      # matches, so a rare line in a long window is still found.
      fetch=20000
      out=$(remote "journalctl -u $unit --no-pager -o short-iso --since '$since' -n $fetch")
      status=$?
      # A failed connection is not an empty journal: say nothing about matches.
      [ "$status" -eq 0 ] || exit "$status"
      # A result is a claim about the lines that were read, so say which
      # those were. journalctl answers a unit it does not know like an empty
      # window; and a window longer than the limit was searched only in part.
      if [ -z "$out" ] || [ "$out" = "-- No entries --" ]; then
        echo "(the journal holds no entries of $unit since $since; nothing was searched. Is the unit's name right?)"
        exit 0
      fi
      if [ "$(printf '%s\n' "$out" | wc -l)" -ge "$fetch" ]; then
        echo "live.sh: the window holds more than $fetch lines; only the newest $fetch were searched. Narrow --since for the rest." >&2
      fi
      matched=$(printf '%s\n' "$out" | grep -E -e "$pattern")
      case $? in
        0) printf '%s\n' "$matched" | tail -n "$lines" ;;
        1) echo "(no line of the ones read since $since matched)" ;;
        *) die "log: grep could not use the pattern" ;;
      esac
      exit "$status"
    fi
    ;;
  *)
    echo "Unknown subcommand: $sub" >&2
    usage >&2
    exit 2
    ;;
esac
