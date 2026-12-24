/**
 * How far the monitor can follow each Land, in one place (25.10.2026): the
 * sentence of each Land's row on /datenlage (`summary`) and the one-line
 * notice of the lists (`LandCoverageNote`, `complete`; the fold „Wie
 * vollständig die Länder-Entwürfe sind" until 14.11.2026) read these
 * facts, so the two cannot drift apart; never more than was measured
 * (docs/research/laender-luecken.md holds the numbers).
 *
 * The table of the Länder in the lists, a cell of two or three words per
 * step, stood here until it left the lists; its words were the cells of
 * /datenlage until 03.12.2026, when each cell there got one text of its
 * own (`shared/utils/datenlage.ts`), and its row labels went with it.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { LandCode } from '../types'

/**
 * The steps of a Land the old table had, in its order: the keys of
 * /datenlage's steps for the Länder, besides the two it did not have
 * (`statementCount`, `eu`).
 */
export const COVERAGE_ROWS = ['verordnungen', 'archive', 'frist', 'way', 'kundmachung', 'tgu', 'texts', 'statements'] as const

export type CoverageRow = (typeof COVERAGE_ROWS)[number]

export interface LandCoverage {
  /**
   * What the list holds of this Land, and what it does not, as /datenlage
   * says it. `complete` where the Land shows everything the list needs: the
   * Länder without it are the ones the lists' notice names.
   */
  summary: string
  complete: boolean
}

export const LAND_COVERAGE: Record<LandCode, LandCoverage> = {
  bgld: {
    summary: 'zeigt alle Entwürfe seit 2007. Den Beginn einer Begutachtung nennt das Land nicht; ein Entwurf steht beim Ende seiner Frist.',
    complete: true,
  },
  noe: {
    summary: 'zeigt einen Entwurf nur, solange seine Begutachtung läuft; abgeschlossene fehlen, und was aus ihnen wurde, lässt sich hier nicht verfolgen.',
    complete: false,
  },
  stmk: {
    summary: 'zeigt die Gesetzesentwürfe, die die Landesregierung seit Juni 2015 dem Landtag zur Begutachtung übermittelt hat; ältere fehlen, Verordnungsentwürfe liest der Monitor nicht.',
    complete: false,
  },
  vbg: {
    summary: 'steht hier nur mit Gesetzesentwürfen, und nur solange ihre Begutachtung läuft: Der Monitor liest die Seite der laufenden Begutachtungen des Landes. Laufende und kürzlich abgeschlossene Gesetzesvorhaben führt das Land auf einer eigenen Seite, mit Stellungnahmen, Regierungsvorlage, Beschluss und Gesetzblatt; diese Seite liest der Monitor noch nicht.',
    complete: false,
  },
  ktn: {
    // Not read (`closedSources.ts`): the lists name Kärnten by its state and not among the incomplete.
    summary: 'veröffentlicht seine Entwürfe auf der Website des Landes. Deren robots.txt schließt Programme aus, und das Impressum verlangt eine schriftliche Genehmigung; der Monitor liest die Entwürfe deshalb seit 24.12.2026 nicht. Die Landesgesetze zeigt er aus dem RIS.',
    complete: false,
  },
  ooe: {
    // 14.12.2026: closed Verordnungsentwürfe since September 2017 stand in an archive the
    // monitor does not read (datenlage-pruefung.md, „Nachprüfung 14.12.2026"), so the list of
    // /entwuerfe does not hold them all.
    summary: 'zeigt alle Gesetzesentwürfe seit 2020 mit ihrem Weg bis zur Kundmachung. Verordnungsentwürfe nennen keinen Beginn; sie stehen beim Ende ihrer Frist. Die abgeschlossenen führt das Land in einem Archiv seit September 2017, das der Monitor nicht liest.',
    complete: false,
  },
  sbg: {
    summary: 'zeigt alle Entwürfe seit 2004. Bei abgeschlossenen nennt das Land die Frist nicht mehr, nur den Beginn.',
    complete: true,
  },
  t: {
    summary: 'führt Gesetzesentwürfe nur einige Wochen auf seiner Liste; ältere fehlen. Verordnungsentwürfe nennen keine Frist.',
    complete: false,
  },
  w: {
    summary: 'zeigt einen Entwurf höchstens ein Jahr lang; ältere fehlen, und was aus ihnen wurde, lässt sich nicht verfolgen.',
    complete: false,
  },
}
