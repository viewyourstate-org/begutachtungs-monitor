import { join } from 'node:path'
import type { H3Event } from 'h3'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FakeEvent } from './helpers/nitroGlobals'

/**
 * „Geltende Fassung" of an item (`server/api/verfahren/[gp]/[kind]/[inr]/
 * geltende-fassung.get.ts`, 22.12.2026) lists the laws of the Kundmachung
 * the item's comparison reads (`kundmachungOfItem`), so the section and
 * the comparison under it name one law.
 */

vi.mock('../server/utils/diff/kundmachungOfItem', () => ({ kundmachungOfItem: vi.fn() }))
vi.mock('../server/utils/parliament/vorlageDetail', () => ({ requireVorlageItem: vi.fn(async () => ({})) }))
vi.mock('../server/utils/kons/konsCache', () => ({ readBgblLaws: vi.fn(async () => ({ laws: [{ title: 'Nachtschwerarbeitsgesetz' }], repealed: [] })) }))

const { kundmachungOfItem } = vi.mocked(await import('../server/utils/diff/kundmachungOfItem'))
const { readBgblLaws } = vi.mocked(await import('../server/utils/kons/konsCache'))

type Handler = (event: H3Event) => Promise<{ bgbl: string | null; laws: unknown[] }>
const FILE = join(import.meta.dirname, '..', 'server', 'api', 'verfahren', '[gp]', '[kind]', '[inr]', 'geltende-fassung.get.ts')
const handler = async (): Promise<Handler> => ((await import(/* @vite-ignore */ FILE)) as { default: Handler }).default
const event = { __params: { gp: 'XXVII', kind: 'antrag', inr: '3654' }, __query: {} } satisfies FakeEvent as unknown as H3Event

beforeEach(() => {
  vi.stubGlobal('defineEventHandler', (h: Handler) => h)
  vi.stubGlobal('getGegenstand', vi.fn(async () => ({ content: {} })))
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('geltende-fassung of an item', () => {
  it('lists the laws of the Kundmachung the comparison reads', async () => {
    kundmachungOfItem.mockResolvedValue({ number: 'Bundesgesetzblatt I Nr. 162/2023', via: 'ris', failed: null, askedRis: true, overrode: 'BGBl. I Nr. 162/2022' })
    const answer = await (await handler())(event)
    expect(answer.bgbl).toBe('BGBl. I Nr. 162/2023')
    expect(readBgblLaws).toHaveBeenCalledWith('Bundesgesetzblatt I Nr. 162/2023')
  })

  it('fails where a step did not answer, and lists nothing where none is named', async () => {
    kundmachungOfItem.mockResolvedValueOnce({ number: null, via: null, failed: new Error('503'), askedRis: false })
    await expect((await handler())(event)).rejects.toThrow('503')
    kundmachungOfItem.mockResolvedValueOnce({ number: null, via: null, failed: null, askedRis: true })
    expect(await (await handler())(event)).toEqual({ bgbl: null, laws: [] })
  })
})
