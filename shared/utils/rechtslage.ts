/**
 * Rechtslage (29.11.2026): what constitution and law require of a
 * Begutachtung, for the Bund and each Land — whether there must be one, who
 * may comment, how long the Frist is, and what follows where it is left out.
 * The page `/rechtslage` only lays these facts out.
 *
 * Split from `/datenlage` on 29.11.2026, where it stood as one step of
 * eleven sources („Begutachtung vorgeschrieben"): that page answers what a
 * source publishes, a data question; this one answers what the law asks of
 * the authorities, a different question for a different reader, and the
 * place `/zahlen` and `/wege` link as „Rechtslage".
 *
 * EVERY SENTENCE IS READ AT ITS SOURCE, in the RIS on 29.11.2026, and
 * quotes stand in the provision's own words. Descriptive, as the Datenlage
 * is: the Länder in the alphabet's order, no grade. What a text does not
 * say („nicht geregelt") means the provision named under „Grundlage" is
 * silent, not that no other text exists: where a rule outside the
 * constitution was searched and not found, the entry says so. What follows
 * in law from a missing Begutachtung is quoted, never interpreted
 * (`docs/decisions/framing.md`; the Konsultationsmechanismus' consequence is
 * a cost, and whether a Vorlage before the end of its four weeks breaches it
 * is a question for the Verfassungsdienst, not for this page).
 *
 * Copy in German, out of the page's logic, so a second language can replace
 * it in one place.
 */
import type { LandCode } from '../types'
import { BEDINGUNGEN_MASSSTAB } from './massstab'
import { LAND_CODES, LAND_NAME, LAND_SLUG } from './laender'

export const RECHTSLAGE_PATH = '/rechtslage'

/** The day every provision below was read at its source. */
export const RECHTSLAGE_READ_ON = '2026-11-29'

/** A text the page names, with where it can be read. */
export interface LawText {
  /** Its citation, as the page prints it. */
  label: string
  href: string
}

const ris = (abfrage: string, nr: string, unit: 'Artikel' | 'Paragraf', n: string): string =>
  `https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=${abfrage}&Gesetzesnummer=${nr}&${unit}=${n}`

/* ------------------------------------------------------------------ */
/* Bund                                                                */
/* ------------------------------------------------------------------ */

/** The anchors of the Bund's blocks; `/zahlen` links `vorlage`. */
export const RECHTSLAGE_ANCHOR = {
  bund: 'bund',
  vorlage: 'vorlage',
  laender: 'laender',
} as const

const KONSULTATION: LawText = {
  label: 'Art. 1 Abs. 4 Vereinbarung über einen Konsultationsmechanismus, BGBl. I Nr. 35/1999',
  href: ris('Bundesnormen', '10001558', 'Artikel', '1'),
}

/**
 * The circulars and agreements read on 29.11.2026 for when a Regierungsvorlage
 * may be tabled; none of them says. The same list `/zahlen`'s „Maßstab:
 * Keiner" names (`CHECK_DE.vorlage`, `shared/utils/bedingungen.ts`), so its
 * absence carries its proof here, with the links.
 */
export const RECHTSLAGE_CIRCULARS: readonly LawText[] = [
  {
    label: 'Rundschreiben des Verfassungsdienstes vom 19.07.1971, GZ 53.567-2a/71',
    href: 'https://www.ris.bka.gv.at/Dokumente/Erlaesse/ERL_BKA_19710719_53567_2a_71/ERL_BKA_19710719_53567_2a_71.html',
  },
  {
    label: 'Rundschreiben des Verfassungsdienstes vom 02.06.2008, BKA-600.614/0002-V/2/2008',
    href: 'https://www.bundeskanzleramt.gv.at/dam/jcr:32bd35f3-2815-42ab-b276-be8aaba18124/RS_600614Begutachtungsfristen.doc',
  },
  {
    label: 'Rundschreiben des Verfassungsdienstes vom 06.11.2017, BKA-600.614/0005-V/2/2017',
    href: 'https://www.ris.bka.gv.at/Dokumente/Erlaesse/ERL_BKA_20171106_BKA_600_614_0005_V_2_2017/ERL_BKA_20171106_BKA_600_614_0005_V_2_2017.html',
  },
  {
    label: 'Rundschreiben des Verfassungsdienstes vom 16.07.2021, GZ 2021-0.498.932',
    href: 'https://www.bundeskanzleramt.gv.at/dam/jcr:1d08cc8e-65fe-4780-a2ff-c9bf623ae481/rs_6072021.pdf',
  },
  KONSULTATION,
  {
    label: 'Durchführungsrundschreiben zum Konsultationsmechanismus, 1999, GZ 603.767/1-V/1/99',
    href: 'https://www.bundeskanzleramt.gv.at/dam/jcr:4df864d7-29ec-4656-89e5-3110cfb9a0e7/rs_1999.pdf',
  },
]

/** One fact of the Bund's block: a label, our sentence or a quotation, and the text it stands on. */
export interface BundFact {
  label: string
  text: string
  /** `text` is the source's own words. */
  quoted?: boolean
  sources: readonly LawText[]
}

export const RECHTSLAGE_BUND = {
  summary: 'Weder die Verfassung noch ein Gesetz schreiben dem Bund eine Begutachtung vor. Die Ministerien senden ihre Entwürfe zur Begutachtung aus, weil Rundschreiben des Verfassungsdienstes im Bundeskanzleramt es so vorsehen; eine Verordnung regelt die Frist.',
  facts: [
    {
      label: 'Frist',
      text: BEDINGUNGEN_MASSSTAB.frist.text,
      quoted: true,
      sources: [{ label: BEDINGUNGEN_MASSSTAB.frist.source, href: BEDINGUNGEN_MASSSTAB.frist.href }],
    },
    {
      label: 'Frist für Länder und Gemeinden',
      text: 'Den Ländern, dem Gemeindebund und dem Städtebund sind Gesetzes- und Verordnungsentwürfe mit einer Frist von mindestens vier Wochen zu übermitteln, Gesetzesvorschläge der Bundesregierung mit mindestens einer Woche.',
      sources: [KONSULTATION],
    },
    {
      label: 'Kammern',
      text: 'Den Arbeiterkammern und den Wirtschaftskammern sind Entwürfe von Gesetzen und Verordnungen zur Stellungnahme zu übermitteln, im Bund wie in den Ländern.',
      sources: [
        { label: '§ 93 Abs. 2 Arbeiterkammergesetz 1992', href: ris('Bundesnormen', '10008787', 'Paragraf', '93') },
        { label: '§ 10 Abs. 1 Wirtschaftskammergesetz 1998', href: ris('Bundesnormen', '10007962', 'Paragraf', '10') },
      ],
    },
  ] satisfies BundFact[],
  /** When the Regierungsvorlage may be tabled: no text says; `RECHTSLAGE_CIRCULARS` were read. */
  vorlage: {
    heading: 'Wann die Regierungsvorlage eingebracht werden darf',
    text: 'Kein Text regelt es. Die Rundschreiben des Verfassungsdienstes zur Begutachtung und die Vereinbarung über den Konsultationsmechanismus mit Ländern und Gemeinden regeln die Frist, nicht aber, wann die Regierungsvorlage eingebracht werden darf. Gelesen wurden:',
  },
} as const

/* ------------------------------------------------------------------ */
/* Länder                                                              */
/* ------------------------------------------------------------------ */

/**
 * Whether a Land's law requires a Begutachtung of the Landesregierung's
 * Gesetzesentwürfe. Three states, in the words of the texts: a duty („sind
 * … zu unterziehen", „hat … einzuräumen"), a Begutachtung the government
 * may decide on, and none in the constitution.
 */
export type LandDuty = 'required' | 'byDecision' | 'notInConstitution'

export const LAND_DUTY_ORDER: readonly LandDuty[] = ['required', 'byDecision', 'notInConstitution']

export const LAND_DUTY_DE: Record<LandDuty, string> = {
  required: 'Vorgeschrieben',
  byDecision: 'Wenn die Landesregierung es beschließt',
  notInConstitution: 'In der Landesverfassung nicht geregelt',
}

/** The rows of a Land's block, in the order a reader follows a draft. */
export const LAND_ROW_DE = {
  laws: 'Gesetzesentwürfe der Landesregierung',
  ordinances: 'Verordnungsentwürfe',
  motions: 'Anträge im Landtag',
  who: 'Wer Stellung nehmen kann',
  frist: 'Frist',
  vorlage: 'Vorlage an den Landtag',
  statements: 'Stellungnahmen',
  omission: 'Wenn sie unterbleibt',
  basis: 'Grundlage',
} as const

export type LandRow = Exclude<keyof typeof LAND_ROW_DE, 'basis'>

const NOT_IN_CONSTITUTION = 'in der Landesverfassung nicht geregelt'

export interface LandRechtslage {
  land: LandCode
  id: string
  name: string
  duty: LandDuty
  /** One sentence where the state alone would mislead. */
  note?: string
  rows: Partial<Record<LandRow, string>>
  basis: readonly LawText[]
}

/**
 * Per Land, read in the RIS on 29.11.2026 (the provisions under `basis`).
 * The memo `docs/research/wege-zu-einer-rechtsnorm.md` („Länder ·
 * Begutachtung", „Landesverordnungen") read them on 14.11.2026; the second
 * reading agrees, except Burgenland: its constitution says „sollen", the
 * Landesgesetz that carries it out says „hat … einzuräumen" — a duty,
 * with an exception for urgency — and lets the Vorlage reach the Landtag
 * only after the six weeks (§ 9 Abs. 1), the one text found that says when.
 */
const LAND: Record<LandCode, Omit<LandRechtslage, 'land' | 'id' | 'name'>> = {
  bgld: {
    duty: 'required',
    note: 'Die Landesverfassung sagt, solche Entwürfe „sollen“ bekanntgegeben werden; das Landesgesetz, das sie ausführt, sagt, die Landesregierung „hat“ die Begutachtung einzuräumen.',
    rows: {
      laws: 'Gesetzesvorlagen von grundsätzlicher Bedeutung, außer die Landesregierung beschließt es wegen besonderer Dringlichkeit anders',
      ordinances: NOT_IN_CONSTITUTION,
      motions: 'wenn der zuständige Ausschuss es beschließt',
      who: 'jede Landesbürgerin und jeder Landesbürger',
      frist: 'sechs Wochen ab der Kundmachung im Landesamtsblatt',
      vorlage: 'erst nach Ablauf der sechs Wochen, mit den eingelangten Stellungnahmen im Anhang',
      omission: 'nicht geregelt',
    },
    basis: [
      { label: 'Art. 68 Abs. 4 L-VG', href: ris('LrBgld', '10000141', 'Artikel', '68') },
      { label: '§§ 6–9 Bürgerinnen- und Bürgerinitiative sowie Bürgerinnen- und Bürgerbegutachtung', href: ris('LrBgld', '10000145', 'Paragraf', '6') },
    ],
  },
  ktn: {
    duty: 'required',
    rows: {
      laws: 'jede Vorlage der Landesregierung, die einen Gesetzesvorschlag zum Gegenstand hat',
      ordinances: NOT_IN_CONSTITUTION,
      motions: 'wenn der zuständige Ausschuss es beschließt',
      who: 'jede Person',
      frist: 'mindestens vier Wochen',
      omission: '„kein Rechtsanspruch“; ohne Einfluss auf die Rechtmäßigkeit des Gesetzes',
    },
    basis: [{ label: 'Art. 33 K-LVG', href: ris('LrK', '10000208', 'Artikel', '33') }],
  },
  noe: {
    duty: 'required',
    rows: {
      laws: 'jede Vorlage der Landesregierung, die einen Gesetzesvorschlag zum Gegenstand hat',
      ordinances: 'Verordnungen der Landesregierung „von allgemeiner Bedeutung“',
      motions: NOT_IN_CONSTITUTION,
      who: '„Jedermann“, den Entwurf gegen Kostenersatz (Bürgerbegutachtung)',
      frist: NOT_IN_CONSTITUTION,
      omission: '„kein Rechtsanspruch“; ohne Einfluss auf das gültige Zustandekommen des Landtagsbeschlusses',
    },
    basis: [
      { label: 'Art. 25 NÖ LV', href: ris('LrNO', '20000038', 'Artikel', '25') },
      { label: 'Art. 45a NÖ LV', href: ris('LrNO', '20000038', 'Artikel', '45a') },
    ],
  },
  ooe: {
    duty: 'byDecision',
    rows: {
      laws: 'Gesetzesvorlagen von grundsätzlicher Bedeutung, wenn die Landesregierung es beschließt',
      ordinances: 'Verordnungen von grundsätzlicher Bedeutung, wenn die Landesregierung es beschließt',
      motions: 'wenn der zuständige Ausschuss es beschließt',
      who: 'jede Landesbürgerin und jeder Landesbürger',
      frist: 'sechs Wochen',
      omission: 'ohne Einfluss auf die Rechtmäßigkeit',
    },
    basis: [
      { label: 'Art. 58 Oö. L-VG', href: ris('LrOO', '10000595', 'Artikel', '58') },
      { label: 'Art. 61 Oö. L-VG', href: ris('LrOO', '10000595', 'Artikel', '61') },
    ],
  },
  sbg: {
    duty: 'notInConstitution',
    note: 'Die Geschäftsordnung des Landtags setzt sie voraus: „Gesetzentwürfe, die von der Landesregierung zur Begutachtung ausgesandt werden“, erhält jede Landtagspartei. Eine Pflicht außerhalb der Verfassung wurde nicht gefunden; ausgeschlossen ist sie damit nicht.',
    rows: {},
    basis: [{ label: '§ 55 Abs. 7 Landtags-Geschäftsordnungsgesetz', href: ris('LrSbg', '10001124', 'Paragraf', '55') }],
  },
  stmk: {
    duty: 'required',
    rows: {
      laws: 'jeder Gesetzesentwurf der Landesregierung',
      ordinances: 'jeder Verordnungsentwurf der Landesregierung',
      motions: 'wenn der befasste Ausschuss es beschließt',
      who: 'jede Person',
      frist: '„soll nicht kürzer als vier Wochen sein“',
      statements: '„sind zu veröffentlichen“, als einziges Land',
      omission: 'ohne Einfluss auf die Rechtmäßigkeit',
    },
    basis: [{ label: 'Art. 68 L-VG 2010', href: ris('LrStmk', '20000229', 'Artikel', '68') }],
  },
  t: {
    duty: 'required',
    rows: {
      laws: 'jeder Gesetzentwurf der Landesregierung, außer die besondere Dringlichkeit lässt es nicht zu',
      ordinances: NOT_IN_CONSTITUTION,
      motions: NOT_IN_CONSTITUTION,
      who: 'in der Landesordnung nicht geregelt; Gemeindeverbände und Kammern sind „jedenfalls … zu hören“',
      frist: NOT_IN_CONSTITUTION,
      omission: 'hindert das Zustandekommen des Gesetzes nicht',
    },
    basis: [{ label: 'Art. 36 TLO 1989', href: ris('LrT', '10000103', 'Artikel', '36') }],
  },
  vbg: {
    duty: 'required',
    rows: {
      laws: 'jeder Gesetzentwurf der Landesregierung',
      ordinances: NOT_IN_CONSTITUTION,
      motions: NOT_IN_CONSTITUTION,
      who: 'jede Person; der Entwurf steht auf der Website des Landes',
      frist: NOT_IN_CONSTITUTION,
      omission: 'geregelt nur für die Anhörung der Kammern und des Gemeindeverbands: ohne Einfluss auf die Verfassungsmäßigkeit',
    },
    basis: [{ label: 'Art. 34 Landesverfassung', href: ris('LrVbg', '20000001', 'Artikel', '34') }],
  },
  w: {
    duty: 'notInConstitution',
    note: 'Die Stadtverfassung schweigt dazu, und eine Volltextsuche im Wiener Landesrecht fand keine Bestimmung zum Begutachtungsverfahren bei Gesetzen. Ausgeschlossen ist eine solche damit nicht.',
    rows: {},
    basis: [{ label: 'Wiener Stadtverfassung', href: 'https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=LrW&Gesetzesnummer=20000308' }],
  },
}

/** The nine Länder in the alphabet's order, as everywhere on the site. */
export const RECHTSLAGE_LAENDER: readonly LandRechtslage[] = LAND_CODES.map((land) => ({
  land,
  id: LAND_SLUG[land],
  name: LAND_NAME[land],
  ...LAND[land],
}))

/** The Länder grouped by their state, for the overview at the top of the section. */
export function laenderByDuty(): { duty: LandDuty; laender: LandRechtslage[] }[] {
  return LAND_DUTY_ORDER
    .map((duty) => ({ duty, laender: RECHTSLAGE_LAENDER.filter((l) => l.duty === duty) }))
    .filter((g) => g.laender.length > 0)
}

/** What the page does not say, one sentence each. */
export const RECHTSLAGE_NOT_COVERED: readonly string[] = [
  'Ob das Recht der EU eine Konsultation vorschreibt, ist hier nicht erhoben; was der Monitor von der Gesetzgebung der EU liest, steht unter EU-Recht.',
  'Art. 14b Abs. 4 und Art. 21 Abs. 4 B-VG, die besondere Anhörungen zwischen Bund und Ländern regeln, sind nicht gelesen.',
  'Bei den Ländern ist die Landesverfassung gelesen und, wo sie darauf verweist, das Landesgesetz, das sie ausführt. Weitere Gesetze und Richtlinien der Landesregierungen sind nicht systematisch durchsucht.',
  'Für Verordnungen der Bezirkshauptmannschaften und Gemeinden ist nichts erhoben.',
]
