import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { doorStatus } from '../app/utils/doors'
import { euUmsetzungRunningCount, euUmsetzungTabRows, euUmsetzungView } from '../app/utils/euUmsetzung'
import { DOOR_SOURCES, LEVEL_BACK_DE, LEVEL_DOORS, LEVEL_DOORS_OF, umsetzungDoorAnswer, type LevelDoorId } from '../app/utils/levelDoors'
import type { EuUmsetzungResponse, EuUmsetzungRow } from '../shared/types/eu'
import { EU_PAGE_TITLE_DE } from '../shared/utils/eu'
import { BUND_ANLIEGEN_PATH, BUND_PATH, EU_ANLIEGEN_PATH, EU_COUNTRY_PATH, EU_PATH, LAENDER_PATH, LEVEL_PAGE_NAME_DE } from '../shared/utils/levelPaths'

/* The link rows under a level page's header (10.12.2026): each a page by
 * its name, with the number its list states for the same set. */

const row = (over: Partial<EuUmsetzungRow>): EuUmsetzungRow => ({
  celex: '32024L1069',
  title: 'Richtlinie (EU) 2024/1069 des Europäischen Parlaments und des Rates vom 11. April 2024 über den Schutz von Personen',
  form: 'richtlinie',
  deadline: '2027-05-07',
  otherDates: [],
  label: 'Richtlinie (EU) 2024/1069',
  path: '/eu-recht/richtlinie/2024/1069',
  drafts: { bund: 1, laender: 0 },
  measures: 0,
  ...over,
})
const response = (rows: EuUmsetzungRow[] | null): EuUmsetzungResponse => ({
  country: 'AUT',
  window: { from: '2024-11-15', to: '2028-11-15' },
  rows,
  draftsWindow: { from: '2024-10-24', to: null },
  incomplete: [],
})
const TODAY = '2026-12-10'
const FOUR = response([
  row({ celex: 'a', deadline: '2026-12-10' }),
  row({ celex: 'b', deadline: '2027-01-01', form: 'delegierte-richtlinie' }),
  row({ celex: 'c', deadline: '2028-01-01', form: 'durchfuehrungsrichtlinie' }),
  row({ celex: 'd', deadline: '2026-01-01' }),
  row({ celex: 'e', deadline: '2027-06-01' }),
])

describe('the count of „Richtlinien, die Österreich umzusetzen hat" when opened', () => {
  it('is the tab „Frist läuft" without the Commission\'s directives, as the list opens', () => {
    const view = euUmsetzungView(FOUR, TODAY)
    expect(euUmsetzungRunningCount(view)).toBe(2)
    expect(euUmsetzungTabRows(view, 'laufend', false)!.map((r) => r.key)).toEqual(['a', 'e'])
    expect(euUmsetzungTabRows(view, 'laufend', true)!.map((r) => r.key)).toEqual(['a', 'b', 'c', 'e'])
    expect(euUmsetzungTabRows(view, 'abgelaufen', false)!.map((r) => r.key)).toEqual(['d'])
  })

  it('is no number where the Cellar did not answer', () => {
    expect(euUmsetzungRunningCount(euUmsetzungView(response(null), TODAY))).toBeNull()
  })

  it('is said with the list\'s noun and the tab\'s words, plain, never the blue chip', () => {
    expect(umsetzungDoorAnswer(FOUR, TODAY)).toEqual({ text: '2 Richtlinien mit laufender Frist', notes: [], open: false })
    expect(umsetzungDoorAnswer(response([row({})]), TODAY)).toEqual({ text: '1 Richtlinie mit laufender Frist', notes: [], open: false })
    expect(umsetzungDoorAnswer(response([row({ deadline: '2025-01-01' })]), TODAY)).toEqual({ text: 'Keine Richtlinie mit laufender Frist', notes: [], open: false })
    expect(umsetzungDoorAnswer(response(null), TODAY)).toBe('unread')
  })

  it('reads as the doors\' loading words and gap sentence until it is there', () => {
    const door = LEVEL_DOORS['eu-recht']
    expect(doorStatus(door, 'loading', null)).toEqual({ kind: 'loading', text: 'Die Richtlinien mit laufender Frist werden noch geladen.' })
    expect(doorStatus(door, 'ready', 'unread')).toEqual({ kind: 'failed', text: 'Gerade nicht abrufbar: die Richtlinien mit laufender Frist.' })
    expect(doorStatus(door, 'failed', null).kind).toBe('failed')
  })
})

describe('the rows', () => {
  it('are named by the page each leads to', () => {
    const named = (id: LevelDoorId) => [LEVEL_DOORS[id].label, LEVEL_DOORS[id].href]
    expect(named('eu-vorhaben')).toEqual([LEVEL_PAGE_NAME_DE[EU_PATH], EU_PATH])
    expect(named('eu-anliegen')).toEqual([LEVEL_PAGE_NAME_DE[EU_ANLIEGEN_PATH], EU_ANLIEGEN_PATH])
    expect(named('bund-anliegen')).toEqual([LEVEL_PAGE_NAME_DE[BUND_ANLIEGEN_PATH], BUND_ANLIEGEN_PATH])
    expect(named('eu-recht')).toEqual([EU_PAGE_TITLE_DE, EU_COUNTRY_PATH])
    expect(LEVEL_PAGE_NAME_DE[EU_PATH]).toBe('Vorhaben der EU')
  })

  it('stand on each page as decided: what else is the level\'s, then „EU-Recht in Österreich"', () => {
    expect(LEVEL_DOORS_OF).toEqual({
      [EU_PATH]: ['eu-anliegen', 'eu-recht'],
      [BUND_PATH]: ['bund-anliegen', 'eu-recht'],
      [LAENDER_PATH]: ['eu-recht'],
      [EU_COUNTRY_PATH]: ['eu-vorhaben', 'eu-anliegen'],
    })
    // A page never links to itself.
    for (const [page, ids] of Object.entries(LEVEL_DOORS_OF)) for (const id of ids) expect(LEVEL_DOORS[id].href, `${page} ${id}`).not.toBe(page)
  })

  it('carry the anchors of the sections „EU-Recht in Österreich" held until 10.12.2026, which the lists still carry', () => {
    expect(Object.values(LEVEL_DOORS).filter((d) => d.anchor).map((d) => [d.id, d.anchor])).toEqual([
      ['eu-vorhaben', 'eu-fenster'],
      ['eu-anliegen', 'eu-buergerinitiativen'],
    ])
    expect(readFileSync('app/components/eu/EuFensterList.vue', 'utf8')).toContain('<section id="eu-fenster"')
    expect(readFileSync('app/components/eu/EuEciList.vue', 'utf8')).toContain('<section id="eu-buergerinitiativen"')
  })

  it('ask the endpoint the list they lead to reads', () => {
    const lists: Record<string, string> = {
      anliegen: 'app/pages/bund/anliegen.vue',
      eci: 'app/components/eu/EuEciList.vue',
      fenster: 'app/components/eu/EuFensterList.vue',
      umsetzung: 'app/components/eu/EuUmsetzungList.vue',
    }
    for (const [source, file] of Object.entries(lists)) {
      expect(readFileSync(file, 'utf8'), source).toContain(`useFetch<`)
      expect(readFileSync(file, 'utf8'), source).toContain(`('${DOOR_SOURCES[source as keyof typeof DOOR_SOURCES].url}'`)
    }
  })
})

describe('the pages of the Anliegen', () => {
  it('lead back to their level\'s first page, by its name', () => {
    expect(LEVEL_BACK_DE).toEqual({
      [EU_ANLIEGEN_PATH]: { to: EU_PATH, label: 'Vorhaben der EU' },
      [BUND_ANLIEGEN_PATH]: { to: BUND_PATH, label: 'Entwürfe des Bundes' },
    })
  })
})
