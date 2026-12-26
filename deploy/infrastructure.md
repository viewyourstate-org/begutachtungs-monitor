# Infrastructure

What exists, where it lives, and what it costs. The how-to-rebuild runbook
is [README.md](README.md). Last verified: 2026-08-26.

## Overview

| Piece | Provider | What | Cost |
|---|---|---|---|
| Domain + DNS | INWX ([inwx.de](https://www.inwx.de)) | `gesetzgebungsmonitor.at`, and the former `begutachtungs-monitor.at`, DNS on INWX nameservers | €15.60/year for the former one; the present one's price: INWX panel |
| Server | netcup ([customercontrolpanel.de](https://www.customercontrolpanel.de)) | VPS pico G11s 12M, Nuremberg (DE) | €1.85/month (incl. 20% AT VAT), 12-month term |
| E-mail | INWX | a mailbox: `kontakt@gesetzgebungsmonitor.at` (since 25.12.2026); the former domain's address is a forwarding ("Mail Easy") | the forwarding €0.29/month, 12-month term; the mailbox: INWX panel |
| TLS | Let's Encrypt via Caddy | auto-issued, auto-renewed | free |
| Uptime monitoring | GitHub Actions (`.github/workflows/uptime.yml`) | probes `/` from GitHub's runners, by the schedule twice an hour and in practice about three times a day ("Timing" under "Uptime: current state" below), for HTTP 200 + keyword "Begutachtung", then the data canary: `/bund/entwuerfe/XXVIII/8` must still name the Österreichischer Rechtsanwaltskammertag among its Stellungnahmen — the silent failure where every submitter degrades to "Privatperson" (since 2026-09-15). On failure opens one issue labelled `downtime` and @mentions the handle in the repository variable `ALERT_MENTION` (fallback: the repository owner, which notifies nobody when that is an organisation) — GitHub mails it —, closes it on recovery. Two further canaries open issues of their own: `land-quelle` where a Land's source cannot be read (since 2026-10-22; one issue per Land since 2026-11-29; its closed drafts, asked once a day, as an issue „<land>-archiv" since 2026-12-26, live once pushed), `eu-quelle` where the Commission's portal or the register of the European Citizens' Initiative cannot (since 2026-11-23, live once pushed), `volksbegehren-wortlaut` where the reader refused a Volksbegehren's demand in its Beilage (since 2026-12-08, live once deployed). No account, no server component | free (public repo) |
| **Total** | | | **≈ €41/year**, plus the present domain and its mailbox |

Both providers are EU-owned — INWX (Berlin, DE); netcup (Karlsruhe, DE,
part of the Austrian Anexia group). There is deliberately **no** other
infrastructure: no database, no object storage, no CDN, no own mail server.

## Domain & DNS — INWX

`gesetzgebungsmonitor.at`, registered 24.12.2026, renews annually. The site's
former address, `begutachtungs-monitor.at` (August 2026), stays registered for
good with the same A and AAAA records: every link to it is sent on to its
present address. Records are managed in the INWX web UI under **Nameserver**,
one zone per domain.

| Type | Name | Value |
|---|---|---|
| A | *(apex)* | `<SERVER_IP>` |
| AAAA | *(apex)* | `<SERVER_IPV6>` |
| A | `www` | `<SERVER_IP>` |
| MX | *(apex)*, Prio 10 | `smtp-in0.prod0.webspace.bz` |
| MX | *(apex)*, Prio 20 | `smtp-in1.prod0.webspace.bz` |
| TXT | *(apex)* | `google-site-verification=…`, one per domain (since 25.12.2026): it keeps the Search Console open, which `/datenschutz` names; beside the SPF record, never in its place |

The addresses are not written into the repository: `<SERVER_IP>` is what
`dig +short gesetzgebungsmonitor.at` returns (`AAAA` for `<SERVER_IPV6>`).
The commands below reach the box by its host name. Only a box that DNS does
not point to yet (a fresh one, or the new one during a move) needs its IP,
from the provider's panel.

`www.` is 301-redirected to the bare domain by Caddy. The former domain and
its `www.` reach the app, which answers with one 301 to the present host and
path (`formerHosts`, `shared/utils/formerPaths.ts`). The zones are
DNSSEC-signed (INWX automatic signing; keys managed by INWX).

## E-mail — INWX

`kontakt@gesetzgebungsmonitor.at` is a mailbox (since 25.12.2026), answered
from INWX's webmail. It also sends a copy to a private mailbox at GMX
(Germany), so that no message is overlooked; a message is deleted in both.
The former domain's address is a forwarding-only package ("Mail Easy") and
goes to the new mailbox. Managed via the INWX panel → Hosting → *manage*
(Froxlor). What `/datenschutz` says about mail, under `#mail` and as an
exception under `#does-not-happen`, follows from this section: change both
together.

## Server — netcup

- **Product:** VPS pico G11s 12M — 1 vCPU, 1 GB RAM, 30 GB SSD, IPv4 + IPv6,
  Nuremberg. 12-month term from August 2026.
- **Panels:** billing/contract at
  [customercontrolpanel.de](https://www.customercontrolpanel.de);
  server console (reinstall, rescue system, VNC/screen) at
  [servercontrolpanel.de](https://www.servercontrolpanel.de).
- **OS:** Ubuntu LTS ·
  **IPv4** `<SERVER_IP>` · **IPv6** `<SERVER_IPV6>`

## What runs on it

Everything below is created by [bootstrap.sh](bootstrap.sh), which is
idempotent and safe to re-run. What is marked 2026-10-04 reaches the live
box only through the retrofit in [README.md](README.md) ("Retrofit
2026-10-04"):

- **Node 22** (NodeSource apt repo) — runs the self-contained Nitro bundle.
- **systemd service `begutachtungs-monitor`** — dedicated `app` system
  user, app dir `/srv/begutachtungs-monitor` (owned by root, read-only for
  `app`; the deployed commit is in its `REVISION` file), binds
  `127.0.0.1:3000`, restarts on crash and on reboot. Sandboxed since
  2026-10-04 (`ProtectSystem=strict` and friends — writable only
  `/var/lib/begutachtungs-monitor`), `MemoryMax=704M` (512M until 14.11.2026, see the drop-in `memory.conf`) and `MemorySwapMax=0` with a 384 MB V8 heap (320 MB from 27.10. to 30.11.2026, reasons in the same drop-in; swap allowed until 27.10.2026). After the prewarm of the deploy of 23.11.2026: process peak 516 MB, cgroup 666 MB with file cache, no OOM event, no restart.
- **Caddy** (official apt repo) — TLS termination + reverse proxy in front
  of the app; Let's Encrypt certificates renew automatically. Sets the
  security headers (HSTS, nosniff, Referrer-Policy, frame denial), drops
  `Server:`, caps request bodies at 1 MB. **No access log**, and
  its error lines go to the journal without the request (a global log filter:
  no IP address, no page, no browser; the reverse proxy's own lines, which
  name a visitor whose connection broke off, are dropped) — the privacy
  statement (`/datenschutz`) says so and cites the Caddyfile. The page-view
  count (below) is the app's and keeps sums, not lines.
- **ufw** — default deny inbound; only 22/80/443 open (443 over TCP and UDP — UDP for HTTP/3; on the live box since the one-line retrofit in README.md "Notes").
- **SSH hardening** — key-only logins (`/etc/ssh/sshd_config.d/00-hardening.conf`,
  checked against `sshd -T` by the bootstrap).
- **unattended-upgrades** — automatic security patches from Ubuntu, and
  since 2026-10-04 every update from the NodeSource (22.x) and Caddy repos.
- **1 GB swapfile** — headroom next to the 1 GB RAM.
- **Journal capped at 500 MB** (`/etc/systemd/journald.conf.d/00-size.conf`,
  since 02.11.2026) — the default 10 % of the disk had grown to 2.5 GB.

Four systemd timers come with [deploy.sh](deploy.sh) rather than with
bootstrap.sh, because their unit files live in git
([deploy/systemd/](systemd/)) and are reinstalled on every deploy:

- **`begutachtungs-monitor-prewarm.timer`** — nightly 04:30, warms the
  RIS↔ME map, the BGBl volumes, the Verordnungen and the station map; the
  Nitro cache is in memory, so a restart empties it. Its first line deletes
  the published documents on disk (below) that are older than 32 days.
- **`begutachtungs-monitor-list81-snapshot.timer`** — daily 05:10 UTC, keeps
  one copy of Parliament's list 81 in
  `/var/lib/begutachtungs-monitor/list81/`. A measurement, not a feature: it
  answers whether `Frist` moves when a Begutachtung is extended
  and how many rows change per day at all.
  Started 24.09.2026 and planned for about two weeks;
  `deploy/bin/list81-snapshot.sh` says how to stop it.
- **`begutachtungs-monitor-watchdog.timer`** — every five minutes, probes
  `/api/drafts` locally. Two timeouts 30 s apart count as a hang: it logs
  memory and which routes answer, has Node write a diagnostic report (the
  drop-in `begutachtungs-monitor.service.d/diagnostics.conf` arms
  `SIGUSR2`), then restarts the app and starts the prewarm. It does not judge
  in the first ten minutes after a start or while the prewarm runs, ignores
  HTTP errors (a restart does not help when Parliament is down), and stops
  after three restarts in 24 hours — then its unit fails. Added after the
  hang of 29.09.2026; `deploy/bin/watchdog.sh` has the
  reasoning.
- **`begutachtungs-monitor-laender-archive.timer`** — daily 05:40 UTC, keeps
  the app's `/api/laender?status=all` as one gzipped file a day and every
  document it names, except those the Land keeps in an archive of its own
  (Oberösterreich's closed Verordnungsentwürfe), fetched once and stored by hash, in
  `/var/lib/begutachtungs-monitor/laender/`. Several Länder take their drafts
  offline after the Frist or the Beschluss; this is the copy that outlives
  them. Started 02.11.2026, no planned end; `deploy/bin/laender-archive.mjs`
  has the layout and the reasoning.

Since 12.11.2026 one cache is on disk: `documents/`, the published
documents that never change — law texts and Erläuterungen as Parliament and
RIS published them, RIS § versions, the pages of closed Bundesgesetzblatt
years (`server/utils/cache/documentDriver.ts`). Upstream payloads only, kept
30 days and deleted after 32 by the prewarm unit; never a Stellungnahme,
never a list. Losing it costs the next readers the document fetches a
deploy used to cost them — requests more than time: a draft's comparisons
waited on RIS's query answers, which were never on the disk (95/ME: 7,6 s
cold before it, 8,2 s after a restart with its documents on it, 12.11.2026).
Expect a few hundred MB: the
dev copy of the same caches held 174 MB of entries younger than a month on
12.11.2026.

Almost nothing else the site serves comes from disk. What does live in
`/var/lib/begutachtungs-monitor` is the last-good Stellungnahmen fallback
(`server/utils/parliament/lastgood.ts`, losing it costs a degraded page), the
EU map's facts (`eu-recht/<GP>.json`, `server/utils/eu/euMapStore.ts`, since
04.11.2026: losing it costs the next prewarm a cold read of every draft, about
three minutes, and until then the lists say the map is not at hand), the
Bund-zu-Land map's beside them (`bund-land/<GP>.json`,
`server/utils/bund-land/bundLandStore.ts`, read in the same build), the
Landtag Steiermark's periods (`stmk-perioden/`, `stmk-landtag/`,
`server/utils/laender/stmkPastStore.ts`: losing them costs some 170 requests
to the Land), the pause after a site's refusal (`pauses/<name>.json`,
`server/utils/laender/pauseFile.ts`: losing it asks a site too early) and
the snapshot series above (losing it costs the measurement, and it is not
republished anywhere — the licence question is open). The Länder archive is
the one thing there that cannot be recovered at all once a Land has deleted
its draft — it has no backup yet.

Since 30.10.2026 it also holds `zaehlung/`, the page-view count
(`server/plugins/zaehlung.ts`): one JSON
file per UTC day, `YYYY-MM-DD.json`, written by the app itself every five
minutes and at shutdown — sums per page class, per Land and per referring
host name, and nothing else. **No personal data**: no IP address, no user
agent, no cookie value, no time finer than the day, so nothing in it needs
a deletion period; the files stay. The same numbers are public on
`/zugriffe`. Losing the directory costs the series, not the site. Read
it like list 81 (commands below). Otherwise the box is
disposable: a full rebuild is bootstrap + deploy, ~15 minutes, on any Ubuntu
VPS (the scripts are provider-agnostic).

## Recurring commands

| Task | Command (from the repo root) |
|---|---|
| Deploy | `SERVER=root@gesetzgebungsmonitor.at ./deploy/deploy.sh` — refuses a dirty working tree; `--allow-dirty` ships it anyway, marked `-dirty` in the box's `REVISION` |
| Read-only checks in one command | `SERVER=root@gesetzgebungsmonitor.at ./deploy/live.sh` — the deployed commit, the service state with its restarts, and memory, in one connection; `./deploy/live.sh -h` lists the single checks (`log`, `timers`, `disk`, `ls`, `feedback`). The script cannot write: each check is a fixed command, and a search pattern filters on this side. Of the feedback inbox it shows the count only, of the page-view day files their names, sizes and dates only. The rows below give the commands one by one |
| What runs | `ssh root@gesetzgebungsmonitor.at cat /srv/begutachtungs-monitor/REVISION` |
| Uptime: run the probe now | `gh workflow run uptime.yml --repo viewyourstate-org/begutachtungs-monitor` (or the "Run workflow" button in the Actions tab) |
| Uptime: test the alarm mail | `gh workflow run uptime.yml --repo viewyourstate-org/begutachtungs-monitor -f simulate=down` — opens a `downtime` issue titled "Testalarm" with the @mention (= the e-mail an outage sends); the next run closes it: a scheduled one, which can be hours away ("Timing" below), or one started by hand (row above). First tested 08.09.2026 |
| Uptime: current state | open issues with label `downtime`: `gh issue list --repo viewyourstate-org/begutachtungs-monitor --label downtime` — none means up at the last run. **Trap:** GitHub disables the schedule after 60 days without a commit and mails about it; re-enable in the Actions tab. **Timing:** GitHub's cron is best-effort, and here it skips most slots: after the workflow was first pushed (08.09.2026, 11:35 UTC) the first scheduled run came at 15:17 UTC, six slots later. Measured on 01.12.2026: 397 runs since then where the schedule gives about 4,000; the gap between two runs was 4.0 h at the median in September, 4.8 h in October and 7.0 h in November, 14.8 h at the longest. The weekly drift run and the nightly smoke test start 6 to 17 h after their time. Good enough to catch an outage of half a day, not one of an hour; to know now, run the probe by hand (row above). Accepted: `docs/decisions/foundations.md`, "Rejected alternatives" |
| Alarms: who is mailed | the uptime and drift issues @mention the repository variable `ALERT_MENTION` (set to the maintainer's user handle since 27.11.2026, when the repository moved into the organisation `viewyourstate-org`): `gh variable list --repo viewyourstate-org/begutachtungs-monitor`, change with `gh variable set ALERT_MENTION --repo viewyourstate-org/begutachtungs-monitor --body <handle>`. A user handle survives the organisation's rename; a team handle does not |
| App logs | `ssh root@gesetzgebungsmonitor.at journalctl -u begutachtungs-monitor -f` |
| Timers: when do they fire | `ssh root@gesetzgebungsmonitor.at 'systemctl list-timers begutachtungs-monitor-*'` |
| Länder archive: start it | after installing the timer on a fresh box, once: `ssh root@gesetzgebungsmonitor.at 'systemctl start --no-block begutachtungs-monitor-laender-archive.service'` |
| Länder archive: is it arriving | `ssh root@gesetzgebungsmonitor.at 'ls /var/lib/begutachtungs-monitor/laender/lists/ \| tail -3; du -sh /var/lib/begutachtungs-monitor/laender/docs; journalctl -u begutachtungs-monitor-laender-archive -n 5 --no-pager'` — the last line counts stored, gone and failed documents |
| Länder archive: pull a copy | `rsync -az root@gesetzgebungsmonitor.at:/var/lib/begutachtungs-monitor/laender/ .cache/laender/` |
| Document disk: size and the disk | `ssh root@gesetzgebungsmonitor.at 'du -sh /var/lib/begutachtungs-monitor/documents/nitro/functions/*; df -h /'` — grows with the drafts read in 30 days, emptied of older files nightly |
| list-81 snapshots: start the series | after installing the timer on a fresh box, once: `ssh root@gesetzgebungsmonitor.at 'systemctl start begutachtungs-monitor-list81-snapshot.service'` — the timer itself only waits for its next slot |
| Watchdog: did it act | `ssh root@gesetzgebungsmonitor.at 'journalctl -u begutachtungs-monitor-watchdog --since -7d --no-pager \| grep -E "HANG\|RESTART\|GIVING UP\|route\|report"'` — silence means every probe answered |
| Watchdog: read a report | `ssh root@gesetzgebungsmonitor.at 'ls -la /var/lib/begutachtungs-monitor/reports/'`, then `scp` one and look at `libuv` (open handles) and `javascriptHeap`; kept 30 days |
| Watchdog: after it gave up | fix the cause, then `ssh root@gesetzgebungsmonitor.at 'rm /var/lib/begutachtungs-monitor-watchdog/restarts && systemctl reset-failed begutachtungs-monitor-watchdog'` |
| Diagnostic report by hand | `ssh root@gesetzgebungsmonitor.at 'kill -USR2 $(systemctl show -p MainPID --value begutachtungs-monitor)'` — does not stop the app; the file lands in `/var/lib/begutachtungs-monitor/reports/` |
| list-81 snapshots: are they arriving | `ssh root@gesetzgebungsmonitor.at 'ls -la /var/lib/begutachtungs-monitor/list81/'` — one file per day; a gap means the run failed, and `journalctl -u begutachtungs-monitor-list81-snapshot` says why |
| list-81 snapshots: read the series | `rsync -az root@gesetzgebungsmonitor.at:/var/lib/begutachtungs-monitor/list81/ .cache/list81/ && pnpm corpus:list81-drift` |
| Page views: read the day files | `rsync -az root@gesetzgebungsmonitor.at:/var/lib/begutachtungs-monitor/zaehlung/ .cache/zaehlung/` — one JSON per UTC day; the summary is `/zugriffe` |
| Feedback zum Monitor: switch it on | the page `/feedback` and `POST /api/site-feedback` exist only while the service runs with `NUXT_PUBLIC_SITE_FEEDBACK=true`; off, the page answers 404. The setting is the drop-in [site-feedback.conf](systemd/begutachtungs-monitor.service.d/site-feedback.conf), on since 02.12.2026, which [deploy.sh](deploy.sh) installs with every deploy (a fresh box's unit is written by [bootstrap.sh](bootstrap.sh)). To switch the form off, set the value to `false` there and deploy: deploy.sh removes no drop-in from the server. On the day the form first goes on, `collectingSince` in `shared/data/site-feedback-groups.json` is set to that day, once, and the date under „Stand“ on `/datenschutz` follows. Check with `curl -s -o /dev/null -w '%{http_code}\n' https://gesetzgebungsmonitor.at/feedback` — 200 on, 404 off |
| Feedback zum Monitor: how many wait | `ssh root@gesetzgebungsmonitor.at 'ls /var/lib/begutachtungs-monitor/site-feedback/inbox/ \| wc -l'` — one JSON file per entry |
| Feedback zum Monitor: read them | `pnpm feedback:month -- --host root@gesetzgebungsmonitor.at` — in a plain terminal, never inside an AI coding session: the reading app shows the readers' original texts. Without typing: opening `scripts/feedback/Feedback lesen.command` (a double-click in Finder, or one click once dragged into the Dock) runs the same command in Terminal, with the ssh target from `BM_FEEDBACK_HOST` in the shell profile. One command for the reader's whole part: it opens the month's branch, starts the local model server if none runs, opens the reading app (a Chrome window of its own, `scripts/feedback/app/`) and commits the entries file locally from there; it never pushes. Needs Google Chrome (another binary: `BM_FEEDBACK_CHROME`). After a Chrome update: `pnpm feedback:browser-check`. The app itself deletes entries older than 45 days |
| Feedback zum Monitor: entries deleted unread | `ssh root@gesetzgebungsmonitor.at 'cat /var/lib/begutachtungs-monitor/site-feedback/expired.json'` — a counter only, no text |
| list-81 snapshots: stop collecting | `ssh root@gesetzgebungsmonitor.at 'systemctl disable --now begutachtungs-monitor-list81-snapshot.timer'` — and take the `enable` line out of [deploy.sh](deploy.sh), or the next deploy turns it back on |
| Service status | `ssh root@gesetzgebungsmonitor.at 'systemctl status begutachtungs-monitor caddy'` |
| Memory: is it thrashing | `ssh root@gesetzgebungsmonitor.at 'CG=/sys/fs/cgroup/system.slice/begutachtungs-monitor.service; cat $CG/memory.pressure; grep -E "^(anon\|file\|workingset_refault_file) " $CG/memory.stat; grep read_bytes /proc/$(systemctl show -p MainPID --value begutachtungs-monitor)/io'` — the alarm is `workingset_refault_file` climbing by millions a day (with `read_bytes` far above what the app reads) or a growing `full` total in `memory.pressure`; `anon` near the ceiling is the other one. `memory.events` `max` alone counts page-cache reclaim and is no alarm |
| Re-run setup | `scp deploy/bootstrap.sh root@gesetzgebungsmonitor.at: && ssh root@gesetzgebungsmonitor.at 'DOMAIN=gesetzgebungsmonitor.at FORMER_DOMAINS=begutachtungs-monitor.at bash bootstrap.sh'` |

## Renewal calendar

- **netcup 12-month term** ends August 2027; decide renew vs. move ahead of
  time. A provider move costs ~30 minutes (stateless app, provider-agnostic
  scripts) plus a DNS update.
- **Domains and mail package** renew annually at INWX (the former domain in
  August, the present one in December). Both must outlive any rename or
  provider move: links, feeds and calendar subscriptions (`webcal://…`)
  resolve through them.
- **Node 22 end of life: 30 April 2027.** After that NodeSource's `node_22.x`
  repo gets no more security fixes, and unattended-upgrades only ever
  patches within it. Move to the next LTS (Node 24) before then: change
  `setup_22.x` and the version check in [bootstrap.sh](bootstrap.sh), run the
  app locally on the new major, then on the box `curl -fsSL
  https://deb.nodesource.com/setup_24.x | bash - && apt-get install -y nodejs`
  and restart the service.
