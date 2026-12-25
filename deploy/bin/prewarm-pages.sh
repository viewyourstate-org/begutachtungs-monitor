#!/usr/bin/env bash
# Render the page of every draft that can take a Stellungnahme right now, once,
# so its first reader of the day does not wait for the upstream fetches.
#
# Measured 30.09.2026 on production: 8 of 8 draft pages answered in ~1,0 s on
# the first request and ~0,15 s from then on. These are the pages the feed, the
# calendar, the homepage and shared links point to — the ones read while a
# Frist runs. Requesting the HTML warms exactly what the server render reads,
# and nothing it does not: the lazily fetched sections stay cold by design
# (see the note on `/konsolidiert` in begutachtungs-monitor-prewarm.service).
#
# Sequential, one page at a time: about 20 to 30 pages, a few upstream requests
# each, against APIs whose rate limits are undocumented. Node parses the JSON
# because the server has no jq and has Node anyway.
set -uo pipefail

BASE="${BASE:-http://127.0.0.1:3000}"

paths() {
  curl -fsS --max-time 120 "$BASE/api/drafts?status=open" \
    | node -e 'let s="";process.stdin.on("data",(d)=>{s+=d}).on("end",()=>{for(const d of JSON.parse(s).items)console.log(`/bund/entwuerfe/${d.gp}/${d.inr}`)})'
  curl -fsS --max-time 120 "$BASE/api/ris-drafts?status=open" \
    | node -e 'let s="";process.stdin.on("data",(d)=>{s+=d}).on("end",()=>{for(const c of JSON.parse(s).items)console.log(`/bund/entwuerfe/${c.id}`)})'
  # The Länder's running drafts (22.10.2026). Rendering one also warms the
  # Land's register, which takes Salzburg 13 s to send. The API names each
  # row's page: until 13.11.2026 this script kept its own copy of the slug
  # map, which knew five of the nine Länder and sent the other four's
  # drafts to /entwuerfe/undefined/….
  curl -fsS --max-time 120 "$BASE/api/laender" \
    | node -e 'let s="";process.stdin.on("data",(d)=>{s+=d}).on("end",()=>{for(const c of JSON.parse(s).items)console.log(c.path)})'
}

# Steiermark's comparisons with the text in force (23.12.2026): its Landtag is
# asked once in ten seconds, so the first reader of one waited half a minute.
# The other Länder's stay cold, as every lazily fetched section above.
stmk() {
  curl -fsS --max-time 120 "$BASE/api/laender" \
    | node -e 'let s="";process.stdin.on("data",(d)=>{s+=d}).on("end",()=>{for(const c of JSON.parse(s).items)if(c.land==="stmk")console.log(`/api/laender/stmk/${c.id.slice(5)}/vergleich?von=geltend&bis=entwurf`)})'
}

ok=0
failed=0
while read -r path; do
  if curl -fsS -o /dev/null --max-time 120 "$BASE$path"; then
    ok=$((ok + 1))
  else
    failed=$((failed + 1))
    echo "prewarm-pages: $path failed"
  fi
done < <(paths; stmk)

echo "prewarm-pages: $ok pages warm, $failed failed"
# A page that failed is a page its first reader renders cold — slower, not
# wrong. Not worth a failed unit and a red line in `systemctl --failed`.
exit 0
