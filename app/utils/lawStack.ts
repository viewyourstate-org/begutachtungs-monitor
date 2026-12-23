/**
 * The laws of a period by the way they took, as one stacked bar: the
 * classes' tones and terms, and the rows of the chart. Drawn on `/zahlen`
 * and on `/vision`, so a class reads the same on both; the grammar of the
 * tones is `chart.ts`'s, the counts the record's (`lawRouteMeters`), and
 * the lists they were counted from stand under it on both
 * (`LAW_STACK_SOURCES`).
 *
 * The fullest class in ink, the in-between ones in grey, the class where
 * nothing took place hollow, the gap of the sources dashed and set apart.
 * The order is the record's (`LAW_ROUTES`): ways, never actors.
 */
import { lawRouteMeters } from '#shared/utils/bedingungen'
import type { LawRoute } from '#shared/utils/lawRoutes'
import { parliamentProcedureSource, risSource, type SourceEntry } from '#shared/utils/provenance'
import { BUND_ADDRESSES } from '#shared/utils/quellenAdressen'
import type { StackRow, StackTone } from '~/utils/chart'

export const LAW_STACK: Record<LawRoute, Pick<StackRow, 'term' | 'apart'> & { tone: StackTone }> = {
  consulted: { tone: 'ink' },
  committee: { tone: 'dark', term: 'bedingungen-ausschussbegutachtung' },
  exempt: { tone: 'mid', term: 'bedingungen-budgetverfahren' },
  none: { tone: 'hollow', term: 'bedingungen-ohne-begutachtung' },
  unknown: { tone: 'dashed', term: 'bedingungen-nicht-feststellbar', apart: true },
}

/** Parliament's list of the Gesetzesvorschläge and the RIS's of the Bundesgesetzblatt, the whole lists. */
export const PARLIAMENT_BILLS_LIST = 'https://www.parlament.gv.at/recherchieren/gegenstaende/gesetzesinitiativen/'
export const RIS_BGBL_LIST = 'https://www.ris.bka.gv.at/Bgbl-Auth/'

/** What the bar is counted from, each entry with the publisher's own list. */
export const LAW_STACK_SOURCES: readonly SourceEntry[] = [
  { what: 'Ministerialentwürfe', publisher: 'parlament', terms: 'keine-lizenz', href: BUND_ADDRESSES.parlament.href },
  { ...parliamentProcedureSource('Gesetzesvorschläge'), href: PARLIAMENT_BILLS_LIST },
  { ...risSource('Bundesgesetzblatt'), href: RIS_BGBL_LIST },
  { ...risSource('Begutachtungen'), href: BUND_ADDRESSES.ris.href },
]

export const lawStackRows = (): StackRow[] => lawRouteMeters().map((m) => ({ ...m, ...LAW_STACK[m.key as LawRoute] }))
