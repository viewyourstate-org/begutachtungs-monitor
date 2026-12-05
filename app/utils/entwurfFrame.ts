/**
 * The opening frame of „Der Entwurf":
 * the facts of the draft as a reader consults them, in the order of the
 * Entwurf station's line — „Ändert …" · „Wesentliche Auswirkungen" ·
 * „Setzt EU-Recht um" · „Führt aus" · „Setzt um" —, in the grey frame of
 * the box grammar, with
 * ONE credit line under its edge naming every source once.
 *
 * Pure: `EntwurfFrame.vue` renders what this returns.
 */
import type { AmendedLawsResponse, DraftDocument, EuRechtResponse, LandBundesrechtResponse, TraceLink } from '#shared/types'
import { citeLineDe } from '#shared/utils/citations'
import type { SourceItemParts } from '#shared/utils/provenance'
import { isSafeLinkHref } from '#shared/utils/safeExternalUrl'
import { bundesrechtRows, type BundesrechtRowView } from './bundesrecht'
import { euFactView } from './euRecht'
import { VORBLATT_DE, vorblattRowView, vorblattSourceLinks, type VorblattFact } from './vorblattView'

/** A row of the frame — `FactList`'s `Fact`, restated so this module stays free of `.vue` imports. */
export interface Fact {
  key: string
  title?: string
  text?: string
}

export interface EntwurfFrameView {
  facts: Fact[]
  /** The Bund rows by label: „Führt aus" (Grundsatzgesetze), „Setzt um" (Art.-15a agreements). */
  fuehrtAus: BundesrechtRowView[]
  setztUm: BundesrechtRowView[]
  /** A new law's own text, the value of „Neues Gesetz"; null where the row says it in words. */
  newLaw: NewLawText | null
}

/** The draft's „Gesetzestext", linked as the „Ändert" row links a law in force. */
export interface NewLawText {
  /** The document's title as published, „Gesetzestext". */
  title: string
  /** The PDF where there is one (the document as published), else the HTML. */
  url: string
  format: 'PDF' | 'HTML'
  /** „Gesetzestext zu Ministerialentwurf 120/ME XXVIII. GP, <PDF>", as the document list cites it. */
  cite: string | null
}

/**
 * „Neues Gesetz" without a text document to link, and the line under the link
 * where there is one. It claims nothing about law in force (23.11.2026): „ändert
 * kein geltendes Gesetz" stood here, and at least 14 of the 53 new laws of GP
 * XXVII–XXVIII repeal one (the Produkthaftungsgesetz in 151/ME XXVIII).
 */
export const NEW_LAW_DE = 'Der Gesetzestext des Entwurfs ist ein neues Gesetz.'

/**
 * The draft's own law text among its documents (20.11.2026). „Gesetzestext"
 * is the title Parliament gives it on a Ministerialentwurf and a
 * Regierungsvorlage alike (120/ME XXVIII, 352/ME XXVII, 250 d.B. XXVIII);
 * an Antrag publishes one document, the Antrag itself, and gets the row in
 * words. Exact or prefix match only: the titles are the ressorts' free text
 * (`DocumentList`'s hints match the same way).
 */
export function newLawText(documents: readonly DraftDocument[] | null | undefined, citeAs?: string | null): NewLawText | null {
  const doc = documents?.find((d) => d.title.trim().startsWith('Gesetzestext'))
  if (!doc) return null
  const safe = (type: 'pdf' | 'html') => doc.formats.find((f) => f.type === type && isSafeLinkHref(f.url)) ?? null
  const f = safe('pdf') ?? safe('html')
  if (!f) return null
  const title = doc.title.trim()
  return { title, url: f.url, format: f.type === 'pdf' ? 'PDF' : 'HTML', cite: citeAs ? citeLineDe(`${title} zu ${citeAs}`, f.url) : null }
}

/** Why no law in force is named, where the reader could not tell (`AmendedLawsResponse.unread`). */
const UNREAD_DE: Record<NonNullable<AmendedLawsResponse['unread']>, string> = {
  'no-text': 'Nicht lesbar: Der Monitor fand keinen Gesetzestext des Entwurfs, aus dem sich lesen ließe, welche Gesetze er ändert.',
  unnamed: 'Nicht lesbar: Welche Gesetze der Entwurf ändert, ließ sich aus seinem Text nicht lesen.',
}

/**
 * The rows. „Ändert" as before (`createsNewLaw`: „Neues Gesetz", its
 * Gesetzestext linked — „Geltendes Recht: Keines" until 20.11.2026, a row
 * that told the reader what the draft is not and hid what it is, its text,
 * in the folded „Dokumente"; `unread`: „Geltendes Recht: Nicht lesbar");
 * „Wesentliche Auswirkungen", the Vorblatt's own heading, on a federal
 * draft whose Vorblatt answer is there — a reading or a gap, never while it
 * is on its way (03.12.2026, `vorblattView.ts`);
 * the EU marker's own words as the label („Setzt EU-Recht um", „Begleitet
 * EU-Verordnungen", „Begleitet eine EU-Richtlinie"), only with a named act
 * — without one the station says it, and a row would only repeat it; „Führt
 * aus" and „Setzt um" on a Land's draft, named acts only.
 */
export function entwurfFrameView(input: { laws?: AmendedLawsResponse | null; vorblatt?: VorblattFact | null; eu?: EuRechtResponse | null; bundesrecht?: LandBundesrechtResponse | null; carried?: CarriedDraftsView | null; documents?: readonly DraftDocument[] | null; citeAs?: string | null }): EntwurfFrameView {
  const facts: Fact[] = []
  // An Initiativantrag's consulted draft first (decision 9 of 14.11.2026):
  // where the text came from, before what it changes.
  if (input.carried) facts.push({ key: 'begutachtet', title: input.carried.noun })
  const a = input.laws
  const newLaw = a?.createsNewLaw ? newLawText(input.documents, input.citeAs) : null
  if (a?.createsNewLaw) {
    facts.push({ key: 'neu', title: 'Neues Gesetz', text: NEW_LAW_DE })
  } else if (a?.laws.length) {
    facts.push({ key: 'recht', title: a.laws.length === 1 ? 'Ändert' : `Ändert ${a.laws.length} Gesetze` })
  } else if (a?.unread) {
    // A gap is said, never left as an absent row (14.11.2026): „neues
    // Gesetz" needs evidence, and without a law named the frame vanished.
    facts.push({ key: 'recht-offen', title: 'Geltendes Recht', text: UNREAD_DE[a.unread] })
  }
  if (vorblattRowView(input.vorblatt)) facts.push({ key: 'wirkungen', title: VORBLATT_DE.title })
  const eu = euFactView(input.eu)
  if (eu?.acts.length) facts.push({ key: 'eu', title: eu.lead })
  const rows = bundesrechtRows(input.bundesrecht)
  const fuehrtAus = rows.filter((r) => r.key.startsWith('gg'))
  const setztUm = rows.filter((r) => r.key.startsWith('va'))
  if (fuehrtAus.length) facts.push({ key: 'fuehrt-aus', title: 'Führt aus' })
  if (setztUm.length) facts.push({ key: 'setzt-um', title: 'Setzt um' })
  return { facts, fuehrtAus, setztUm, newLaw }
}

/** A sentence with links in it, read as a German enumeration („A, B und C"; `LinkedSentence`). */
export interface LinkedSentence {
  before: string
  links: { href: string; label: string }[]
  after: string
}

/**
 * The frame's row for an Initiativantrag or a committee's motion that
 * carries consulted drafts (`carriedDraftsDe`, 05.12.2026 for several).
 */
export interface CarriedDraftsView {
  /** „Ministerialentwurf" or „Ministerialentwürfe": the row's heading and the credit's word. */
  noun: string
  /** The drafts it carries whole, then those it holds a part of: one sentence each. */
  sentences: LinkedSentence[]
  /** Each draft with its two shares and whether the motion carries it whole, for the method note (`MethodEntwurfZuordnung`). */
  shares: { citation: string; draftShare: number; motionShare: number; whole: boolean }[]
}

export interface EntwurfFrameCredits {
  /**
   * What the rows read from RIS, one item, each name linked where the line
   * links its document: „Geltende Fassung, Vorblatt und Gesetzestext (RIS)",
   * the Vorblatt PDFs of „Wesentliche Auswirkungen" linked (03.12.2026).
   * Null where no row read RIS.
   */
  ris: SourceItemParts | null
  /** „Quellen:" before the items; the RIS item stands before them. */
  items: string[]
  /** The Land's documents the facts were read from, linked, once each — then „(Land Tirol)". */
  landDocs: TraceLink[]
  landPublisher: string | null
  /** „Verlinkt in der Fassung vom 01.10.2026" — which version the „Ändert" links open. */
  asOf: string | null
  /** The method texts the frame's „Methode" opens, in the rows' order: EU
   *  law where the frame shows it, Bund zu Land where it shows that — both
   *  where it shows both — and, on a motion's page, how its drafts were
   *  matched (05.12.2026). Ids, not text: `EntwurfFrame.vue` maps each to its
   *  component in `app/components/method/` (14.11.2026; a /so-funktionierts
   *  anchor before, which could name only one of the two). */
  methods: EntwurfFrameMethod[]
}

/** A method text of the frame (`MethodEuRecht`, `MethodBundLand`, `MethodEntwurfZuordnung`). */
export type EntwurfFrameMethod = 'eu-recht' | 'bund-land' | 'antrag-zuordnung'

/** The one credit line under the frame: every source the rows read, once. */
export function entwurfFrameCredits(input: { laws?: AmendedLawsResponse | null; vorblatt?: VorblattFact | null; eu?: EuRechtResponse | null; bundesrecht?: LandBundesrechtResponse | null; carried?: CarriedDraftsView | null; publisher?: string | null }, view: EntwurfFrameView): EntwurfFrameCredits {
  const shows = (key: string) => view.facts.some((f) => f.key === key)
  const ris: SourceItemParts['names'] = []
  const has = (what: string) => ris.some((n) => n.what === what)
  if (shows('recht')) ris.push({ what: 'Geltende Fassung' })
  // The Vorblatt PDFs „Wesentliche Auswirkungen" read, linked; the EU fact
  // reads the same PDFs and names no second „Vorblatt".
  const vorblaetter = shows('wirkungen') && !input.publisher ? vorblattSourceLinks(input.vorblatt) : []
  for (const v of vorblaetter) ris.push({ what: v.label, href: v.url })
  const eu = shows('eu') ? euFactView(input.eu) : null
  // A Bund draft's EU fact reads RIS documents; a Land's reads the Land's own (`input.publisher`).
  if (eu && !input.publisher) {
    for (const s of eu.sources) {
      if (s.publisher !== 'ris' || has(s.what) || (s.what === VORBLATT_DE.source && vorblaetter.length)) continue
      ris.push({ what: s.what })
    }
  }
  const bundShown = shows('fuehrt-aus') || shows('setzt-um')
  if (bundShown && (input.bundesrecht?.findings ?? []).some((f) => f.risUrl)) ris.push({ what: 'Bundesgesetzblatt' })
  const items = [
    ...(eu?.deadlines.length ? ['Fristen (EUR-Lex)'] : []),
    // The documents list is Parliament's (`DraftDetail.documents`).
    ...(view.newLaw ? [`${view.newLaw.title} (Parlament)`] : []),
    // The drafts an Antrag carries are matched by wording (`motionPath.ts`):
    // Parliament links neither way, and the credit says so — in the row's
    // own word, „Ministerialentwurf" or „Ministerialentwürfe".
    ...(shows('begutachtet') && input.carried ? [`${input.carried.noun} über den Wortlaut zugeordnet, das Parlament verweist nicht darauf`] : []),
  ]
  const landDocs: TraceLink[] = []
  if (input.publisher) {
    for (const s of [...(eu ? input.eu?.sources ?? [] : []), ...(bundShown ? input.bundesrecht?.sources ?? [] : [])]) {
      if (!landDocs.some((d) => d.url === s.url && d.label === s.label)) landDocs.push(s)
    }
  }
  return {
    ris: ris.length ? { names: ris, tag: ' (RIS)' } : null,
    items,
    landDocs,
    landPublisher: landDocs.length ? input.publisher ?? null : null,
    asOf: shows('recht') ? input.laws?.asOf ?? null : null,
    methods: [
      ...(eu ? ['eu-recht' as const] : []),
      ...(bundShown ? ['bund-land' as const] : []),
      // How an Antrag's drafts were matched, each with its share (05.12.2026).
      ...(shows('begutachtet') && input.carried ? ['antrag-zuordnung' as const] : []),
    ],
  }
}
