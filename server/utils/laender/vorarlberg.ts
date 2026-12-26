/**
 * Vorarlberg's drafts in Begutachtung (30.10.2026).
 *
 * ONE hand-kept page of the Land's site (Liferay), „Aktuelle
 * Begutachtungsentwürfe/Stellungnahmemöglichkeit": under „Derzeit sind
 * folgende Begutachtungsverfahren zu einem Gesetzesentwurf im Gange" one
 * block per draft — the title as a heading, the „Begutachtungsentwurf", the
 * „Erläuternde Bemerkungen" and the „Kunsttext", and „Ende der
 * Begutachtungsfrist: 10. November 2026".
 *
 * WHAT IS MISSING: Verordnungen, for which the page is not the place
 * (`landListGapsDe`), the start of a Begutachtung, which the Land names
 * nowhere, and anything past the Frist: a draft leaves this page when its
 * Begutachtung ends. What became of it, and its Stellungnahmen, stand on
 * the Land's page per Gesetzesvorhaben (`vbgVorhaben.ts`, 26.12.2026),
 * which can open later than the draft does here: two running drafts of two
 * had none on that day (`VBG_STATEMENTS_GAP`).
 *
 * The „Kunsttext" is the Land's Textgegenüberstellung: one column, the law
 * in force with the draft's changes marked in it — its own first line reads
 * „Textgegenüberstellung (Kunsttext)". It is listed under that name, so the
 * page says the Land published one and the monitor does not read its form.
 *
 * THE NUMBER is the id of the draft's folder in the Land's document library,
 * `/documents/302033/34682067/…` → `34682067`: every document of a draft
 * lies in one folder of its own.
 *
 * THE GATE: the page must carry its heading; each block a Frist and a
 * document. One that fails makes Vorarlberg „nicht abrufbar".
 */
import type { LandConsultation, LandDocument } from '#shared/types'
import { gapDe } from '#shared/utils/gaps'
import { safeExternalUrl } from '#shared/utils/safeExternalUrl'
import { decodeEntities } from '../parliament/htmlText'
import type { UpstreamPolicy } from '../upstream/fetch'
import { landDate } from './draftKind'
import { LandEntryError, LandSourceError } from './gate'
import { pauseFile } from './pauseFile'
import { LandSession, SitePacer } from './session'

export const VBG_ORIGIN = 'https://vorarlberg.at'
export const VBG_LIST = `${VBG_ORIGIN}/-/aktuelle-begutachtungsverfahren`

/**
 * Every request to the Land's site, from every read in this process (its
 * lists, its pages and its documents): one every 1.5 s, where its
 * `robots.txt` asks for one a second, and six hours of silence after a 403,
 * whatever it was the answer to (26.12.2026).
 */
const VBG_PACER = new SitePacer(1_500, 6 * 60 * 60 * 1000, 60_000, pauseFile('vbg'))

export const isVbgUrl = (url: string): boolean => url.startsWith(`${VBG_ORIGIN}/`)

/** The one door to the Land's site. */
export async function readVbg(url: string, policy: UpstreamPolicy): Promise<Uint8Array<ArrayBuffer>> {
  return (await new LandSession(VBG_ORIGIN, policy, VBG_PACER).open(url)).bytes
}

/**
 * The page the Land links under every draft for a Stellungnahme. It is not
 * the form: it links on to it, one form for every draft, on the Land's form
 * server (`parseVbgFormUrl`).
 */
export const VBG_FORM = `${VBG_ORIGIN}/-/stellungnahme-begutachtungsentwurf`

const FORM_HOST = 'formulare.vorarlberg.gv.at'

/**
 * The form itself, read off `VBG_FORM`'s „Online-Formulare" (15.11.2026):
 * the door lands in the form, not one page before it (`docs/decisions/ui.md`,
 * „A door lands in the form"). Read, not written down: the address carries
 * the form server's ids (`pid`, `pn`), which the Land can change unannounced.
 * Null when the page links none — the door then stays on `VBG_FORM`, one
 * click short, never dead.
 *
 * The host is checked here, exactly, and not added to `UPSTREAM_HOSTS`: the
 * server never fetches the form, so the list of what it may be pointed at
 * stays as it is (the EUR-Lex precedent in `safeExternalUrl.ts`).
 */
export function parseVbgFormUrl(html: string): string | null {
  for (const [, href] of html.matchAll(/<a href="([^"]+)"/g)) {
    let url: URL
    try {
      url = new URL(decodeEntities(href!))
    } catch {
      continue
    }
    if (url.protocol === 'https:' && url.hostname === FORM_HOST && url.pathname.startsWith('/formularserver/')) return url.href
  }
  return null
}

export const VBG_NUMBER_RE = /^\d{4,10}$/

export const VBG_RETENTION = 'Das Land Vorarlberg führt nur laufende und kürzlich abgeschlossene Gesetzesvorhaben; wie lange ein abgeschlossenes stehen bleibt, sagt es nicht.'

/** A draft without a page per Gesetzesvorhaben: the Land's whole list was read, and it is not there. */
export const VBG_STATEMENTS_GAP = gapDe('notPublished', 'Stellungnahmen zu diesem Entwurf. Das Land veröffentlicht Stellungnahmen auf der Seite des Gesetzesvorhabens, und auf der Liste dieser Seiten steht der Entwurf noch nicht.')
/** The same while that list, a page of it or the draft's own does not answer. */
export const VBG_STATEMENTS_UNREAD = gapDe('unavailable', 'Stellungnahmen zu diesem Entwurf. Das Land veröffentlicht Stellungnahmen auf der Seite des Gesetzesvorhabens, und nicht alle diese Seiten sind gerade abrufbar.')
/** The same where every page answered, and one is not the page the reader knows. */
export const VBG_STATEMENTS_UNREADABLE = gapDe('unreadable', 'Stellungnahmen zu diesem Entwurf. Das Land veröffentlicht Stellungnahmen auf der Seite des Gesetzesvorhabens, und nicht alle diese Seiten konnte der Monitor lesen.')
/** Only the second law's page is left, which points to the first's for the Begutachtung (`furtherLaws`). */
export const VBG_STATEMENTS_GONE = gapDe('notPublished', 'Stellungnahmen zu diesem Entwurf. Das Land veröffentlicht sie auf der Seite des ersten Gesetzes aus diesem Entwurf, und die führt es nicht mehr.')
/** The page was read and lists none, but holds documents under a label the reader does not know: they could be some. */
export const VBG_STATEMENTS_UNCLEAR = gapDe('unreadable', 'ob das Land Stellungnahmen zu diesem Entwurf veröffentlicht. Die Seite des Gesetzesvorhabens führt Dokumente, deren Bezeichnung der Monitor nicht kennt.')

/** A piece of the Land's page as plain text. */
export function vbgText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
}

/** A document's path: its folder, which is the draft's number, and its file's name. */
export const VBG_DOCUMENT_RE = /^\/documents\/\d+\/(\d+)\/([^/?]+)/

/** What the monitor calls the Land's „Kunsttext". */
export const VBG_TGU_TITLE = 'Textgegenüberstellung (Kunsttext)'

/** „Ende der Begutachtungsfrist: 10. November 2026", in whatever elements the Land sets it. */
export function vbgDeadline(html: string): string | null {
  const day = /Ende der Begutachtungsfrist:\s*(?:<[^>]+>\s*)*([^<]+)</.exec(html)?.[1]
  return day ? landDate(decodeEntities(day).replace(/\u00a0/g, ' ')) : null
}

/** The page → every draft on it, running or — should the Land leave one standing — closed. */
export function parseVbgList(html: string): LandConsultation[] {
  const start = html.indexOf('Begutachtungsverfahren zu einem Gesetzesentwurf')
  if (start < 0) throw new LandSourceError('vbg', 'Überschrift der Begutachtungen fehlt')
  // The blocks end where the article does; the page's „Downloads" repeat the documents.
  const end = html.indexOf('class="contacts', start)
  // An empty heading under a title (`<h4>&nbsp;</h4>`, 06.11.2026) would split one entry in two.
  const body = html.slice(start, end > 0 ? end : undefined).replace(/<h4>(?:\s|&nbsp;)*<\/h4>/g, '')
  const out: LandConsultation[] = []
  for (const block of body.split(/<h4>/).slice(1)) {
    const title = vbgText(block.slice(0, block.indexOf('</h4>')))
    const deadline = vbgDeadline(block)
    const documents: LandDocument[] = []
    let folder: string | null = null
    for (const [, href, label] of block.matchAll(/<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
      const path = decodeEntities(href!)
      const id = VBG_DOCUMENT_RE.exec(path)?.[1]
      if (!id) continue
      folder ??= id
      const url = safeExternalUrl(new URL(path, VBG_ORIGIN).href)
      const name = vbgText(label!)
      if (url && name) documents.push({ title: /^Kunsttext$/i.test(name) ? VBG_TGU_TITLE : name, url })
    }
    if (!title || !deadline || !folder) throw new LandEntryError('vbg', `Eintrag nicht lesbar: ${title || '?'}`)
    out.push({
      id: `vbg-${folder}`,
      land: 'vbg',
      kind: 'gesetz',
      title,
      startedAt: null,
      deadline,
      url: VBG_LIST,
      documents,
      active: false,
    })
  }
  /* An empty list is an answer only where the article shows no entry at all
   * (09.12.2026): a Frist or a link into a numbered document folder under
   * the heading without an `<h4>` is an entry in a form the reader does not
   * know. An image is no trace: Liferay serves those from `/documents/` too. */
  if (!out.length && /Begutachtungsfrist|<a href="\/documents\/\d+\/\d+\//.test(body)) throw new LandEntryError('vbg', 'Liste ohne lesbaren Eintrag')
  return out
}
