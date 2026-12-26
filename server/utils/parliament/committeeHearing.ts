/**
 * Whether a committee of the Nationalrat heard Auskunftspersonen on an item,
 * read from the prose of its report (08.12.2026,
 * `docs/research/debatte-um-entwuerfe.md` §5.3 and decision 4, „C3 in kleiner
 * Form"). The rule stands here once: the page reads it through
 * `committeeReportService.ts`, and the measuring script
 * (`scripts/corpus/anhoerungen.ts`) counts with it.
 *
 * WHERE IT IS WRITTEN. Nowhere as a field: no stage, no names table and no
 * title of the record says it (0 of 2,559 reports, XXVII and XXVIII). Only
 * the report's „Berichterstattung" document does, in prose: „Der Ausschuss
 * hat … beschlossen, gemäß § 40 Abs. 1 GOG-NR … als Auskunftspersonen
 * beizuziehen", „ein öffentliches Hearing mit Expertinnen und Experten".
 *
 * THE UNIT IS THE PARAGRAPH (a `<p>` of the Word export): the hearing
 * sentence and its guest list are separate paragraphs, and so is the
 * substantive text around them, so the paragraph keeps an Anhörungsrecht in
 * the Erläuterungen apart from the committee's account of its own sitting.
 *
 * WHAT COUNTS. A report counts as „heard" where one paragraph fires an
 * ORAL rule. Read by hand on 08.12.2026 over both periods: per report the
 * hits are hearings, and the paragraphs with a hearing word that no rule
 * takes are about a law's content. Read again the same day when the rule
 * moved here: seven reports counted only by „Auskunftsperson" in a law's
 * text (112, 33, 570, 725, 2447, 2709 d.B. XXVII; 519 d.B. XXVIII), and
 * that rule now needs the sitting (`sittingAct`): 160 of 2,096 reports in
 * XXVII, 33 of 459 in XXVIII. Not a hearing, and never counted:
 *  - a motion for one that FAILED („abgelehnter Antrag"): it records a vote;
 *  - § 40 GOG-NR and nothing else: the paragraph carries both the oral
 *    Beiziehung and the written Ausschussbegutachtung, so it says neither;
 *  - the written Ausschussbegutachtung („schriftliche Äußerungen
 *    einholen"), a second Begutachtung at the committee, out of scope here.
 *
 * NO NAME LEAVES THIS MODULE, no guest list and no organisation either. The
 * lists name private persons as often as not, and people heard by a committee
 * hold no office by being heard (`docs/decisions/legal.md`, Privacy): the
 * reading answers yes or no, and which Petitionen and Bürgerinitiativen were
 * heard, by their numbers.
 *
 * PURE MODULE — only relative imports.
 */
import type { DraftDocument } from '../../../shared/types'
import { parliamentPathname } from '../../../shared/utils/safeExternalUrl'
import { stripHtmlToText } from './htmlText'

// ---------------------------------------------------------------------------
// The vocabulary, per paragraph
// ---------------------------------------------------------------------------

export const HEARING_FEATURES = {
  auskunft: /Auskunftsperson/i,
  expert: /\bExpert(?:e|en|in|innen|:innen|\*innen|Innen|_innen)\b/,
  sachv: /Sachverständig/,
  hearing: /hearing/i,
  anhoerung: /Anhörung/,
  beigezogen: /beige?zogen|beizuziehen|Beiziehung/,
  // „§ 40 Abs. 1 GOG-NR", „§ 40 Abs. 1 des Geschäftsordnungsgesetzes (des
  // Nationalrates)", „§ 40 Abs. 1 der Geschäftsordnung" — the Beiziehung of
  // Sachverständigen and Auskunftspersonen. „Abs." carries a dot, so no
  // [^.] window here (the first run missed all 30 that way).
  gog40: /§\s*40\s*(?:Abs\.\s*1\s*)?(?:des\s+|der\s+)?(?:GOG|Geschäftsordnung)/,
  gog37a: /§\s*37a\b/,
  /** The committee's account of its own sitting, as opposed to the law's text. */
  procedural: /in Verhandlung genommen|Verhandlungen (?:vertagt|fortgesetzt|wieder aufgenommen)|in seiner Sitzung|in ihrer Sitzung|der Ausschuss (?:hat|beschloss)|Ausschuss hat|Sitzung (?:am|vom)|Debatte|ergriffen/i,
  /** The committee deciding something — what separates its Beiziehung from a law's. */
  decision: /einstimmig|beschlo(?:ss|ssen)|Vor Beginn der Verhandlungen|geladen|zur Verfügung|in Verhandlung genommen/,
  statements: /\bStatements?\b|Fragen [^.]{0,80}beantwortet/,
  committee: /[Aa]usschuss|Verhandlungen/,
  /**
   * The WRITTEN form of § 40 Abs. 1: the committee sends the item out for
   * Stellungnahmen and publishes what comes back — „einer
   * Ausschussbegutachtung unterziehen", „schriftliche Äußerungen einholen".
   * A second Begutachtung, at the committee, and not a hearing.
   */
  written: /Ausschussbegutachtung|schriftliche\w* (?:Äußerung|Stellungnahme)|Stellungnahmen? (?:einzuholen|eingeholt|einholen)/,
  ausschussbeg: /Ausschussbegutachtung/,
  /**
   * A motion for any of this that FAILED (155, 398 d.B.): it records a vote,
   * not a hearing. „fand keine Mehrheit", „fand nicht die Mehrheit", „fand
   * nicht die Zustimmung der Ausschussmehrheit" (136, 2658 d.B.), „wurde
   * abgelehnt".
   */
  rejected: /\babgelehnt\b|keine Mehrheit|nicht die (?:erforderliche )?Mehrheit|nicht die Zustimmung|keine Zustimmung|in der Minderheit/,
  oralGuest: /Auskunftsperson|Expert(?:e|en|in|innen|:innen|\*innen|Innen|_innen)\b|Sachverständig|[Hh]earing/,
  /**
   * Untersuchungsausschuss, where „Auskunftsperson" is the term of the
   * VO-UA. The plural too since 08.12.2026, „Untersuchungsausschüsse".
   */
  uAusschuss: /Untersuchungsaussch[uü]ss|Verfahrensordnung|VO-UA/,
  /**
   * What happened to a person at the sitting: present, questioned, invited,
   * heard, speaking (08.12.2026). Without it „Auskunftsperson" is a law's
   * word as often as the committee's: an AVG provision (112 d.B. XXVII), a
   * Sozialversicherung board's guests (2709 d.B.), a Volksbegehren's own
   * text quoted in its report (2447 d.B.). „zur Verfügung" only as the
   * sitting's „standen … zur Verfügung", not a demand's „zur Verfügung zu
   * stellen".
   */
  sittingAct: /\banwesend\b|\bbefragt\b|\bgeladen\b|teilgenommen|\bstand(?:en)?\b[^.]{0,120}zur Verfügung|zur Verfügung (?:stand|standen|gestanden)\b|\bangehört\b|[Hh]earing|Anhörung|zu Wort|Wort gemeldet|Stellung genommen|Fragen|Statement/,
} as const

export type HearingFeature = keyof typeof HEARING_FEATURES

/**
 * What a paragraph records: an oral hearing, the written
 * Ausschussbegutachtung, a failed motion for either, or § 40 alone (unclear).
 * Only `oral` makes a report count.
 */
export type HearingKind = 'oral' | 'written' | 'rejected' | 'unclear'

export interface HearingRule {
  name: string
  kind: HearingKind
  test: (f: ReadonlySet<HearingFeature>) => boolean
}

/**
 * The rules, by KIND. § 40 Abs. 1 GOG-NR carries both the oral Beiziehung
 * of Auskunftspersonen/Sachverständigen and the written Ausschussbegutachtung,
 * so the paragraph number alone says neither (the first run counted 386 d.B.,
 * an Ausschussbegutachtung, as a hearing). A paragraph that reports a failed
 * motion counts as `rejected`, never as a record.
 */
export const HEARING_RULES: readonly HearingRule[] = [
  { name: 'abgelehnter Antrag (§ 40 / schriftlich / Hearing)', kind: 'rejected', test: (f) => f.has('rejected') && (f.has('gog40') || f.has('written') || f.has('hearing')) },
  // „beizuziehen" alone is enough next to § 40: the Präsidenten of VfGH and
  // VwGH at the budget talks, the heads of the Datenschutzbehörde (182,
  // 2154 d.B.) are Beiziehungen that never say „Auskunftsperson".
  { name: '§ 40 GOG + Gäste (Auskunftsperson/Expert/Sachv./Hearing/beizuziehen)', kind: 'oral', test: (f) => !f.has('rejected') && f.has('gog40') && !f.has('written') && (f.has('oralGuest') || f.has('beigezogen')) },
  // Only with the committee's account of its sitting or a person's part in
  // it (08.12.2026): the word alone counted seven reports of law text in
  // XXVII and XXVIII (`sittingAct`).
  { name: 'Auskunftsperson', kind: 'oral', test: (f) => !f.has('rejected') && f.has('auskunft') && !f.has('uAusschuss') && (f.has('procedural') || f.has('beigezogen') || f.has('sittingAct')) },
  { name: 'Hearing + Expert/Sachv./§ 37a', kind: 'oral', test: (f) => !f.has('rejected') && f.has('hearing') && (f.has('expert') || f.has('sachv') || f.has('auskunft') || f.has('gog37a')) },
  // Without the committee's own verbs this rule is the law's text: 9 of 10
  // first-run hits were AVG/StPO Sachverständige (15, 16, 270, 512 d.B.),
  // and a bare „zur Verfügung" in AVG prose still let 270 d.B. through.
  { name: 'Expert/Sachv. + beigezogen', kind: 'oral', test: (f) => !f.has('rejected') && (f.has('expert') || f.has('sachv')) && f.has('beigezogen') && (f.has('procedural') || (f.has('decision') && f.has('committee'))) },
  { name: 'Statements der Expert…', kind: 'oral', test: (f) => f.has('expert') && f.has('statements') && f.has('procedural') },
  { name: 'Anhörung + Expert/Sachv./Auskunft', kind: 'oral', test: (f) => !f.has('rejected') && f.has('anhoerung') && (f.has('expert') || f.has('sachv') || f.has('auskunft')) },
  // The word itself, or the written phrases next to § 40. Without that anchor
  // „schriftliche Stellungnahmen" is the MINISTRY's consultation, retold in
  // the Erläuterungen (1255, 1257 d.B.: a Dialogforum, a stakeholder round).
  { name: 'Ausschussbegutachtung / schriftliche Äußerungen', kind: 'written', test: (f) => !f.has('rejected') && (f.has('ausschussbeg') || (f.has('written') && f.has('gog40'))) },
  { name: '§ 40 GOG, sonst nichts', kind: 'unclear', test: (f) => !f.has('rejected') && f.has('gog40') && !f.has('oralGuest') && !f.has('written') },
]

/** One paragraph of the report's Word export: its class and its plain text. */
export interface ReportParagraph {
  cls: string
  text: string
}

/** <p class=…>…</p> of the Word export → class + plain text; empty paragraphs go. */
export function reportParagraphs(html: string): ReportParagraph[] {
  const out: ReportParagraph[] = []
  const re = /<p\b([^>]*)>([\s\S]*?)<\/p\s*>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html)) !== null) {
    const cls = /class\s*=\s*"?([^"\s>]+)/i.exec(m[1] ?? '')?.[1] ?? ''
    const text = stripHtmlToText(m[2] ?? '')
    if (text) out.push({ cls, text })
  }
  return out
}

/** The features of one paragraph's text. */
export function hearingFeaturesOf(text: string): Set<HearingFeature> {
  const set = new Set<HearingFeature>()
  for (const [k, re] of Object.entries(HEARING_FEATURES) as [HearingFeature, RegExp][]) if (re.test(text)) set.add(k)
  return set
}

/** The rules a paragraph's features fire, in the rules' order. */
export function firedHearingRules(f: ReadonlySet<HearingFeature>): HearingRule[] {
  return HEARING_RULES.filter((r) => r.test(f))
}

const isOral = (p: ReportParagraph) => firedHearingRules(hearingFeaturesOf(p.text)).some((r) => r.kind === 'oral')

/**
 * A Petition or Bürgerinitiative in a Sammelbericht of the Ausschuss für
 * Petitionen und Bürgerinitiativen: the item whose hearing is asked about.
 */
export interface SammelberichtItem {
  /** Parliament's item type. */
  ityp: 'PET' | 'BI'
  inr: number
}

/** „Petitionen Nr. 94, 109, 111 sowie 122", „Bürgerinitiative Nr. 57", „Bürgerinitiativen Nr. 26 und 25". */
const NAMED_LIST = /\b(Petition(?:en)?|Bürgerinitiative(?:n)?)\s+(?:Nr\.\s*)?(\d+(?:\s*(?:,|und|sowie)\s*\d+)*)/g
/** „1/BI", „6/PET" — not one of another period („25/BI XXVII. GP"). */
const NAMED_ITEM = /\b(\d+)\s*\/\s*(BI|PET)\b(?!\s+[IVXLC]+\.\s*GP)/g
/** A line of a hearing's guest list that names its agenda item: „TOP 2: 3/BI: …". */
const TOP_LINE = /^TOP\s+\d+\s*:\s*(\d+)\s*\/\s*(BI|PET)\b/
/** A guest list's lines are short; the next paragraph of prose ends it. */
const LIST_LINE_MAX = 300

/** The items a text names, as „PET-28", „BI-57". */
function namedItems(text: string): Set<string> {
  const out = new Set<string>()
  for (const m of text.matchAll(NAMED_LIST)) {
    const ityp = m[1]!.startsWith('Petition') ? 'PET' : 'BI'
    for (const n of m[2]!.match(/\d+/g) ?? []) out.add(`${ityp}-${Number(n)}`)
  }
  for (const m of text.matchAll(NAMED_ITEM)) out.add(`${m[2]}-${Number(m[1])}`)
  return out
}

/**
 * What a report's text records of a hearing, with no name in it: whether
 * the committee heard Auskunftspersonen — Sachverständige, Expertinnen und
 * Experten, officials, the representatives of a Volksbegehren or a
 * Bürgerinitiative — orally (one paragraph fires an oral rule), and which
 * Petitionen and Bürgerinitiativen its hearing paragraphs name („PET-28",
 * „BI-57"). False says only that the report does not say so.
 *
 * A SAMMELBERICHT reports on up to 21 Petitionen and Bürgerinitiativen at
 * once, and its hearing paragraph names the ones heard: „Zu den Petitionen
 * Nr. 28, 77, 80, 88 und 90 wurde in der Sitzung am … eine Anhörung …
 * abgehalten" (1632 d.B. XXVII), „Zur neu verteilten Bürgerinitiative 1/BI"
 * (65 d.B. XXVIII), or a guest list by agenda item, „TOP 2: 3/BI" (274 d.B.
 * XXVIII). An item counts as heard only where a hearing paragraph, before
 * the guest list, or a „TOP" line of the list names it; a hearing on the
 * report's other items says nothing about it. Later Sammelberichte repeat a
 * hearing, once with another number, so a page follows the item's own
 * report. Read once per report, so
 * each of its items is answered from the same reading
 * (`committeeReportService.ts`).
 */
export interface ReportHearing {
  heard: boolean
  /** The items the hearing paragraphs name, as `sammelberichtItemKey` writes them. */
  items: string[]
}

/** An item of a Sammelbericht as the reading names it: „PET-28", „BI-57". */
export function sammelberichtItemKey(item: SammelberichtItem): string {
  return `${item.ityp}-${item.inr}`
}

export function reportHearingOf(html: string): ReportHearing {
  const paras = reportParagraphs(html)
  const oral = paras.map(isOral)
  const items = new Set<string>()
  for (const [i, p] of paras.entries()) {
    if (!oral[i]) continue
    // The lead-in, never the guest list behind its colon.
    for (const key of namedItems(p.text.split(':')[0]!)) items.add(key)
    for (let j = i + 1; j < paras.length; j++) {
      const next = paras[j]!
      if (next.text.length > LIST_LINE_MAX || oral[j]) break
      const top = TOP_LINE.exec(next.text)
      if (top) items.add(`${top[2]}-${Number(top[1])}`)
    }
  }
  return { heard: oral.some(Boolean), items: [...items] }
}

/**
 * Whether the report records a hearing (`reportHearingOf`) — with `item`,
 * a hearing on that Petition or Bürgerinitiative of a Sammelbericht.
 */
export function reportHeardPersons(html: string, item?: SammelberichtItem): boolean {
  const reading = reportHearingOf(html)
  return item ? reading.items.includes(sammelberichtItemKey(item)) : reading.heard
}

/** The report's item, from its address on parlament.gv.at — a Nationalrat's report (`/gegenstand/XXVII/I/2420`) only; null for any other. */
export function reportItemOf(url: string | null | undefined): { gp: string; inr: number } | null {
  const m = /^\/gegenstand\/([IVXLC]+)\/I\/(\d+)\/?$/.exec(parliamentPathname(url) ?? '')
  return m ? { gp: m[1]!, inr: Number(m[2]) } : null
}

/**
 * The document of a report's record that holds its prose: „Berichterstattung"
 * (2,559 of 2,559, XXVII and XXVIII), else one titled „Bericht…", else the
 * first. Null where the record lists none.
 */
export function reportDocumentOf(documents: readonly DraftDocument[]): DraftDocument | null {
  return documents.find((d) => /^Berichterstattung\b/.test(d.title)) ?? documents.find((d) => /^Bericht\b/.test(d.title)) ?? documents[0] ?? null
}
