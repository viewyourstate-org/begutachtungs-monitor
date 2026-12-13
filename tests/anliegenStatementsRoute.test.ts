import { join } from 'node:path'
import type { H3Event } from 'h3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FakeError, FakeEvent } from './helpers/nitroGlobals'

/**
 * The Stellungnahmen of one Anliegen
 * (`server/api/anliegen/[gp]/[kind]/[nr]/stellungnahmen.get.ts`, 15.11.2026):
 * which parent list 142 is asked for, and that the item is checked before.
 *
 * The handler is executed, not read. `getStatementsForItem` and its
 * neighbours are Nitro auto-imports, so they are globals here; the item check
 * (`requireAnliegenRecord`) is mocked as a module, beside the page's whole
 * read (`getAnliegenDetail`), which this answer must not wait for. Imported by a computed path,
 * as in `draftSubroutes.test.ts`, because the handler names auto-imports the
 * tools project does not declare.
 */

vi.mock('../server/utils/parliament/anliegenService', () => ({
  getAnliegenDetail: vi.fn(),
  requireAnliegenRecord: vi.fn(),
}))
const { getAnliegenDetail, requireAnliegenRecord } = vi.mocked(await import('../server/utils/parliament/anliegenService'))

const ROUTE = join(import.meta.dirname, '..', 'server', 'api', 'anliegen', '[gp]', '[kind]', '[nr]', 'stellungnahmen.get.ts')

type Handler = (event: H3Event) => Promise<Record<string, unknown>>

async function handler(): Promise<Handler> {
  const path: string = ROUTE
  return ((await import(/* @vite-ignore */ path)) as { default: Handler }).default
}

const request = (gp: string, kind: string, nr: string) =>
  ({ __params: { gp, kind, nr }, __query: {} }) satisfies FakeEvent as unknown as H3Event

const statements = vi.fn(async () => ({ total: 0, items: [], unlisted: 0 }))

beforeEach(() => {
  vi.stubGlobal('defineEventHandler', (h: Handler) => h)
  vi.stubGlobal('getCurrentGp', async () => 'XXVIII')
  vi.stubGlobal('getStatementsForItem', statements)
  vi.stubGlobal('buildStatementsSummary', () => ({ total: 0 }))
  vi.stubGlobal('STATEMENTS_CAP', 5000)
  getAnliegenDetail.mockReset()
  requireAnliegenRecord.mockReset()
  requireAnliegenRecord.mockResolvedValue({} as never)
  statements.mockClear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the Stellungnahmen of an Anliegen', () => {
  it('asks list 142 for the kind\'s item type: PET, BI, and I for a Volksbegehren', async () => {
    const run = await handler()
    for (const [kind, ityp, citation, url] of [
      ['petition', 'PET', '13/PET', 'https://www.parlament.gv.at/gegenstand/XXVIII/PET/13'],
      ['buergerinitiative', 'BI', '13/BI', 'https://www.parlament.gv.at/gegenstand/XXVIII/BI/13'],
      ['volksbegehren', 'I', '13 d.B.', 'https://www.parlament.gv.at/gegenstand/XXVIII/I/13'],
    ] as const) {
      statements.mockClear()
      const answer = await run(request('XXVIII', kind, '13'))
      expect(statements).toHaveBeenCalledWith('XXVIII', ityp, 13)
      expect(answer).toMatchObject({ rvCitation: citation, rvUrl: url, committeeConsultation: null, predatesFiling: false })
    }
  })

  // § 23b GOG-NR names Volksbegehren beside the Vorlagen (13.12.2026): the Vorlagen' rule, from the record the check already read.
  it('says no Stellungnahme was possible on a Volksbegehren before 01.08.2021, and on nothing else', async () => {
    const run = await handler()
    const flagged = { statementsstate: '9 Begutachtung erst ab 1.8.2021 bei dem Doktyp "VOLKBG" möglich' }
    const cases = [
      ['XXVI', 'volksbegehren', {}, true],
      ['XXVII', 'volksbegehren', flagged, true],
      ['XXVII', 'volksbegehren', { statementsstate: '0' }, false],
      ['XXVI', 'petition', {}, false],
    ] as const
    for (const [gp, kind, record, expected] of cases) {
      requireAnliegenRecord.mockResolvedValueOnce(record as never)
      expect(await run(request(gp, kind, '433'))).toMatchObject({ predatesFiling: expected })
    }
  })

  it('reads nothing for an item the monitor does not follow', async () => {
    const refusal: FakeError = { statusCode: 404, statusMessage: 'Kein Gegenstand, den der Monitor verfolgt' }
    requireAnliegenRecord.mockRejectedValue(refusal)

    await expect((await handler())(request('XXVIII', 'volksbegehren', '313'))).rejects.toEqual(refusal)
    expect(statements).not.toHaveBeenCalled()
  })

  it('answers 400 for a kind that is no Anliegen, before any read', async () => {
    await expect((await handler())(request('XXVIII', 'vorlage', '13'))).rejects.toMatchObject({ statusCode: 400 })
    expect(requireAnliegenRecord).not.toHaveBeenCalled()
    expect(statements).not.toHaveBeenCalled()
  })

  // The check is the record alone: not the page's counts, not its committees' reports.
  it('checks the item by its record, not by the whole page', async () => {
    await (await handler())(request('XXVIII', 'petition', '13'))
    expect(requireAnliegenRecord).toHaveBeenCalledWith({ gp: 'XXVIII', kind: 'petition', inr: 13 }, 'XXVIII')
    expect(getAnliegenDetail).not.toHaveBeenCalled()
  })
})
