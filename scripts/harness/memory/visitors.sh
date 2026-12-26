#!/bin/bash
# The heap when readers meet expired caches (26.12.2026), under production's limit: the lists of the Länder and of the
# older periods fill the caches, the clock is set forward, and 20 readers at once ask for them again while the sources
# answer slowly. That is what stopped the live site eight times from 20. to 26.12.2026; run.sh, direct and one request
# at a time, never shows it (its deploy sequence stays under 175 MB). A build that dies here dies in the first seconds
# after an expiry.
# The cache dir must hold the Länder's lists: what it lacks is not fetched, and a run without them measures nothing.
# Compare two revisions on the same machine: the process's total on a Mac is not production's.
# usage: visitors.sh <worktree with a build> <outdir> <harness cache dir> ["<hours> <hours> …", default "7 2.5"]
WT="$1"; T="$2"; CACHE="$3"; AGES="${4:-7 2.5}"; PORT="${PORT:-3121}"; LAG_MS=6000; READERS=20
HERE="$(cd "$(dirname "$0")" && pwd)"
[ -n "$CACHE" ] || { echo "usage: visitors.sh <worktree> <outdir> <cache> [hours]"; exit 2; }
mkdir -p "$T/state"; cd "$WT" || exit 2
BM_STATE_DIR="$T/state" VISITORS=1 HARNESS_CACHE="$CACHE" PORT=$PORT node --max-old-space-size=384 --trace-gc "$HERE/serve-plain.mjs" > "$T/server.log" 2>&1 &
SP=$!
trap 'kill $SP 2>/dev/null' EXIT
alive() { kill -0 $SP 2>/dev/null; }
set_to() { curl -s "http://127.0.0.1:$((PORT + 1000))/?$1"; }
until curl -s -o /dev/null "http://127.0.0.1:$PORT/ueber"; do alive || { echo "the server did not start"; exit 1; }; sleep 0.5; done

PAGES="/ /laender/alle /laender/alle?gp=XXVII /laender/alle?gp=XXVI /laender/salzburg /laender/oberoesterreich
/laender/tirol /laender/wien /laender/burgenland /eu-recht /bund/entwuerfe /bund/anliegen
/api/laender/gesetze /api/laender/antraege"
# A forwarded address makes a request a reader's: it is served stale values, the refresh runs behind it.
ask() { for _ in $(seq "$1"); do printf '%s\n' $PAGES; done | xargs -P "$READERS" -I{} curl -s -m 60 -o /dev/null -w '%{http_code}\n' -H 'x-forwarded-for: 192.0.2.1' "http://127.0.0.1:$PORT{}" | sort | uniq -c | tr -s ' \n' ' '; }
# No request to a source open, twice in a row: a refresh asks in steps, with moments between them.
quiet() { local calm=0; for _ in $(seq 60); do alive || return; if [ "$(set_to '')" = 0 ]; then calm=$((calm + 1)); else calm=0; fi; [ $calm = 2 ] && return; sleep 1; done; echo "sources still being read after a minute"; }

echo "fill:$(ask 1)"; quiet
from=$(grep -c '' "$T/server.log")
for hours in $AGES; do
  alive || break
  set_to "age=$hours&lag=$LAG_MS" > /dev/null
  echo "$hours h later:$(ask 4)"
  # The refreshes end before the next expiry; what they leave on the heap counts for this one.
  set_to 'lag=0' > /dev/null; alive && quiet
done
{ grep -m1 '^HEAP LIMIT' "$T/server.log"; tail -n "+$from" "$T/server.log"; } > "$T/visitors.log"
python3 "$HERE/gc.py" "$T/visitors.log"
grep '^NOT IN THE CACHE' "$T/server.log" | sort | uniq -c
if alive; then echo "server alive at the end"; else echo "SERVER DIED"; exit 1; fi
