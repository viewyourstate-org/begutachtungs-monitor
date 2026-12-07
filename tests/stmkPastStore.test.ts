import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { LandConsultation } from '../shared/types'
import { STMK_PERIODS, parseStmkDraft } from '../server/utils/laender/steiermark'
import { stmkPastDrafts, stmkPastMaxAgeMs, stmkPastStore } from '../server/utils/laender/stmkPastStore'

const period = STMK_PERIODS.find((p) => p.key === '18')!
const DAY = 24 * 60 * 60 * 1000
const refs = ['00000000-0000-4000-8000-000000000001', '00000001-0000-4000-8000-000000000002', '00000002-0000-4000-8000-000000000003']
const draft = (ref: string): LandConsultation => ({
  id: `stmk-18-${ref}`, land: 'stmk', kind: 'gesetz', title: `Entwurf ${ref}`, startedAt: '2023-01-01', deadline: '2023-02-01', url: 'u', documents: [], active: false,
})

describe('stmkPastDrafts', () => {
  let dir: string
  let before: string | undefined
  let asked: string[]
  const read = async (ref: string) => { asked.push(ref); return draft(ref) }
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'stmk-'))
    before = process.env.BM_STATE_DIR
    process.env.BM_STATE_DIR = dir
    asked = []
  })
  afterEach(() => {
    if (before === undefined) delete process.env.BM_STATE_DIR
    else process.env.BM_STATE_DIR = before
    rmSync(dir, { recursive: true, force: true })
  })

  it('reads each draft once, and none of them after a restart', async () => {
    const first = await stmkPastDrafts(refs, period, read)
    expect(asked).toEqual(refs)
    asked = []
    expect(await stmkPastDrafts(refs, period, read)).toEqual(first)
    expect(asked).toEqual([])
  })

  it('goes on where a block broke the read off', async () => {
    await expect(stmkPastDrafts(refs, period, async (ref) => {
      if (ref === refs[2]) throw new Error('403')
      return read(ref)
    })).rejects.toThrow('403')
    asked = []
    expect((await stmkPastDrafts(refs, period, read)).map((d) => d.id)).toEqual(refs.map((r) => draft(r).id))
    expect(asked).toEqual([refs[2]])
  })

  it('reads only a draft the list gained, and forgets one it lost', async () => {
    await stmkPastDrafts([refs[0]!, refs[1]!], period, read)
    asked = []
    await stmkPastDrafts([refs[2]!, refs[0]!], period, read)
    expect(asked).toEqual([refs[2]])
    expect(Object.keys((await stmkPastStore.load('18'))!.entries).sort()).toEqual([refs[0], refs[2]])
  })

  it('clears nothing on an empty list', async () => {
    await stmkPastDrafts(refs, period, read)
    expect(await stmkPastDrafts([], period, read)).toEqual([])
    expect(Object.keys((await stmkPastStore.load('18'))!.entries)).toHaveLength(3)
  })

  it('reads a draft again once its day has come, and not all on one day', async () => {
    const t0 = Date.now()
    await stmkPastDrafts(refs, period, read, stmkPastStore, () => t0)
    expect(refs.map((r) => stmkPastMaxAgeMs(r) / DAY)).toEqual([90, 91, 92])
    asked = []
    await stmkPastDrafts(refs, period, read, stmkPastStore, () => t0 + 90 * DAY + 1)
    expect(asked).toEqual([refs[0]])
  })

  it('trusts no file of another version, and no entry that is not the draft', async () => {
    await stmkPastDrafts(refs, period, read)
    const path = join(dir, 'stmk-perioden', '18.json')
    const file = JSON.parse(readFileSync(path, 'utf8'))
    file.entries[refs[1]!].fact.id = 'stmk-18-anderes'
    writeFileSync(path, JSON.stringify(file))
    asked = []
    await stmkPastDrafts(refs, period, read)
    expect(asked).toEqual([refs[1]])
    file.version += 1
    writeFileSync(path, JSON.stringify(file))
    asked = []
    await stmkPastDrafts(refs, period, read)
    expect(asked).toEqual(refs)
  })

  it('keeps the stored Frist when a later read names none (the interface since 07.12.2026)', async () => {
    const t0 = Date.parse('2026-12-07T00:00:00Z')
    await stmkPastDrafts(refs, period, read, stmkPastStore, () => t0)
    const later = await stmkPastDrafts(refs, period, async (ref) => ({ ...draft(ref), deadline: null, title: 'neu' }), stmkPastStore, () => t0 + 200 * DAY)
    expect(later.map((d) => [d.title, d.deadline])).toEqual(refs.map(() => ['neu', '2023-02-01']))
  })

  it('keeps no Stellungnahme', async () => {
    const answer = JSON.parse(readFileSync('tests/fixtures/laender/steiermark-api-569af1a4-2026-12-07.json', 'utf8')) as Record<string, unknown>
    const parsed = parseStmkDraft({ ...answer, uuid: refs[0] }, refs[0]!, period)!
    expect(parsed.statements.length).toBeGreaterThan(0)
    await stmkPastDrafts([refs[0]!], period, async () => parsed.draft)
    expect(readFileSync(join(dir, 'stmk-perioden', '18.json'), 'utf8')).not.toContain('tellungnahme')
  })
})
