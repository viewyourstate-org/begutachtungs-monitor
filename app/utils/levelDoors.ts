/**
 * The link rows under a level page's header (10.12.2026, `LevelDoors`):
 * what else belongs to the level, each row a page by its name with what
 * stands behind it — the homepage's door rows (`DoorRow`), under the rules
 * of `doors.ts`: a number only once its source answered, the loading words
 * meanwhile, a gap sentence after a failure, and the number the linked
 * list states for the same set, by the function that list counts with.
 *
 * They replace the tab switch „Entwürfe | Anliegen" (`LevelSwitch`), which
 * named the EU's windows „Entwürfe", had no room for a third page and none
 * for a number, and stood as a third row of underlined tabs between the
 * header and a list's own tabs (`docs/decisions/ui.md`).
 *
 * A row's label is the name of the page it leads to, the one every other
 * link uses (`LEVEL_PAGE_NAME_DE`, `EU_PAGE_TITLE_DE`): one word for one
 * thing. The German copy of the rows stands here, beside the data.
 *
 * Pure module: no Nuxt auto-imports, so vitest reads it as it is.
 */
import type { AnliegenListResponse, EuBuergerinitiativenResponse, EuFensterResponse, EuUmsetzungResponse } from '#shared/types'
import { EU_PAGE_TITLE_DE } from '#shared/utils/eu'
import { BUND_ANLIEGEN_PATH, BUND_PATH, EU_ANLIEGEN_PATH, EU_COUNTRY_PATH, EU_PATH, LAENDER_PATH, LEVEL_PAGE_NAME_DE } from '#shared/utils/levelPaths'
import { anliegenDoorAnswer, eciDoorAnswer, fensterDoorAnswer, type DoorAnswer } from './doors'
import { EU_UMSETZUNG_DE, euUmsetzungRunningCount, euUmsetzungView } from './euUmsetzung'

/** Where a row's status comes from: the endpoint of the list it leads to. */
export type DoorSource = 'anliegen' | 'eci' | 'fenster' | 'umsetzung'

/**
 * Each source's request, as the list behind the row makes it, and what of
 * the answer a row keeps (`useLateFetch`'s `transform`): its `DoorAnswer`,
 * never the list. The budget is the list's patience, as on the homepage:
 * the Anliegen wait up to 20 s for lists and records together, so 30 s;
 * the EU's lists answer from the portal, the register and the Cellar, 20 s.
 * `today` is the Vienna day the list splits its tabs by.
 */
export const DOOR_SOURCES: Readonly<Record<DoorSource, { url: string; timeout: number; answer: (raw: unknown, today: string) => DoorAnswer }>> = {
  anliegen: { url: '/api/anliegen', timeout: 30000, answer: (raw) => anliegenDoorAnswer(raw as AnliegenListResponse) },
  eci: { url: '/api/eu-recht/buergerinitiativen', timeout: 20000, answer: (raw) => eciDoorAnswer(raw as EuBuergerinitiativenResponse) },
  fenster: { url: '/api/eu-recht/fenster', timeout: 20000, answer: (raw) => fensterDoorAnswer(raw as EuFensterResponse) },
  umsetzung: { url: '/api/eu-recht/umsetzung', timeout: 20000, answer: (raw, today) => umsetzungDoorAnswer(raw as EuUmsetzungResponse, today) },
}

/**
 * „Richtlinien, die Österreich umzusetzen hat", as the row to „EU-Recht in
 * Österreich" reads it: the number the list states when opened
 * (`euUmsetzungRunningCount`), with the tab's words, „47 Richtlinien mit
 * laufender Frist". Plain text, never the blue chip: nothing here is to be
 * acted on. A Cellar that did not answer is a failure, never a zero.
 */
export function umsetzungDoorAnswer(r: EuUmsetzungResponse, today: string): DoorAnswer {
  const n = euUmsetzungRunningCount(euUmsetzungView(r, today))
  if (n === null) return 'unread'
  return { text: n ? EU_UMSETZUNG_DE.running(n) : EU_UMSETZUNG_DE.runningNone, notes: [], open: false }
}

export type LevelDoorId = 'eu-vorhaben' | 'eu-anliegen' | 'bund-anliegen' | 'eu-recht'

export interface LevelDoor {
  id: LevelDoorId
  /** The name of the page the row leads to. */
  label: string
  href: string
  /** What is counted, as the subject of the loading and gap sentences („Die offenen Anliegen werden noch geladen."). */
  subject: string
  source: DoorSource
  /**
   * The id the row carries: the anchor of the section that stood on
   * „EU-Recht in Österreich" until 10.12.2026, so an old link with that
   * fragment lands on the row that leads to the list. Null elsewhere.
   */
  anchor: string | null
}

/** The rows, each once; the subjects are the homepage's doors' own. */
export const LEVEL_DOORS: Readonly<Record<LevelDoorId, LevelDoor>> = {
  'eu-vorhaben': {
    id: 'eu-vorhaben',
    label: LEVEL_PAGE_NAME_DE[EU_PATH],
    href: EU_PATH,
    subject: 'Die offenen Fristen der Kommission',
    source: 'fenster',
    anchor: 'eu-fenster',
  },
  'eu-anliegen': {
    id: 'eu-anliegen',
    label: LEVEL_PAGE_NAME_DE[EU_ANLIEGEN_PATH],
    href: EU_ANLIEGEN_PATH,
    subject: 'Die Initiativen in der Sammlung',
    source: 'eci',
    anchor: 'eu-buergerinitiativen',
  },
  'bund-anliegen': {
    id: 'bund-anliegen',
    label: LEVEL_PAGE_NAME_DE[BUND_ANLIEGEN_PATH],
    href: BUND_ANLIEGEN_PATH,
    subject: 'Die offenen Anliegen',
    source: 'anliegen',
    anchor: null,
  },
  'eu-recht': {
    id: 'eu-recht',
    label: EU_PAGE_TITLE_DE,
    href: EU_COUNTRY_PATH,
    subject: EU_UMSETZUNG_DE.runningSubject,
    source: 'umsetzung',
    anchor: null,
  },
}

/**
 * Which rows each page shows, in order: what else belongs to its level,
 * then „EU-Recht in Österreich", which belongs to none. The pages of the
 * Anliegen show none: they lead back to their level's first page
 * (`LEVEL_BACK_DE`). The Länder's entry stands for `/laender` and for
 * every Land's list: the monitor follows no Anliegen there, and the lists
 * of EU law count the Länder's drafts as the Bund's.
 */
export const LEVEL_DOORS_OF = {
  [EU_PATH]: ['eu-anliegen', 'eu-recht'],
  [BUND_PATH]: ['bund-anliegen', 'eu-recht'],
  [LAENDER_PATH]: ['eu-recht'],
  [EU_COUNTRY_PATH]: ['eu-vorhaben', 'eu-anliegen'],
} as const satisfies Readonly<Record<string, readonly LevelDoorId[]>>

/** The back link on top of a level's page of Anliegen: its level's first page, by its name. */
export const LEVEL_BACK_DE = {
  [EU_ANLIEGEN_PATH]: { to: EU_PATH, label: LEVEL_PAGE_NAME_DE[EU_PATH] },
  [BUND_ANLIEGEN_PATH]: { to: BUND_PATH, label: LEVEL_PAGE_NAME_DE[BUND_PATH] },
} as const
