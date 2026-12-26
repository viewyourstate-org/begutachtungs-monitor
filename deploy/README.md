# Deployment

Target: one small EU-owned VPS (**netcup VPS pico G11s**, Nuremberg,
DE). The whole production setup is: Node
runs the Nitro bundle as a systemd service, Caddy terminates TLS in front of
it. No database — what the app keeps are files in
`/var/lib/begutachtungs-monitor` (systemd `StateDirectory=`), listed with
what losing each costs in `infrastructure.md`, "What runs on it".

The build runs **locally**; the self-contained `.output/` bundle (pure JS,
platform-independent) is rsynced to the server. The server needs no git, pnpm,
or build toolchain — only the Node runtime.

**The live setup** — domain, DNS records, server, IPs, TLS, costs, renewal
dates — is inventoried in [infrastructure.md](infrastructure.md). This file
is the how-to-rebuild runbook.

## One-time setup

1. **Register the domain** at any registrar.

2. **Order the server**: netcup **VPS pico G11s 12M NUE**
   (<https://www.netcup.com/de/server/vps/vps-pico-g11s-12m-nue>) —
   1 vCPU, 1 GB RAM, 30 GB SSD, IPv4 + IPv6 included, Nuremberg.
   €1.85/month (incl. 20% AT VAT; the product page shows €1.84 with 19%
   DE VAT), 12-month term, no setup fee. Sold in limited batches;
   if out of stock, the no-commitment fallback is a Hetzner CX23
   (hourly, ~€7.19/month) — the scripts run on any Ubuntu VPS.
   After provisioning, in the netcup SCP (<https://servercontrolpanel.de>):
   install the **Ubuntu 26.04** image (24.04 works too), inject your SSH key
   via the image form's **Custom Script** field — it has no dedicated key
   field (fallback: `ssh-copy-id -i ~/.ssh/<key> root@<SERVER_IP>` using the
   mailed root password) — and note the server's IPv4 + IPv6.

3. **Point DNS at the server** (at the registrar):
   `A` record → the server's IPv4, `AAAA` record → its IPv6.
   Do this *before* bootstrapping — Caddy requests the TLS certificate
   immediately, which only works once the name resolves to the server.

4. **Bootstrap the server** (installs Node 22 + Caddy, creates the `app`
   service user, firewall, key-only SSH, systemd unit, Caddyfile):

   ```sh
   scp deploy/bootstrap.sh root@<SERVER_IP>:
   ssh root@<SERVER_IP> 'DOMAIN=gesetzgebungsmonitor.at FORMER_DOMAINS=begutachtungs-monitor.at bash bootstrap.sh'
   ```

5. **First deploy** — same command as every later deploy:

   ```sh
   SERVER=root@<SERVER_IP> ./deploy/deploy.sh
   ```

   Then open `https://<domain>` and click through the pages.

## Every later deploy

```sh
SERVER=root@<SERVER_IP> ./deploy/deploy.sh
```

That is: refuse a dirty working tree, local `pnpm build`, rsync `.output/` to
`/srv/begutachtungs-monitor` (owned by root, read-only for `app`), install the
units and scripts from `deploy/systemd/` and `deploy/bin/`, restart the
service, smoke-check that it answers on localhost, wait for the prewarm.

The commit that runs is in `/srv/begutachtungs-monitor/REVISION`. To ship
uncommitted changes on purpose, pass `--allow-dirty` — the revision then ends
in `-dirty`.

Before a deploy that changes how documents are read, compare the heap of the
new revision with the live one, on the same machine and a copy of the harness
cache: `pnpm harness:memory <worktree with a build> <outdir> <cache copy>`, then
`python3 scripts/harness/memory/gc.py <outdir>/server.log <outdir>/rss.txt`.
The figures of one run alone say little. Before a deploy that changes a cache
or how a list is read, run `pnpm harness:memory:visitors <worktree with a build>
<outdir> <cache copy>` as well, about a minute: twenty readers at expired
caches, which is what once filled the heap.

**When the site moves to another domain,** the order matters: from the
moment the new build runs, every page of the former host answers a permanent
redirect to `siteUrl`, and `deploy.sh` looks only at localhost. So first the
new domain's DNS, then `bootstrap.sh` with `DOMAIN` and `FORMER_DOMAINS` (the
running build then answers under both names), then a look that the new domain
answers over HTTPS, and only then the deploy with the new `siteUrl`,
`formerHosts` and `siteMove` (`nuxt.config.ts`), its day the day of the
deploy.

## Re-running the bootstrap on the live box

`deploy.sh` ships `.output/` and the units and scripts under
`deploy/systemd/` and `deploy/bin/`. What `bootstrap.sh` writes (the main
unit, the Caddyfile, sshd, ufw, unattended-upgrades) changes only when it is
run again. It is idempotent. From the repo root:

```sh
S=root@gesetzgebungsmonitor.at
ssh $S 'cp -a /etc/systemd/system/begutachtungs-monitor.service /root/unit.bak
  cp -a /etc/caddy/Caddyfile /root/Caddyfile.bak'
scp deploy/bootstrap.sh $S:
ssh $S 'DOMAIN=gesetzgebungsmonitor.at FORMER_DOMAINS=begutachtungs-monitor.at bash bootstrap.sh'
ssh $S 'diff /root/Caddyfile.bak /etc/caddy/Caddyfile
  diff /root/unit.bak /etc/systemd/system/begutachtungs-monitor.service'
```

- **Keep a second SSH session open** until a login in a new terminal has
  worked: reloading sshd does not end existing sessions. The script checks
  sshd and the Caddyfile before it reloads either, and stops if one is wrong.
- The diffs show only the changes you meant. Anything else was a hand edit on
  the box that the bootstrap has just overwritten; the backups have it.
- **It does not restart the app.** Do that, then start the prewarm: it makes
  the app resolve and fetch from Parliament and RIS inside its sandbox, which
  is the real test of a changed unit.

  ```sh
  ssh $S 'systemctl restart begutachtungs-monitor && sleep 3
    curl -fsS -o /dev/null -w "HTTP %{http_code}\n" http://127.0.0.1:3000/
    systemctl start begutachtungs-monitor-prewarm.service && echo "prewarm ok"'
  ```

  If it fails: put the backup of the unit back, `systemctl daemon-reload`,
  restart, and read `journalctl -u begutachtungs-monitor`. First suspects in
  the sandbox: `RestrictAddressFamilies=` (add `AF_NETLINK`), then
  `SystemCallFilter=`.
- After a Caddy change, look at the headers:
  `curl -sI https://gesetzgebungsmonitor.at/`. `content-security-policy` must
  be the app's full policy (`default-src 'self'; script-src …`), not the
  framing-only fallback: that one means Caddy runs the old Caddyfile or the
  app is down.

## Notes

- The service binds to `127.0.0.1:3000`; only Caddy is reachable from outside
  (ufw allows 22, 80 and 443 only — 443 also over UDP, for HTTP/3).
- Logs: `ssh root@<SERVER_IP> journalctl -u begutachtungs-monitor -f`
- On the 1 GB pico the local-build + rsync flow is not just the default but
  required — `pnpm build` needs more RAM than the server has. `bootstrap.sh`
  adds a 1 GB swapfile as headroom for the running app.
- **The uptime job goes quiet on its own:** GitHub disables a scheduled
  workflow after 60 days without a commit in the repo and mails about it —
  re-enable `uptime.yml` in the Actions tab ([infrastructure.md](infrastructure.md),
  "Uptime: current state").
- **The Länder archive is cleaned by hand, after a look.** The daily job
  (`deploy/bin/laender-archive.mjs`) keeps only what a Land takes offline
  again (`KEPT_LAENDER` says which Länder, and which with documents); of the
  documents it stores no covering letter, no Stellungnahme, no file a Land gives
  no name and nothing a host's `robots.txt` excludes. `/datenschutz`
  („Hosting") says so. What the store already holds against one of these
  rules (taken before the rule existed, or before it was widened) the daily
  run leaves alone; its summary line in the journal says how many such files
  there are. After a deploy that adds or widens a rule, list what would go,
  read it, then remove exactly what was listed:

  ```sh
  ssh root@<SERVER_IP> 'runuser -u app -- node /usr/local/lib/begutachtungs-monitor/laender-archive.mjs --prune'
  ssh root@<SERVER_IP> 'runuser -u app -- node /usr/local/lib/begutachtungs-monitor/laender-archive.mjs --prune --apply <id>'
  ```

  The first command changes nothing in the store: it names each file that
  would go, ends with a table by Land and reason, writes that list as a
  plan and prints the plan's id. The second removes exactly the plan with
  that id and asks no host. It refuses an id that is not the plan's and a
  plan older than a day, and every new dry run replaces the plan, so what
  is removed is what was read. Until the second command has run, the
  sentence on `/datenschutz` is not true of the store. Only the first
  command asks the Länder anything: each host's `robots.txt`, once
  (`docs/decisions/foundations.md`, „The archive job obeys `robots.txt`").
  Neither command runs while the daily job is at work (it starts between
  05:40 and 05:50 UTC and usually takes minutes), and the second stops if
  the job starts in the middle: the two share the index, and the job leaves
  a marker while it runs. Nothing is lost either way: once `systemctl
  is-active begutachtungs-monitor-laender-archive.service` says `inactive`,
  apply the same id again, which also finishes what a stopped removal left.
  The id holds for a day from its dry run; after that, run the first
  command again.

  After a deploy that takes a Land out of `KEPT_LAENDER`, its rows leave the
  daily lists stored so far in the same two steps, by commands of their own.
  Neither asks a host, and the daily job need not be waited for. Until the
  second has run, the sentence on `/datenschutz` is not true of the lists:

  ```sh
  ssh root@<SERVER_IP> 'runuser -u app -- node /usr/local/lib/begutachtungs-monitor/laender-archive.mjs --prune-lists'
  ssh root@<SERVER_IP> 'runuser -u app -- node /usr/local/lib/begutachtungs-monitor/laender-archive.mjs --prune-lists --apply <id>'
  ```
- **RIS prewarm:** the units in `deploy/systemd/` are installed into
  `/etc/systemd/system/` and enabled on every deploy. The timer curls
  `/api/ris-map/aktuell` nightly at 04:30, and `deploy.sh` **waits for** the
  same oneshot after every restart, so the ~46-request RIS corpus fetch never
  lands on a visitor. That wait is why a deploy takes about a minute longer
  than the restart: the restart empties the in-memory caches, and „✔ deployed"
  is meant to say that the next visitor finds a warm server.
  Check: `systemctl list-timers begutachtungs-monitor-prewarm.timer`.
  Behind it, and without the deploy waiting: the pages of
  the open drafts are rendered once (`prewarm-pages` unit, ~20–30 pages), so
  their first reader of the day gets ~0,15 s instead of ~1 s; then Steiermark's running drafts' comparisons, about half a minute
  each. Check:
  `journalctl -u begutachtungs-monitor-prewarm-pages -n 5 --no-pager`.
