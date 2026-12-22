/**
 * The words the page of a Vorlage, an Antrag, a committee's motion or a
 * motion of the Bundesrat uses for
 * what the item is (`VorlageDetail.itemKind`, 14.11.2026) — one table, so
 * the page's template carries no kind-specific copy of its own and a second
 * language replaces this file, not the template.
 *
 * „Ausschussantrag" is the one term for a committee's motion (decision 8 of
 * 14.11.2026): on the rail, in rows, in the address and on `/wege`.
 *
 * Pure module: no Nuxt auto-imports.
 */
import { gapDe } from '#shared/utils/gaps'
import type { BundesratMotionVariant, FilingClosedReason, ProcedureItemKind, RelatedItem, TreatyKind, VorlageDetail } from '#shared/types'
import { beilageCitationDe, buaCitationDe, rvCitationDe } from '#shared/utils/citations'
import { carriesDraft, sharePercentDe } from '#shared/utils/motionPath'
import { committeeMovedByDe, deputiesBylineDe } from '#shared/utils/clubs'
import { listDe } from './geltendeFassung'
import type { CarriedDraftsView, LinkedSentence } from './entwurfFrame'

export interface ItemKindCopy {
  /** The kind as a noun: the identity line, the title, and on the rail the
   *  third station of a Vorlage or the first fact of a motion's „Parlament"
   *  (16.11.2026, `vorlageStations`). */
  word: string
  /** Accusative with article, for „… zitieren" (`CiteButton`). */
  subject: string
  /** „Stellungnahme zum …" — the door's heading. */
  zum: string
  /** Whose documents (`DocumentList`): „Die Begründung des …". */
  author: string
  /** The heading of the item's own section, where it is a station of its
   *  rail — a Vorlage's or a treaty's third station (16.11.2026). A motion
   *  has none: it stands under „Im Parlament" (`noRvReasonDe`). */
  section: string | null
}

export const ITEM_KIND_DE: Readonly<Record<ProcedureItemKind, ItemKindCopy>> = {
  regierungsvorlage: { word: 'Regierungsvorlage', subject: 'Die Regierungsvorlage', zum: 'zur Regierungsvorlage', author: 'des Ministeriums', section: 'Die Regierungsvorlage' },
  initiativantrag: { word: 'Initiativantrag', subject: 'Den Antrag', zum: 'zum Antrag', author: 'der Antragsteller:innen', section: null },
  ausschussantrag: { word: 'Ausschussantrag', subject: 'Den Ausschussantrag', zum: 'zum Ausschussantrag', author: 'des Ausschusses', section: null },
  // The Bundesrat's own motion (`GABR`); a third's (`GABR13`) reads
  // `BUNDESRAT_DRITTEL_DE` through `itemCopyDe`.
  bundesratsantrag: { word: 'Gesetzesantrag des Bundesrates', subject: 'Den Gesetzesantrag', zum: 'zum Gesetzesantrag', author: 'des Bundesrates', section: null },
  // A treaty's Vorlage (`RVS`, step 5 of 14.11.2026); an Art.-15a-
  // Vereinbarung reads `VEREINBARUNG_15A_DE` through `itemCopyDe`.
  staatsvertrag: { word: 'Staatsvertrag', subject: 'Den Staatsvertrag', zum: 'zum Staatsvertrag', author: 'des Ministeriums', section: 'Der Staatsvertrag' },
}

/**
 * An agreement between the Bund and the Länder (Art. 15a B-VG; `VHG`
 * „RVS15", `treatyKindOf`): Parliament files it as „Regierungsvorlage:
 * Staatsvertrag", but it is no treaty with another state, so never
 * „Staatsvertrag" on its page.
 */
const VEREINBARUNG_15A_DE: ItemKindCopy = {
  word: 'Vereinbarung nach Art. 15a B-VG',
  subject: 'Die Vereinbarung',
  zum: 'zur Vereinbarung',
  author: 'des Ministeriums',
  section: 'Die Vereinbarung nach Art. 15a B-VG',
}

/**
 * A motion of a third of the Bundesrat's members (`GABR13`, § 21 Abs. 6
 * GO-BR): not the Bundesrat's own, so never „des Bundesrates". Parliament's
 * type says „Gesetzesantrag von einem Drittel der Mitglieder des
 * Bundesrates"; the kind word is the shorter „von Mitgliedern", the byline
 * says the third. The members are never named.
 */
const BUNDESRAT_DRITTEL_DE: ItemKindCopy = {
  word: 'Gesetzesantrag von Mitgliedern des Bundesrates',
  subject: 'Den Gesetzesantrag',
  zum: 'zum Gesetzesantrag',
  author: 'der Antragsteller:innen',
  section: null,
}

/** The words for an item, its variant included — what a page and a row say. */
export function itemCopyDe(d: { itemKind: ProcedureItemKind; variant?: BundesratMotionVariant | null; treatyKind?: TreatyKind | null }): ItemKindCopy {
  if (d.itemKind === 'staatsvertrag' && d.treatyKind === 'vereinbarung-15a') return VEREINBARUNG_15A_DE
  return d.itemKind === 'bundesratsantrag' && d.variant === 'drittel' ? BUNDESRAT_DRITTEL_DE : ITEM_KIND_DE[d.itemKind]
}

/**
 * Why a motion has no Regierungsvorlage, as the short reason after „keine"
 * on its rail's pale third station (16.11.2026, maintainer's decision): a
 * motion enters at „Parlament", as `/wege` and the list draw it, and the
 * third station says in a fact and its reason that the route has none —
 * the grammar of „ohne Begutachtung · kein Ministerialentwurf". Who moved
 * it, never a verdict. A motion of the Bundesrat whose variant is unknown
 * says only what both share, as its byline does (`itemBylineDe`). Null for
 * a Regierungsvorlage and a treaty's Vorlage: they are the third station.
 */
export function noRvReasonDe(d: { itemKind: ProcedureItemKind; variant?: BundesratMotionVariant | null }): string | null {
  switch (d.itemKind) {
    case 'initiativantrag': return 'Antrag von Abgeordneten'
    case 'ausschussantrag': return 'Antrag eines Ausschusses'
    case 'bundesratsantrag':
      return d.variant === 'drittel'
        ? 'Antrag von Mitgliedern des Bundesrates'
        : d.variant === 'bundesrat' ? 'Antrag des Bundesrates' : 'Antrag aus dem Bundesrat'
    default: return null
  }
}

/**
 * The sentence that stands where the door and the Stellungnahmen stand on
 * the other kinds, where Parliament takes none on the kind (`ItemFiling`).
 * Parliament's record of every treaty's Vorlage refuses them (its
 * `statementsstate` „9 …", 169 of 169 in GP XXVI–XXVIII); the page names
 * that record as its source (`FILING_CLOSED_SOURCE_DE`) rather than quoting
 * it — everything about Stellungnahmen is excluded from Parliament's
 * licence.
 */
export const FILING_CLOSED_DE: Readonly<Record<FilingClosedReason, string>> = {
  treaty: 'Zu Staatsverträgen nimmt das Parlament keine Stellungnahmen an.',
}

/** The same sentence for an item — an Art.-15a-Vereinbarung is no
 *  Staatsvertrag on its page, though Parliament files it as one (`RVS`). */
export function filingClosedDe(reason: FilingClosedReason, treatyKind: TreatyKind | null | undefined): string {
  return reason === 'treaty' && treatyKind === 'vereinbarung-15a'
    ? 'Zu Vereinbarungen nach Art. 15a B-VG nimmt das Parlament keine Stellungnahmen an.'
    : FILING_CLOSED_DE[reason]
}

/** The source line under `FILING_CLOSED_DE`: Parliament's record of the item. */
export function filingClosedSourceDe(citation: string): string {
  return `Quelle: Datensatz des Parlaments zu ${citation}`
}

/**
 * Who brought it in, as one sentence: the Ressort for a Vorlage, the clubs
 * of the movers for an Antrag, the committee for a committee's motion, the
 * Bundesrat or a third of its members for a motion of the Bundesrat —
 * never a deputy's or a member's name. A committee's motion and the
 * Bundesrat's never say „von der Bundesregierung": the government did not
 * bring them in. A motion of the Bundesrat whose variant is unknown says
 * only what both share.
 */
export function itemBylineDe(d: Pick<VorlageDetail, 'itemKind' | 'ministry' | 'moverClubs' | 'committee' | 'variant'>): string {
  if (d.itemKind === 'ausschussantrag') {
    const movedBy = committeeMovedByDe(d.committee)
    return `${movedBy.charAt(0).toUpperCase()}${movedBy.slice(1)} des Nationalrates`
  }
  if (d.itemKind === 'bundesratsantrag') {
    return d.variant === 'drittel'
      ? 'Eingebracht von einem Drittel der Mitglieder des Bundesrates'
      : d.variant === 'bundesrat'
        ? 'Eingebracht vom Bundesrat'
        : 'Eingebracht aus dem Bundesrat'
  }
  if (d.itemKind === 'initiativantrag') return deputiesBylineDe(d.moverClubs)
  // A Regierungsvorlage — and a treaty's Vorlage, which Parliament types
  // „Regierungsvorlage: Staatsvertrag" and a member of the government
  // submits (119, 388 d.B. XXVIII).
  return d.ministry ? `Eingebracht von der Bundesregierung, ${d.ministry}` : 'Eingebracht von der Bundesregierung'
}

/**
 * The citation a footnote uses: „RV 589 BlgNR 28. GP" for a Vorlage, „AB 14
 * BlgNR 28. GP" for a committee's motion (as the Bundesgesetzblatt cites it,
 * `buaCitationDe`), „452 BlgNR 25. GP" for a motion of the Bundesrat
 * (`beilageCitationDe`: never „RV"); an Antrag is no Beilage.
 */
export function itemCiteAsDe(d: Pick<VorlageDetail, 'itemKind' | 'citation' | 'gp'>): string {
  if (d.itemKind === 'ausschussantrag') return buaCitationDe(d.citation, d.gp)
  if (d.itemKind === 'bundesratsantrag') return beilageCitationDe(d.citation, d.gp)
  if (d.itemKind === 'initiativantrag') return `Antrag ${d.citation} ${d.gp}. GP`
  // A treaty's Vorlage is a Regierungsvorlage (Parliament's type
  // „Regierungsvorlage: Staatsvertrag"): „RV 119 BlgNR 28. GP".
  return rvCitationDe(d.citation, d.gp)
}

/**
 * Why a kind shows no text comparison, in the comparison's place
 * (`BgblStationSection`). Only a treaty since 14.11.2026: a committee's
 * motion and a motion of the Bundesrat were listed here while the
 * comparison could name their first text only „Regierungsvorlage"; it names
 * it by the kind now (`firstTextNameOf` in `#shared/utils/lawStations`).
 */
export const NO_COMPARISON_DE: Partial<Record<ProcedureItemKind, string>> = {
  // A treaty: the Nationalrat approves the text, it does not change it
  // (Art. 50 B-VG), and the Vertragstext is no Gesetzestext the comparison
  // reads — in BGBl. III or, for an Art.-15a-Vereinbarung, in BGBl. I.
  staatsvertrag: gapDe('outOfScope', 'ein Textvergleich bis zur Kundmachung, für Staatsverträge und Vereinbarungen nach Art. 15a B-VG. Die Texte stehen unter „Dokumente“ und auf parlament.gv.at.'),
}

/**
 * The same on the page of a Ministerialentwurf whose Vorlage is a treaty's
 * (`EnactmentInfo.treaty`, 14.11.2026): in place of „Was sich vom Entwurf
 * bis zum kundgemachten Gesetz geändert hat", which called an agreement a
 * law and compared what it could not read — 79/ME XXVI against BGBl. I Nr.
 * 103/2018 showed both Ziffern of the draft as „entfallen", because the
 * Kundmachung is the Vereinbarung's text, not Novellierungsanordnungen.
 * Our scope, for every treaty (`shared/utils/gaps.ts`).
 */
export function treatyComparisonGapDe(treaty: TreatyKind): string {
  const end = treaty === 'vereinbarung-15a' ? 'zur kundgemachten Vereinbarung' : 'zum kundgemachten Staatsvertrag'
  return gapDe('outOfScope', `ein Textvergleich vom Entwurf bis ${end}. Der Vergleich liest Gesetzestexte, keinen Vertragstext.`)
}

/**
 * The rail's line for the item a committee's motion relates to (Parliament's
 * „Bezug zu"), where the monitor has a page for it — the first such item;
 * null where none has one. Parliament's own word, no claim beyond it.
 */
export function relatedFollowUpDe(items: readonly RelatedItem[]): LinkedSentence | null {
  const parent = items.find((i) => i.path && i.kind)
  if (!parent?.path || !parent.kind) return null
  return { before: 'Bezug zu ', links: [{ href: parent.path, label: `${ITEM_KIND_DE[parent.kind].word} ${parent.citation} →` }], after: '' }
}

/**
 * The rail's line where an item a committee's motion relates to went through
 * a Begutachtung (`RelatedItem.consultedDraft`, 14.11.2026) — in place of
 * „ob ein Ministerialentwurf vorausging, ist hier nicht belegt", which the
 * line under it would contradict. One sentence that names the parent and
 * links the draft. It never says the committee's text IS the consulted
 * text: the committee may have rewritten it, and nobody here compared them.
 * Null where no parent names a consulted draft.
 */
export function relatedConsultedDe(items: readonly RelatedItem[]): LinkedSentence | null {
  const parent = items.find((i) => i.consultedDraft && (i.kind === 'regierungsvorlage' || i.kind === 'initiativantrag'))
  if (!parent?.consultedDraft) return null
  const href = parent.consultedDraft.path
  return parent.kind === 'regierungsvorlage'
    ? { before: `Der Ausschussantrag bezieht sich auf die Regierungsvorlage ${parent.citation}, deren `, links: [{ href, label: 'Ministerialentwurf' }], after: ' in Begutachtung war.' }
    : { before: `Der Ausschussantrag bezieht sich auf den Initiativantrag ${parent.citation}, in dem Text eines begutachteten `, links: [{ href, label: 'Ministerialentwurfs' }], after: ' steht.' }
}

/** The facts of the Begutachtung station beside `relatedConsultedDe`: what
 *  cannot be told is the committee's own text. */
export const RELATED_CONSULTED_FACTS_DE: readonly string[] = ['nicht feststellbar', 'für den Text des Ausschusses']

/** „Ministerialentwurf" for one draft, „Ministerialentwürfe" for several: the row's heading, the credit's word, the station's fact. */
export function draftNounDe(n: number): string {
  return n === 1 ? 'Ministerialentwurf' : 'Ministerialentwürfe'
}

/**
 * An Initiativantrag or a committee's motion that carries consulted
 * drafts' text (`VorlageDetail.carriedDrafts`, the motion routes read on
 * the server; decision 9 of 14.11.2026, the committee's motion since
 * 04.12.2026, several drafts since 05.12.2026): the frame's row that names
 * the drafts and links each, worded by the match, and the drafts the
 * Begutachtung station may show as reached (`whole`, `carriesDraft`).
 *
 * The drafts it carries whole and those it holds a part of get a sentence
 * each, so a partial one never weakens what is said of a whole one. Where
 * no draft stands in it whole, the station stays „nicht feststellbar": the
 * rest of the Antrag may be text nobody consulted. No redirect — a partial
 * match would send the reader to a different bill. Null where the table
 * names no draft, which claims nothing either way. An Antrag that is one
 * draft whole (`soleCarriedDraft`) has no page of its own to say this on:
 * its address leads to the draft's (22.12.2026).
 */
export function carriedDraftsDe(d: Pick<VorlageDetail, 'itemKind' | 'carriedDrafts'>): {
  whole: string[]
  /** The same drafts with their pages, for the rail's links (`vorlageBegutachtung`). */
  wholeDrafts: { citation: string; path: string }[]
  view: CarriedDraftsView
} | null {
  if (d.itemKind !== 'initiativantrag' && d.itemKind !== 'ausschussantrag') return null
  const drafts = d.carriedDrafts ?? []
  if (!drafts.length) return null
  const cite = (draft: { inr: number }) => `${draft.inr}/ME`
  const pathOf = (draft: { gp: string; inr: number }) => `/entwuerfe/${draft.gp}/${draft.inr}`
  const linksOf = (group: typeof drafts, label: (citation: string) => string) =>
    group.map((draft) => ({ href: pathOf(draft), label: label(cite(draft)) }))
  const whole = drafts.filter((draft) => carriesDraft(draft.path))
  const part = drafts.filter((draft) => !carriesDraft(draft.path))
  const sentences: LinkedSentence[] = []
  if (whole.length === 1 && !part.length) {
    sentences.push({ before: 'Der Text dieses Antrags ist der des ', links: linksOf(whole, (c) => `Ministerialentwurfs ${c}`), after: ', der begutachtet wurde.' })
  } else if (whole.length === 1) {
    sentences.push({ before: 'Dieser Antrag enthält den Text des ', links: linksOf(whole, (c) => `Ministerialentwurfs ${c}`), after: ', der begutachtet wurde.' })
  } else if (whole.length) {
    sentences.push({ before: 'Dieser Antrag enthält die Texte der Ministerialentwürfe ', links: linksOf(whole, (c) => c), after: ', die begutachtet wurden.' })
  }
  if (part.length === 1) {
    sentences.push({ before: 'Ein Teil dieses Antrags steht wörtlich im ', links: linksOf(part, (c) => `Ministerialentwurf ${c}`), after: '.' })
  } else if (part.length) {
    sentences.push({ before: 'Teile dieses Antrags stehen wörtlich in den Ministerialentwürfen ', links: linksOf(part, (c) => c), after: '.' })
  }
  return {
    whole: whole.map(cite),
    wholeDrafts: whole.map((draft) => ({ citation: cite(draft), path: pathOf(draft) })),
    view: {
      noun: draftNounDe(drafts.length),
      sentences,
      shares: drafts.map((draft) => ({ citation: cite(draft), draftShare: draft.path.draftShare, motionShare: draft.path.motionShare, whole: carriesDraft(draft.path) })),
    },
  }
}

/* How a motion and a draft were matched, said alike on both pages
 * (`MethodAntragZuordnung` on the draft's, `MethodEntwurfZuordnung` on the
 * motion's; docs/decisions/ui.md, „A method text is the credit line in full
 * sentences"). */
export const MOTION_MATCH_TERM_DE = 'Die Zuordnung ist von uns, über den Wortlaut'
export const MOTION_MATCH_NO_LINK_DE = 'Einen Verweis zwischen Entwurf und Antrag führt das Parlament nicht.'

/**
 * The motion's method note: how much of each draft stands in it.
 * „95 % des Entwurfstexts stehen wörtlich im Antrag."; with several drafts
 * „Von 155/ME stehen 94 %, von 158/ME 95 % und von 159/ME 100 % des
 * Entwurfstexts wörtlich im Antrag." A draft it holds only a part of gets
 * the share its match rests on, the Antrag's, as the draft's own page words
 * it (`MotionPathNote`): „Der Antrag steht zu 87 % wörtlich im
 * Ministerialentwurf 146/ME, umfasst aber nur einen Teil davon (10 % des
 * Entwurfstexts)." — 872/A XXVI would otherwise read as a weak match at
 * 10 %.
 */
export function carriedSharesDe(shares: CarriedDraftsView['shares']): string {
  const whole = shares.filter((s) => s.whole)
  const part = shares.filter((s) => !s.whole)
  const sentences: string[] = []
  if (shares.length === 1 && whole.length === 1) sentences.push(`${sharePercentDe(whole[0]!.draftShare)} des Entwurfstexts stehen wörtlich im Antrag.`)
  else if (whole.length) {
    const parts = whole.map((s, i) => `${i === 0 ? 'Von' : 'von'} ${s.citation} ${i === 0 ? 'stehen ' : ''}${sharePercentDe(s.draftShare)}`)
    sentences.push(`${listDe(parts)} des Entwurfstexts wörtlich im Antrag.`)
  }
  for (const s of part) {
    sentences.push(`Der Antrag steht zu ${sharePercentDe(s.motionShare)} wörtlich im Ministerialentwurf ${s.citation}, umfasst aber nur einen Teil davon (${sharePercentDe(s.draftShare)} des Entwurfstexts).`)
  }
  return sentences.join(' ')
}

/**
 * The draft's method note, where its motion carries other consulted drafts
 * too (05.12.2026, `DraftDetail.motionAlsoCarries`): „Der Antrag
 * („Gewaltschutzgesetz 2019") enthält auch die Ministerialentwürfe 155/ME
 * und 159/ME, die ebenfalls begutachtet wurden." — each linked. It stands
 * in place of „enthält darüber hinaus weitere Änderungen": whether the
 * motion holds more than its drafts the match does not say. Only drafts it
 * carries whole (`carriesDraft`); of a part the sentence would claim too
 * much.
 */
export function alsoCarriedDe(motionTitle: string, others: readonly { gp: string; inr: number }[]): LinkedSentence | null {
  if (!others.length) return null
  const links = others.map((d) => ({ href: `/entwuerfe/${d.gp}/${d.inr}`, label: `${d.inr}/ME` }))
  return others.length === 1
    ? { before: `Der Antrag („${motionTitle}“) enthält auch den Ministerialentwurf `, links, after: ', der ebenfalls begutachtet wurde.' }
    : { before: `Der Antrag („${motionTitle}“) enthält auch die Ministerialentwürfe `, links, after: ', die ebenfalls begutachtet wurden.' }
}

/** The facts of the Begutachtung station where no draft stands whole in the Antrag (`carriedDraftsDe`). */
export const CARRIED_PART_FACTS_DE: readonly string[] = ['nicht feststellbar', 'für den Antrag als Ganzes']

/**
 * The gap where an item's Stellungnahmen at the Nationalrat could not be
 * asked (`ItemStatements`): „Gerade nicht abrufbar: die Stellungnahmen zum
 * Antrag." in the item's words.
 */
export function statementsUnavailableDe(copy: Pick<ItemKindCopy, 'zum'>): string {
  return gapDe('unavailable', `die Stellungnahmen ${copy.zum}.`)
}
