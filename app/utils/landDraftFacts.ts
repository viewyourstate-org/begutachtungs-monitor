/**
 * What a Land's draft page shows where the Land publishes a thing the
 * monitor does not read (08.12.2026, maintainer): a row of a facts frame
 * saying where it stands, with the link, not a „Nicht im Monitor" sentence
 * (`docs/decisions/ui.md`, „What exists elsewhere is a row of the facts
 * frame"). Decided here, not in the template, so the conditions are tested.
 *
 * Pure: no Nuxt auto-imports, so vitest reads it as it is.
 */
import type { LandConsultation, LandDocument, LandDraftDetail, LandDraftKind, LandEnacted, LandStage } from '#shared/types'
import { formatDateDe } from '#shared/utils/format'
import type { GapKind } from '#shared/utils/gaps'
import { DOCUMENT_REPLACED_DE, landReplaced } from '#shared/utils/landReplaced'

/** A facts frame's row; the page fills the value of a row without `text` (`FactList`). */
export interface LandFactRow {
  key: string
  title: string
  text?: string
}

/**
 * Steiermark's Frist where the interface the monitor reads gives none
 * (07.12.2026; it delivers it since 14.12.2026 at the latest): on the
 * Landtag's page, which is the draft's own here — while the
 * Begutachtung may run (`fristUnknown: 'outOfScope'`) and for a closed
 * period's draft with its start (`fristGap: 'outOfScope'`). A Frist the
 * page has, Tirol's register without one (`'notPublished'`) and a closed
 * draft whose Land names none stay as they are.
 */
export function landFristElsewhere(d: Pick<LandConsultation, 'deadline' | 'fristUnknown' | 'fristGap' | 'startedAt'>): boolean {
  if (d.deadline) return false
  if (d.fristUnknown) return d.fristUnknown === 'outOfScope'
  return !!d.startedAt && d.fristGap === 'outOfScope'
}

/** Its rows: the start where known, then the Frist, whose value the page links to the draft's page. */
export function landFristElsewhereRows(d: Pick<LandConsultation, 'startedAt'>): LandFactRow[] {
  return [
    ...(d.startedAt ? [{ key: 'beginn', title: 'Beginn der Begutachtung', text: `am ${formatDateDe(d.startedAt)}` }] : []),
    { key: 'frist', title: 'Begutachtungsfrist' },
  ]
}

/** A gap as a row's value: its lead word's kind (none for a sentence that proves no absence) and the sentence. */
export interface LandGap {
  kind?: GapKind
  text: string
}

/** A row whose value is a gap: what the Land does not name, in the row where it would stand (`GapNote`). */
export interface LandGapRow extends LandFactRow {
  gap?: LandGap
}

/** The words of the Länder pages' gap rows (12.12.2026), apart from the logic, so a second language can replace them. */
export const LAND_GAP_ROWS_DE = {
  frist: 'Begutachtungsfrist',
  published: 'Veröffentlicht',
  publishedOn: (d: string) => `am ${d} im Informationsregister`,
  start: 'Beginn der Begutachtung',
  on: (d: string) => `am ${d}`,
  runBy: 'Geführt von',
  runByLandtag: 'Landtag (Ausschuss), versandt vom Verfassungsdienst',
  placed: 'In Begutachtung geschickt',
  noFristInRegister: 'das Land nennt sie im Informationsregister nicht; wenn überhaupt, steht sie im Begutachtungsschreiben unter den Dokumenten. Ob der Entwurf noch offen ist, sagt der Monitor deshalb nicht.',
  noFristAnyMore: 'das Land nennt sie nicht mehr.',
  noStartNorFrist: 'das Land nennt weder Beginn noch Frist.',
  noStartNorFristListed: (byVorlage: boolean) => `das Land nennt weder Beginn noch Frist dieser Begutachtung${byVorlage ? '; in der Liste steht der Entwurf beim Datum seiner Regierungsvorlage' : ''}.`,
  vorlageNotLinked: 'Die Regierungsvorlage ist im RIS nicht verlinkt.',
  vorlageTextNotFound: 'ihren Text fand der Monitor nicht; mit dem Entwurf vergleicht er sie deshalb nicht.',
  vorlageNotFound: 'der Monitor fand sie in den Unterlagen des Landes nicht; mit dem Entwurf vergleicht er sie deshalb nicht.',
  lgblNumberNotFound: 'die Nummer des Landesgesetzblatts fand der Monitor im Verzeichnis des Landtags nicht.',
  enacted: 'Erlassen',
  enactedBy: {
    landesregierung: (d: string) => `von der Landesregierung am ${d}`,
    landeshauptmann: (d: string) => `vom Landeshauptmann am ${d}`,
  },
  /** A Landesgesetzblatt the Land names and RIS does not hold (Burgenland's before 2015): what the page then lacks, each in its place. */
  routeNotInRis: 'ob das Gesetz als Regierungsvorlage oder als Initiativantrag in den Landtag kam. Der Monitor liest es im Rechtsinformationssystem, und dort steht dieses Landesgesetzblatt nicht.',
  lgblNotCompared: 'der Vergleich mit dem Entwurf. Bei einem Teil der Entwürfe zeigt er noch Unterschiede, die es nicht gibt.',
  lgblDayNotInRis: 'der Tag der Kundmachung. Der Monitor liest ihn im Rechtsinformationssystem, und dort steht dieses Landesgesetzblatt nicht.',
  lgblTextNotInRis: 'der Vergleich mit dem Entwurf. Den Text eines Landesgesetzblatts liest der Monitor im Rechtsinformationssystem, und dort steht dieses nicht.',
  documentReplaced: DOCUMENT_REPLACED_DE,
  note: 'Hinweis des Landes',
  /** A revised version of the draft (`LandDraftDetail.revision`). When the Land revised it is not said: nothing proves it. */
  revised: 'Überarbeitete Version',
  revisedNotCompared: 'der Vergleich mit dem ersten Entwurf. Das Land hat beide Fassungen veröffentlicht, sie stehen unter den Dokumenten.',
  draft: 'Entwurf',
  revisedAlone: 'die Fassung, die in Begutachtung war. Das Land führt in seinem Archiv nur die überarbeitete Version.',
  /** Vorarlberg's page per Gesetzesvorhaben links the Vorlage and the Beschluss and dates neither; the Landtag's information system does (`antraege/vorarlberg.ts` reads its motions). */
  vorlageDayInLandtag: 'der Tag, an dem die Vorlage im Landtag einlangte. Den Tag nennt der Landtag in seinem Informationssystem, das der Monitor nur für Anträge liest.',
  decisionDayInLandtag: 'der Tag des Beschlusses. Den Tag nennt der Landtag in seinem Informationssystem, das der Monitor nur für Anträge liest.',
  documentsUnread: (n: number) => `${n === 1 ? 'ein weiteres Dokument' : `${n} weitere Dokumente`} auf der Seite des Gesetzesvorhabens. Der Monitor kennt ${n === 1 ? 'seine Bezeichnung' : 'ihre Bezeichnungen'} nicht.`,
  furtherLawNotCompared: 'der Vergleich mit diesem Gesetz. Der Monitor vergleicht den Entwurf nur mit dem ersten.',
  furtherLawStageUnknown: 'wie weit dieses Gesetz ist.',
  tguNotFound: 'der Monitor fand sie unter den Dokumenten zu diesem Entwurf nicht.',
  statementsNotPublished: 'die Stellungnahmen zu diesem Entwurf.',
  /**
   * Files that bundle Stellungnahmen (`LandDraftDetail.statementBundles`): beside listed ones,
   * in the list's head after „Nicht im Monitor:"; alone, in the rows' place.
   */
  bundlesBeside: (n: number) => `${n === 1 ? 'eine Sammeldatei' : `${n} Sammeldateien`} des Landes mit weiteren Stellungnahmen; wie viele darin stehen und wer sie eingebracht hat, liest der Monitor nicht aus.`,
  bundlesAlone: (n: number) => `In ${n === 1 ? 'einer Sammeldatei' : `${n} Sammeldateien`} veröffentlicht`,
  bundlesAloneWhy: 'Wie viele Stellungnahmen darin stehen und wer sie eingebracht hat, liest der Monitor nicht aus.',
} as const
const DE = LAND_GAP_ROWS_DE

const FOUND_ONCE_CHANGED_DE = (kind: LandDraftKind | undefined) => `Wurde ${kind === 'verordnung' ? 'dieselbe Verordnung' : 'dasselbe Gesetz'} kurz hintereinander zweimal geändert, kann die Zuordnung die frühere Änderung treffen.`
/**
 * Whose finding a Landesgesetzblatt is that the title search found and no
 * text confirmed, and why the Land does not say it itself: it names
 * another, whose title fits the draft less (`LandStage.named`); it names
 * one under its drafts, and none under this one (`LAND_NAMES_LGBL`); or it
 * records nothing after the Begutachtung.
 */
export function landLgblFoundDe(kundmachung: Pick<LandStage, 'named'>, landNamesIt: boolean, kind: LandDraftKind | undefined): string {
  if (kundmachung.named) return `Vom Monitor im Rechtsinformationssystem gefunden. Das Land nennt beim Entwurf ${kundmachung.named}, dessen Titel aber weniger gut zu diesem Entwurf passt.`
  if (landNamesIt) return `Vom Monitor über den Titel im Rechtsinformationssystem gefunden – das Land nennt beim Entwurf keine Kundmachung. ${FOUND_ONCE_CHANGED_DE(kind)}`
  return `Vom Monitor über den Titel im Rechtsinformationssystem gefunden – das Land selbst ordnet seine Entwürfe keiner Kundmachung zu. ${FOUND_ONCE_CHANGED_DE(kind)}`
}

/**
 * Who enacted a Verordnung and when, where the Land names it under the
 * draft (`LandEnacted`, Burgenland): the row before its Kundmachung, for a
 * Verordnung has no chapter of the Landtag. Null for a law.
 */
export function landEnactedRow(enacted: LandEnacted | null | undefined): LandFactRow | null {
  if (!enacted || enacted.by === 'landtag') return null
  return { key: 'erlassen', title: DE.enacted, text: DE.enactedBy[enacted.by](formatDateDe(enacted.decidedAt)) }
}

/**
 * The Begutachtung's frame where the Land names no Frist and no other row
 * says where it stands (12.12.2026): what the Land does give, and the Frist's
 * row holding the gap — a gap is a row of its step's frame, never a sentence
 * beside it. Until then each case was a paragraph of its own. Null where a
 * Frist stands (`fristFact`) or stands elsewhere (`landFristElsewhereRows`).
 */
export function landFristGapRows(
  d: Pick<LandConsultation, 'deadline' | 'fristUnknown' | 'fristGap' | 'startedAt' | 'runBy' | 'placedAt'>,
): LandGapRow[] | null {
  if (d.deadline || landFristElsewhere(d)) return null
  const frist = (text: string): LandGapRow => ({ key: 'frist', title: DE.frist, gap: { kind: 'notPublished', text } })
  // Tirol's Verordnungen: the register they are published in has no field for the Frist.
  if (d.fristUnknown) {
    return [
      ...(d.startedAt ? [{ key: 'veroeffentlicht', title: DE.published, text: DE.publishedOn(formatDateDe(d.startedAt)) }] : []),
      frist(DE.noFristInRegister),
    ]
  }
  // A closed draft read from a register keeps its start and not its Frist (Salzburg).
  if (d.startedAt) return [{ key: 'beginn', title: DE.start, text: DE.on(formatDateDe(d.startedAt)) }, frist(DE.noFristAnyMore)]
  // The Landtag's own Begutachtung (Kärnten, § 18a K-LTGO): who runs it and the day its committee sent the
  // Antrag out are facts, one row each (maintainer, 12.12.2026: no prose in the frame); the dates are the Land's gap.
  if (d.runBy === 'landtag') {
    return [
      { key: 'gefuehrt', title: DE.runBy, text: DE.runByLandtag },
      ...(d.placedAt ? [{ key: 'geschickt', title: DE.placed, text: DE.on(formatDateDe(d.placedAt)) }] : []),
      frist(DE.noStartNorFrist),
    ]
  }
  return [frist(DE.noStartNorFristListed(!!d.placedAt))]
}

/** What the Land adds to a draft, as rows after the Frist's: a revised version beside the first (`revision`), and its remark in its own words (`landNote`). */
export function landNoteRows(detail: Pick<LandDraftDetail, 'landNote' | 'revision'>): LandGapRow[] {
  return [
    ...(detail.revision === 'beside' ? [{ key: 'ueberarbeitet', title: DE.revised, gap: { kind: 'outOfScope' as const, text: DE.revisedNotCompared } }] : []),
    ...(detail.landNote ? [{ key: 'hinweis', title: DE.note, text: detail.landNote }] : []),
  ]
}

/**
 * What the list of documents lacks, one row each beside it: a document
 * another draft's file has taken the place of (`landReplaced`, which leaves
 * the Erläuterungen to their own section where none are left), and the
 * version of the Begutachtung where the Land keeps a revised one alone.
 */
export function landDocumentGapRows(detail: Parameters<typeof landReplaced>[0] & Pick<LandDraftDetail, 'revision'>): (LandGapRow & { gap: LandGap })[] {
  return [
    ...(detail.revision === 'alone' ? [{ key: 'erste-fassung', title: DE.draft, gap: { kind: 'notPublished' as const, text: DE.revisedAlone } }] : []),
    ...landReplaced(detail).rows.map((title, i) => ({ key: `ersetzt-${i}`, title, gap: { kind: 'notPublished' as const, text: DE.documentReplaced } })),
  ]
}

/**
 * Why the row „Die Vorlage" has no link (12.12.2026: a sentence under the
 * frame until then), or null where it has one. A link RIS gives that does
 * not land on this Vorlage (Kärnten, Steiermark) is not offered, and
 * `withheld` says why: „nicht verlinkt" would be untrue there. A link RIS
 * does not give proves no absence: the sentence names what RIS lacks and
 * takes no lead word. A step without its text (Tirol lists the Vorlage's
 * document only some days after it): no comparison, and the row says why.
 */
export function landVorlageGap(o: { url: string | null; withheld: string | null; fromRis: boolean }): LandGap | null {
  if (o.url) return null
  if (o.withheld) return { kind: 'outOfScope', text: o.withheld }
  if (o.fromRis) return { text: DE.vorlageNotLinked }
  return { kind: 'unreadable', text: DE.vorlageTextNotFound }
}

/**
 * The Land's own Textgegenüberstellung among the draft's documents, by its
 * title (Kärnten, Tirol: 23.10.2026); a Regierungsvorlage's is not the
 * draft's. Null where the Land lists none.
 */
export function landTguDocument(documents: readonly LandDocument[]): LandDocument | null {
  return documents.find((d) => /gegenüberstellung|\bTGÜ/i.test(d.title) && !/^Regierungsvorlage\b/.test(d.title)) ?? null
}
