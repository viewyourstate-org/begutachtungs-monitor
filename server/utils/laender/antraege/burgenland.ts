/**
 * Burgenland's Landtag motions that carry a draft law (19.12.2026,
 * `docs/research/umsetzungsplan-landtag-initiativantraege.md`).
 *
 * THE REGISTER: the Landtag's Domino application on
 * `ltmobil.bgld-landtag.at`, one XPages view per period, „Vorlagen — nach
 * Zahl" (`VorlZahl_GPXXII.xsp`, `VorlZahl_GPXXIII.xsp`): Zahl, Vorlagenart,
 * Betreff, 30 rows a page, newest first. Motions are the Vorlagenart
 * „Klubvorlagen" (Initiativantrag, Selbständiger Antrag,
 * Dringlichkeitsantrag) and, in GP XXIII, „selbständige Anträge von
 * Ldt-Abgeordneten". Each row links the item
 * (`displayagt?OpenAgent&documentId=<unid>`): a header with „Eingebracht
 * von" and a timeline, Einbringung → Zuweisung an Ausschuss → Behandlung im
 * Ausschuss → Zuweisung an Landtag (with the Ausschussbericht) → Behandlung
 * im Landtag → Beschluss with the vote and, mostly, the passed text.
 *
 * THE LAW FILTER: a motion carries a draft law where its Betreff says it
 * asks for one, „… betreffend die Erlassung eines Gesetzes, mit dem …"
 * (`bgldLawTitle`), Initiativantrag and Selbständiger Antrag alike; a motion
 * „auf Fassung einer Entschließung" asks the Landesregierung and is none.
 * Measured on GP XXIII, 19.12.2026: 288 motions, 13 with a draft law.
 *
 * NO DEPUTY: the Betreff opens with the movers' names („Initiativantrag der
 * Landtagsabgeordneten …, Kolleginnen und Kollegen betreffend …"); the title
 * kept is the law's own, from after „Erlassung eines". The Klubs come from
 * the header's links to the Klubs (`/organe/abgeordnete/#c…`); a link to a
 * deputy's own page is not a Klub and is dropped (`legal.md`, „A holder of
 * public office is named …").
 *
 * PAGING: the next page only by a postback of the pager's numbered link
 * (as Burgenland's drafts, `../burgenland.ts`). The session rides in the
 * URL, `?SessionID=` as the page names it for a client without cookies
 * (measured 19.12.2026: a postback without the cookie turned GP XXII to
 * page 2), so the fetch keeps no cookie. It sends the form form-encoded
 * (`AntragFetchInit.form`).
 *
 * COST OF A COLD READ (19.12.2026): GP XXIII 14 pages and 13 items, GP XXII
 * about 38 pages (2.033 Zahlen at 30 rows for some 57 of them) and its law
 * motions' items; some 125 requests, at one per host every few seconds
 * about ten minutes. GP XXII is closed: its list and every item in a final
 * state no longer change.
 *
 * THE JOIN TO RIS (`idOfRoute`): RIS names Burgenland's route by the
 * motion's Beilage („Initiativantrag: 2755"), which the register shows
 * nowhere but inside the Ausschussbericht's PDF. What both name is the
 * Ausschussbericht's Beilage: RIS „Ausschussbericht: 2770", the item „ab
 * 2770 (zahl 22 - 2004).pdf" (`BgldItem.report`). So `idOfRoute`
 * answers null and the join goes by that number: the motion carries it as
 * a key (`LandAntragRead.joinKeys`), the route names it (`routeKeys`).
 * Measured on GP XXIII, 7 of 9 laws RIS routes to a motion tie to one; the
 * other two are a Regierungsvorlage RIS calls an Antrag and a report number
 * that differs.
 *
 * THE GATE: a view must carry its heading and its three columns, an item
 * its „BGLD Timeline" and „Vorlage <Zahl>"; a motion's row without Zahl or
 * link, or an item without a dated step, is an entry that cannot be read.
 *
 * NOT READ: the periods before GP XXII (their views list by Betreff, not
 * read); the Landesgesetzblatt (the register names none).
 */
import type { LandAntragState, LandLawRoute } from '#shared/types'
import { safeExternalUrl } from '#shared/utils/safeExternalUrl'
import { decodeEntities } from '../../parliament/htmlText'
import { LandEntryError, LandSourceError } from '../gate'
import { attr, hiddenInputs, pageForms } from '../session'
import { antragIdOf, clubsOf, htmlText as text, isLawMotionTitle, joinKeyOf, LandAntragNotFollowedError, type AntragFetch, type AntragFetchInit, type LandAntragRead, type LandAntragReader } from './common'

export const BGLD_LANDTAG_ORIGIN = 'https://ltmobil.bgld-landtag.at'
const BASE = `${BGLD_LANDTAG_ORIGIN}/vorlagen.nsf`

/**
 * The periods the register has a view „nach Zahl" for. The bounds only pick
 * the views a span needs and are generous: from the election day to past the
 * next period's first sitting.
 */
export const BGLD_PERIODS: readonly { name: string; view: string; from: string; to: string | null }[] = [
  { name: 'XXII', view: 'VorlZahl_GPXXII.xsp', from: '2020-01-26', to: '2025-03-31' },
  { name: 'XXIII', view: 'VorlZahl_GPXXIII.xsp', from: '2025-01-19', to: null },
]

/** „22 - 2004" (GP XXII), „2100-0679" (GP XXIII). */
// „22 - 992": the XXII. period's numbers below 1000 have three digits (19.12.2026, found by the measurement).
const NUMBER_RE = /^(?:\d{2} - \d{1,4}|\d{4}-\d{4})$/

/** The Vorlagenarten that hold motions of the Klubs and of deputies. */
const MOTION_KINDS = /^(?:Klubvorlagen|selbständige Anträge von Ldt-Abgeordneten)$/

/** A view's pages at most, against a pager that never ends (GP XXII has about 38). */
const MAX_PAGES = 80

export function bgldViewUrl(view: string): string {
  return `${BASE}/${view}`
}

export function bgldItemUrl(unid: string): string {
  return `${BASE}/displayagt?OpenAgent&documentId=${unid.toUpperCase()}`
}

export interface BgldRow {
  /** As the register writes it: „22 - 2004". */
  number: string
  kind: string
  betreff: string
  unid: string
}

/**
 * One page of a view → its rows. Throws `LandSourceError` where the page is
 * not the view, `LandEntryError` where a motion's row cannot be read. A row
 * with neither Zahl nor Vorlagenart nor Betreff (one stands atop GP XXII's
 * view, 19.12.2026) is an empty document and no entry.
 */
export function parseBgldView(html: string): BgldRow[] {
  if (!/<h1 class="parlmatview">Vorlagen (?:&#8212;|—) nach Zahl<\/h1>/.test(html) || !/>Zahl<\/span>[\s\S]*>Vorlagenart<\/span>[\s\S]*>Betreff<\/span>/.test(html)) {
    throw new LandSourceError('bgld', 'Ansicht „Vorlagen — nach Zahl" fehlt')
  }
  const out: BgldRow[] = []
  for (const [, row] of html.matchAll(/<tr role="row">([\s\S]*?)<\/tr>/g)) {
    const cells = [...row!.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]!)
    if (cells.length !== 3) continue
    const [number, kind, betreff] = cells.map(text) as [string, string, string]
    if (!number && !kind && !betreff) continue
    if (!MOTION_KINDS.test(kind)) continue
    const unid = /documentId=([0-9A-Fa-f]{32})['"]/.exec(cells[2]!)?.[1]
    if (!NUMBER_RE.test(number) || !unid || !betreff) throw new LandEntryError('bgld', `Antrag ohne lesbare Zahl, Link oder Betreff: ${number || '?'}`)
    out.push({ number, kind, betreff, unid: unid.toUpperCase() })
  }
  return out
}

/**
 * The session a view names for a client without cookies, from its first
 * page (the later pages, answers to a postback, carry it no more).
 */
export function bgldSessionId(html: string): string | null {
  return /\?SessionID=([0-9A-Fa-f]+)"/.exec(html)?.[1] ?? null
}

/**
 * The postback that turns a view to its next page, or null on its last: the
 * pager's numbered link to the page after the current one, sent with the
 * form's hidden fields, to the form's action with the session in the URL.
 */
export function bgldAntragNextPage(html: string, pageUrl: string, sessionId: string): { url: string; init: AntragFetchInit } | null {
  const current = Number(/class="[^"]*xspCurrentItem[^"]*">(\d+)</.exec(html)?.[1] ?? 0)
  const next = [...html.matchAll(/<a\b[^>]*\sid="([^"]*pager1__Group__lnk__\d+)"[^>]*>/g)].find((m) => attr(m[0], 'title') === `Zu Seite ${current + 1}`)
  if (!current || !next) return null
  const form = pageForms(html).find((f) => f.body.includes(next[1]!))
  if (!form) return null
  const fields = hiddenInputs(form.body)
  fields.set(form.name, form.name)
  fields.set('$$xspsubmitid', decodeEntities(next[1]!))
  fields.set('$$xspexecid', '')
  fields.set('$$xspsubmitvalue', '')
  fields.set('$$xspsubmitscroll', '0|0')
  const url = new URL(form.action, pageUrl)
  url.search = `?SessionID=${sessionId}`
  return { url: url.href, init: { method: 'POST', form: fields } }
}

/** The page a view shows, by its pager; 0 where it names none. */
export function bgldPageNumber(html: string): number {
  return Number(/class="[^"]*xspCurrentItem[^"]*">(\d+)</.exec(html)?.[1] ?? 0)
}

/**
 * The law a motion's Betreff asks the Landtag to pass, as its title („Gesetz,
 * mit dem das Burgenländische Raumplanungsgesetz 2019 geändert wird"), or
 * null where it asks for none. Never the movers: only what follows
 * „Erlassung eines" is kept. The blank the motion leaves for the day
 * („Gesetzes vom …………") is dropped.
 */
export function bgldLawTitle(betreff: string): string | null {
  const t = betreff.replace(/\s+/g, ' ').trim()
  const m = /\b(?:betreffend|auf) (?:die )?Erlassung (?:eines|des) ((?:Landes)?(?:[Vv]erfassungs)?[Gg]esetzes)\b,? ?(.*)$/.exec(t)
  if (m) {
    const law = m[1]!.replace(/es$/, '')
    const kind = law[0]!.toUpperCase() + law.slice(1)
    const rest = m[2]!.replace(/^vom [.…\s]*,? ?/, '').trim()
    if (!rest) return null
    return /^mit (?:dem|der)\b/.test(rest) ? `${kind}, ${rest}` : `${kind} ${rest}`
  }
  const after = /\bbetreffend (.*)$/.exec(t)?.[1]?.trim()
  return after && isLawMotionTitle(after) ? after : null
}

export interface BgldStep {
  date: string
  title: string
  /** The step's description, as text. */
  text: string
  /** Its documents: link text and absolute URL. */
  links: { label: string; url: string }[]
  /** Its bold text, where it has one: the vote's result at a Beschluss. */
  bold: string | null
}

function stepLinks(html: string, pageUrl: string): BgldStep['links'] {
  const out: BgldStep['links'] = []
  for (const [, href, label] of html.matchAll(/<a\b[^>]*href=['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/g)) {
    const url = safeExternalUrl(new URL(decodeEntities(href!), pageUrl).href)
    if (url && /\$File\//.test(url)) out.push({ label: text(label!), url })
  }
  return out
}

/**
 * The item's timeline, in the page's order. A step the register leaves
 * empty — no title, no description — is no step: item 22 - 1498 prints one
 * between the committee and its report, its icon „-" and its `<h2>` never
 * closed (19.12.2026). A step with text but no title or day stays, and
 * `parseBgldItem` refuses it.
 */
export function bgldSteps(html: string, pageUrl: string): BgldStep[] {
  return html
    .split(/<div class="timeline__event__date">/)
    .slice(1)
    .map((part) => {
      const date = /^\s*(\d{4}-\d{2}-\d{2})\s*<\/div>/.exec(part)?.[1] ?? ''
      const title = text(/<h2>([\s\S]*?)<\/h2>/.exec(part)?.[1] ?? '')
      const desc = /timeline__event__description['"]>([\s\S]*)$/.exec(part)?.[1] ?? ''
      return { date, title, text: text(desc), links: stepLinks(desc, pageUrl), bold: text(/<b>([\s\S]*?)<\/b>/.exec(desc)?.[1] ?? '') || null }
    })
    .filter((s) => s.title || s.text)
}

/**
 * The Klubs of Burgenland's Landtag in the XXII. and XXIII. period, as the
 * register writes them (the items' links to the Klubs, 19.12.2026): the
 * only names a vote's label may carry (`bgldVoteLabel`).
 */
export const BGLD_KLUBS: ReadonlySet<string> = new Set(['FPÖ', 'GRÜNE', 'SPÖ', 'ÖVP'])

const VOTE_RE = /^((?:einstimmig |mehrheitlich )?(angenommen|abgelehnt))\b(.*)$/i
const VOTE_KLUBS_RE = /^:\s*(.+?)\s+gegen\s+(.+)$/

/**
 * A Beschluss's result → its outcome and the label the page may carry
 * (`laender.md`, „A Landtag's vote stands in the record's words"): only
 * the forms read pass. A vote word („angenommen", „mehrheitlich
 * abgelehnt"), and after it „: SPÖ; GRÜNE gegen FPÖ; ÖVP" only where every
 * name is a Klub (`BGLD_KLUBS`); anything else after the vote word is
 * dropped, never shown. Null where the result opens with no vote word.
 */
export function bgldVoteLabel(result: string): { state: 'decided' | 'rejected'; label: string } | null {
  const m = VOTE_RE.exec(result.replace(/\s+/g, ' ').trim())
  if (!m) return null
  const state = m[2]!.toLowerCase() === 'angenommen' ? 'decided' : 'rejected'
  const klubs = VOTE_KLUBS_RE.exec(m[3]!.trim())
  const known = (list: string) => list.split(/;\s*/).every((k) => BGLD_KLUBS.has(k.trim()))
  return { state, label: klubs && known(klubs[1]!) && known(klubs[2]!) ? `${m[1]}: ${klubs[1]} gegen ${klubs[2]}` : m[1]! }
}

/**
 * A motion's state from the last step of its timeline, in the register's
 * words. „Vertagungsgrund: …" is the committee adjourning; „Zuweisung an
 * Landtag" the committee's report, which dates `committee` also where the
 * plenary's treatment („Behandlung im Landtag") followed without a
 * Beschluss yet; without the report's step such a motion is `open`. A
 * Beschluss says „angenommen" or „abgelehnt" (`bgldVoteLabel`), anything
 * else is `unknown` with the step's name alone. A step the reader does not
 * know is `unknown`, never guessed.
 */
export function bgldState(steps: readonly BgldStep[]): { state: LandAntragState; stateLabel: string; stateDate: string } {
  const last = steps[steps.length - 1]
  if (!last) return { state: 'unknown', stateLabel: '', stateDate: '' }
  const at = (state: LandAntragState, stateLabel = last.title, stateDate = last.date) => ({ state, stateLabel, stateDate })
  if (/^Beschluss\b/.test(last.title)) {
    const result = last.bold ?? /Abstimmungsergebnis: ([^()]+?)(?: \(|$)/.exec(last.text)?.[1]?.trim() ?? ''
    const vote = bgldVoteLabel(result)
    return vote ? at(vote.state, vote.label) : at('unknown', 'Beschluss')
  }
  if (/zurückgezogen|^Zurückziehung\b/i.test(last.title)) return at('withdrawn')
  if (/^(?:Zuweisung an Landtag|Behandlung im Landtag)\b/.test(last.title)) {
    const report = [...steps].reverse().find((s) => /^Zuweisung an Landtag\b/.test(s.title))
    return report ? at('committee', report.title, report.date) : at('open')
  }
  if (/^(?:Einbringung|Zuweisung an Ausschuss|Behandlung im Ausschuss|Vertagungsgrund)\b/.test(last.title)) return at('open')
  return at('unknown')
}

export interface BgldItem {
  antrag: LandAntragRead
  /**
   * The Beilage of the Ausschussbericht, as its file names it („ab 2770
   * (zahl 22 - 2004).pdf" → „2770"); null before the committee reported.
   * RIS names the same number in `Ausschussbericht`: the key of the join.
   */
  report: string | null
}

/**
 * One item's page → the motion. Throws `LandSourceError` where the page is
 * not the register's item, `LandEntryError` where it is another item's or
 * has no dated step.
 */
export function parseBgldItem(html: string, row: BgldRow, period: string): BgldItem {
  const url = bgldItemUrl(row.unid)
  // Older items (22 - 859 of 2021) answer with a script that sends the browser on to the register's
  // old page form, which this reader does not read (19.12.2026): the register's item, our gap.
  if (/document\.location\.replace\('Vorlage\.xsp\?action=openDocument/.test(html)) throw new LandEntryError('bgld', `Gegenstand ${row.number} nur in der alten Seitenform`)
  if (!/<title>BGLD Timeline<\/title>/.test(html)) throw new LandSourceError('bgld', `Seite eines Gegenstands erwartet: ${row.number}`)
  const heading = text(/<h1>([\s\S]*?)<\/h1>/.exec(html)?.[1] ?? '')
  if (heading !== `Vorlage ${row.number}`) throw new LandEntryError('bgld', `Gegenstand ${row.number} zeigt „${heading}"`)
  const steps = bgldSteps(html, url)
  if (!steps.length || steps.some((s) => !s.date || !s.title)) throw new LandEntryError('bgld', `Gegenstand ohne lesbare Zeitleiste: ${row.number}`)

  const header = /<div class="content-sub-header">([\s\S]*?)<div class="timeline">/.exec(html)?.[1] ?? ''
  const movers = /Eingebracht von:([\s\S]*?)<\/div>/.exec(header)?.[1] ?? ''
  const clubs = [...movers.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].filter(([, href]) => /\/organe\/abgeordnete\/#c\d+$/.test(href!)).map(([, , name]) => text(name!))

  const filed = steps.find((s) => s.title === 'Einbringung')
  const assigned = steps.find((s) => /^Zuweisung an Ausschuss: ./.test(s.title)) ?? steps.find((s) => /^Behandlung im Ausschuss: ./.test(s.title))
  const reported = steps.find((s) => s.title === 'Zuweisung an Landtag')
  const report = reported?.links.map((l) => /^ab (\d+) \(zahl /i.exec(l.label)?.[1]).find(Boolean) ?? null
  const { state, stateLabel, stateDate } = bgldState(steps)
  const decided = state === 'decided' ? steps[steps.length - 1]! : null
  const betreff = text(/<h2>([\s\S]*?)<\/h2>/.exec(/<div class="content-header">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '')?.[1] ?? '') || row.betreff
  const title = bgldLawTitle(betreff) ?? bgldLawTitle(row.betreff)
  if (!title) throw new LandEntryError('bgld', `Gegenstand ${row.number} trägt keinen Gesetzesentwurf mehr`)

  return {
    antrag: {
      land: 'bgld',
      id: antragIdOf(row.number),
      number: row.number,
      period: `${period}. GP`,
      title,
      date: filed?.date ?? '',
      clubs: clubsOf(clubs),
      state,
      stateLabel,
      stateDate,
      committee: assigned?.title.replace(/^[^:]+: /, '').trim() || null,
      url,
      lgbl: null,
      textUrl: filed?.links[0]?.url ?? null,
      decidedTextUrl: decided?.links[0]?.url ?? null,
      // The committee report's Beilage, the key RIS names (19.12.2026, `routeKeys`).
      ...(report ? { joinKeys: [joinKeyOf('report', period, report)] } : {}),
    },
    report,
  }
}

/** Whether a period's bounds overlap the span (ISO days, `null` open-ended). */
function overlaps(p: { from: string; to: string | null }, span: { from: string; to: string | null }): boolean {
  return (p.to === null || p.to >= span.from) && (span.to === null || p.from <= span.to)
}

/** One period's view, page by page, each page's motion rows as it is read. */
export async function* bgldViewPages(fetch: AntragFetch, view: string): AsyncGenerator<BgldRow[]> {
  const first = bgldViewUrl(view)
  let html = await fetch.text(first)
  const sessionId = bgldSessionId(html)
  if (!sessionId) throw new LandSourceError('bgld', `Ansicht ohne Sitzung: ${view}`)
  yield parseBgldView(html)
  for (let page = 1; page < MAX_PAGES; page++) {
    const next = bgldAntragNextPage(html, first, sessionId)
    if (!next) return
    html = await fetch.text(next.url, next.init)
    // A postback the server did not take answers with the first page again: never counted twice.
    if (bgldPageNumber(html) !== page + 1) throw new LandSourceError('bgld', `Seite ${page + 1} von ${view} nicht erreicht`)
    yield parseBgldView(html)
  }
  throw new LandSourceError('bgld', `Mehr als ${MAX_PAGES} Seiten: ${view}`)
}

/** Every motion row of one period's view. */
export async function readBgldView(fetch: AntragFetch, view: string): Promise<BgldRow[]> {
  const rows: BgldRow[] = []
  for await (const page of bgldViewPages(fetch, view)) rows.push(...page)
  return rows
}

/**
 * One period's law motions within the span. The view lists the newest
 * number first, and a number is given on arrival, so the first law motion
 * brought in before the span ends the read, pages and items alike
 * (19.12.2026): GP XXII runs back to 2020, and its items of 2021 and
 * earlier are on the register's old page form (`parseBgldItem`). One
 * brought in after the span's end is read and left out.
 */
async function readPeriod(fetch: AntragFetch, p: (typeof BGLD_PERIODS)[number], span: { from: string; to: string | null }): Promise<LandAntragRead[]> {
  const out: LandAntragRead[] = []
  for await (const page of bgldViewPages(fetch, p.view)) {
    for (const row of page) {
      if (bgldLawTitle(row.betreff) === null) continue
      const { antrag } = parseBgldItem(await fetch.text(bgldItemUrl(row.unid)), row, p.name)
      if (antrag.date && antrag.date < span.from) return out
      if (!(span.to && antrag.date > span.to)) out.push(antrag)
    }
  }
  return out
}

export const bgldAntragReader: LandAntragReader = {
  land: 'bgld',
  async read(fetch, span) {
    const periods = BGLD_PERIODS.filter((p) => overlaps(p, span))
    if (!periods.length) throw new LandAntragNotFollowedError('bgld', `die Anträge im Landtag vor der XXII. Gesetzgebungsperiode`)
    const out: LandAntragRead[] = []
    for (const p of periods) out.push(...(await readPeriod(fetch, p, span)))
    return out
  },
  /*
   * RIS's number for Burgenland is the motion's Beilage, which no page of
   * the register shows (see the head of this file): nothing ties it to a
   * motion by its own number. The committee report's Beilage does, which
   * RIS names beside the period (`routeKeys`, the motion's `joinKeys`).
   */
  idOfRoute() {
    return null
  },
  routeKeys(route: LandLawRoute) {
    return route.report && route.period ? [joinKeyOf('report', route.period, route.report)] : []
  },
}
