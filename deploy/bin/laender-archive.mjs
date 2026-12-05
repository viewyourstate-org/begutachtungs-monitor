#!/usr/bin/env node
// The Länder archive (started 02.11.2026): what the monitor reads from the
// nine Länder, kept on the server, because several of them take their
// drafts offline — Wien after the Beschluss, Niederösterreich with the Frist,
// Tirol's list after weeks. Vorarlberg's page of running Begutachtungen drops
// a draft with the Frist; the Land keeps a page per Gesetzesvorhaben with its
// documents, under „kürzlich abgeschlossen", and does not say for how long
// (docs/research/datenlage-pruefung.md). Where a Land deletes, "was wurde
// daraus" cannot be answered later from its site at all; every month without
// a copy is history that is gone. The free slice of the persistence package.
// Since 05.12.2026 the job keeps Vorarlberg's and Kärnten's lists but fetches
// none of their documents: both hosts' robots.txt exclude them (below).
//
// Two layers, in one directory `laender/` under the StateDirectory:
//
//   lists/YYYY-MM-DD.json.gz  the app's own `/api/laender?status=all`, once a
//                             day, whole — every draft of the running period
//                             AND which Land could not be read that day. The
//                             archive never hides a gap: a Land marked
//                             `unavailable` is a day without its rows, said so
//                             in the file, not a day on which it had none.
//   docs/<sha256>.<ext>       every document those lists name, fetched ONCE
//                             per URL, stored by content (two URLs with the
//                             same PDF are one file).
//   docs/index.jsonl          one line per fetch: url → sha256, or the
//                             404/410 that says the Land had already removed
//                             it. Append-only; the last line per URL wins.
//
// Read from the app, not from the Länder: the nine readers, their gates and
// the WAF pacing live there (server/utils/laender/), and the prewarm at 04:30
// has just warmed exactly this answer — the list costs no upstream request.
// The documents do: 803 on the first run (02.11.2026), a handful a day after.
// They are fetched one after another, a second apart, and a host that answers
// 403 or 429 is left alone for the rest of the run (Länder firewalls block
// bursts, and asking on into a block prolongs it — `SitePacer` in
// server/utils/laender/session.ts); what was not fetched is fetched tomorrow.
//
// Known gaps, the first two by choice:
//   - Documents without an address of their own — the monitor's `#dok=` links
//     (`documentLink` in server/utils/laender/session.ts; Steiermark's PALLAST,
//     Tirol's Landtag) — are the answer to a form postback, not to a GET: the
//     GET returns the viewer page. Fetching them anyway got PALLAST's firewall
//     to answer 403 after twenty requests on 02.11.2026, and that firewall
//     blocks by address — the app's own Steiermark reader with it. PALLAST
//     keeps every period back to 2015 online, so nothing is lost by waiting
//     for a Land that deletes. Each day's list still names them.
//   - Kärnten's undated archive drafts (`undated` in the answer) are counted
//     there but have no rows, so their documents are not archived.
//   - Rows the list carries without documents: Niederösterreich's
//     (`parseNoeList`), Tirol's Gesetze (`parseTirolList`) and Oberösterreich's
//     Gesetze (`parseOoeGesetze`) name theirs only on the draft's own page,
//     which this job does not read. Their lists are kept, their documents not.
//   - Documents a host's robots.txt excludes (next section): today every one
//     on `www.ktn.gv.at` and Vorarlberg's under `/documents/`.
//
// THE JOB OBEYS ROBOTS.TXT (maintainer, 05.12.2026). The app's readers keep
// reading a host whose robots.txt excludes them while the Land is asked
// (docs/decisions/foundations.md, „A `robots.txt` that excludes everything
// is a question to the publisher…"); this job is a robot beyond argument —
// scheduled, in bulk, storing copies. So before a host's first document of
// the run it reads `https://<host>/robots.txt` once (RFC 9309; we are
// `PRODUCT_TOKEN`, else `*`) and fetches nothing the file excludes. Such a
// document gets no index line: it is looked at again every day and fetched
// once the Land lifts the rule. A 403 or 429 for the file leaves the host
// alone for the run, as for a document; another 4xx means no file; a 5xx,
// a timeout or a network error means the file states nothing, and nothing
// is excluded (foundations.md, „A file that does not answer states no
// reservation" — not RFC 9309 § 2.3.1.4). Known on 05.12.2026:
// `www.ktn.gv.at` excludes everything for `*` and allows only named search
// engines and link previews; `vorarlberg.at` excludes `/documents/`, where
// its drafts' documents lie. What was fetched from such paths between
// 02.11. and 05.12.2026 stays in the store until the maintainer decides
// otherwise; the prune below does not touch it.
//
// LETTERS AND STELLUNGNAHMEN ARE NOT STORED (05.12.2026). Covering letters
// and statement texts are linked, never fetched, and the rule binds every
// script that reads documents in bulk (docs/decisions/legal.md, „Statement
// texts and covering letters…" and „A Land's own letter…"): a letter names
// officials and their direct lines, a Stellungnahme stays its author's work.
// Some Länder list them among a draft's documents all the same — Kärnten's
// cover letters of Verordnungsentwürfe, the Landtag president's letter of
// Kärnten's Ausschuss-Begutachtung, Tirol's „Begutachtungsschreiben extern",
// Steiermark's „Versendeschreiben" — and Salzburg files two of them as the
// draft itself. A reply or forwarded mail („AW: …", „WG: …") is a letter
// too. NOR IS A FILE WITHOUT A NAME (maintainer, 05.12.2026): an empty title
// or the readers' placeholder „Dokument" says nothing of what the file is,
// so nobody can tell it from a letter or a Stellungnahme — and this job keeps
// what it takes. The app may open such a file to tell whether it is the
// draft and keeps nothing of it if not (docs/decisions/legal.md, „A file a
// Land lists without saying what it is…"); the archive does not take it.
// `withheldReason` names each case; such a document is skipped before
// anything else is decided, whatever the index says, and counted in the
// summary line. What it cannot see: a letter or Stellungnahme a Land files
// under a title no rule names, as the draft or an annex, other than the two
// in `MISFILED`. Those are stored until a rule names them.
//
// What was stored before the rule (02.11.–05.12.2026) is removed by hand:
//
//   node laender-archive.mjs --prune-letters           lists what would go
//   node laender-archive.mjs --prune-letters --apply   removes it
//
// Run as the app user, on the server. It reads docs/index.jsonl, deletes a
// stored file only where no URL that stays maps to the same content, and
// appends a `removed` line per URL so the index says what happened. It
// fetches nothing and leaves lists/ alone. Run it again after a rule here
// is widened.
//
// IT STAYS ON THE SERVER, like the list-81 series: these are copies of the
// Länder's publications, kept as evidence; serving them again is a separate
// decision (licence). Pull it to look at it:
//
//   rsync -az root@<SERVER_IP>:/var/lib/begutachtungs-monitor/laender/ .cache/laender/
//
// Sizes at the start: the list is 355 KB a day, ~40 KB gzipped; the documents
// are the weight — budgeted at 1–2 GB a year, on a disk with 24 GB free.
import { createHash } from 'node:crypto'
import { createWriteStream, existsSync, realpathSync } from 'node:fs'
import { appendFile, mkdir, readdir, readFile, rename, rm, statfs, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const STATE = process.env.STATE_DIRECTORY?.split(':')[0] || '/var/lib/begutachtungs-monitor'
const DIR = join(STATE, 'laender')
const APP = process.env.APP_URL || 'http://127.0.0.1:3000'
const USER_AGENT = 'begutachtungs-monitor/0.1 (+https://begutachtungs-monitor.at; deploy/laender-archive)'
/** The name a robots.txt addresses us by: the User-Agent's product token (RFC 9309 § 2.2.1). */
export const PRODUCT_TOKEN = /** @type {string} */ (USER_AGENT.split('/')[0])
const PAUSE_MS = 1000
// A robots.txt is asked once per host and run, like a document but smaller:
// RFC 9309 § 2.5 has a crawler parse at least 500 KiB of it.
const ROBOTS_TIMEOUT_MS = 30_000
const ROBOTS_MAX_BYTES = 512 * 1024
// A reader that suddenly yields new URLs for everything (a session token in a
// link, a relaunch) would otherwise download the whole period every day.
// 1.000 covers the first run with room; above it, the run stops and says so.
const MAX_FETCHES = 1000
// Streamed, so not a memory bound but a sanity one: Salzburg's largest drafts
// are 64 and 78 MB (34471, 34472 — measured 02.11.2026); four times that is
// not a document.
const MAX_BYTES = 200 * 1024 * 1024
// The disk is the app's and the journal's too. A run stores at most this
// much, and none starts a fetch with less than MIN_FREE_BYTES left on it.
const MAX_RUN_BYTES = 3 * 1024 * 1024 * 1024
const MIN_FREE_BYTES = 2 * 1024 * 1024 * 1024
// The URLs are the app's, already held to its allowlist; a redirect is
// followed by hand, over https and only to a host today's list names.
const MAX_HOPS = 5
// Gone for good: never asked again. Everything else is asked again tomorrow.
const GONE = new Set([404, 410])

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * @typedef {{ title?: string, url: string }} ArchiveDocument
 * @typedef {{ land: string, id: string, url?: string, runBy?: string }} ArchiveDraft
 * @typedef {'letter' | 'stellungnahme' | 'unnamed'} WithheldReason
 */

/*
 * The letters a Land lists among a draft's documents, by the words it titles
 * them with — each a word of its own, so a law's „Ausschreibung",
 * „Vorschreibung" or „Rundschreiben" is none:
 *   Anschreiben            Kärnten, Verordnungsentwürfe (tile 1615), as
 *                          `VO_LETTER_RE` in server/utils/laender/kaernten.ts
 *   Begleitschreiben       Kärnten, the same pattern; Tirol's Landtag
 *                          record lists one (not among the documents today)
 *   Versendeschreiben      Steiermark (`parseStmkDraftPage`); by postback
 *                          only, so not fetched today either
 *   Begutachtungsschreiben Tirol, Verordnungsentwürfe in the
 *                          Informationsregister: „Begutachtungsschreiben
 *                          extern" (`tirolVoOf`)
 */
const LETTER_WORD_RE = /(?<!\p{L})(?:An|Begleit|Versende|Begutachtungs)schreiben(?!\p{L})/iu

/*
 * Kärnten's Verordnungsentwürfe: the department's cover letter, as the
 * reader finds it (`VO_LETTER_RE`, kaernten.ts — keep the two in step). Read
 * there for its date and span only (`ktnVoLetter`). On the fixtures of
 * 23.10.2026 „Anschreiben" (1615), „Begutachtung - Akt" (1369) and
 * „Begutachtungsverfahren Europaschutzgebiet Turnersee" (1631). Only for
 * these drafts (`ktn-v…`): elsewhere „Begutachtungsverfahren …" may be a
 * draft's own name.
 */
const KTN_VO_LETTER_RE = /Anschreiben|Begleitschreiben|^Begutachtungsverfahren\b|^Begutachtung - Akt$/i

/*
 * Kärnten's Ausschuss-Begutachtung (`runBy: 'landtag'`): its one document,
 * „Selbständiger Antrag samt Gesetz und Erläuterungen", is the Landtag
 * president's letter with the Antrag behind it (kaernten.ts, `LANDTAG_MARK_RE`),
 * and the reader reads it as the letter at the draft's own address
 * (`ktnLandtagLetterOf(entry.draft.url)` in sources.ts). The letter and the
 * Antrag are one file, so the Antrag's text is not stored either; Kärnten
 * keeps its archive pages online since 2021. The title is the fallback for
 * the index, which carries neither `runBy` nor the draft's address.
 */
const KTN_LANDTAG_LETTER_RE = /^Selbständiger Antrag\b/i

/*
 * A reply or a forwarded mail, by the mark its title opens with: Tirol's
 * Informationsregister lists „AW: LW-LR-13/6/12-2026 - Verordnung … ;
 * Begutachtungsverfahren" beside a draft (read 23.11.2026). The same marks
 * as `MAIL_MARK_RE` in server/utils/laender/texts/read.ts — keep the two in
 * step. Only with the colon: „AWG-Novelle" is a law.
 */
const MAIL_MARK_RE = /^(?:AW|WG|RE|FW|Fwd|Antwort)\s?:/i

/*
 * A file without a name: no title, or the placeholder the readers write
 * where the Land gives none (`title || 'Dokument'` in tirol.ts,
 * `label || 'Dokument'` in kaernten.ts and oberoesterreich.ts). Exactly that
 * word: „Dokument 3" and „Dokumentation …" are names.
 */
const UNNAMED_RE = /^(?:Dokument)?$/i

/*
 * A Stellungnahme among the documents. The readers keep them apart by
 * position or by a title that opens with the word (`tirolVoOf` until
 * 05.12.2026: `^Stellungnahme\b`, which a title „Stellungnahmen …" or „AK
 * Tirol – Stellungnahme" passes; Steiermark's and Burgenland's labels); this
 * catches the word anywhere, as a word of its own — „Stellungnahmefrist" is
 * none.
 */
const STATEMENT_WORD_RE = /(?<!\p{L})Stellungnahmen?(?!\p{L})/iu

/**
 * What a Land lists as a draft's document and evidently is none, which no
 * title can show: recorded where the monitor reads it by content
 * (`notADraft`, server/utils/laender/texts/read.ts, and
 * tests/laenderDraftPdf.test.ts). The address is Salzburg's for its document
 * number (`documentNumber`, salzburg.ts): a draft's id is the number of
 * the document filed as its „Entwurf" (`salzburgDrafts`).
 * @type {readonly { url: string, land: string, draft: string, reason: WithheldReason, what: string, since: string }[]}
 */
export const MISFILED = [
  {
    url: 'https://service.salzburg.gv.at/pub/get/23088',
    land: 'sbg',
    draft: 'sbg-23088',
    reason: 'stellungnahme',
    what: 'filed as the „Entwurf" of 23088: the Stellungnahme of the Gemeindeverband',
    since: '05.12.2026',
  },
  {
    url: 'https://service.salzburg.gv.at/pub/get/7365',
    land: 'sbg',
    draft: 'sbg-7365',
    reason: 'letter',
    what: 'filed as the „Entwurf" of 7365: the Land\'s own covering letter',
    since: '05.12.2026',
  },
]

/**
 * Why a document of the list is not stored, or null where it is. From what
 * both the list and the index carry — the Land, the draft's id, the title,
 * the address — and, from the list only, `runBy` and the draft's address.
 * @param {ArchiveDocument} doc
 * @param {ArchiveDraft} draft
 * @returns {WithheldReason | null}
 */
export function withheldReason(doc, draft) {
  const title = (doc.title ?? '').replace(/\s+/g, ' ').trim()
  const misfiled = MISFILED.find((m) => m.url === doc.url)
  if (misfiled) return misfiled.reason
  if (LETTER_WORD_RE.test(title)) return 'letter'
  if (draft.land === 'ktn' && draft.id?.startsWith('ktn-v') && KTN_VO_LETTER_RE.test(title)) return 'letter'
  if (draft.land === 'ktn' && draft.runBy === 'landtag' && draft.url === doc.url) return 'letter'
  if (draft.land === 'ktn' && KTN_LANDTAG_LETTER_RE.test(title)) return 'letter'
  if (MAIL_MARK_RE.test(title)) return 'letter'
  if (STATEMENT_WORD_RE.test(title)) return 'stellungnahme'
  if (UNNAMED_RE.test(title)) return 'unnamed'
  return null
}

async function writeAtomic(path, data) {
  const tmp = `${path}.tmp`
  await writeFile(tmp, data)
  await rename(tmp, path)
}

async function readList(app, fetchImpl) {
  const res = await fetchImpl(`${app}/api/laender?status=all`, { signal: AbortSignal.timeout(300_000) })
  if (!res.ok) throw new Error(`/api/laender answered ${res.status}`)
  const text = await res.text()
  const body = JSON.parse(text)
  // The shape we read, checked before anything is written: a list without
  // its sources would be a day that cannot say which Land was missing.
  if (!Array.isArray(body.items) || !Array.isArray(body.sources) || body.sources.length === 0) {
    throw new Error('/api/laender: no items or sources in the answer')
  }
  return { text, body }
}

/**
 * The index, the last line per URL.
 * @param {string} path
 * @returns {Promise<Map<string, any>>}
 */
export async function readIndex(path) {
  const known = new Map()
  let text
  try {
    text = await readFile(path, 'utf8')
  } catch {
    return known
  }
  for (const line of text.split('\n')) {
    if (!line) continue
    try {
      const entry = JSON.parse(line)
      known.set(entry.url, entry)
    } catch {
      // A line cut by a crash mid-append; the URL is fetched again.
    }
  }
  return known
}

/**
 * The documents of today's list still to fetch, and the counts the summary
 * line gives. A letter, a Stellungnahme or an unnamed file (`withheldReason`) is skipped before
 * the index is asked: a URL the prune took out of the index has no `sha256`
 * there any more and would otherwise be wanted again.
 * @param {readonly any[]} items
 * @param {Map<string, any>} known
 */
export function selectWanted(items, known) {
  const wanted = []
  const seen = new Set()
  const hosts = new Set()
  let postbackOnly = 0, malformed = 0, withheld = 0
  for (const item of items) {
    for (const doc of item.documents ?? []) {
      if (seen.has(doc.url)) continue
      seen.add(doc.url)
      if (withheldReason(doc, item)) { withheld++; continue }
      const entry = known.get(doc.url)
      if (entry && (entry.sha256 || GONE.has(entry.status))) continue
      let at
      try {
        at = new URL(doc.url)
      } catch {
        malformed++
        continue
      }
      if (at.protocol !== 'https:') { malformed++; continue }
      if (at.hash.startsWith('#dok=')) { postbackOnly++; continue }
      hosts.add(at.host)
      wanted.push({ url: doc.url, host: at.host, land: item.land, draft: item.id, title: doc.title })
    }
  }
  return { wanted, seen, hosts, postbackOnly, malformed, withheld }
}

/*
 * robots.txt (RFC 9309), see the head.
 *
 * Percent-encoding (§ 2.2.2), as far as it is simple: a path and a pattern
 * are compared after the same normalisation — a character outside ASCII is
 * written as its UTF-8 octets, percent-encoded; an encoded unreserved
 * character (A–Z a–z 0–9 - . _ ~) is decoded, so Kärnten's „%2epdf" is
 * „.pdf"; every other escape keeps its encoding with upper-case hex digits.
 * Not done: a reserved character written plainly on one side and encoded on
 * the other stays two characters („/" is not „%2F", as the RFC wants); and a
 * pattern's „%2A" or „%24", the RFC's way of writing a literal „*" or „$",
 * is compared as those three characters, not as the literal sign.
 */
const UNRESERVED_RE = /^[A-Za-z0-9\-._~]$/

/** @param {string} s */
function normalisePath(s) {
  const encoded = s.replace(/[\u0080-\uFFFF]+/g, (m) => encodeURIComponent(m))
  return encoded.replace(/%([0-9A-Fa-f]{2})/g, (m, hex) => {
    const c = String.fromCharCode(parseInt(hex, 16))
    return UNRESERVED_RE.test(c) ? c : `%${hex.toUpperCase()}`
  })
}

/**
 * The rules a robots.txt sets for `productToken`: those of every group
 * naming it (case-insensitively), else those of every `*` group, else none.
 * Consecutive `User-agent` lines share a group; a rule before any group,
 * an empty `Allow:` or `Disallow:`, comments and every other line
 * (`Crawl-delay`, `Sitemap`, garbage) are ignored.
 * @param {string} text
 * @param {string} productToken
 * @returns {{ allow: boolean, pattern: string }[]}
 */
export function parseRobots(text, productToken) {
  const token = productToken.toLowerCase()
  /** @type {{ agents: string[], rules: { allow: boolean, pattern: string }[] }[]} */
  const groups = []
  let current = null
  let inAgents = false
  for (const raw of text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
    const line = raw.replace(/#.*$/, '').trim()
    const colon = line.indexOf(':')
    if (colon < 0) continue
    const key = line.slice(0, colon).trim().toLowerCase()
    const value = line.slice(colon + 1).trim()
    if (key === 'user-agent') {
      if (!inAgents) groups.push(current = { agents: [], rules: [] })
      // „Googlebot/2.1" names Googlebot: the product token is what is matched.
      current.agents.push(value.split('/')[0].trim().toLowerCase())
      inAgents = true
    } else if (key === 'allow' || key === 'disallow') {
      inAgents = false
      if (current && value) current.rules.push({ allow: key === 'allow', pattern: normalisePath(value) })
    }
  }
  const ours = groups.filter((g) => g.agents.includes(token))
  return (ours.length ? ours : groups.filter((g) => g.agents.includes('*'))).flatMap((g) => g.rules)
}

/** @param {string} pattern */
function patternRegExp(pattern) {
  const anchored = pattern.endsWith('$')
  const body = (anchored ? pattern.slice(0, -1) : pattern).split('*').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*')
  return new RegExp(`^${body}${anchored ? '$' : ''}`)
}

/**
 * Whether the rules let us fetch a path (with its query): the longest
 * matching pattern decides, `Allow` wins a tie, no match allows. Case-sensitive.
 * @param {readonly { allow: boolean, pattern: string }[]} rules
 * @param {string} pathWithQuery
 */
export function robotsAllows(rules, pathWithQuery) {
  const path = normalisePath(pathWithQuery)
  let best = null
  for (const rule of rules) {
    if (!patternRegExp(rule.pattern).test(path)) continue
    if (!best || rule.pattern.length > best.pattern.length || (rule.pattern.length === best.pattern.length && rule.allow)) best = rule
  }
  return best ? best.allow : true
}

/**
 * The wanted documents a host's rules let through, and per host how many
 * they excluded. A host without rules (no file, or a file that states
 * nothing) excludes nothing.
 * @param {readonly { url: string, host: string }[]} wanted
 * @param {Map<string, { allow: boolean, pattern: string }[]>} rulesByHost
 */
export function applyRobots(wanted, rulesByHost) {
  const allowed = []
  /** @type {Map<string, number>} */
  const excluded = new Map()
  for (const doc of wanted) {
    const rules = rulesByHost.get(doc.host)
    const at = new URL(doc.url)
    if (rules && !robotsAllows(rules, at.pathname + at.search)) excluded.set(doc.host, (excluded.get(doc.host) ?? 0) + 1)
    else allowed.push(doc)
  }
  return { allowed, excluded }
}

/**
 * One host's robots.txt, read as the head says: redirects followed by hand
 * within the host, at most 512 KiB. `fetchImpl` is the network, a test's
 * stand-in there.
 * @param {string} host
 * @param {typeof fetch} fetchImpl
 * @returns {Promise<{ status: number, text?: string, error?: string }>}
 */
export async function fetchRobots(host, fetchImpl = fetch) {
  const signal = AbortSignal.timeout(ROBOTS_TIMEOUT_MS)
  let url = `https://${host}/robots.txt`
  try {
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      const res = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT }, redirect: 'manual', signal })
      const location = res.headers.get('location')
      if (res.status >= 300 && res.status <= 399 && location) {
        await res.body?.cancel()
        const next = new URL(location, url)
        if (next.protocol !== 'https:' || next.host !== host) return { status: 0, error: `redirected off the host, to ${next.href}` }
        url = next.href
        continue
      }
      if (!res.ok || !res.body) {
        await res.body?.cancel()
        return { status: res.status }
      }
      const chunks = []
      let size = 0
      const reader = res.body.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
        size += value.length
        if (size >= ROBOTS_MAX_BYTES) {
          await reader.cancel()
          break
        }
      }
      return { status: res.status, text: Buffer.concat(chunks).subarray(0, ROBOTS_MAX_BYTES).toString('utf8') }
    }
    return { status: 0, error: `more than ${MAX_HOPS} redirects` }
  } catch (err) {
    return { status: 0, error: err.message }
  }
}

/**
 * The rules of every host, in the order given, one request each with the
 * run's pause before it, and the hosts that answered 403 or 429.
 *
 * Only a 200 sets rules. 403 or 429 leaves the host alone for the run, as
 * a document's would. Another 4xx: no file, nothing excluded (RFC 9309
 * § 2.3.1.3). A 5xx, a network error, a timeout or a redirect off the host:
 * the file states nothing, so nothing is excluded, and the log says so —
 * the maintainer's reading in docs/decisions/foundations.md („A file that
 * does not answer states no reservation"), not RFC 9309 § 2.3.1.4, which
 * would have the crawler assume a complete disallow.
 * @param {readonly string[]} hosts
 * @param {{ fetchImpl?: typeof fetch, pace?: () => Promise<void>, log?: (line: string) => void }} [options]
 */
export async function readRobotsOf(hosts, { fetchImpl = fetch, pace = async () => {}, log = console.log } = {}) {
  /** @type {Map<string, { allow: boolean, pattern: string }[]>} */
  const rulesByHost = new Map()
  const blocked = new Set()
  for (const host of hosts) {
    await pace()
    const { status, text, error } = await fetchRobots(host, fetchImpl)
    if (text !== undefined) rulesByHost.set(host, parseRobots(text, PRODUCT_TOKEN))
    else if (status === 403 || status === 429) {
      blocked.add(host)
      log(`robots.txt of ${host}: HTTP ${status}; the host is left alone for this run`)
    } else if (status >= 400 && status <= 499) continue
    else log(`robots.txt of ${host}: ${status ? `HTTP ${status}` : error}; it states nothing, so nothing is excluded`)
  }
  return { rulesByHost, blocked }
}

/**
 * Removes from the store what `withheldReason` now excludes (see the head).
 * A dry run unless `apply`. Never fetches, never touches lists/.
 * @param {string} dir the archive's directory, holding docs/
 * @param {{ apply?: boolean, log?: (line: string) => void, now?: () => string }} [options]
 */
export async function pruneLetters(dir, { apply = false, log = console.log, now = () => new Date().toISOString() } = {}) {
  const docsDir = join(dir, 'docs')
  const indexPath = join(docsDir, 'index.jsonl')
  const known = await readIndex(indexPath)
  const out = []
  const kept = new Set()
  for (const entry of known.values()) {
    if (!entry.sha256) continue
    const reason = withheldReason({ title: entry.title, url: entry.url }, { land: entry.land, id: entry.draft })
    if (reason) out.push({ entry, reason })
    else kept.add(entry.sha256)
  }
  // Stored by content: the file goes only where no URL that stays shares it.
  const files = new Map()
  for (const name of await readdir(docsDir).catch(() => [])) {
    const sha = /^([0-9a-f]{64})\./.exec(name)?.[1]
    if (sha) files.set(sha, [...(files.get(sha) ?? []), name])
  }
  const deleted = new Set()
  let shared = 0
  for (const { entry, reason } of out) {
    const names = files.get(entry.sha256) ?? []
    const isShared = kept.has(entry.sha256)
    if (isShared) shared++
    const what = isShared ? 'file kept: another URL stores the same content' : names.length ? names.join(', ') : 'no file'
    log(`${apply ? 'removed' : 'would remove'} ${reason} ${entry.land} ${entry.draft} „${entry.title}" ${entry.url} (${what})`)
    if (!apply) continue
    if (!isShared) {
      for (const name of names) {
        if (deleted.has(name)) continue
        await rm(join(docsDir, name), { force: true })
        deleted.add(name)
      }
    }
    await appendFile(indexPath, JSON.stringify({ url: entry.url, land: entry.land, draft: entry.draft, title: entry.title, removed: reason, removedAt: now() }) + '\n')
  }
  const toDelete = new Set(out.filter(({ entry }) => !kept.has(entry.sha256)).flatMap(({ entry }) => files.get(entry.sha256) ?? []))
  log(`prune: ${out.length} stored letters, Stellungnahmen or unnamed files, ${toDelete.size} files ${apply ? 'deleted' : 'to delete'}, ${shared} kept for another URL` +
    (apply ? '' : '; dry run, nothing changed (add --apply to remove)'))
  return { entries: out.length, files: toDelete.size, shared }
}

function extensionOf(url, contentType) {
  const fromPath = /\.([a-z0-9]{2,5})$/i.exec(new URL(url).pathname)?.[1]?.toLowerCase()
  if (fromPath) return fromPath
  if (contentType.includes('pdf')) return 'pdf'
  if (contentType.includes('wordprocessingml')) return 'docx'
  if (contentType.includes('msword')) return 'doc'
  return 'bin'
}

// Streamed to a file and hashed on the way: held whole in memory, the PDFs of
// the first run (up to 9.6 MB each) took the job to its MemoryMax and into
// swap (02.11.2026) — V8 sees no reason to free a buffer it may reuse.
async function fetchFollowing(url, hosts, fetchImpl) {
  const signal = AbortSignal.timeout(120_000)
  for (let hop = 0; hop <= MAX_HOPS; hop++) {
    const at = new URL(url)
    if (at.protocol !== 'https:' || !hosts.has(at.host)) return { error: `not fetched: ${url}` }
    const res = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT }, redirect: 'manual', signal })
    const location = res.headers.get('location')
    if (res.status < 300 || res.status > 399 || !location) return { res }
    await res.body?.cancel()
    url = new URL(location, url).href
  }
  return { error: `more than ${MAX_HOPS} redirects` }
}

async function fetchDocument(url, docsDir, hosts, fetchImpl) {
  const { res, error } = await fetchFollowing(url, hosts, fetchImpl)
  if (!res) return { status: 0, error }
  if (!res.ok) return { status: res.status }
  const contentType = res.headers.get('content-type') ?? ''
  // A WAF's block page or a relaunch's start page arrives as 200 text/html;
  // archived, it would stand for the document. Asked again tomorrow.
  if (contentType.includes('text/html')) {
    await res.body?.cancel()
    return { status: res.status, error: 'html instead of a document' }
  }
  const hash = createHash('sha256')
  let size = 0
  const measure = new Transform({
    transform(chunk, _enc, done) {
      size += chunk.length
      if (size > MAX_BYTES) return done(new Error(`more than ${MAX_BYTES} bytes`))
      hash.update(chunk)
      done(null, chunk)
    },
  })
  const tmp = join(docsDir, `.fetch-${process.pid}.tmp`)
  try {
    await pipeline(Readable.fromWeb(res.body), measure, createWriteStream(tmp))
  } catch (err) {
    await rm(tmp, { force: true })
    return { status: res.status, error: err.message }
  }
  if (size === 0) {
    await rm(tmp, { force: true })
    return { status: res.status, error: '0 bytes' }
  }
  const sha256 = hash.digest('hex')
  const file = join(docsDir, `${sha256}.${extensionOf(url, contentType)}`)
  // Two URLs with the same content are one file.
  if (existsSync(file)) await rm(tmp)
  else await rename(tmp, file)
  return { status: res.status, contentType, sha256, bytes: size }
}

/**
 * The daily run. The options are the network, the directory and the pause:
 * a test's stand-ins; on the server, the defaults.
 * @param {{ dir?: string, app?: string, fetchImpl?: typeof fetch, pauseMs?: number, log?: (line: string) => void }} [options]
 */
export async function main({ dir = DIR, app = APP, fetchImpl = fetch, pauseMs = PAUSE_MS, log = console.log } = {}) {
  const day = new Date().toISOString().slice(0, 10)
  const listsDir = join(dir, 'lists')
  const docsDir = join(dir, 'docs')
  await mkdir(listsDir, { recursive: true })
  await mkdir(docsDir, { recursive: true })

  const { text, body } = await readList(app, fetchImpl)
  const listFile = join(listsDir, `${day}.json.gz`)
  await writeAtomic(listFile, gzipSync(text))
  const unavailable = body.sources.filter((s) => s.state !== 'ok').map((s) => s.land)
  log(`list: ${body.items.length} drafts → ${listFile}` + (unavailable.length ? `; not readable today: ${unavailable.join(', ')}` : ''))

  const indexPath = join(docsDir, 'index.jsonl')
  const known = await readIndex(indexPath)
  const { wanted, seen, hosts, postbackOnly, malformed, withheld } = selectWanted(body.items, known)

  // One pause between any two requests to the Länder, robots.txt and documents alike.
  let requests = 0
  const pace = async () => {
    if (requests++ > 0) await sleep(pauseMs)
  }
  // Each host's robots.txt before its first document; what it excludes is
  // neither fetched nor written to the index, so tomorrow asks again.
  const { rulesByHost, blocked } = await readRobotsOf([...new Set(wanted.map((d) => d.host))], { fetchImpl, pace, log })
  const { allowed, excluded } = applyRobots(wanted, rulesByHost)
  for (const [host, n] of excluded) log(`robots.txt of ${host} excludes ${n} new documents; not fetched, asked again tomorrow`)
  const excludedCount = [...excluded.values()].reduce((a, b) => a + b, 0)

  const blockedHosts = new Set(blocked)
  let stored = 0, gone = 0, failed = 0, skipped = 0, fetches = 0, storedBytes = 0
  for (const { host, ...doc } of allowed) {
    if (blockedHosts.has(host)) { skipped++; continue }
    if (fetches >= MAX_FETCHES) {
      log(`stopped after ${MAX_FETCHES} fetches; ${allowed.length - fetches - skipped} documents wait for tomorrow — a reader yielding new URLs for everything?`)
      break
    }
    if (storedBytes >= MAX_RUN_BYTES) {
      log(`stopped after ${storedBytes} bytes stored; the rest waits for tomorrow`)
      break
    }
    const disk = await statfs(docsDir)
    if (disk.bavail * disk.bsize < MIN_FREE_BYTES) {
      log(`stopped: less than ${MIN_FREE_BYTES} bytes free on the disk`)
      break
    }
    await pace()
    fetches++
    let result
    try {
      result = await fetchDocument(doc.url, docsDir, hosts, fetchImpl)
    } catch (err) {
      failed++
      log(`failed ${doc.url}: ${err.message}`)
      continue
    }
    const fetchedAt = new Date().toISOString()
    if (result.sha256) {
      await appendFile(indexPath, JSON.stringify({ ...doc, sha256: result.sha256, bytes: result.bytes, contentType: result.contentType, fetchedAt }) + '\n')
      stored++
      storedBytes += result.bytes
    } else if (GONE.has(result.status)) {
      await appendFile(indexPath, JSON.stringify({ ...doc, status: result.status, fetchedAt }) + '\n')
      gone++
    } else {
      failed++
      log(`failed ${doc.url}: HTTP ${result.status}${result.error ? `, ${result.error}` : ''}`)
      if (result.status === 403 || result.status === 429) blockedHosts.add(host)
    }
  }
  log(`documents: ${seen.size} named, ${wanted.length} new, ${postbackOnly} by postback only (not fetched), ${malformed} not an https URL, ${withheld} letters, Stellungnahmen or unnamed files (not stored), ${excludedCount} excluded by robots.txt` +
    (excludedCount ? ` (${[...excluded].map(([h, n]) => `${h} ${n}`).join(', ')})` : '') +
    `; stored ${stored}, gone ${gone}, failed ${failed}, left for tomorrow ${skipped}` + (blockedHosts.size ? ` (blocked: ${[...blockedHosts].join(', ')})` : ''))
}

/** The command line: the daily run, or the prune (see the head). */
async function run(args) {
  const prune = args.includes('--prune-letters')
  const unknown = args.filter((a) => a !== '--prune-letters' && a !== '--apply')
  if (unknown.length || (args.includes('--apply') && !prune)) {
    throw new Error(`usage: laender-archive.mjs [--prune-letters [--apply]]; not understood: ${args.join(' ')}`)
  }
  if (prune) await pruneLetters(DIR, { apply: args.includes('--apply') })
  else await main()
}

// Run only as the entry point, so a test can import the functions above.
const entry = process.argv[1] ? realpathSync(process.argv[1]) : null
if (entry === fileURLToPath(import.meta.url)) {
  run(process.argv.slice(2)).catch((err) => {
    console.error(err.message)
    process.exit(1)
  })
}
