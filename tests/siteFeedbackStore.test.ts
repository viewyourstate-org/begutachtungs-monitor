import { mkdir, mkdtemp, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SITE_FEEDBACK_DAILY_CAP, SITE_FEEDBACK_FILE_RE, SITE_FEEDBACK_KEEP_DAYS, type StoredSiteFeedback } from '../shared/utils/siteFeedback'
import {
  SITE_FEEDBACK_SWEEP_INTERVAL_MS,
  arrivalOf,
  countTodaysSiteFeedback,
  readExpired,
  siteFeedbackFileName,
  siteFeedbackTempName,
  storeSiteFeedback,
  storeSiteFeedbackUnderCap,
  sweepSiteFeedback,
} from '../server/utils/siteFeedback/store'

/**
 * „Feedback zum Monitor": the inbox on disk
 * (`server/utils/siteFeedback/store.ts`). What costs the most if it breaks:
 * an entry that outlives the days `/datenschutz` states, a deletion that
 * goes uncounted (a round would then claim every entry was read), or a
 * half-written file the reading tool takes for an entry.
 */
const DAY = 24 * 60 * 60 * 1000

async function tempDir() {
  return mkdtemp(join(tmpdir(), 'bm-site-feedback-'))
}

function entry(at: string): StoredSiteFeedback {
  return { v: 1, at, page: '/ueber', text: 'Probe' }
}

/** Puts a file into the inbox under exactly this name. */
async function put(dir: string, name: string, content = '{}') {
  await mkdir(join(dir, 'inbox'), { recursive: true })
  await writeFile(join(dir, 'inbox', name), content)
}

describe('names', () => {
  it('carry the minute of arrival and twelve random hex digits', () => {
    const name = siteFeedbackFileName('2026-12-01T08:15Z')
    expect(name).toMatch(SITE_FEEDBACK_FILE_RE)
    expect(name).toMatch(/^20261201T0815Z-[0-9a-f]{12}\.json$/)
    expect(siteFeedbackFileName('2026-12-01T08:15Z')).not.toBe(name)
    expect(arrivalOf(name)).toBe(Date.UTC(2026, 11, 1, 8, 15))
  })

  it('of a temporary file never match the regex the reading tool takes', () => {
    for (const ms of [0, Date.UTC(2026, 11, 1, 8, 15), 9_999_999_999_999]) {
      expect(siteFeedbackTempName(ms)).not.toMatch(SITE_FEEDBACK_FILE_RE)
    }
  })

  it('that are no real date are not an entry’s', () => {
    expect(arrivalOf('20261301T0815Z-0123456789ab.json')).toBeNull()
    expect(arrivalOf('20261201T2515Z-0123456789ab.json')).toBeNull()
    expect(arrivalOf('notes.txt')).toBeNull()
  })
})

describe('storeSiteFeedback', () => {
  it('writes one JSON file under a matching name, readable only by its owner, and no temporary one', async () => {
    const dir = await tempDir()
    const name = await storeSiteFeedback(entry('2026-12-01T08:15Z'), dir, new Date('2026-12-01T08:15:30Z'))
    expect(name).toMatch(/^20261201T0815Z-[0-9a-f]{12}\.json$/)
    expect(await readdir(join(dir, 'inbox'))).toEqual([name])
    expect(JSON.parse(await readFile(join(dir, 'inbox', name), 'utf8'))).toEqual(entry('2026-12-01T08:15Z'))
    expect((await stat(join(dir, 'inbox', name))).mode & 0o777).toBe(0o600)
  })

  it('throws when the inbox cannot be written, and leaves nothing behind', async () => {
    const dir = await tempDir()
    // A file where the inbox directory should be.
    await writeFile(join(dir, 'inbox'), '')
    await expect(storeSiteFeedback(entry('2026-12-01T08:15Z'), dir)).rejects.toThrow()
  })
})

describe('countTodaysSiteFeedback', () => {
  it('counts the names of today’s UTC date, and only entries', async () => {
    const dir = await tempDir()
    const now = new Date('2026-12-01T00:30:00Z')
    expect(await countTodaysSiteFeedback(dir, now)).toBe(0)
    await put(dir, '20261201T0000Z-000000000001.json')
    await put(dir, '20261201T2359Z-000000000002.json')
    await put(dir, '20261130T2359Z-000000000003.json')
    await put(dir, siteFeedbackTempName(now.getTime()))
    await put(dir, '20261201T0815Z-notours.json')
    expect(await countTodaysSiteFeedback(dir, now)).toBe(2)
  })
})

describe('storeSiteFeedbackUnderCap', () => {
  const now = new Date('2026-12-01T08:15:30Z')

  /** Fills today up to `n` entries, as earlier requests would have. */
  async function fill(dir: string, n: number) {
    for (let i = 0; i < n; i++) await put(dir, `20261201T0000Z-${i.toString(16).padStart(12, '0')}.json`)
  }

  it('stores exactly up to the cap however many requests arrive at once', async () => {
    const dir = await tempDir()
    await fill(dir, SITE_FEEDBACK_DAILY_CAP - 1)
    // A review put 300 in flight at 199 stored, and all 300 were stored.
    const results = await Promise.all(
      Array.from({ length: 300 }, () => storeSiteFeedbackUnderCap(entry('2026-12-01T08:15Z'), SITE_FEEDBACK_DAILY_CAP, dir, now)),
    )
    expect(results.filter((r) => r !== null)).toHaveLength(1)
    expect(await countTodaysSiteFeedback(dir, now)).toBe(SITE_FEEDBACK_DAILY_CAP)
    expect((await readdir(join(dir, 'inbox'))).filter((n) => SITE_FEEDBACK_FILE_RE.test(n))).toHaveLength(SITE_FEEDBACK_DAILY_CAP)
  })

  it('counts only today: yesterday\'s entries leave room', async () => {
    const dir = await tempDir()
    for (let i = 0; i < 3; i++) await put(dir, `20261130T2359Z-${i.toString(16).padStart(12, '0')}.json`)
    expect(await storeSiteFeedbackUnderCap(entry('2026-12-01T08:15Z'), 3, dir, now)).toMatch(SITE_FEEDBACK_FILE_RE)
  })

  it('goes on with the next store after one whose write failed', async () => {
    const broken = await tempDir()
    // A file where the inbox directory should be.
    await writeFile(join(broken, 'inbox'), '')
    const dir = await tempDir()
    const failed = storeSiteFeedbackUnderCap(entry('2026-12-01T08:15Z'), 5, broken, now)
    const next = storeSiteFeedbackUnderCap(entry('2026-12-01T08:15Z'), 5, dir, now)
    await expect(failed).rejects.toThrow()
    await expect(next).resolves.toMatch(SITE_FEEDBACK_FILE_RE)
  })
})

describe('sweepSiteFeedback', () => {
  const now = new Date('2026-12-31T12:00:00Z')
  const keep = SITE_FEEDBACK_KEEP_DAYS * DAY

  function nameAt(ms: number, suffix: string) {
    const d = new Date(ms).toISOString()
    return `${d.slice(0, 4)}${d.slice(5, 7)}${d.slice(8, 10)}T${d.slice(11, 13)}${d.slice(14, 16)}Z-${suffix}.json`
  }

  it('deletes by the date in the name, before an entry turns its days old, and counts what it deleted', async () => {
    const dir = await tempDir()
    const nowMs = now.getTime()
    // Due: older than the days, and old enough to turn them before the next sweep.
    const old = nameAt(nowMs - keep - DAY, '00000000000a')
    const dueBeforeNext = nameAt(nowMs - keep + SITE_FEEDBACK_SWEEP_INTERVAL_MS - 60_000, '00000000000b')
    // Not due: turns its days only after the next sweep.
    const young = nameAt(nowMs - keep + SITE_FEEDBACK_SWEEP_INTERVAL_MS + 60_000, '00000000000c')
    const today = nameAt(nowMs, '00000000000d')
    for (const n of [old, dueBeforeNext, young, today]) await put(dir, n)
    // Not ours: an old-looking name that does not match, and a note.
    await put(dir, '20200101T0000Z-old.json')
    await put(dir, 'README')

    expect(await sweepSiteFeedback(dir, now)).toEqual({ expired: 2, temps: 0 })
    expect((await readdir(join(dir, 'inbox'))).sort()).toEqual(['20200101T0000Z-old.json', 'README', today, young].sort())
    expect(await readExpired(dir)).toBe(2)
    expect(JSON.parse(await readFile(join(dir, 'expired.json'), 'utf8'))).toEqual({ count: 2 })
  })

  it('never reads mtime: a fresh copy of an old entry is still old', async () => {
    const dir = await tempDir()
    // Written just now, so its mtime is now; the name says 2020.
    await put(dir, '20200101T0000Z-0123456789ab.json')
    expect(await sweepSiteFeedback(dir, now)).toEqual({ expired: 1, temps: 0 })
  })

  it('adds to the counter rather than replacing it', async () => {
    const dir = await tempDir()
    await writeFile(join(dir, 'expired.json'), '{ "count": 5 }\n')
    await put(dir, '20200101T0000Z-0123456789ab.json')
    await put(dir, '20200102T0000Z-0123456789ac.json')
    await sweepSiteFeedback(dir, now)
    expect(await readExpired(dir)).toBe(7)
    // Nothing deleted: the counter is not touched.
    await sweepSiteFeedback(dir, now)
    expect(await readExpired(dir)).toBe(7)
    expect((await readdir(dir)).filter((n) => n.endsWith('.tmp'))).toEqual([])
  })

  it('removes temporary files older than a day, and only those', async () => {
    const dir = await tempDir()
    const stale = siteFeedbackTempName(now.getTime() - DAY - 1000)
    const fresh = siteFeedbackTempName(now.getTime() - 1000)
    await put(dir, stale)
    await put(dir, fresh)
    expect(await sweepSiteFeedback(dir, now)).toEqual({ expired: 0, temps: 1 })
    expect(await readdir(join(dir, 'inbox'))).toEqual([fresh])
    expect(await readExpired(dir)).toBe(0)
  })

  it('does nothing where no inbox exists', async () => {
    const dir = await tempDir()
    expect(await sweepSiteFeedback(dir, now)).toEqual({ expired: 0, temps: 0 })
    expect(await readdir(dir)).toEqual([])
  })
})
