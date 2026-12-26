#!/usr/bin/env node
// The Länder archive (started 02.11.2026): our own copy of what a Land takes
// offline again, and of nothing else (maintainer, 26.12.2026;
// docs/decisions/foundations.md, „The server keeps a copy only of what its
// publisher takes offline again"). Where a Land drops a draft, "was wurde
// daraus" cannot be answered later from its lists at all; every day without a
// copy is history that is gone. Which Länder are kept, and what of each:
// `KEPT_LAENDER` below, the one place that says so.
//
// Two layers, in one directory `laender/` under the StateDirectory:
//
//   lists/YYYY-MM-DD.json.gz  the app's own `/api/laender?status=all`, once a
//                             day, cut to the kept Länder (`keptAnswer`):
//                             every draft of the running period AND whether
//                             each of them could be read that day. The
//                             archive never hides a gap: a Land marked
//                             `unavailable` is a day without its rows, said so
//                             in the file, not a day on which it had none. A
//                             Land that `sources` does not name is not kept,
//                             and the file says nothing about its drafts.
//   docs/<sha256>.<ext>       the documents those lists name, for the Länder
//                             whose documents are kept, fetched ONCE per URL,
//                             stored by content (two URLs with the same PDF
//                             are one file).
//   docs/index.jsonl          one line per fetch: url → sha256, or the
//                             404/410 that says the Land had already removed
//                             it. Append-only; the last line per URL wins.
//
// Read from the app, not from the Länder: the readers, their gates and
// the WAF pacing live there (server/utils/laender/), and the prewarm at 04:30
// has just warmed exactly this answer — the list costs no upstream request.
// The documents do, a handful a day.
// They are fetched one after another, a second apart, and a host that answers
// 403 or 429 is left alone for the rest of the run (Länder firewalls block
// bursts, and asking on into a block prolongs it — `SitePacer` in
// server/utils/laender/session.ts); what was not fetched is fetched tomorrow.
//
// Known gaps:
//   - Tirol's Gesetzesentwürfe: the app has not read the Land's list since
//     26.12.2026 (`shared/utils/closedSources.ts`), so from then on the lists
//     hold its Verordnungsentwürfe alone while `sources` says `ok`. A
//     Gesetzesentwurf missing from such a list was not read, never „there was
//     none". The older lists have their rows, without documents.
//   - A row of Tirol missing on a single day: the register's pages can shift
//     while the app reads them, and then one draft stands twice in the
//     answer and another not at all (25. and 26.12.2026). Only a row that
//     stays away was taken off.
//   - Documents a host's robots.txt excludes (next section).
//
// THE JOB OBEYS ROBOTS.TXT (maintainer, 05.12.2026). The app's readers keep
// reading a host whose robots.txt excludes them while the Land is asked
// (docs/decisions/foundations.md, „A `robots.txt` that excludes everything
// is a question to the publisher…"); this job is a robot beyond argument —
// scheduled, in bulk, storing copies. So before a host's first document of
// the run it reads `https://<host>/robots.txt` once (RFC 9309; we are
// `PRODUCT_TOKENS`, else `*`) and fetches nothing the file excludes, neither
// at a document's own address nor at the end of a redirect: every hop passes
// the same test (`addressRefusal`), which also refuses a host not in today's
// list and one blocked for the run. Such a document gets no index line: it
// is looked at again every day and fetched once the Land lifts the rule.
// The file's own redirects are followed to any host, over https, at most
// `MAX_HOPS`, and what they reach is the rules of the host asked
// (RFC 9309 § 2.3.1.2). A 403 or 429 for the file leaves the host
// alone for the run, as for a document; another 4xx means no file; a 5xx,
// a timeout, a network error or a redirect off https means the file states
// nothing, and nothing is excluded (foundations.md, „A file that does not
// answer states no reservation" — not RFC 9309 § 2.3.1.4). What was stored
// before a host excluded it does not stay either (maintainer, 05.12.2026):
// the prune below takes out what a host's file excludes on the day it runs.
//
// LETTERS AND STELLUNGNAHMEN ARE NOT STORED (05.12.2026). Covering letters
// and statement texts are linked, never fetched, and the rule binds every
// script that reads documents in bulk (docs/decisions/legal.md, „Statement
// texts and covering letters…" and „A Land's own letter…"): a letter names
// officials and their direct lines, a Stellungnahme stays its author's work.
// Tirol lists its letter among a draft's documents, as „Begutachtungsschreiben
// extern". A reply or forwarded mail („AW: …", „WG: …") is a letter too.
// NOR IS A FILE WITHOUT A NAME (maintainer, 05.12.2026): an empty title
// or the readers' placeholder „Dokument" says nothing of what the file is,
// so nobody can tell it from a letter or a Stellungnahme — and this job keeps
// what it takes. The app may open such a file to tell whether it is the
// draft and keeps nothing of it if not (docs/decisions/legal.md, „A file a
// Land lists without saying what it is…"); the archive does not take it.
// `withheldReason` names each case; such a document is skipped before
// anything else is decided, whatever the index says, and counted in the
// summary line as not fetched — with how many of them the store still holds
// from before the rule, until the prune has run. A URL several drafts list
// is judged over all its listings (`selectWanted`). What it cannot see: a
// letter or Stellungnahme a Land files under a title no rule names, as the
// draft or an annex. Those are stored until a rule names them.
//
// What the store holds against these rules is removed by hand (maintainer,
// 05.12.2026): the documents of a Land whose documents are not kept, the
// letters, Stellungnahmen and unnamed files, and what a host's robots.txt
// excludes on the day the prune runs. Two commands, and a plan between them:
//
//   node laender-archive.mjs --prune               lists what would go, writes it as the plan
//   node laender-archive.mjs --prune --apply <id>  removes exactly that plan
//
// Run as the app user, on the server. `--prune`, the dry run (`prunePlan`),
// reads docs/index.jsonl, then the robots.txt of each host whose stored
// documents our own rules keep, once and a second apart; a host whose file
// is not readable or states nothing loses nothing. It lists each URL that
// would go, ends with a table by Land and reason and the bytes, and writes
// what it listed to `prune-plan.json` in the archive's directory: an id taken
// from every field of every entry, the time, and per URL its Land, draft,
// title, sha256, bytes and reason. Its last line names the id. It changes
// neither the stored files nor the index; each dry run replaces the plan,
// and one with nothing to remove leaves none. An index or docs/ that cannot
// be read stops either command: only a missing one is empty. It refuses,
// asking no host, while a daily run is at work (below): both pace their
// requests, each on its own, and together would ask a host more often than
// once a second.
//
// `--apply <id>` (`pruneApply`) removes what the plan of that id lists and
// nothing else. It asks no host and judges no robots.txt again: the plan is
// the list the maintainer read, and a second reading of a host's file can
// differ from the first, and then documents go that nobody saw listed
// (docs/decisions/foundations.md, „The archive job obeys `robots.txt`").
// It refuses, and changes nothing, without an id, without a plan, for a plan
// of another id, for one without an id or whose entries no longer give it
// (edited or damaged), for one older than `PLAN_MAX_AGE_HOURS`, and while
// a daily run is at work (below). It holds
// each entry against the index as it is then (the daily run may have
// appended since): it skips, and names, a URL whose last line no longer
// holds the planned content and one our own rules no longer withhold. Per
// URL it removes, it first appends a `removed` line with what the index
// says of the URL at that moment (Land, draft, title), after making sure the
// index ends with a newline, and then deletes the stored file, only where no
// URL that stays maps to the same content; a run killed in between leaves an
// orphan file, never a stored URL without its file, and the same plan
// applied again finishes it: an entry the index already calls removed with
// the plan's reason, whose content no stored URL holds and whose file is
// still there, loses the file and is logged as finished. A URL removed for
// robots.txt is new to the daily run again, which leaves it alone until the
// Land lifts the rule. Then it removes the plan, so the same plan cannot be
// applied twice. Neither command fetches a document or touches lists/.
//
// The rows of a Land that is no longer kept leave the stored lists by a pair
// of their own, since a list is a file to rewrite and not one to delete:
//
//   node laender-archive.mjs --prune-lists               counts what would go, by Land, and names an id
//   node laender-archive.mjs --prune-lists --apply <id>  rewrites the lists, if they still give that id
//
// Both read lists/ and nothing else, and ask no host (`staleLists`). There is
// no plan file: the id is taken from the content of every list that would
// change, so the second command reads them again and refuses where anything
// differs. What a list holds afterwards is what the daily run writes today
// (`keptAnswer`).
//
// NEVER AUTOMATIC: no removal is part of the daily run or of a deploy, and
// nothing is removed that the maintainer has not read in a dry run. Among
// the unnamed files are drafts a Land has since taken offline, and a rule
// widened by mistake would delete what cannot be fetched again. Run it again,
// by hand, after a rule here is widened or a Land leaves `KEPT_LAENDER`. Nor
// does `--prune`, with or without `--apply`, run beside the daily run (since 05.12.2026 the script holds to that itself): the removal
// and the daily run read and append to the same index, and a removal that
// started on an older reading could delete a file that a URL the daily run
// has just stored, with the same content, still points to — the index would
// call that URL stored, and the daily run would never fetch it again; the
// dry run would pace a host's requests beside the daily run's. So each daily
// run writes a marker of its own, `daily-run.<pid>.json` beside the plan,
// before it does anything else, and removes it when it returns or throws;
// it never waits or refuses because of a clean-up, and a marker it cannot
// write costs one log line, not the run. The pid in the name decides; the
// start inside is for the messages only. A marker is live while a process
// of that pid exists, whatever its age. A run that is killed (SIGTERM from
// `systemctl stop` or the unit's timeout, SIGKILL, the memory limit) leaves
// its marker, which is stale as soon as its process is gone: the next daily
// run removes it at its start, and the prune names it and goes past it. A
// killed run's pid taken by another process makes a refusal that is wrong
// and harmless; the refusal says to remove the marker by hand. The dry run
// refuses while any marker is live; the removal refuses, changing nothing,
// and then looks again before each entry and between an entry's `removed`
// line and its delete: a run found there stops it, with what was done
// logged and the plan kept, so the same id finishes the rest once the run
// is over — within the plan's 24 hours. These are checks, not a lock: they
// rest on the removal not being held for seconds between a look and its
// next step, against the daily run's second at least from its marker to its
// first document. `--prune-lists` needs none of this: the daily run writes
// the list of its own day and reads no other.
//
// IT STAYS ON THE SERVER: these are copies of the Länder's publications, kept
// as evidence; serving them again is a separate decision (licence). Pull it to look at it:
//
//   rsync -az root@<SERVER_IP>:/var/lib/begutachtungs-monitor/laender/ .cache/laender/
//
// Size: 109 documents, 24 MB, after its first eight weeks (26.12.2026).
import { createHash } from 'node:crypto'
import { createWriteStream, existsSync, realpathSync } from 'node:fs'
import { appendFile, mkdir, readdir, readFile, rename, rm, statfs, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'

const STATE = process.env.STATE_DIRECTORY?.split(':')[0] || '/var/lib/begutachtungs-monitor'
const DIR = join(STATE, 'laender')
const APP = process.env.APP_URL || 'http://127.0.0.1:3000'
const USER_AGENT = 'gesetzgebungsmonitor/0.1 (vormals begutachtungs-monitor; +https://gesetzgebungsmonitor.at; deploy/laender-archive)'
/** The name a robots.txt addresses us by: the User-Agent's product token (RFC 9309 § 2.2.1). */
export const PRODUCT_TOKEN = /** @type {string} */ (USER_AGENT.split('/')[0])
/**
 * The names a group in a robots.txt may mean us by. The one from before the
 * move of December 2026 counts for good: a rule written against it still
 * says what its author wants of this job.
 */
export const PRODUCT_TOKENS = [PRODUCT_TOKEN, 'begutachtungs-monitor']
const PAUSE_MS = 1000
// A robots.txt is asked once per host and run, like a document but smaller:
// RFC 9309 § 2.5 has a crawler parse at least 500 KiB of it.
const ROBOTS_TIMEOUT_MS = 30_000
const ROBOTS_MAX_BYTES = 512 * 1024
// A reader that suddenly yields new URLs for everything (a session token in a
// link, a relaunch) would otherwise download the whole period every day.
// Above this many, the run stops and says so.
const MAX_FETCHES = 1000
// Streamed, so not a memory bound but a sanity one: the largest drafts any
// Land lists are 64 and 78 MB (Salzburg, measured 02.11.2026); three times
// that is not a document.
const MAX_BYTES = 200 * 1024 * 1024
// The disk is the app's and the journal's too. A run stores at most this
// much, and none starts a fetch with less than MIN_FREE_BYTES left on it.
const MAX_RUN_BYTES = 3 * 1024 * 1024 * 1024
const MIN_FREE_BYTES = 2 * 1024 * 1024 * 1024
// The URLs are the app's, already held to its allowlist; a document's
// redirect is followed by hand and held to the same test as its first
// address (`addressRefusal`). A robots.txt's redirect may leave the host
// (`fetchRobots`); RFC 9309 § 2.3.1.2 asks for at least five hops.
const MAX_HOPS = 5
// Gone for good: never asked again. Everything else is asked again tomorrow.
const GONE = new Set([404, 410])

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * The Länder this job keeps, and no other (maintainer, 26.12.2026): those
 * whose drafts leave the list the monitor reads. Seen in the daily lists of
 * 02.11. to 26.12.2026, on the days each Land could be read. In the same
 * lists no draft of Burgenland, Oberösterreich, Salzburg or Steiermark was
 * taken off by its Land (Kärnten's are not read): they keep closed drafts
 * online for years, and a second copy is a second thing to maintain and to
 * answer for, in data protection and in licences. One fact does go: Salzburg
 * shows a draft's Frist only while it runs, and the row loses it the day
 * after (22 of 22 that ended in that time).
 *
 * `documents: false` keeps a Land's rows alone, whatever its list names. A
 * Land is added, or its documents are, only when it drops them and nothing
 * of its own terms stands against a copy; `/datenschutz` („Hosting") names
 * the Länder and changes with this list.
 * @type {Record<string, { documents: boolean }>}
 */
export const KEPT_LAENDER = {
  // 13 of 19 drafts gone, 12 of them the day after the Frist. Rows alone: the
  // Land demands a written permission, was asked for it, and has not answered.
  noe: { documents: false },
  // 7 of 22 Verordnungsentwürfe gone from its register on data.gv.at and not
  // back, six of them some four weeks after they entered it; the others stay,
  // one since October 2025. Of 13 Gesetzesentwürfe on the Land's list 10 went.
  t: { documents: true },
  // 4 of 6 gone from the page of running Begutachtungen within two weeks of
  // the Frist. The Land keeps a page per Gesetzesvorhaben for the recently
  // closed ones and does not say for how long. Rows alone: its robots.txt
  // excludes the documents, and what it allowed the readers ends where it
  // replaces a version (docs/decisions/foundations.md, „Vorarlberg's documents…").
  vbg: { documents: false },
  // 2 of 8 gone. Wien says so itself: online „bis zum Beschluss des Landtages
  // bzw. maximal 1 Jahr".
  w: { documents: true },
}
/** @param {string} land */
const isKept = (land) => Object.hasOwn(KEPT_LAENDER, land)
/** @param {string} land */
const keepsDocuments = (land) => isKept(land) && KEPT_LAENDER[land].documents

/**
 * The app's answer cut to the kept Länder, everywhere it names one: the rows,
 * the sources and the counts of undated drafts. The rest stays as it came.
 * @param {any} body
 */
export function keptAnswer(body) {
  return {
    ...body,
    items: body.items.filter((item) => isKept(item.land)),
    sources: body.sources.filter((source) => isKept(source.land)),
    ...(body.undated ? { undated: Object.fromEntries(Object.entries(body.undated).filter(([land]) => isKept(land))) } : {}),
  }
}

/**
 * @typedef {{ title?: string, url: string }} ArchiveDocument
 * @typedef {'letter' | 'stellungnahme' | 'unnamed'} WithheldReason
 */

/*
 * The letters a Land lists among a draft's documents, by the words it titles
 * them with — each a word of its own, so a law's „Ausschreibung",
 * „Vorschreibung" or „Rundschreiben" is none. Tirol writes
 * „Begutachtungsschreiben extern" (`tirolVoOf`); the other words are those of
 * the server's rule (`COMPANION_RE` in server/utils/laender/texts/read.ts,
 * held in step by tests/laenderTitleRules.test.ts).
 */
const LETTER_WORD_RE = /(?<!\p{L})(?:An|Begleit|Versende|Begutachtungs)schreiben(?!\p{L})/iu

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
 * none — and as the Länder mistype it („Stellungahme", „Stellungname",
 * „Stellungnahme_…"; the server's rule, `laender/statements.ts`).
 */
const STATEMENT_WORD_RE = /(?<!\p{L})(?:Stel+\p{L}*(?:nahm|ahm|nam)\p{L}{0,3}|St\p{L}?el+ung\p{L}{2,6})(?!\p{L})/iu

/**
 * Why a document is not stored, by its title, or null where it is.
 * @param {ArchiveDocument} doc
 * @returns {WithheldReason | null}
 */
export function withheldReason(doc) {
  const title = (doc.title ?? '').replace(/\s+/g, ' ').trim()
  if (LETTER_WORD_RE.test(title)) return 'letter'
  if (MAIL_MARK_RE.test(title)) return 'letter'
  if (STATEMENT_WORD_RE.test(title)) return 'stellungnahme'
  if (UNNAMED_RE.test(title)) return 'unnamed'
  return null
}

async function writeAtomic(path, data) {
  const tmp = `${path}.tmp`
  try {
    await writeFile(tmp, data)
    await rename(tmp, path)
  } catch (err) {
    // A failed write or rename leaves no half file beside the plan or the list.
    await rm(tmp, { force: true }).catch(() => {})
    throw err
  }
}

/** The app's answer of today, cut to the kept Länder. */
async function readList(app, fetchImpl) {
  const res = await fetchImpl(`${app}/api/laender?status=all`, { signal: AbortSignal.timeout(300_000) })
  if (!res.ok) throw new Error(`/api/laender answered ${res.status}`)
  const body = await res.json()
  // The shape we read, checked before anything is written: a list without
  // the source of a Land we keep would be a day that cannot say whether the
  // Land was missing.
  if (!Array.isArray(body.items) || !Array.isArray(body.sources)) throw new Error('/api/laender: no items or sources in the answer')
  const unnamed = Object.keys(KEPT_LAENDER).filter((land) => !body.sources.some((s) => s.land === land))
  if (unnamed.length) throw new Error(`/api/laender: no source for ${unnamed.join(', ')} in the answer`)
  return keptAnswer(body)
}

/** Whether a read failed because there is nothing there yet (a fresh box's first run). */
const isMissing = (err) => err?.code === 'ENOENT'

/**
 * The index, the last line per URL. A missing file is an empty index; any
 * other error is thrown: read as empty, an index that cannot be read would
 * have the daily run take the whole list for new and the prune find nothing.
 * @param {string} path
 * @returns {Promise<Map<string, any>>}
 */
export async function readIndex(path) {
  const known = new Map()
  let text
  try {
    text = await readFile(path, 'utf8')
  } catch (err) {
    if (isMissing(err)) return known
    throw err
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
 * line gives, for the Länder whose documents are kept (`KEPT_LAENDER`); the
 * others' are neither wanted nor counted. A letter, a Stellungnahme or an
 * unnamed file (`withheldReason`) is skipped before the index is asked: a URL
 * the prune took out of the index has no `sha256` there any more and would
 * otherwise be wanted again.
 *
 * A URL two drafts list is judged over all its listings, not by the first:
 * one listing that calls it a letter or a Stellungnahme withholds it, and it
 * is unnamed only if no listing names it. A wanted one is recorded under its
 * first listing with a name. `withheld` counts URLs, as `seen` does;
 * `withheldStored` counts those of them the index still holds with a
 * `sha256` — stored before the rule and not yet pruned.
 * @param {readonly any[]} items
 * @param {Map<string, any>} known
 */
export function selectWanted(items, known) {
  /** @type {Map<string, { doc: ArchiveDocument, item: any, reason: WithheldReason | null }[]>} */
  const listings = new Map()
  for (const item of items) {
    if (!keepsDocuments(item.land)) continue
    for (const doc of item.documents ?? []) {
      const of = listings.get(doc.url) ?? []
      of.push({ doc, item, reason: withheldReason(doc) })
      listings.set(doc.url, of)
    }
  }
  const wanted = []
  const seen = new Set(listings.keys())
  const hosts = new Set()
  let malformed = 0, withheld = 0, withheldStored = 0
  for (const [url, of] of listings) {
    const entry = known.get(url)
    const named = of.find((l) => l.reason === null)
    if (!named || of.some((l) => l.reason === 'letter' || l.reason === 'stellungnahme')) {
      withheld++
      if (entry?.sha256) withheldStored++
      continue
    }
    if (entry && (entry.sha256 || GONE.has(entry.status))) continue
    let at
    try {
      at = new URL(url)
    } catch {
      malformed++
      continue
    }
    if (at.protocol !== 'https:') { malformed++; continue }
    hosts.add(at.host)
    wanted.push({ url, host: at.host, land: named.item.land, draft: named.item.id, title: named.doc.title })
  }
  return { wanted, seen, hosts, malformed, withheld, withheldStored }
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
 * @param {readonly string[]} productTokens
 * @returns {{ allow: boolean, pattern: string }[]}
 */
export function parseRobots(text, productTokens) {
  const tokens = productTokens.map((t) => t.toLowerCase())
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
  const ours = groups.filter((g) => g.agents.some((a) => tokens.includes(a)))
  return (ours.length ? ours : groups.filter((g) => g.agents.includes('*'))).flatMap((g) => g.rules)
}

/**
 * Whether a robots.txt pattern matches a path: `*` is any run of characters,
 * a final `$` is the end of the path, every other character (a `$` inside
 * the pattern too) is itself; without the final `$` the pattern matches a
 * prefix. No RegExp: the file is a third party's, and `*` turned into `.*`
 * backtracks in polynomial time on a long path that does not match, in a
 * job with one window a day. The two-pointer match with one backtrack point
 * (the last `*` seen) moves the path pointer forward or restarts after that
 * `*`, so it takes at most pattern length × path length steps.
 * @param {string} pattern
 * @param {string} path
 */
function patternMatches(pattern, path) {
  // Unanchored is the same as anchored with a trailing `*`.
  const p = pattern.endsWith('$') ? pattern.slice(0, -1) : `${pattern}*`
  let i = 0, j = 0, star = -1, resume = 0
  while (j < path.length) {
    if (p[i] === '*') {
      star = i++
      resume = j
    } else if (i < p.length && p[i] === path[j]) {
      i++
      j++
    } else if (star >= 0) {
      i = star + 1
      j = ++resume
    } else {
      return false
    }
  }
  while (p[i] === '*') i++
  return i === p.length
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
    if (!patternMatches(rule.pattern, path)) continue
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
 * One host's robots.txt, read as the head says: redirects followed by hand,
 * to any host but over https only and at most `MAX_HOPS` of them, and the
 * file they reach is the rules of the host asked first (RFC 9309 § 2.3.1.2:
 * `example.gv.at/robots.txt` → `www.example.gv.at/robots.txt` is the plain
 * case); at most 512 KiB. A redirect off https or past `MAX_HOPS` is status 0
 * with an error. `fetchImpl` is the network, a test's stand-in there.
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
        if (next.protocol !== 'https:') return { status: 0, error: `redirected off https, to ${next.href}` }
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
 * § 2.3.1.3). A 5xx, a network error, a timeout, a redirect off https or
 * more than `MAX_HOPS` of them: the file states nothing, so nothing is excluded, and the log says so —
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
    if (text !== undefined) rulesByHost.set(host, parseRobots(text, PRODUCT_TOKENS))
    else if (status === 403 || status === 429) {
      blocked.add(host)
      log(`robots.txt of ${host}: HTTP ${status}; the host is left alone for this run`)
    } else if (status >= 400 && status <= 499) continue
    else log(`robots.txt of ${host}: ${status ? `HTTP ${status}` : error}; it states nothing, so nothing is excluded`)
  }
  return { rulesByHost, blocked }
}

/** The reasons the prune names, in the order of its table. */
const PRUNE_REASONS = /** @type {const} */ (['not-kept', 'letter', 'stellungnahme', 'unnamed', 'robots'])
/** The dry run's plan, in the archive's directory beside docs/ and lists/. */
const PLAN_FILE = 'prune-plan.json'
// The rule is that the prune takes out what a host's file excludes on the
// day it runs: a plan older than a day holds a reading of robots.txt nobody
// has looked at since, so it is read again by a new dry run, not applied.
const PLAN_MAX_AGE_HOURS = 24
const PLAN_MAX_AGE_MS = PLAN_MAX_AGE_HOURS * 60 * 60 * 1000
/*
 * The daily run's markers, beside the plan: one file per run, named by its
 * pid (see the head). The name decides, never the content: the pid and start
 * inside are for the messages only, so a marker whose content cannot be read
 * is still its pid's, with the start unknown.
 */
const RUN_MARKER_RE = /^daily-run\.([1-9][0-9]*)\.json$/
const runMarkerName = (pid) => `daily-run.${pid}.json`

/**
 * Whether a process of that pid exists: signal 0 tests without sending.
 * ESRCH is none; EPERM is one, run by another user.
 * @param {number} pid
 */
function pidAlive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (err) {
    return err?.code === 'EPERM'
  }
}

/**
 * Every marker in the archive's directory, by pid. A missing directory has
 * none; a directory that cannot be listed is thrown, for the caller to say so.
 * @param {string} dir
 * @returns {Promise<{ pid: number, path: string }[]>}
 */
async function listRunMarkers(dir) {
  const names = await readdir(dir).catch((err) => {
    if (isMissing(err)) return []
    throw err
  })
  return names.flatMap((name) => {
    const pid = Number(RUN_MARKER_RE.exec(name)?.[1])
    return Number.isSafeInteger(pid) ? [{ pid, path: join(dir, name) }] : []
  }).sort((a, b) => a.pid - b.pid)
}

/**
 * The daily run's marker (see the head). First removes the markers of runs
 * whose process is gone, then writes its own, and returns its release, which
 * removes its own file by name. Nothing here fails the run: an error is
 * logged in one line, and a marker not written is not released.
 * @param {string} dir the archive's directory
 * @param {{ log: (line: string) => void, processExists: (pid: number) => boolean }} options
 * @returns {Promise<() => Promise<void>>}
 */
async function holdRunMarker(dir, { log, processExists }) {
  const path = join(dir, runMarkerName(process.pid))
  try {
    await mkdir(dir, { recursive: true })
  } catch {
    // Said below, where the marker cannot be written either.
  }
  // A killed run's leftover lives at most until the next run. Its own pid's
  // file is no leftover to sweep: it is overwritten below.
  try {
    for (const { pid, path: left } of await listRunMarkers(dir)) {
      if (pid === process.pid || processExists(pid)) continue
      await rm(left, { force: true }).catch((err) => log(`daily run: leftover marker ${left} of pid ${pid} not removed (${err.message})`))
    }
  } catch (err) {
    log(`daily run: leftover markers in ${dir} not looked for (${err.message})`)
  }
  try {
    // Not atomic: the content decides nothing, the name is the marker.
    await writeFile(path, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString() }) + '\n')
  } catch (err) {
    log(`daily run: marker ${path} not written (${err.message}); the run goes on, but a removal started meanwhile cannot see it`)
    return async () => {}
  }
  return async () => {
    await rm(path, { force: true }).catch((err) => log(`daily run: marker ${path} not removed (${err.message})`))
  }
}

/**
 * The markers of daily runs as either prune command reads them: `live`
 * where a process of the pid exists, whatever the marker's age; `gone` where
 * none does. The start is null where the content does not give it.
 * @param {string} dir
 * @param {(pid: number) => boolean} processExists
 */
async function readRunMarkers(dir, processExists) {
  /** @type {{ pid: number, path: string, startedAt: string | null }[]} */
  const live = []
  /** @type {typeof live} */
  const gone = []
  for (const { pid, path } of await listRunMarkers(dir)) {
    let startedAt = null
    try {
      const at = JSON.parse(await readFile(path, 'utf8'))?.startedAt
      if (typeof at === 'string' && Number.isFinite(Date.parse(at))) startedAt = at
    } catch {
      // Unreadable content: the pid in the name still decides.
    }
    if (processExists(pid)) live.push({ pid, path, startedAt })
    else gone.push({ pid, path, startedAt })
  }
  return { live, gone }
}

/** One run, as the messages name it. */
const runWords = ({ pid, startedAt }) => `pid ${pid}, ${startedAt ? `started ${startedAt}` : 'start unknown'}`

/**
 * The live runs, as both commands' refusals open: „a daily run is at work: …".
 * @param {readonly { pid: number, path: string, startedAt: string | null }[]} live
 */
const atWorkWords = (live) => `${live.length === 1 ? 'a daily run is' : `${live.length} daily runs are`} at work: ` +
  live.map((run) => `${runWords(run)} (marker ${run.path})`).join('; ')

/** The hint every refusal for a live run ends with: a killed run's pid may have been taken by another process. */
const byHandWords = (live) => live.length === 1 ? 'If no such run exists, remove the marker by hand' : 'If no such runs exist, remove the markers by hand'

/** A marker whose process is gone: named, passed, and left to the daily run that sweeps it. */
const staleWords = (run, who) => `prune: the marker ${run.path} of a daily run (${runWords(run)}) is stale: its process is gone; ${who} goes on`

/** Why the markers could not be looked for, as both commands say it. */
const cannotLookWords = (dir, err) => `cannot look for a daily run's marker in ${dir} (${err.message})`

/**
 * @typedef {typeof PRUNE_REASONS[number]} PruneReason
 * @typedef {{ url: string, land: string, draft: string, title: string, sha256: string, bytes: number, reason: PruneReason }} PlanEntry
 */

/**
 * What both prune jobs read: the index, the last line per URL, and the
 * stored files by content.
 * @param {string} dir
 */
async function readStore(dir) {
  const docsDir = join(dir, 'docs')
  const indexPath = join(docsDir, 'index.jsonl')
  const known = await readIndex(indexPath)
  /** @type {Map<string, string[]>} */
  const files = new Map()
  // As for the index: only a missing directory is an empty one.
  const names = await readdir(docsDir).catch((err) => {
    if (isMissing(err)) return []
    throw err
  })
  for (const name of names) {
    const sha = /^([0-9a-f]{64})\./.exec(name)?.[1]
    if (sha) files.set(sha, [...(files.get(sha) ?? []), name])
  }
  return { docsDir, indexPath, known, files }
}

/**
 * Why our own rules withhold an index line, from what the index carries: its
 * Land's documents are not kept, or its title says what it is.
 * @param {any} entry
 * @returns {Exclude<PruneReason, 'robots'> | null}
 */
const ruleReasonOf = (entry) => keepsDocuments(entry.land) ? withheldReason(entry) : 'not-kept'

/**
 * A plan's id: the first 12 hex digits of the sha256 over one line per
 * entry, the JSON of all its fields `[reason, sha256, url, land, draft,
 * title, bytes]`, sorted. Two dry runs that list the same removals give the
 * same id; a plan edited in any field of any entry no longer gives its own.
 * `writtenAt` stays outside on purpose, or no two dry runs would agree: the
 * age check therefore guards against a stale plan applied by accident, not
 * against an edit of the date.
 * @param {readonly PlanEntry[]} entries
 */
function planIdOf(entries) {
  const lines = entries.map((e) => JSON.stringify([e.reason, e.sha256, e.url, e.land, e.draft, e.title, e.bytes])).sort()
  return createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 12)
}

/** The line per entry, the dry run's and the removal's alike. */
const entryLine = (verb, { reason, land, draft, title, url }, what) => `${verb} ${reason} ${land} ${draft} „${title}" ${url} (${what})`

/** What becomes of an entry's stored file. */
const fileNote = (names, shared) => shared ? 'file kept: another URL stores the same content' : names.length ? names.join(', ') : 'no file'

const filesWord = (n) => `${n} ${n === 1 ? 'file' : 'files'}`
const urlsWord = (n) => `${n} ${n === 1 ? 'URL' : 'URLs'}`

/**
 * What removing `entries` does to the stored files: a content's files go
 * only where no URL that stays (`staying`, by sha256) shares it. The bytes
 * from the entries, once per content.
 * @param {readonly PlanEntry[]} entries
 * @param {Map<string, string[]>} files
 * @param {Set<string>} staying
 */
function fileEffect(entries, files, staying) {
  const going = new Map()
  const sharedFiles = new Set()
  for (const entry of entries) {
    const names = files.get(entry.sha256) ?? []
    if (staying.has(entry.sha256)) names.forEach((n) => sharedFiles.add(n))
    else if (names.length) going.set(entry.sha256, { names, bytes: entry.bytes })
  }
  return {
    fileCount: [...going.values()].reduce((a, g) => a + g.names.length, 0),
    bytes: [...going.values()].reduce((a, g) => a + g.bytes, 0),
    shared: sharedFiles.size,
  }
}

/**
 * The table by Land and reason, nothing where there are no entries.
 * @param {readonly PlanEntry[]} entries
 * @param {(line: string) => void} log
 */
function logReasonTable(entries, log) {
  if (!entries.length) return
  const byLand = new Map()
  for (const { land, reason } of entries) {
    const row = byLand.get(land) ?? Object.fromEntries(PRUNE_REASONS.map((r) => [r, 0]))
    row[reason]++
    byLand.set(land, row)
  }
  const total = Object.fromEntries(PRUNE_REASONS.map((r) => [r, entries.filter((e) => e.reason === r).length]))
  const width = Math.max(4, ...[...byLand.keys()].map((l) => String(l).length))
  const row = (land, cells) => `  ${land.padEnd(width)}${cells.map((c, i) => `  ${String(c).padStart(PRUNE_REASONS[i].length)}`).join('')}`
  log('prune: URLs by Land and reason')
  log(row('Land', PRUNE_REASONS))
  for (const land of [...byLand.keys()].sort()) log(row(String(land), PRUNE_REASONS.map((r) => byLand.get(land)[r])))
  log(row('all', PRUNE_REASONS.map((r) => total[r])))
}

/**
 * The dry run (see the head): the documents of a Land whose documents are not
 * kept (`not-kept`), what `withheldReason` withholds by its title, then, of
 * what stays, what the host's robots.txt excludes today (reason
 * `robots`). Each host's file is read once, through `readRobotsOf`, with the
 * run's pause between requests; a host whose file is not readable (403, 429)
 * or states nothing loses nothing, and the log says so. An entry whose
 * address is not an https URL is left alone. Logs the line per entry, the
 * table by Land and reason and the files and bytes that would go, and writes
 * that list as the plan `--apply` removes, its id in the last line. Changes
 * neither docs/ nor lists/; with nothing to remove it writes no plan and
 * removes one left from an earlier dry run, which no longer says what goes.
 *
 * It refuses, before anything is read or asked, while a daily run is at
 * work (see the head): both ask the Länder's hosts, each paced on its own,
 * and together they would ask a host more often than once a second.
 * `processExists` is the process check, a test's stand-in there.
 * @param {string} dir the archive's directory, holding docs/
 * @param {{ log?: (line: string) => void, now?: () => string, fetchImpl?: typeof fetch, pauseMs?: number, processExists?: (pid: number) => boolean }} [options]
 */
export async function prunePlan(dir, { log = console.log, now = () => new Date().toISOString(), fetchImpl = fetch, pauseMs = PAUSE_MS, processExists = pidAlive } = {}) {
  let runs
  try {
    runs = await readRunMarkers(dir, processExists)
  } catch (err) {
    throw new Error(`prune: ${cannotLookWords(dir, err)}; nothing was asked or written`, { cause: err })
  }
  if (runs.live.length) {
    throw new Error(`prune: ${atWorkWords(runs.live)}; the dry run asks the Länder's hosts too and would pace beside it, so it asked none and wrote no plan. ` +
      `Run --prune again when ${runs.live.length === 1 ? 'it has' : 'they have'} finished. ${byHandWords(runs.live)}`)
  }
  for (const run of runs.gone) log(staleWords(run, 'the dry run'))
  const { known, files } = await readStore(dir)
  /** @param {any} entry @param {PruneReason} reason @returns {PlanEntry} */
  const planned = (entry, reason) => ({ url: entry.url, land: entry.land, draft: entry.draft, title: entry.title ?? '', sha256: entry.sha256, bytes: entry.bytes ?? 0, reason })
  /** @type {PlanEntry[]} */
  const out = []
  /** @type {{ entry: any, at: URL | null }[]} */
  const staying = []
  for (const entry of known.values()) {
    if (!entry.sha256) continue
    const reason = ruleReasonOf(entry)
    if (reason) { out.push(planned(entry, reason)); continue }
    let at = null
    try {
      at = new URL(entry.url)
    } catch {
      // Not an address: nothing to ask robots.txt about, so it stays.
    }
    staying.push({ entry, at: at?.protocol === 'https:' ? at : null })
  }

  // robots.txt: each host of what our own rules keep, once.
  const hostCounts = new Map()
  for (const { at } of staying) if (at) hostCounts.set(at.host, (hostCounts.get(at.host) ?? 0) + 1)
  let requests = 0
  const pace = async () => {
    if (requests++ > 0) await sleep(pauseMs)
  }
  const { rulesByHost, blocked } = await readRobotsOf([...hostCounts.keys()], { fetchImpl, pace, log })
  for (const [host, n] of hostCounts) {
    if (!rulesByHost.has(host)) log(`prune: robots.txt of ${host} ${blocked.has(host) ? 'not readable' : 'states nothing'}; its ${n} stored documents stay`)
  }
  const kept = new Set()
  for (const { entry, at } of staying) {
    const rules = at && rulesByHost.get(at.host)
    if (rules && !robotsAllows(rules, at.pathname + at.search)) out.push(planned(entry, 'robots'))
    else kept.add(entry.sha256)
  }

  for (const entry of out) log(entryLine('would remove', entry, fileNote(files.get(entry.sha256) ?? [], kept.has(entry.sha256))))
  logReasonTable(out, log)
  const planPath = join(dir, PLAN_FILE)
  if (!out.length) {
    const earlier = existsSync(planPath)
    await rm(planPath, { force: true })
    log(`prune: nothing to remove, so no plan written${earlier ? '; the plan of an earlier dry run is removed' : ''}`)
    return { id: null, entries: 0, files: 0, bytes: 0, shared: 0 }
  }
  const { fileCount, bytes, shared } = fileEffect(out, files, kept)
  log(`prune: ${out.length} URLs, ${filesWord(fileCount)} to delete (${bytes} bytes), ${filesWord(shared)} kept for a URL that stays; dry run, store and index unchanged`)
  const id = planIdOf(out)
  await writeAtomic(planPath, JSON.stringify({ id, writtenAt: now(), entries: out }, null, 2) + '\n')
  log(`prune: plan ${id} written; read the list above, then remove exactly this with --prune --apply ${id}`)
  return { id, entries: out.length, files: fileCount, bytes, shared }
}

/**
 * The plan of `id`, or the refusal that says why it is not applied and what
 * to do (see the head). Nothing is changed before it returns.
 * @param {string} planPath
 * @param {string | undefined} id
 * @param {string} at the time of the removal, ISO
 * @returns {Promise<{ id: string, writtenAt: string, entries: PlanEntry[] }>}
 */
async function readPlan(planPath, id, at) {
  const again = 'run --prune again and read its list'
  if (!id) throw new Error('prune --apply: no plan id given; run --prune, read its list, then pass the id its last line names')
  let text
  try {
    text = await readFile(planPath, 'utf8')
  } catch (err) {
    if (!isMissing(err)) throw err
    throw new Error(`prune --apply: no plan at ${planPath}; run --prune, read its list, then apply the id its last line names`, { cause: err })
  }
  let plan = null
  try {
    plan = JSON.parse(text)
  } catch {
    // Read as damaged below.
  }
  if (typeof plan !== 'object' || plan === null) throw new Error(`prune --apply: the plan at ${planPath} cannot be read (edited or damaged); ${again}`)
  if (typeof plan.id !== 'string') throw new Error(`prune --apply: the plan at ${planPath} has no id (edited or damaged); ${again}`)
  if (plan.id !== id) throw new Error(`prune --apply: the plan at ${planPath} is ${plan.id}, not ${id}; apply the id the last dry run named, or run --prune again`)
  const sound = Array.isArray(plan.entries) && Number.isFinite(Date.parse(plan.writtenAt)) &&
    plan.entries.every((e) => typeof e?.url === 'string' && /^[0-9a-f]{64}$/.test(e.sha256) && PRUNE_REASONS.includes(e.reason)) &&
    planIdOf(plan.entries) === plan.id
  if (!sound) throw new Error(`prune --apply: the plan at ${planPath} does not give its own id ${plan.id} (edited or damaged); ${again}`)
  if (Date.parse(at) - Date.parse(plan.writtenAt) > PLAN_MAX_AGE_MS) {
    throw new Error(`prune --apply: plan ${id} was written at ${plan.writtenAt}, more than ${PLAN_MAX_AGE_HOURS} hours ago; ${again}`)
  }
  return plan
}

/**
 * Why a planned entry is not removed after all, from the URL's last index
 * line now, or null where it goes. A reason of our own must still be today's
 * verdict on that line; a `robots` entry stands as planned, since robots.txt
 * is not asked again.
 * @param {PlanEntry} entry
 * @param {any} current
 */
function skipReasonOf(entry, current) {
  if (!current) return 'no longer in the index'
  if (current.removed) return `already removed (${current.removed})`
  if (current.sha256 !== entry.sha256) return current.sha256 ? 'fetched again under another content since the plan' : 'no longer stored under the planned content'
  if (entry.reason !== 'robots' && ruleReasonOf(current) !== entry.reason) return `today's rules no longer withhold it as ${entry.reason}`
  return null
}

/**
 * The removal (see the head): exactly the plan of `id` that `prunePlan`
 * wrote, held against the index as it is now. Asks no network, so it takes
 * none. Refuses through `readPlan`, before anything is changed. Per removed
 * URL it appends the `removed` line first and then deletes the stored file,
 * only where no URL that stays shares its content: a run killed in between
 * leaves an orphan file, never a URL the index calls stored whose file is
 * gone, and the same plan applied again finishes it (`finished`): an entry
 * the index already calls removed with the plan's reason, whose content no
 * stored URL holds and whose file is still there, has its file deleted. The
 * record (the `removed` line, the line per entry, the bytes) is the URL's
 * index line at the removal; the plan gives url, sha256 and reason. Logs the
 * line per entry, the skipped ones, the table by Land and reason and the
 * counts, and then removes the plan.
 *
 * It does not run beside a daily run (see the head): with any live marker it
 * refuses before anything is changed, and it looks again before each entry
 * and between an entry's `removed` line and its delete; a run found there
 * stops it, with what was done logged and the plan kept, and the file of an
 * entry stopped after its line stays for the next application. A marker
 * whose process is gone is named once and left: it is the daily run's file.
 * `processExists` is the process check, a test's stand-in there.
 * @param {string} dir the archive's directory, holding docs/ and the plan
 * @param {string | undefined} id the id the dry run's last line named
 * @param {{ log?: (line: string) => void, now?: () => string, processExists?: (pid: number) => boolean }} [options]
 */
export async function pruneApply(dir, id, { log = console.log, now = () => new Date().toISOString(), processExists = pidAlive } = {}) {
  const planPath = join(dir, PLAN_FILE)
  const plan = await readPlan(planPath, id, now())
  const holds = `the plan holds until ${new Date(Date.parse(plan.writtenAt) + PLAN_MAX_AGE_MS).toISOString()}, ${PLAN_MAX_AGE_HOURS} hours after it was written`
  const noted = new Set()
  /** Why the removal may not go on now, or null: the live runs, or the markers not looked for. */
  const runBlock = async () => {
    try {
      const { live, gone } = await readRunMarkers(dir, processExists)
      for (const run of gone) {
        if (noted.has(run.path)) continue
        noted.add(run.path)
        log(staleWords(run, 'the removal'))
      }
      return live.length
        ? { short: 'a daily run started meanwhile', words: atWorkWords(live), next: `Apply the same id ${plan.id} again when ${live.length === 1 ? 'it has' : 'they have'} finished; ${holds}. ${byHandWords(live)}` }
        : null
    } catch (err) {
      const words = cannotLookWords(dir, err)
      return { short: words, words, next: `Apply the same id ${plan.id} again; ${holds}`, lookFailed: true }
    }
  }
  const first = await runBlock()
  // Markers not looked for: nothing to wait for that could be named, so no „again when …".
  if (first) throw new Error(`prune --apply: ${first.words}; nothing was changed${first.lookFailed ? '' : `. ${first.next}`}`)

  const { docsDir, indexPath, known, files } = await readStore(dir)
  // Over the plan twice: what is stored by content depends on what goes.
  const goes = (entry) => !skipReasonOf(entry, known.get(entry.url))
  // Stored by content: over the index as it is now, so a URL the daily run
  // stored after the plan keeps a file it shares with a planned one.
  const goingUrls = new Set(plan.entries.filter(goes).map((e) => e.url))
  const staying = new Set()
  for (const entry of known.values()) if (entry.sha256 && !goingUrls.has(entry.url)) staying.add(entry.sha256)
  /** @type {{ entry: PlanEntry, finish: boolean }[]} */
  const work = []
  let skipped = 0
  for (const entry of plan.entries) {
    const current = known.get(entry.url)
    const record = (bytes) => ({ url: entry.url, land: current.land, draft: current.draft, title: current.title ?? '', sha256: entry.sha256, bytes, reason: entry.reason })
    const why = skipReasonOf(entry, current)
    if (!why) work.push({ entry: record(current.bytes ?? 0), finish: false })
    // Removed with the plan's reason by a run cut before the delete: finished
    // where its file is still there and no stored URL holds its content.
    else if (current?.removed === entry.reason && !staying.has(entry.sha256) && files.get(entry.sha256)?.length) work.push({ entry: record(entry.bytes ?? 0), finish: true })
    else {
      skipped++
      log(entryLine('skipped', entry, why))
    }
  }

  /** @type {PlanEntry[]} */
  const removed = []
  let finished = 0
  const deleted = new Set()
  const keptShared = new Set()
  /** @type {Map<string, number>} by sha256 */
  const deletedBytes = new Map()
  const deleteFiles = async (entry, names) => {
    for (const name of names) {
      if (deleted.has(name)) continue
      await rm(join(docsDir, name), { force: true })
      deleted.add(name)
      deletedBytes.set(entry.sha256, entry.bytes)
    }
  }
  const counts = () => `${filesWord(deleted.size)} deleted (${[...deletedBytes.values()].reduce((a, b) => a + b, 0)} bytes), ${filesWord(keptShared.size)} kept for a URL that stays`
  const doneWords = (left) => `${urlsWord(removed.length)} removed${finished ? `, ${finished} finished` : ''}, ${left} left`
  /** Stops with what was done: the table, the files, the line with what is left; the plan stays. */
  const stop = (block, left, pending) => {
    logReasonTable(removed, log)
    log(`prune: ${counts()}`)
    log(`prune: stopped, ${block.short}: ${doneWords(left)}; plan ${plan.id} kept` + (pending ? `; the file of ${pending} stays until the same id is applied again` : ''))
    return new Error(`prune --apply: stopped, ${block.words}; ${doneWords(left)}. ${block.next}`)
  }

  // Checks, not a lock: the daily run must never wait on a clean-up, so it
  // only leaves its marker, before anything else, and its first document
  // fetch comes at least one paced request later (the list, then a host's
  // robots.txt, a second apart). The removal looks before every entry and
  // again between an entry's `removed` line and its delete, the append being
  // the one step that can take long (a slow disk, swap). What this rests on:
  // that the removal is not held for seconds between a look and its very
  // next call.
  let newlineChecked = false
  for (let i = 0; i < work.length; i++) {
    const { entry, finish } = /** @type {{ entry: PlanEntry, finish: boolean }} */ (work[i])
    const before = await runBlock()
    if (before) throw stop(before, work.length - i, null)
    const names = files.get(entry.sha256) ?? []
    if (finish) {
      log(entryLine('finished', entry, `${names.join(', ')}: left by a removal that was cut`))
      await deleteFiles(entry, names)
      finished++
      continue
    }
    // A killed run may have cut the index's last line: appended straight
    // after it, the first `removed` line would be glued to it and neither be
    // read. Mended only now, so a removal stopped before its first entry has
    // written nothing.
    if (!newlineChecked) {
      newlineChecked = true
      const text = await readFile(indexPath, 'utf8').catch((err) => {
        if (isMissing(err)) return ''
        throw err
      })
      if (text && !text.endsWith('\n')) await appendFile(indexPath, '\n')
    }
    const isShared = staying.has(entry.sha256)
    log(entryLine('removed', entry, fileNote(names, isShared)))
    await appendFile(indexPath, JSON.stringify({ url: entry.url, land: entry.land, draft: entry.draft, title: entry.title, removed: entry.reason, removedAt: now() }) + '\n')
    removed.push(entry)
    if (isShared) {
      names.forEach((n) => keptShared.add(n))
      continue
    }
    if (!names.some((n) => !deleted.has(n))) continue
    const between = await runBlock()
    if (between) throw stop(between, work.length - i - 1, entry.url)
    await deleteFiles(entry, names)
  }
  logReasonTable(removed, log)
  // Applied once: the same plan cannot be applied again.
  await rm(planPath, { force: true })
  log(`prune: removed ${urlsWord(removed.length)}${finished ? `, finished ${finished} cut ${finished === 1 ? 'removal' : 'removals'}` : ''}, skipped ${skipped}, ${counts()}; plan ${plan.id} applied and removed`)
  return { removed: removed.length, finished, skipped, files: deleted.size, bytes: [...deletedBytes.values()].reduce((a, b) => a + b, 0), shared: keptShared.size }
}

/** A daily list's file name, its day in front. */
const LIST_FILE_RE = /^\d{4}-\d{2}-\d{2}\.json\.gz$/

/**
 * The stored lists that still hold something of a Land that is not kept (a
 * row, its source, its count of undated drafts), each with what the daily
 * run would write of it today, and the id of the whole change: the first 12
 * hex digits of the sha256 over each such file's name and content. A list
 * that cannot be read stops the command: skipped, it would keep its rows
 * while the count says nothing is left.
 * @param {string} dir the archive's directory, holding lists/
 */
async function staleLists(dir) {
  const listsDir = join(dir, 'lists')
  const names = (await readdir(listsDir)).filter((name) => LIST_FILE_RE.test(name)).sort()
  const stale = []
  const hash = createHash('sha256')
  for (const name of names) {
    const path = join(listsDir, name)
    const body = JSON.parse(gunzipSync(await readFile(path)).toString('utf8'))
    const before = JSON.stringify(body)
    const after = JSON.stringify(keptAnswer(body))
    if (after === before) continue
    hash.update(`${name}\n${before}\n`)
    stale.push({ path, after, going: body.items.map((item) => item.land).filter((land) => !isKept(land)), staying: body.items.length })
  }
  return { lists: names.length, stale, id: stale.length ? hash.digest('hex').slice(0, 12) : null }
}

/**
 * The rows of Länder that are not kept leave the stored lists (see the
 * head). Without an id the dry run: the rows by Land, and the id. With the
 * id it named, the lists are rewritten, one after another and each at once
 * (`writeAtomic`); cut in between, what is left gives another id and is
 * counted again. Another id than today's lists give is refused, and nothing
 * is changed.
 * @param {string} dir
 * @param {string | null} [applyId]
 * @param {{ log?: (line: string) => void }} [options]
 */
export async function pruneLists(dir, applyId = null, { log = console.log } = {}) {
  const { lists, stale, id } = await staleLists(dir)
  if (applyId !== null && applyId !== id) {
    throw new Error(`prune-lists --apply: the lists give ${id ?? 'no id, there is nothing to remove'}, not ${applyId}; nothing was changed. Run --prune-lists again and read its count`)
  }
  const rows = stale.flatMap((list) => list.going)
  for (const land of [...new Set(rows)].sort()) {
    log(`prune-lists: ${land} ${rows.filter((l) => l === land).length} rows in ${stale.filter((list) => list.going.includes(land)).length} lists`)
  }
  const staying = stale.reduce((sum, list) => sum + list.staying, 0) - rows.length
  const words = `${rows.length} rows from ${stale.length} of ${lists} lists; ${staying} rows of kept Länder stay in them`
  if (applyId === null) {
    log(id ? `prune-lists: would remove ${words}; dry run, no list changed. Remove exactly this with --prune-lists --apply ${id}` : `prune-lists: nothing to remove from ${lists} lists`)
  } else {
    for (const { path, after } of stale) await writeAtomic(path, gzipSync(after))
    log(`prune-lists: removed ${words}`)
  }
  return { id, lists: stale.length, rows: rows.length }
}

function extensionOf(url, contentType) {
  const fromPath = /\.([a-z0-9]{2,5})$/i.exec(new URL(url).pathname)?.[1]?.toLowerCase()
  if (fromPath) return fromPath
  if (contentType.includes('pdf')) return 'pdf'
  if (contentType.includes('wordprocessingml')) return 'docx'
  if (contentType.includes('msword')) return 'doc'
  return 'bin'
}

/**
 * The one test every address the run asks for a document passes, the first
 * and every redirect alike: why it is refused, or null where it may be
 * asked. Over https only, to a host today's list names (`hosts`, whose
 * robots.txt was read this run), not to a host blocked for the run
 * (`blocked`, the live set: a host that answers 403 or 429 mid-run is in it
 * from then on), and not to a path with query its robots.txt excludes.
 * @param {Set<string>} hosts
 * @param {Set<string>} blocked
 * @param {Map<string, { allow: boolean, pattern: string }[]>} rulesByHost
 * @returns {(at: URL) => string | null}
 */
function addressRefusal(hosts, blocked, rulesByHost) {
  return (at) => {
    if (at.protocol !== 'https:') return 'not https'
    if (!hosts.has(at.host)) return 'host not in today\'s list'
    if (blocked.has(at.host)) return 'host blocked for this run'
    if (!robotsAllows(rulesByHost.get(at.host) ?? [], at.pathname + at.search)) return 'excluded by robots.txt'
    return null
  }
}

// Streamed to a file and hashed on the way: held whole in memory, the PDFs of
// the first run (up to 9.6 MB each) took the job to its MemoryMax and into
// swap (02.11.2026) — V8 sees no reason to free a buffer it may reuse.
async function fetchFollowing(url, refusal, fetchImpl) {
  const signal = AbortSignal.timeout(120_000)
  for (let hop = 0; hop <= MAX_HOPS; hop++) {
    const refused = refusal(new URL(url))
    if (refused) return { error: hop ? `redirect to ${url} not followed: ${refused}` : `not fetched: ${url}: ${refused}` }
    const res = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT }, redirect: 'manual', signal })
    const location = res.headers.get('location')
    if (res.status < 300 || res.status > 399 || !location) return { res, host: new URL(url).host }
    await res.body?.cancel()
    url = new URL(location, url).href
  }
  return { error: `more than ${MAX_HOPS} redirects` }
}

// `host` is the host that gave the last answer, after any redirect: the one
// to leave alone when it answers 403 or 429.
async function fetchDocument(url, docsDir, refusal, fetchImpl) {
  const { res, host, error } = await fetchFollowing(url, refusal, fetchImpl)
  if (!res) return { status: 0, error }
  if (!res.ok) return { status: res.status, host }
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
 * @typedef {{ dir?: string, app?: string, fetchImpl?: typeof fetch, pauseMs?: number, log?: (line: string) => void, processExists?: (pid: number) => boolean }} DailyOptions
 */

/**
 * The daily run. The options are the network, the directory, the pause and
 * the process check: a test's stand-ins; on the server, the defaults. Before
 * anything else it sweeps the markers of killed runs and writes its own,
 * which keeps the prune from running beside it (see the head), and it
 * removes its own when it returns or throws; a run that is killed leaves it.
 * @param {DailyOptions} [options]
 */
export async function main(options = {}) {
  const { dir = DIR, log = console.log, processExists = pidAlive } = options
  const release = await holdRunMarker(dir, { log, processExists })
  try {
    await dailyRun({ ...options, dir, log })
  } finally {
    await release()
  }
}

/**
 * The daily run's work, under the marker `main` holds; `dir` and `log` come resolved.
 * @param {DailyOptions & { dir: string, log: (line: string) => void }} options
 */
async function dailyRun({ dir, app = APP, fetchImpl = fetch, pauseMs = PAUSE_MS, log }) {
  const day = new Date().toISOString().slice(0, 10)
  const listsDir = join(dir, 'lists')
  const docsDir = join(dir, 'docs')
  await mkdir(listsDir, { recursive: true })
  await mkdir(docsDir, { recursive: true })

  const body = await readList(app, fetchImpl)
  const listFile = join(listsDir, `${day}.json.gz`)
  await writeAtomic(listFile, gzipSync(JSON.stringify(body)))
  const unavailable = body.sources.filter((s) => s.state !== 'ok' && s.state !== 'outOfScope').map((s) => s.land)
  log(`list: ${body.items.length} drafts → ${listFile}` + (unavailable.length ? `; not readable today: ${unavailable.join(', ')}` : ''))

  const indexPath = join(docsDir, 'index.jsonl')
  const known = await readIndex(indexPath)
  const { wanted, seen, hosts, malformed, withheld, withheldStored } = selectWanted(body.items, known)
  const notKeptStored = [...known.values()].filter((entry) => entry.sha256 && !keepsDocuments(entry.land)).length

  // One pause between any two requests to the Länder, robots.txt and documents alike.
  let requests = 0
  const pace = async () => {
    if (requests++ > 0) await sleep(pauseMs)
  }
  // Each host's robots.txt before its first document; what it excludes is
  // neither fetched nor written to the index, so tomorrow asks again.
  const { rulesByHost, blocked } = await readRobotsOf([...hosts], { fetchImpl, pace, log })
  // applyRobots counts the first hop's exclusions for the summary line; the
  // same rules hold for every redirect through `refusal` below.
  const { allowed, excluded } = applyRobots(wanted, rulesByHost)
  for (const [host, n] of excluded) log(`robots.txt of ${host} excludes ${n} new documents; not fetched, asked again tomorrow`)
  const excludedCount = [...excluded.values()].reduce((a, b) => a + b, 0)

  const blockedHosts = new Set(blocked)
  // A refused redirect is a failed document: no index line, asked again tomorrow.
  const refusal = addressRefusal(hosts, blockedHosts, rulesByHost)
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
      result = await fetchDocument(doc.url, docsDir, refusal, fetchImpl)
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
      log(`failed ${doc.url}: HTTP ${result.status}${result.host && result.host !== host ? ` from ${result.host}` : ''}${result.error ? `, ${result.error}` : ''}`)
      // The host that answered, which a redirect may have changed, is the one left alone.
      if (result.status === 403 || result.status === 429) blockedHosts.add(result.host ?? host)
    }
  }
  log(`documents: ${seen.size} named, ${wanted.length} new, ${malformed} not an https URL, ${withheld} letters, Stellungnahmen or unnamed files ` +
    // Not fetched is not gone: until the prune has run, what was taken before the rule is still in the store.
    `(not fetched${withheldStored ? `; ${withheldStored} of them still in the store from before the rule, which the prune removes: --prune, then --prune --apply <id> with the id it names` : ''}), ` +
    `${excludedCount} excluded by robots.txt` +
    (excludedCount ? ` (${[...excluded].map(([h, n]) => `${h} ${n}`).join(', ')})` : '') +
    `; stored ${stored}, gone ${gone}, failed ${failed}, left for tomorrow ${skipped}` + (blockedHosts.size ? ` (blocked: ${[...blockedHosts].join(', ')})` : '') +
    (notKeptStored ? `; ${notKeptStored} documents of Länder whose documents are not kept still in the store: --prune` : ''))
}

/**
 * The command line, read: nothing is the daily run, `--prune` and
 * `--prune-lists` a dry run each, and with `--apply <id>` (or `--apply=<id>`)
 * the removal it named. Everything else is a usage error, a bare `--apply`
 * and `--apply` on its own included: no removal without the id of what was
 * read.
 * @param {readonly string[]} args
 * @returns {{ job: 'daily' } | { job: 'prune' | 'prune-lists', apply: string | null } | { job: 'usage', message: string }}
 */
export function parseArgs(args) {
  const usage = /** @type {const} */ ({ job: 'usage', message: `usage: laender-archive.mjs [--prune | --prune-lists [--apply <id>]]; not understood: ${args.join(' ')}` })
  /** @type {'prune' | 'prune-lists' | null} */
  let job = null
  /** @type {string | null} */
  let apply = null
  for (let i = 0; i < args.length; i++) {
    const arg = /** @type {string} */ (args[i])
    const next = args[i + 1]
    if ((arg === '--prune' || arg === '--prune-lists') && !job) job = arg === '--prune' ? 'prune' : 'prune-lists'
    else if (arg === '--apply' && apply === null && next && !next.startsWith('-')) {
      apply = next
      i++
    } else if (arg.startsWith('--apply=') && apply === null && arg.length > '--apply='.length) apply = arg.slice('--apply='.length)
    else return usage
  }
  if (job) return { job, apply }
  return apply === null ? { job: 'daily' } : usage
}

/** The command line: the daily run, a prune's dry run or its removal (see the head). */
async function run(args) {
  const command = parseArgs(args)
  if (command.job === 'usage') throw new Error(command.message)
  if (command.job === 'prune-lists') await pruneLists(DIR, command.apply)
  else if (command.job === 'prune' && command.apply !== null) await pruneApply(DIR, command.apply)
  else if (command.job === 'prune') await prunePlan(DIR)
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
