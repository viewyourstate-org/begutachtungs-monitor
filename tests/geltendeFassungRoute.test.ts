import { join } from 'node:path'
import type { H3Event } from 'h3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FakeEvent } from './helpers/nitroGlobals'

/**
 * „Geltende Fassung" of a draft whose text a motion carried whole
 * (`server/api/drafts/[gp]/[inr]/geltende-fassung.get.ts`, 22.12.2026).
 *
 * The draft's „Im Bundesgesetzblatt" shows the motion's Kundmachung
 * (`motionRecordOf`), and the section asks this endpoint under the draft's
 * number. `getDraftOutcome` knows only the Vorlage, so the answer was „no
 * BGBl" — no row and no gap under the Kundmachung the section showed
 * (XXVI 159/ME, carried by 970/A).
 */

vi.mock('../server/utils/diff/draftMotion', () => ({ draftMotionOf: vi.fn(), motionBgblNumberOf: vi.fn() }))
vi.mock('../server/utils/kons/konsCache', () => ({ readBgblLaws: vi.fn(async () => ({ laws: [{ title: 'Testgesetz' }], repealed: [] })) }))

const { draftMotionOf, motionBgblNumberOf } = vi.mocked(await import('../server/utils/diff/draftMotion'))
const { readBgblLaws } = vi.mocked(await import('../server/utils/kons/konsCache'))

type Handler = (event: H3Event) => Promise<{ bgbl: string | null; laws: unknown[] }>
const FILE = join(import.meta.dirname, '..', 'server', 'api', 'drafts', '[gp]', '[inr]', 'geltende-fassung.get.ts')
const handler = async (): Promise<Handler> => ((await import(/* @vite-ignore */ FILE)) as { default: Handler }).default
const event = { __params: { gp: 'XXVI', inr: '159' }, __query: {} } satisfies FakeEvent as unknown as H3Event

const outcome = vi.fn()

beforeEach(() => {
  vi.stubGlobal('defineEventHandler', (h: Handler) => h)
  vi.stubGlobal('requireDraft', vi.fn(async () => ({})))
  vi.stubGlobal('getDraftOutcome', outcome)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('geltende-fassung', () => {
  it('names the Kundmachung of the motion that carries a draft without a Vorlage', async () => {
    outcome.mockResolvedValue({ rvCitation: null, bgblNumber: null })
    draftMotionOf.mockResolvedValue({ kind: 'initiativantrag', inr: 970 } as never)
    motionBgblNumberOf.mockResolvedValue('Bundesgesetzblatt I Nr. 105/2019')
    const answer = await (await handler())(event)
    expect(answer.bgbl).toBe('BGBl. I Nr. 105/2019')
    expect(answer.laws).toHaveLength(1)
    expect(readBgblLaws).toHaveBeenCalledWith('Bundesgesetzblatt I Nr. 105/2019')
  })

  it('asks for no motion where the draft has a Vorlage, and none where nothing carries it', async () => {
    outcome.mockResolvedValue({ rvCitation: '123 d.B.', bgblNumber: null })
    expect((await (await handler())(event)).bgbl).toBeNull()
    expect(draftMotionOf).not.toHaveBeenCalled()
    outcome.mockResolvedValue({ rvCitation: null, bgblNumber: null })
    draftMotionOf.mockResolvedValue(null)
    expect(await (await handler())(event)).toEqual({ bgbl: null, laws: [] })
  })
})
