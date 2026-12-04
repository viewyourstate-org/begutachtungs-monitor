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
 * EVERY SENTENCE IS READ AT ITS SOURCE, on 29.11.2026, in the RIS, for the
 * circulars the RIS does not hold at the Bundeskanzleramt, and for the
 * practice of the Bund in Parliament's Fachinfo; quotes stand in the text's
 * own words. Descriptive, as the Datenlage is: the Länder in the alphabet's
 * order, no grade. What a text does not say („nicht geregelt") means the
 * provision named under „Grundlage" is silent, not that no other text
 * exists: where a rule outside the constitution was searched and not found,
 * the entry says so. What follows in law from a missing Begutachtung is
 * quoted, never interpreted (`docs/decisions/framing.md`; whether a Vorlage
 * before the end of the Konsultationsmechanismus' four weeks breaches it is
 * a question for the Verfassungsdienst, not for this page).
 *
 * READ TWICE ON THAT DAY. The first reading said „Weder die Verfassung noch
 * ein Gesetz" and „Kein Text regelt es", and that a search in Wien and in
 * Salzburg found nothing. The second searched the whole federal and Land
 * law in the RIS (full text, „Begutachtungsverfahren", „Begutachtungsrecht",
 * Gesetzentwürfe and Gesetzesentwürfe with Begutachtung, Stellungnahme or
 * Einbringung) and found what narrows each of them: § 7
 * Verhältnismäßigkeitsprüfungs-Gesetz, the rights of chambers and other
 * bodies „vor ihrer Einbringung", Pkt 2.1.9 of the 1999 circular, § 31 of
 * two Landesgesetze, Art. 38 Abs. 2 K-LVG for Kärnten's Verordnungen. A
 * claim of absence on this page is a claim about that search.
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
  /** The section „Begutachtung" (04.12.2026); `bund` and `laender` were sections before, `bund` is its first row now. */
  begutachtung: 'begutachtung',
  bund: 'bund',
  vorlage: 'vorlage',
  /** A former section's anchor, kept on „Begutachtung" (`ProseSection` `formerId`). */
  laender: 'laender',
  /** The strip at the foot of „Begutachtung" that holds for all nine Länder (04.12.2026); each Land's opened row links it. */
  alleLaender: 'alle-laender',
  /** „Volksrechte der Länder" (04.12.2026, `volksrechte.ts`); `/wege`'s Länder rows link it. */
  volksrechte: 'volksrechte',
} as const

/**
 * Art. 1 of the Konsultationsmechanismus: Abs. 1 names the Bund's drafts and
 * who is sent them, Abs. 2 the Länder's, Abs. 4 the Fristen for both. Each
 * side is cited with its own Absatz and Abs. 4 (30.11.2026; the Bund's stood
 * as „Abs. 4" alone beside the Länder's „Abs. 2 und 4").
 */
const konsultation = (abs: string): LawText => ({
  label: `Art. 1 Abs. ${abs} Vereinbarung über einen Konsultationsmechanismus, BGBl. I Nr. 35/1999`,
  href: ris('Bundesnormen', '10001558', 'Artikel', '1'),
})
const KONSULTATION = konsultation('1 und 4')
const KONSULTATION_LAENDER = konsultation('2 und 4')
const KONSULTATION_COST: LawText = {
  label: 'Art. 4 Abs. 2 und 5 Vereinbarung über einen Konsultationsmechanismus',
  href: ris('Bundesnormen', '10001558', 'Artikel', '4'),
}
const DURCHFUEHRUNG: LawText = {
  label: 'Durchführungsrundschreiben zum Konsultationsmechanismus, 1999, GZ 603.767/1-V/1/99',
  href: 'https://www.bundeskanzleramt.gv.at/dam/jcr:4df864d7-29ec-4656-89e5-3110cfb9a0e7/rs_1999.pdf',
}
/** Parliament's own account of the practice, the source where no provision says it. */
const FACHINFO: LawText = {
  label: 'Fachdossier des Parlaments „Wie funktionieren Begutachtungsverfahren zu Gesetzentwürfen?“, Stand 03.02.2026',
  href: 'https://www.parlament.gv.at/fachinfos/rlw/Wie-funktionieren-Begutachtungsverfahren-zu-Gesetzentwuerfen',
}
const WFA_GV: LawText = { label: BEDINGUNGEN_MASSSTAB.frist.source, href: BEDINGUNGEN_MASSSTAB.frist.href }
const AKG: LawText = { label: '§ 93 Abs. 2 Arbeiterkammergesetz 1992', href: ris('Bundesnormen', '10008787', 'Paragraf', '93') }
const WKG: LawText = { label: '§ 10 Abs. 1 Wirtschaftskammergesetz 1998', href: ris('Bundesnormen', '10007962', 'Paragraf', '10') }
const AERZTEG: LawText = { label: '§ 66c Ärztegesetz 1998', href: ris('Bundesnormen', '10011138', 'Paragraf', '66c') }
const TAERZTEKG: LawText = { label: '§ 3 Tierärztekammergesetz', href: ris('Bundesnormen', '20007942', 'Paragraf', '3') }
const HSG: LawText = { label: '§ 4 Abs. 3 Hochschülerinnen- und Hochschülerschaftsgesetz 2014', href: ris('Bundesnormen', '20008892', 'Paragraf', '4') }
const VPG: LawText = { label: '§ 7 Verhältnismäßigkeitsprüfungs-Gesetz (mit §§ 2 und 4)', href: ris('Bundesnormen', '20011518', 'Paragraf', '7') }
/** The Nationalrat's rules of procedure, read 04.12.2026 for „Anträge im Parlament". */
const GOG_23B: LawText = { label: '§ 23b Abs. 1 Geschäftsordnungsgesetz 1975', href: ris('Bundesnormen', '10000576', 'Paragraf', '23b') }
const GOG_40: LawText = { label: '§ 40 Abs. 1 Geschäftsordnungsgesetz 1975', href: ris('Bundesnormen', '10000576', 'Paragraf', '40') }
const bvg = (n: string, abs: string): LawText => ({ label: `Art. ${n} Abs. ${abs} B-VG`, href: ris('Bundesnormen', '10000138', 'Artikel', n) })

/**
 * The texts read on 29.11.2026 for when a Regierungsvorlage may be tabled.
 * None says it in general; the 1999 circular and the rights of chambers and
 * other bodies rule a part (`VORLAGE_RULES_DE`). `/zahlen`'s Maßstab for
 * the question (`CHECK_DE.vorlage`, `shared/utils/bedingungen.ts`) links
 * this list, so the absence carries its proof here, with the addresses.
 */
export const RECHTSLAGE_VORLAGE_TEXTS: readonly LawText[] = [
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
  DURCHFUEHRUNG,
  WFA_GV,
  AKG,
  WKG,
  AERZTEG,
  TAERZTEKG,
  HSG,
]

/**
 * The legal position of the Bund in two sentences, here and as `/zahlen`'s
 * Maßstab on the question whether there was a Begutachtung: no general duty,
 * and what single laws ask. „Weder die Verfassung noch ein Gesetz" alone was
 * wrong (29.11.2026): § 7 Verhältnismäßigkeitsprüfungs-Gesetz prescribes a
 * public Begutachtung, and several laws give a body the right to one.
 */
export const BUND_DUTY_DE = 'Eine allgemeine Pflicht zur Begutachtung steht weder in der Verfassung noch in einem Gesetz. Einzelne Gesetze schreiben sie für bestimmte Vorhaben vor oder verlangen, Entwürfe bestimmten Stellen zu übermitteln.'

/** What the texts read do say about when a Vorlage may be tabled; here and in the Maßstab of `CHECK_DE.vorlage`. Stated, never applied to a draft. */
export const VORLAGE_RULES_DE = 'Den Arbeiter- und Wirtschaftskammern und einzelnen anderen Stellen sind Gesetzentwürfe vor der Einbringung mit ausreichender oder angemessener Frist zu übermitteln. Und verlangt ein Land, der Gemeindebund oder der Städtebund Verhandlungen über die Kosten, darf der Ministerratsvortrag laut Durchführungsrundschreiben nicht eingebracht werden, solange das Konsultationsgremium keine Empfehlung ausgesprochen hat.'

/** One fact of a block that holds for the Bund, or for all Länder alike: a label, our sentence or a quotation, and the texts it stands on. */
export interface LawFact {
  label: string
  text: string
  /** `text` is the source's own words. */
  quoted?: boolean
  sources: readonly LawText[]
}

/**
 * The short answers' words (maintainer, 04.12.2026): one word or a number
 * per cell, every condition in the opened row. In the table's layout the
 * recurring ones are drawn as marks (`BEGUTACHTUNG_MARKS`), explained in
 * the legend at the head of the table (`BEGUTACHTUNG_DE.legend`); stacked
 * on a phone, and for a screen reader, the word stands. „Nicht geregelt"
 * and „nicht erhoben" as words are grey (`RECHTSLAGE_MUTED`), so the facts
 * stand out.
 */
export const SHORT_NOT_REGULATED = 'nicht geregelt'
const SHORT_PRACTICE = 'Praxis'
/** A soft hyphen (`\u00AD`) at a compound's joint: in a narrow column it breaks there, never as „Ausschussbe-schluss“. */
const SHORT_COMMITTEE = 'auf Ausschuss\u00ADbeschluss'
/**
 * „Gesetz gültig" until 04.12.2026: the texts say a missing Begutachtung
 * leaves the law valid, and the shorter form did not say what follows.
 */
const SHORT_VALID = 'Gesetz bleibt gültig'
const SHORT_CITIZENS = 'Landes\u00ADbürgerinnen und -bürger'
/** The cells drawn in grey as words (stacked on a phone): what the texts leave open. */
export const RECHTSLAGE_MUTED: readonly string[] = [SHORT_NOT_REGULATED]
/** A Land's full answer where its constitution says nothing; `volksrechte.ts` uses it too. */
export const NOT_IN_CONSTITUTION = 'in der Landesverfassung nicht geregelt'

export const RECHTSLAGE_BUND = {
  summary: `${BUND_DUTY_DE} Dass die Ministerien ihre Entwürfe zur Begutachtung aussenden, ist laut Parlament eine „seit den 1960er-Jahren etablierte Praxis“. Rundschreiben des Verfassungsdienstes im Bundeskanzleramt setzen sie voraus; eine Verordnung regelt die Frist.`,
  summarySources: [FACHINFO],
  facts: [
    {
      label: 'Wer Stellung nehmen kann',
      text: 'Jede und jeder kann nun im Begutachtungsverfahren Stellungnahmen abgeben und Stellungnahmen anderer unterstützen.',
      quoted: true,
      sources: [FACHINFO],
    },
    /* 04.12.2026, with the column „Anträge im Parlament": the Bund's window
     * in Parliament (§ 23b, since 1.8.2021) and the committees' invitation
     * (§ 40 Abs. 1), which the GOG-NR does not call a Begutachtung.
     * Both read again in the RIS on 05.12.2026, and two wordings corrected.
     * The window stood as „solange der Nationalrat sie behandelt": § 23b
     * says „Während des parlamentarischen Gesetzgebungsverfahrens", which
     * the Bundesrat's phase belongs to, and the doors say „bis zum Beschluss
     * im Bundesrat" for that reason (`SECOND_ROUND_WINDOW`, `app/utils/spine.ts`,
     * where the shorter wording was dropped on 03.10.2026). And § 40 says
     * „einzuladen": the verb stood inside the quotation marks as „einladen". */
    {
      label: 'Anträge im Parlament',
      text: 'Zu Vorlagen der Bundesregierung, Anträgen von Abgeordneten oder Ausschüssen, Gesetzesanträgen des Bundesrates und Volksbegehren „können … Stellungnahmen abgegeben werden“, solange das parlamentarische Gesetzgebungsverfahren läuft; sie werden veröffentlicht, die von Privatpersonen nur mit deren Einwilligung. Die Ausschüsse können Sachverständige oder andere Auskunftspersonen „zur mündlichen oder schriftlichen Äußerung“ einladen.',
      sources: [GOG_23B, GOG_40],
    },
    {
      label: 'Frist',
      text: BEDINGUNGEN_MASSSTAB.frist.text,
      quoted: true,
      sources: [WFA_GV],
    },
    {
      label: 'Frist für Länder und Gemeinden',
      text: 'Den Ländern, dem Gemeindebund und dem Städtebund sind Gesetzes- und Verordnungsentwürfe mit einer Frist von mindestens vier Wochen zu übermitteln, Gesetzesvorschläge der Bundesregierung mit mindestens einer Woche.',
      sources: [KONSULTATION],
    },
    {
      label: 'Mitwirkung der Länder',
      text: 'Bei Gesetzen über das öffentliche Auftragswesen, die Informationsfreiheit und das Verfahren der Verwaltungsgerichte hat der Bund den Ländern Gelegenheit zu geben, „an der Vorbereitung“ mitzuwirken. Über Vorhaben im Dienstrecht haben Bund und Länder einander zu informieren.',
      sources: [bvg('14b', '4'), bvg('22a', '4'), bvg('136', '2'), bvg('21', '4')],
    },
    {
      label: 'Kammern',
      text: 'Gesetzentwürfe sind den Arbeiterkammern und den Wirtschaftskammern „vor ihrer Einbringung“ zu übermitteln, mit ausreichender oder angemessener Frist; ebenso Verordnungsentwürfe, die ihre Aufgaben oder Interessen berühren.',
      sources: [AKG, WKG],
    },
    {
      label: 'Andere Stellen',
      text: 'Weitere Gesetze verlangen, Entwürfe bestimmten Stellen mit angemessener Frist zu übermitteln, wenn sie deren Interessen oder Angelegenheiten berühren, darunter der Ärztekammer, der Tierärztekammer und der Österreichischen Hochschülerinnen- und Hochschülerschaft.',
      sources: [AERZTEG, TAERZTEKG, HSG],
    },
    {
      label: 'Reglementierte Berufe',
      text: 'Entwürfe der Ministerien, die den Zugang zu einem reglementierten Beruf oder seine Ausübung beschränken, sind, von Ausnahmen abgesehen, „vor der Erlassung einem allgemeinen Begutachtungsverfahren zu unterziehen“ und „für jedermann zugänglich zu veröffentlichen“.',
      sources: [VPG],
    },
    {
      label: 'Wenn sie unterbleibt',
      text: 'Wird Ländern und Gemeinden innerhalb ihrer Frist keine Gelegenheit zur Stellungnahme gegeben, „ist ein Ersatz der durch die Verwirklichung des Vorhabens zusätzlich verursachten finanziellen Ausgaben zu leisten“, über einer Bagatellgrenze. Bei der Mitwirkung der Länder nach Art. 14b und Art. 21 B-VG „kann ein Gesetzesbeschluss verfassungswidrig sein“, so das Parlament. In den übrigen hier genannten Bestimmungen ist es nicht geregelt.',
      sources: [KONSULTATION_COST, FACHINFO],
    },
  ] satisfies LawFact[],
  /**
   * The Bund's short answers in „Begutachtung" (04.12.2026), cut from the
   * summary and the facts above. „Anträge im Parlament" since the same day:
   * „hier nicht erhoben" stood here while the column was the Landtag's.
   */
  short: {
    laws: SHORT_PRACTICE,
    // The ministries send Verordnungsentwürfe out too: the monitor reads them in RIS's Begutachtung list.
    ordinances: SHORT_PRACTICE,
    // § 23b Abs. 1 and § 40 Abs. 1 GOG-NR (the fact „Anträge im Parlament" above).
    motions: 'Stellungnahme möglich\nAusschuss kann einladen',
    who: 'alle',
    // „Im Regelfall soll …" (§ 9 Abs. 3 WFA-GV): the condition stands in the opened row.
    frist: '6 Wochen',
    // For Länder and Gemeinden (Konsultationsmechanismus); the rest in the opened row.
    omission: 'Kostenersatz\nan Länder und Gemeinden',
  } satisfies Record<BegutachtungColumn, string>,
  /** When the Regierungsvorlage may be tabled: no text says it in general; `RECHTSLAGE_VORLAGE_TEXTS` were read. */
  vorlage: {
    heading: 'Wann die Regierungsvorlage eingebracht werden darf',
    text: `Keiner der gelesenen Texte regelt es allgemein. ${VORLAGE_RULES_DE}`,
    read: 'Gelesen wurden:',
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

/* ------------------------------------------------------------------ */
/* The comparison table „Begutachtung" (04.12.2026)                    */
/* ------------------------------------------------------------------ */

/**
 * A row of a comparison table on the page (`RechtslageTable`): the Bund or
 * a Land, its short answers by column, the hashes that open it, and the
 * record its opened row shows in full (`data`), so the page's detail slot
 * reads it from the row instead of looking it up by id.
 */
export interface RechtslageTableRow<C extends string, D = undefined> {
  id: string
  name: string
  /** A second line under the name, smaller (Oberösterreich's instrument). */
  sub?: string
  cells: Record<C, string>
  /** Further hashes that open this row (an anchor inside its detail). */
  anchors?: readonly string[]
  /**
   * A mark for one cell of this row that differs from the one its words
   * would take (`BEGUTACHTUNG_MARKS`): the Bund's „alle" rests on practice,
   * not on a text, and takes the outline (maintainer, 04.12.2026).
   */
  marks?: Partial<Record<C, RechtslageCellMark>>
  data: D
}

/**
 * The query parameter that holds the page's one open row (`?zeile=tirol`),
 * as `/datenlage` holds its open source (`?quelle=`): the server renders the
 * row open, so it works without JavaScript, find-in-page reaches it, and the
 * address can be sent (maintainer, 04.12.2026, in the branch's review; a
 * client state with any number of open rows until then).
 */
export const RECHTSLAGE_ROW_PARAM = 'zeile'

/** The row an address's hash opens: its own id, or an anchor inside its detail (`#vorlage`). */
export function rowForHash<R extends { id: string; anchors?: readonly string[] }>(rows: readonly R[], hash: string): R | undefined {
  const id = hash.replace(/^#/, '')
  if (!id) return undefined
  return rows.find((r) => r.id === id || r.anchors?.includes(id))
}

/** A column of a comparison table; `group` names the bar over consecutive columns. */
export interface RechtslageTableColumn<C extends string> {
  key: C
  label: string
  group?: string
}

/**
 * The marks of the comparison tables (maintainer, 04.12.2026, after mocks
 * of words, marks beside words and marks alone): a scale of how much a text
 * says, in the logic of `/datenlage`'s fills, as circles so they are not
 * read as its rectangles. `full` (ink): the text requires it, or grants it
 * to everyone. `part` (grey, no outline): only on a decision, or only for
 * some. `practice` (an outline, empty): no text requires it, it is done all
 * the same. `open` (dotted): the text says nothing, which is not „none":
 * beside a full „alle" an empty circle would read as „nobody".
 */
export type RechtslageMark = 'full' | 'part' | 'practice' | 'open'

/** How a short answer is drawn in the table's layout; `word` keeps it beside the mark, where the mark alone cannot say which part. */
export interface RechtslageCellMark {
  mark: RechtslageMark
  word?: boolean
}

/**
 * A line of a table's legend (maintainer, 04.12.2026): a lead that names
 * what the line's columns ask, then each mark with
 * one word, as a `/datenlage` sheet's legend has its fill and its frame
 * under their leads. `text` is the entry's meaning in full, which the
 * legend's fold („Was die Angaben heißen") holds under the same lead.
 */
export interface RechtslageLegendLine {
  lead: string
  entries: readonly { mark: RechtslageMark; label: string; text: string }[]
}

/** What every comparison table of the page says in its legend. */
export const RECHTSLAGE_TABLE_DE = {
  // The fold's name on `/datenlage` too (`DATENLAGE_MATRIX_DE.meanings`): one name for one thing.
  meanings: 'Was die Angaben heißen',
  /** The lead of the line whose mark may stand in any column. */
  everyColumn: 'Jede Spalte',
} as const

/** The line every table shares: „nicht geregelt", dotted, in any column. */
export const rechtslageOpenLine = (text: string): RechtslageLegendLine => ({
  lead: RECHTSLAGE_TABLE_DE.everyColumn,
  entries: [{ mark: 'open', label: SHORT_NOT_REGULATED, text }],
})

/**
 * The columns of „Begutachtung" (04.12.2026, maintainer's decision): the
 * Bund and the nine Länder as rows replaced the grouping by duty and the
 * nine blocks per Land. Each cell is a short answer cut from the row's own
 * wording (`rows`, `RECHTSLAGE_BUND.facts`), which the opened row shows in
 * full with its sources; „Vorlage an den Landtag" and „Stellungnahmen" are
 * there only, as the facts of interest to the fewest readers.
 *
 * TWO GROUPS (maintainer, 04.12.2026): the first three columns answer
 * whether a kind of draft goes into a Begutachtung, the last three how it
 * runs; without the bars a reader met „Praxis" under „Gesetzesentwürfe"
 * and had to read the note above the table to know what was asked.
 */
export type BegutachtungColumn = 'laws' | 'ordinances' | 'motions' | 'who' | 'frist' | 'omission'

const BEGUTACHTUNG_GROUP = { what: 'Was begutachtet wird', how: 'Ablauf und Folgen' } as const

export const BEGUTACHTUNG_COLUMNS: readonly RechtslageTableColumn<BegutachtungColumn>[] = [
  { key: 'laws', label: 'Gesetzes\u00ADentwürfe', group: BEGUTACHTUNG_GROUP.what },
  { key: 'ordinances', label: 'Verordnungs\u00ADentwürfe', group: BEGUTACHTUNG_GROUP.what },
  // „Anträge im Landtag" until 04.12.2026: the Bund's row had nothing to say under it (a Landtag is the Land's parliament).
  { key: 'motions', label: 'Anträge im Parlament', group: BEGUTACHTUNG_GROUP.what },
  { key: 'who', label: 'Wer Stellung nehmen kann', group: BEGUTACHTUNG_GROUP.how },
  { key: 'frist', label: 'Frist', group: BEGUTACHTUNG_GROUP.how },
  { key: 'omission', label: 'Wenn sie unterbleibt', group: BEGUTACHTUNG_GROUP.how },
]

export const BEGUTACHTUNG_DE = {
  heading: 'Begutachtung',
  /**
   * One line per question the marks answer, and „nicht geregelt" for every
   * column (maintainer, 04.12.2026: one mark with two words, „vorgeschrieben
   * · alle", read as two answers in one label). „Praxis" and „Nicht
   * geregelt" stood as a paragraph above the table until the same day, and
   * „vorgeschrieben" and „auf Beschluss" were explained nowhere.
   */
  legend: [
    {
      lead: BEGUTACHTUNG_GROUP.what,
      entries: [
        { mark: 'full', label: 'vorgeschrieben', text: 'Ein gelesener Text verlangt eine Begutachtung; Ausnahmen stehen in der geöffneten Zeile.' },
        { mark: 'part', label: 'auf Beschluss', text: 'Eine Begutachtung gibt es, wenn die Landesregierung oder, bei Anträgen, der Ausschuss des Landtags es beschließt.' },
        { mark: 'practice', label: SHORT_PRACTICE, text: 'Eine allgemeine Pflicht steht in keinem gelesenen Text; Entwürfe werden dennoch zur Begutachtung ausgesandt.' },
      ],
    },
    {
      lead: 'Wer Stellung nehmen kann',
      entries: [
        { mark: 'full', label: 'alle', text: 'Jede Person kann Stellung nehmen.' },
        { mark: 'part', label: 'nur ein Teil', text: 'Nur die Personen oder Stellen, die neben dem Zeichen stehen; welche Stellen, steht in der geöffneten Zeile.' },
        { mark: 'practice', label: SHORT_PRACTICE, text: 'Kein gelesener Text regelt es; in der Praxis kann jede Person Stellung nehmen.' },
      ],
    },
    rechtslageOpenLine('Die Verfassung sagt nichts dazu; ein anderes Gesetz ist damit nicht ausgeschlossen.'),
  ] satisfies RechtslageLegendLine[],
  /** The link from a row's detail to the same Land in „Volksrechte". */
  otherTable: 'Volksrechte',
  caption: 'Begutachtung je Bund und Land: Gesetzes- und Verordnungsentwürfe, Anträge im Parlament, wer Stellung nehmen kann, Frist, und was folgt, wenn sie unterbleibt',
  rowHeader: 'Bund oder Land',
  allLaender: 'Dazu gilt für alle neun Länder',
} as const

/**
 * The short answers drawn as marks in „Begutachtung" (04.12.2026): the
 * first three columns' scale, „Wer Stellung nehmen kann", and „nicht
 * geregelt" wherever it stands. Every other answer stays a word. The two
 * partial answers of „Wer" keep their word beside the mark: grey says
 * „only some", the word says who.
 */
export const BEGUTACHTUNG_MARKS: Readonly<Record<string, RechtslageCellMark>> = {
  vorgeschrieben: { mark: 'full' },
  'auf Beschluss': { mark: 'part' },
  [SHORT_COMMITTEE]: { mark: 'part' },
  [SHORT_PRACTICE]: { mark: 'practice' },
  alle: { mark: 'full' },
  [SHORT_CITIZENS]: { mark: 'part', word: true },
  'bestimmte Stellen': { mark: 'part', word: true },
  [SHORT_NOT_REGULATED]: { mark: 'open' },
}

export const LAND_DUTY_DE: Record<LandDuty, string> = {
  required: 'Vorgeschrieben',
  byDecision: 'Wenn die Landesregierung es beschließt',
  notInConstitution: 'In der Landesverfassung nicht geregelt',
}

/**
 * What binds every Land alike, beside its own law (29.11.2026): until then
 * it stood under the Bund only, and a Land whose constitution names no
 * Frist read as if none were set.
 */
export const RECHTSLAGE_LAENDER_ALL: readonly LawFact[] = [
  {
    label: 'Frist für Bund und Gemeinden',
    text: 'Dem Bund, dem Gemeindebund und dem Städtebund sind Gesetzes- und Verordnungsentwürfe mit einer Frist von mindestens vier Wochen zu übermitteln, Gesetzesvorschläge einer Landesregierung mit mindestens einer Woche.',
    sources: [KONSULTATION_LAENDER],
  },
  {
    label: 'Kammern',
    text: 'Gesetzentwürfe sind den Arbeiterkammern und den Wirtschaftskammern „vor ihrer Einbringung“ zu übermitteln, mit ausreichender oder angemessener Frist.',
    sources: [AKG, WKG],
  },
]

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

export interface LandRechtslage {
  land: LandCode
  id: string
  name: string
  duty: LandDuty
  /** One sentence where the state alone would mislead. */
  note?: string
  /** The table's short answers, cut from `rows` and `note` (04.12.2026). */
  short: Record<BegutachtungColumn, string>
  rows: Partial<Record<LandRow, string>>
  basis: readonly LawText[]
}

/**
 * Per Land, read in the RIS on 29.11.2026 (the provisions under `basis`;
 * every mention of the Begutachtung in each constitution, and the Land's law
 * searched for „Begutachtungsverfahren"). The memo
 * `docs/research/wege-zu-einer-rechtsnorm.md` („Länder · Begutachtung",
 * „Landesverordnungen") read them on 14.11.2026; corrected there since:
 * Burgenland, whose constitution says „sollen" and the Landesgesetz that
 * carries it out „hat … einzuräumen" — a duty, with an exception for
 * urgency — and lets the Vorlage reach the Landtag only after the six weeks
 * (§ 9 Abs. 1), the one text found that ties the Vorlage to the end of the
 * Frist; Kärnten, whose Art. 38 Abs. 2 sends the Landesregierung's
 * Verordnungen into a Begutachtung too; and Salzburg and Wien, where single
 * laws ask for one although the constitution does not.
 */
const LAND: Record<LandCode, Omit<LandRechtslage, 'land' | 'id' | 'name'>> = {
  bgld: {
    duty: 'required',
    short: { laws: 'vorgeschrieben', ordinances: SHORT_NOT_REGULATED, motions: SHORT_COMMITTEE, who: SHORT_CITIZENS, frist: '6 Wochen', omission: SHORT_NOT_REGULATED },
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
    short: { laws: 'vorgeschrieben', ordinances: 'vorgeschrieben', motions: SHORT_COMMITTEE, who: 'alle', frist: '4 Wochen', omission: SHORT_VALID },
    rows: {
      laws: 'jede Vorlage der Landesregierung, die einen Gesetzesvorschlag zum Gegenstand hat',
      ordinances: 'Verordnungen der Landesregierung, außer ihrer Geschäftsordnung und vorläufigen gesetzesändernden Verordnungen',
      motions: 'wenn der zuständige Ausschuss es beschließt',
      who: 'jede Person',
      frist: 'mindestens vier Wochen',
      vorlage: 'nach dem Begutachtungsverfahren („bevor sie an den Landtag gelangen“)',
      omission: '„kein Rechtsanspruch“; ohne Einfluss auf die Rechtmäßigkeit des Gesetzes',
    },
    basis: [
      { label: 'Art. 33 K-LVG', href: ris('LrK', '10000208', 'Artikel', '33') },
      { label: 'Art. 38 Abs. 2 K-LVG', href: ris('LrK', '10000208', 'Artikel', '38') },
    ],
  },
  noe: {
    duty: 'required',
    short: { laws: 'vorgeschrieben', ordinances: 'vorgeschrieben', motions: SHORT_NOT_REGULATED, who: 'alle', frist: SHORT_NOT_REGULATED, omission: SHORT_VALID },
    rows: {
      laws: 'jede Vorlage der Landesregierung, die einen Gesetzesvorschlag zum Gegenstand hat',
      ordinances: 'Verordnungen der Landesregierung „von allgemeiner Bedeutung“',
      motions: NOT_IN_CONSTITUTION,
      who: '„Jedermann“, den Entwurf gegen Kostenersatz (Bürgerbegutachtung)',
      frist: NOT_IN_CONSTITUTION,
      vorlage: 'nach dem Begutachtungsverfahren („bevor sie an den Landtag gelangen“)',
      omission: '„kein Rechtsanspruch“; ohne Einfluss auf das gültige Zustandekommen des Landtagsbeschlusses',
    },
    basis: [
      { label: 'Art. 25 NÖ LV', href: ris('LrNO', '20000038', 'Artikel', '25') },
      { label: 'Art. 45a NÖ LV', href: ris('LrNO', '20000038', 'Artikel', '45a') },
    ],
  },
  ooe: {
    duty: 'byDecision',
    short: { laws: 'auf Beschluss', ordinances: 'auf Beschluss', motions: SHORT_COMMITTEE, who: SHORT_CITIZENS, frist: '6 Wochen', omission: SHORT_VALID },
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
    // „Praxis“: the GO of the Landtag names „Gesetzentwürfe, die von der Landesregierung zur
    // Begutachtung ausgesandt werden“ (note), and the monitor reads the Land's list of them (`server/utils/laender/salzburg.ts`).
    short: { laws: SHORT_PRACTICE, ordinances: SHORT_NOT_REGULATED, motions: SHORT_NOT_REGULATED, who: SHORT_NOT_REGULATED, frist: SHORT_NOT_REGULATED, omission: SHORT_NOT_REGULATED },
    note: 'Die Geschäftsordnung des Landtags setzt sie voraus: „Gesetzentwürfe, die von der Landesregierung zur Begutachtung ausgesandt werden“, erhält jede Landtagspartei. Eine Volltextsuche nach „Begutachtungsverfahren“ im Salzburger Landesrecht fand sonst Bestimmungen nur für einzelne Fälle, darunter: Entwürfe, die den Zugang zu einem Beruf oder seine Ausübung beschränken, sind im Begutachtungsverfahren zu veröffentlichen, und „jedermann“ ist Gelegenheit zur Stellungnahme zu geben. Eine allgemeine Pflicht fand sie nicht; ausgeschlossen ist sie damit nicht.',
    rows: {},
    basis: [
      { label: '§ 55 Abs. 7 Landtags-Geschäftsordnungsgesetz', href: ris('LrSbg', '10001124', 'Paragraf', '55') },
      { label: '§ 31 Salzburger Berufsqualifikationen-Anerkennungsgesetz', href: ris('LrSbg', '20001087', 'Paragraf', '31') },
    ],
  },
  stmk: {
    duty: 'required',
    short: { laws: 'vorgeschrieben', ordinances: 'vorgeschrieben', motions: SHORT_COMMITTEE, who: 'alle', frist: '4 Wochen', omission: SHORT_VALID },
    rows: {
      laws: 'jeder Gesetzesentwurf der Landesregierung',
      ordinances: 'jeder Verordnungsentwurf der Landesregierung',
      motions: 'wenn der befasste Ausschuss es beschließt',
      who: 'jede Person',
      frist: '„soll nicht kürzer als vier Wochen sein“',
      statements: '„sind zu veröffentlichen“',
      omission: 'ohne Einfluss auf die Rechtmäßigkeit',
    },
    basis: [{ label: 'Art. 68 L-VG 2010', href: ris('LrStmk', '20000229', 'Artikel', '68') }],
  },
  t: {
    duty: 'required',
    short: { laws: 'vorgeschrieben', ordinances: SHORT_NOT_REGULATED, motions: SHORT_NOT_REGULATED, who: 'bestimmte Stellen', frist: SHORT_NOT_REGULATED, omission: SHORT_VALID },
    rows: {
      laws: 'jeder Gesetzentwurf der Landesregierung, außer die besondere Dringlichkeit lässt es nicht zu',
      ordinances: NOT_IN_CONSTITUTION,
      motions: NOT_IN_CONSTITUTION,
      who: `${NOT_IN_CONSTITUTION}; „jedenfalls … zu hören“ sind Interessenvertretungen der Gemeinden und die Stadt Innsbruck, wenn der Entwurf Interessen von Gemeinden berührt, und die gesetzlichen beruflichen Vertretungen (Kammern), wenn er ihren Wirkungsbereich berührt`,
      frist: NOT_IN_CONSTITUTION,
      omission: 'hindert das Zustandekommen des Gesetzes nicht',
    },
    basis: [{ label: 'Art. 36 TLO 1989', href: ris('LrT', '10000103', 'Artikel', '36') }],
  },
  vbg: {
    duty: 'required',
    short: { laws: 'vorgeschrieben', ordinances: SHORT_NOT_REGULATED, motions: SHORT_NOT_REGULATED, who: 'alle', frist: SHORT_NOT_REGULATED, omission: `${SHORT_VALID}\nnur bei Kammern und Gemeinde\u00ADverband` },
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
    // „Praxis“: the monitor reads Wien's list of drafts in Begutachtung (`server/utils/laender/wien.ts`).
    short: { laws: SHORT_PRACTICE, ordinances: SHORT_NOT_REGULATED, motions: SHORT_NOT_REGULATED, who: SHORT_NOT_REGULATED, frist: SHORT_NOT_REGULATED, omission: SHORT_NOT_REGULATED },
    note: 'Eine Volltextsuche nach „Begutachtungsverfahren“ im Wiener Landesrecht fand Bestimmungen nur für einzelne Fälle, darunter: Entwürfe, die den Zugang zu einem Beruf oder seine Ausübung beschränken, sind zu veröffentlichen, und „Jedermann“ kann mindestens eine Woche lang Stellung nehmen. Findet ein Begutachtungsverfahren statt, ist der Stadtrechnungshof einzubeziehen, und bei Fragen der Gleichbehandlung im Dienst der Gemeinde die Stellen dafür. Eine allgemeine Pflicht fand sie nicht; ausgeschlossen ist sie damit nicht.',
    rows: {},
    basis: [
      { label: 'Wiener Stadtverfassung', href: 'https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=LrW&Gesetzesnummer=20000308' },
      { label: '§ 31 Wiener Dienstleistungsgesetz', href: ris('LrW', '20000046', 'Paragraf', '31') },
      { label: '§ 16 Stadtrechnungshofgesetz', href: ris('LrW', '20000684', 'Paragraf', '16') },
      { label: '§ 26a Wiener Gleichbehandlungsgesetz', href: ris('LrW', '20000144', 'Paragraf', '26a') },
    ],
  },
}

/** The nine Länder in the alphabet's order, as everywhere on the site. */
export const RECHTSLAGE_LAENDER: readonly LandRechtslage[] = LAND_CODES.map((land) => ({
  land,
  id: LAND_SLUG[land],
  name: LAND_NAME[land],
  ...LAND[land],
}))

/**
 * The rows of „Begutachtung": the Bund first, then the Länder. The Bund's
 * row opens at `#vorlage` too, the anchor of „Wann die Regierungsvorlage
 * eingebracht werden darf" in its detail, which `/zahlen`'s Bedingungen link.
 */
/** The table „Begutachtung": the Bund first (its record is `RECHTSLAGE_BUND`, so `data` is null), then each Land with its record. */
export function begutachtungRows(): RechtslageTableRow<BegutachtungColumn, LandRechtslage | null>[] {
  return [
    // „Wer": no text the Bund's row read grants it; Parliament's Fachdossier describes the practice (the fact above).
    { id: RECHTSLAGE_ANCHOR.bund, name: 'Bund', cells: RECHTSLAGE_BUND.short, anchors: [RECHTSLAGE_ANCHOR.vorlage], marks: { who: { mark: 'practice' } }, data: null },
    ...RECHTSLAGE_LAENDER.map((l) => ({ id: l.id, name: l.name, cells: l.short, data: l })),
  ]
}
