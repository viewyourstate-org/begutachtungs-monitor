/**
 * Oberösterreich's Verordnungsentwürfe (22.10.2026; the archive since
 * 26.12.2026), on plain pages of the Land's CMS: the running list
 * (`35986.htm`) and an archive of closed ones (`190602.htm`), one page per
 * year since 2017. Both are built alike: a draft is an entry with its PDF
 * and „Begutachtungsfrist: …" in grey, and its Erläuterungen, Anlagen and
 * plans are entries nested below it. No page of its own and no number: the
 * CMS's link id is the key (`ooe-v<id>`).
 *
 * WHAT TELLS A DRAFT is the nesting, not the Frist: 18 of the archive's 151
 * entries have none, and read as „a document of the draft before" they
 * would have been lost.
 *
 * THE GATE. The running list and the archive's pages are held to their own
 * headings, the archive's years to an unbroken run, and a page to its own
 * traces: every `link_` entry read, every „Begutachtungsfrist" placed.
 *
 * AN ADDRESS IS NO DOCUMENT. The Land files a new draft's PDF under a name
 * already in use, and the old draft's link then opens the new one's text
 * (`ooeVerordnungDrafts`).
 */
import type { LandConsultation, LandDocument, LandDraftDetail, LandStatement } from '#shared/types'
import { safeExternalUrl } from '#shared/utils/safeExternalUrl'
import { decodeEntities } from '../parliament/htmlText'
import { LandEntryError, LandSourceError } from './gate'
import { lgblWords } from './lgblSearch'
import { OOE_SITE, ooeDayIn, ooeFristOf, ooeText } from './oberoesterreich'
import { landStatement, namedSubmitter, statementLabel, submitterOfLabel } from './statements'
import { SAME_TITLE_JACCARD, titleJaccard } from './vorlageMatch'

export const OOE_VERORDNUNGEN = `${OOE_SITE}35986.htm`
export const OOE_VERORDNUNGEN_ARCHIV = `${OOE_SITE}190602.htm`
/** The archive's first year; the Land says „seit September 2017" and keeps entries back to that January. */
const FIRST_YEAR = 2017

export const OOE_VERORDNUNG_ID_RE = /^v(\d{1,9})$/

interface OoeFile extends LandDocument {
  /** The CMS's link id: rises with every entry the Land sets, so it says which of two entries at one address came later. */
  linkId: number
}

/** A draft as a page lists it, plain data so that a year can be held parsed. */
export interface OoeVerordnungEntry {
  linkId: number
  title: string
  deadline: string | null
  /** The Land's „Hinweis: …" under the entry, without that word. */
  note: string | null
  files: OoeFile[]
  /** The page that lists it. */
  page: string
  archived: boolean
}

export interface OoeVerordnung {
  draft: LandConsultation
  note: string | null
  /** The documents whose address holds another draft's file today, by title; a Stellungnahme's title never. */
  replaced: string[]
  /** A revised version among the documents (`LandDraftDetail.revision`). */
  revision: LandDraftDetail['revision'] | null
  /** The Stellungnahmen the Land files among the documents; none of its 148 drafts had one on 26.12.2026. */
  statements: LandStatement[]
  page: string
}

interface ListItem { linkId: number; url: string; title: string; grey: string; frist: string | null; nested: ListItem[] }

const ENTRY_OPEN_RE = /<li\b[^>]*\bid="link_(\d+)"[^>]*>/
const TOKEN_RE = new RegExp(`${ENTRY_OPEN_RE.source}|<li\\b[^>]*>|</li>`, 'g')

function itemOf(linkId: number, html: string): Omit<ListItem, 'nested'> {
  const href = /<a\b[^>]*\bhref="([^"]+)"/.exec(html)?.[1]
  const url = href ? safeExternalUrl(new URL(decodeEntities(href), OOE_SITE).href) : null
  const title = ooeText(/<span class="ooe-ueberschrift-link">([\s\S]*?)<\/span>/.exec(html)?.[1] ?? '')
  if (!url || !title) throw new LandEntryError('ooe', `Verordnungseintrag ${linkId} ohne ${url ? 'Titel' : 'Dokument'}`)
  const grey = /<p class="grau"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? ''
  return { linkId, url, title, grey: ooeText(grey), frist: ooeFristOf(grey) }
}

/** Every `link_` entry of a page, the entries inside it nested in it. */
function itemsOf(html: string): ListItem[] {
  const top: ListItem[] = []
  /** The open `<li>`s, outermost first; null for one that is no entry. */
  const open: (ListItem | null)[] = []
  const tokens = [...html.matchAll(TOKEN_RE)]
  tokens.forEach((token, i) => {
    if (token[0] === '</li>') {
      open.pop()
      return
    }
    if (!token[1]) {
      open.push(null)
      return
    }
    const item: ListItem = { ...itemOf(Number(token[1]), html.slice(token.index + token[0].length, tokens[i + 1]?.index)), nested: [] }
    const parent = open.find((o) => o !== null)
    if (parent) parent.nested.push(item)
    else top.push(item)
    open.push(item)
  })
  return top
}

/** The Land's remark opens so. */
const NOTE_RE = /^Hinweis:\s*/
/** „Hinweis: Überarbeitete Version der nachstehend angeführten Verordnung": of the entry right after it. */
const REVISES_NEXT_RE = /^Überarbeitete Version der nachstehend angeführten Verordnung/
/** „… der Verordnung, die bis zum 10. Mai 2022 in Begutachtung war.": of a draft the page does not list. */
const REVISES_UNTIL_RE = /^Überarbeitete Version der Verordnung, die bis zum .+ in Begutachtung war/
const DRAFT_DE = 'Entwurf'
const REVISED_DE = ' (überarbeitete Version)'

/**
 * A page's drafts. `archived`: whether an entry may lack its Frist — the
 * archive has such, the running list has none, and one there cannot be said
 * to be open or closed, so it refuses the page.
 */
function entriesOf(html: string, page: string, archived: boolean): OoeVerordnungEntry[] {
  const items = itemsOf(html)
  // A Frist in a form not read, or under a nested entry, is a draft about to be lost.
  const fristen = html.match(/Begutachtungsfrist/g)?.length ?? 0
  const placed = items.filter((i) => i.frist).length
  if (fristen !== placed) throw new LandEntryError('ooe', `${fristen} Fristen auf ${page}, ${placed} gelesen`)

  const out: OoeVerordnungEntry[] = []
  /** Revised versions of the entry that comes next. */
  let revisions: ListItem[] = []
  const files = (item: ListItem, suffix = ''): OoeFile[] => [
    { title: `${DRAFT_DE}${suffix}`, url: item.url, linkId: item.linkId },
    ...item.nested.map((n) => ({ title: `${n.title}${suffix}`, url: n.url, linkId: n.linkId })),
  ]
  const add = (item: ListItem, revised: ListItem[] = []) => {
    const rest = item.grey.replace(/Begutachtungsfrist:\s*\d{1,2}\.\s*[\p{L}]+\s+\d{4}/u, '').trim()
    // Two entries give their short title here, in the brackets the others close their title with.
    const short = /^\([^)]+\)$/.exec(rest)?.[0]
    const note = NOTE_RE.test(rest) ? rest.replace(NOTE_RE, '') || null : null
    // Printed as the Land's words, so only what the Land opens as its remark: anything else may name a person. Said by its entry alone.
    if (rest && !short && !note) console.warn(`[laender] ooe Verordnungseintrag ${item.linkId}: Text neben der Frist, der kein Hinweis ist, nicht übernommen`)
    const isRevision = note !== null && REVISES_UNTIL_RE.test(note)
    const own = files(item, isRevision ? REVISED_DE : '')
    const urls = new Set(own.map((f) => f.url))
    out.push({
      linkId: item.linkId,
      title: short ? `${item.title} ${short}` : item.title,
      deadline: item.frist ?? (isRevision ? ooeDayIn(note) : null),
      note,
      files: [...own, ...revised.flatMap((r) => files(r, REVISED_DE)).filter((f) => !urls.has(f.url) && !!urls.add(f.url))],
      page,
      archived,
    })
  }
  for (const item of items) {
    if (!item.frist && REVISES_NEXT_RE.test(item.grey.replace(NOTE_RE, ''))) {
      revisions.push(item)
      continue
    }
    const words = lgblWords(item.title)
    const ofThis = revisions.filter((r) => titleJaccard(lgblWords(r.title), words) >= SAME_TITLE_JACCARD)
    for (const r of revisions) if (!ofThis.includes(r)) add(r)
    revisions = []
    add(item, ofThis)
  }
  for (const r of revisions) add(r)
  const undated = archived ? undefined : out.find((e) => !e.deadline)
  if (undated) throw new LandEntryError('ooe', `Verordnungseintrag ${undated.linkId} ohne Frist`)
  // Empty only where the page shows no trace of an entry.
  if (!out.length && html.includes('/Mediendateien/')) throw new LandSourceError('ooe', `Dokumente ohne Eintrag auf ${page}`)
  return out
}

const HEADING_RE = /<h1>([\s\S]*?)<\/h1>/
const headingOf = (html: string) => ooeText(HEADING_RE.exec(html)?.[1] ?? '')

/** The Land's list of running Begutachtungen; it keeps a draft for months after its Frist. */
export function parseOoeVerordnungen(html: string): OoeVerordnungEntry[] {
  if (headingOf(html) !== 'Begutachtungsentwürfe von Landesverordnungen') throw new LandSourceError('ooe', 'Verordnungsseite ohne ihre Überschrift')
  const entries = entriesOf(html, OOE_VERORDNUNGEN, false)
  if (!entries.length) throw new LandSourceError('ooe', 'Verordnungsseite ohne Eintrag')
  return entries
}

/**
 * The archive's page of years, newest first. An unbroken run back to the
 * first year, or the list is not whole; the running year's page may still
 * be missing (the Land opens one with the first draft it moves there).
 */
export function parseOoeArchivYears(html: string, today: string): { year: number; url: string }[] {
  if (headingOf(html) !== 'Archiv der Begutachtungsentwürfe von Landesverordnungen') throw new LandSourceError('ooe', 'Archiv der Verordnungen ohne seine Überschrift')
  const years = [...html.matchAll(/<h2><a\b[^>]*\bhref="(\/\d+\.htm)"[^>]*>\s*(20\d\d)\s*<\/a>/g)]
    .map((m) => ({ year: Number(m[2]), url: new URL(m[1]!, OOE_SITE).href }))
    .sort((a, b) => b.year - a.year)
  const thisYear = Number(today.slice(0, 4))
  const newest = years[0]?.year ?? 0
  const whole = newest >= thisYear - 1 && years.length === newest - FIRST_YEAR + 1 && years.every((y, i) => y.year === newest - i)
  if (!whole) throw new LandSourceError('ooe', `Archiv der Verordnungen mit den Jahren ${years.map((y) => y.year).join(', ') || '–'}`)
  return years
}

/** One year of the archive; `url` is the page's address. */
export function parseOoeArchivYear(html: string, year: number, url: string): OoeVerordnungEntry[] {
  if (headingOf(html) !== String(year) || !html.includes(`von Landesverordnungen im Jahr ${year}`)) throw new LandSourceError('ooe', `Archiv der Verordnungen ${year} ohne seine Überschrift`)
  return entriesOf(html, url, true)
}

/** The Entwurf and the Erläuterungen say which draft they belong to; two drafts for one place share a plan on purpose. */
const OF_ONE_DRAFT_RE = /^Entwurf\b|erläuter/i

/**
 * The entries as drafts, one per link id, the running list's first.
 *
 * AN OVERWRITTEN FILE. Where drafts with different Fristen link one address
 * as their Entwurf or their Erläuterungen, the file is the latest entry's:
 * read on 26.12.2026, „Verordnungsentwurf.pdf" held the draft for Amesschlag
 * (2026) and was still linked under the Fischlhamerau's of 2024. The others
 * lose the document (`replaced`), so that no page, no comparison and no
 * reading of EU law takes another draft's text for theirs. Drafts with the
 * same Frist share a file on purpose; two without one say nothing of the
 * kind. Two things cannot be seen here: an address overwritten by a draft no
 * list shows any more, and an old entry the Land changed in place, whose
 * file is then younger than its link id (ooe-v276206).
 */
export function ooeVerordnungDrafts(entries: readonly OoeVerordnungEntry[]): OoeVerordnung[] {
  const seen = new Set<number>()
  const drafts = entries.filter((e) => !seen.has(e.linkId) && !!seen.add(e.linkId))
  // A Stellungnahme is counted, never a document under its title: that may name who wrote it.
  const isStatement = (f: OoeFile) => statementLabel(f.title)
  const ofOneDraft = (f: OoeFile) => OF_ONE_DRAFT_RE.test(f.title) && !isStatement(f)
  const latest = new Map<string, { linkId: number; of: OoeVerordnungEntry }>()
  for (const e of drafts) {
    for (const f of e.files) {
      const held = latest.get(f.url)
      if (ofOneDraft(f) && (!held || f.linkId > held.linkId)) latest.set(f.url, { linkId: f.linkId, of: e })
    }
  }
  return drafts.map((e) => {
    const isReplaced = (f: OoeFile) => {
      if (!ofOneDraft(f)) return false
      const holder = latest.get(f.url)!.of
      return holder !== e && (e.deadline === null || holder.deadline !== e.deadline)
    }
    const statements = e.files.filter(isStatement)
    const documents = e.files.filter((f) => !isReplaced(f) && !isStatement(f)).map(({ title, url }) => ({ title, url }))
    const replaced = e.files.filter(isReplaced).map((f) => f.title)
    const has = (files: readonly { title: string }[], title: string) => files.some((f) => f.title === title)
    const revision = !has(documents, `${DRAFT_DE}${REVISED_DE}`) ? null : has(documents, DRAFT_DE) ? 'beside' as const : has(e.files, DRAFT_DE) ? null : 'alone' as const
    return {
      draft: {
        id: `ooe-v${e.linkId}`,
        land: 'ooe',
        kind: 'verordnung',
        title: e.title,
        startedAt: null,
        deadline: e.deadline,
        url: isReplaced(e.files[0]!) ? e.page : e.files[0]!.url,
        documents,
        active: false,
        ...(e.archived ? { fromArchive: true as const } : {}),
      },
      note: e.note,
      replaced,
      revision,
      statements: statements.map((f, i) => landStatement(namedSubmitter(submitterOfLabel(f.title)), f.url, e.page, i + 1)),
      page: e.page,
    }
  })
}
