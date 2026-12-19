import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { AntragFetch, AntragFetchInit } from '../server/utils/laender/antraege/common'
import {
  bgldAntragReader,
  bgldItemUrl,
  bgldLawTitle,
  bgldAntragNextPage,
  bgldSessionId,
  bgldState,
  bgldSteps,
  bgldViewUrl,
  bgldVoteLabel,
  parseBgldItem,
  parseBgldView,
  type BgldRow,
} from '../server/utils/laender/antraege/burgenland'
import { LandEntryError, LandSourceError } from '../server/utils/laender/gate'
import { joinMotionsToLaws, type JoinLaw } from '../server/utils/laender/antraege/join'

/* Saved 19.12.2026, each fetched once through scripts/lib/http.ts or the session's client (harness/landtag-antraege-bgld). */
const DIR = resolve(__dirname, 'fixtures/landtag-antraege/bgld')
const page = (name: string) => readFileSync(resolve(DIR, name), 'utf8')
const xxii = (n: number) => page(`vorlagen-gpxxii-p${String(n).padStart(2, '0')}.html`)
const xxiii = (n: number) => page(`vorlagen-gpxxiii-p${String(n).padStart(2, '0')}.html`)
const item = (number: string) => page(`item-${number.replace(' - ', '-')}.html`)

const XXIII_ROWS: BgldRow[] = Array.from({ length: 14 }, (_, i) => parseBgldView(xxiii(i + 1))).flat()
const XXIII = { id: 23, from: '2025-02-06', to: null }
const LAW_NUMBERS = ['2100-0679', '2100-0678', '2100-0530', '2100-0497', '2100-0360', '2100-0359', '2100-0356', '2100-0327', '2100-0307', '2100-0271', '2100-0270', '2100-0247', '2100-0109']

/**
 * The register as the fixtures hold it: GP XXIII's 14 pages by postback with
 * the session in the URL, its items by address; `oldForm` the numbers whose
 * item answers with the stub of the old page form (22 - 859's).
 */
function fixtureFetch(log: string[], oldForm: readonly string[] = []): AntragFetch {
  let shown = 0
  const sid = bgldSessionId(xxiii(1))!
  return {
    async text(url: string, init?: AntragFetchInit) {
      log.push(url)
      if (url === bgldViewUrl('VorlZahl_GPXXIII.xsp') && !init) {
        shown = 1
        return xxiii(1)
      }
      if (url === `${bgldViewUrl('VorlZahl_GPXXIII.xsp')}?SessionID=${sid}`) {
        const form = init?.form
        if (init?.method !== 'POST' || !form?.get('$$xspsubmitid')?.includes('pager1__Group__lnk__')) throw new Error(`no postback: ${url}`)
        shown++
        return xxiii(shown)
      }
      const row = XXIII_ROWS.find((r) => bgldItemUrl(r.unid) === url)
      if (row) return oldForm.includes(row.number) ? item('22 - 859') : item(row.number)
      throw new Error(`not in the fixtures: ${url}`)
    },
  }
}

describe('Burgenland\'s Landtag motions (19.12.2026)', () => {
  it('reads a view\'s motion rows and skips the empty document atop GP XXII', () => {
    const rows = parseBgldView(xxii(1))
    expect(rows).toHaveLength(14)
    expect(rows.every((r) => r.kind === 'Klubvorlagen')).toBe(true)
    expect(rows.find((r) => r.number === '22 - 2004')?.unid).toBe('9194236EAC28ADD6C1258BD5002FD60C')
    expect(parseBgldView(xxii(2)).length).toBeGreaterThan(0)
  })

  it('throws LandSourceError where the page is not the view, LandEntryError where a motion\'s row cannot be read', () => {
    expect(() => parseBgldView(item('22 - 2004'))).toThrow(LandSourceError)
    expect(() => parseBgldView('<html><body>Wartungsarbeiten</body></html>')).not.toThrow(LandEntryError)
    expect(() => parseBgldView('<html><body>Wartungsarbeiten</body></html>')).toThrow(LandSourceError)
    const broken = xxii(1).replace("<a href='/vorlagen.nsf/displayagt?OpenAgent&documentId=9194236EAC28ADD6C1258BD5002FD60C'>", '<a>')
    expect(() => parseBgldView(broken)).toThrow(LandEntryError)
  })

  it('turns the page by the numbered pager link, the session in the URL', () => {
    const sid = bgldSessionId(xxii(1))
    expect(sid).toMatch(/^[0-9A-F]{40}$/)
    const next = bgldAntragNextPage(xxii(1), bgldViewUrl('VorlZahl_GPXXII.xsp'), sid!)
    expect(next?.url).toBe(`${bgldViewUrl('VorlZahl_GPXXII.xsp')}?SessionID=${sid}`)
    expect(next?.init.form?.get('$$xspsubmitid')).toBe('view:_id1:viewPanel1:pager1__Group__lnk__1')
    expect(next?.init.form?.get('$$viewid')).toBeTruthy()
    expect(bgldAntragNextPage(xxiii(14), bgldViewUrl('VorlZahl_GPXXIII.xsp'), sid!)).toBeNull()
  })

  it('keeps only the motions that carry a draft law, by the Betreff', () => {
    expect(XXIII_ROWS).toHaveLength(288)
    expect(XXIII_ROWS.filter((r) => bgldLawTitle(r.betreff)).map((r) => r.number)).toEqual(LAW_NUMBERS)
    expect(bgldLawTitle('Initiativantrag der Landtagsabgeordneten A, B, Kolleginnen und Kollegen betreffend die Erlassung eines Gesetzes vom ………… mit dem das Burgenländische Kulturförderungsbeitragsgesetz 2024 geändert wird')).toBe(
      'Gesetz, mit dem das Burgenländische Kulturförderungsbeitragsgesetz 2024 geändert wird',
    )
    expect(bgldLawTitle('Initiativantrag der Landtagsabgeordneten A, Kolleginnen und Kollegen betreffend die Erlassung eines Gesetzes zur Sicherung der Stabilität des öffentlichen Haushaltes')).toBe(
      'Gesetz zur Sicherung der Stabilität des öffentlichen Haushaltes',
    )
    expect(bgldLawTitle('Selbständiger Antrag der Landtagsabgeordneten A, Kolleginnen und Kollegen betreffend die Erlassung eines Landesverfassungsgesetzes, mit dem das Landes-Verfassungsgesetz geändert wird')).toBe(
      'Landesverfassungsgesetz, mit dem das Landes-Verfassungsgesetz geändert wird',
    )
    expect(bgldLawTitle('Selbständiger Antrag der Landtagsabgeordneten A auf Fassung einer Entschließung betreffend „Umsetzung eines Verbotsgesetzes für den politischen Islam"')).toBeNull()
    expect(bgldLawTitle('Dringlichkeitsantrag der Landtagsabgeordneten A auf Fassung einer Entschließung betreffend Novellierung des Baugesetzes')).toBeNull()
  })

  it('reads a passed motion: Klubs, committee, state, both texts, the report\'s Beilage', () => {
    const row = parseBgldView(xxii(1)).find((r) => r.number === '22 - 2004')!
    const { antrag, report } = parseBgldItem(item('22 - 2004'), row, 'XXII')
    const file = 'https://ltmobil.bgld-landtag.at/vorlagen.nsf/0/9194236EAC28ADD6C1258BD5002FD60C/$File/'
    expect(antrag).toEqual({
      land: 'bgld',
      id: '22-2004',
      number: '22 - 2004',
      period: 'XXII. GP',
      title: 'Gesetz, mit dem das Gesetz über den Nationalpark Neusiedler See -Seewinkel geändert wird',
      date: '2024-11-14',
      clubs: ['SPÖ'],
      state: 'decided',
      stateLabel: 'angenommen',
      stateDate: '2024-12-12',
      committee: 'Rechtsausschuss + Finanz-, Budget- und Haushaltsausschuss',
      url: 'https://ltmobil.bgld-landtag.at/vorlagen.nsf/displayagt?OpenAgent&documentId=9194236EAC28ADD6C1258BD5002FD60C',
      lgbl: null,
      textUrl: `${file}Zahl%2022%20-%202004%20IA%20betr.%20Gesetz%20%C3%BCber%20Nationalpark%20Neusiedler%20See-Seewinkel%20(Vert.).pdf`,
      decidedTextUrl: `${file}Zahl%2022%20-%202004%20IA%20betr.%20Gesetz%20%C3%BCber%20Nationalpark%20Neusiedler%20See-Seewinkel%20(fertig).pdf`,
      joinKeys: ['report:xxii:2770'],
    })
    expect(report).toBe('2770')
  })

  it('throws LandSourceError for a page that is no item, LandEntryError for another item or one without a timeline', () => {
    const row = parseBgldView(xxii(1)).find((r) => r.number === '22 - 2004')!
    expect(() => parseBgldItem(xxii(1), row, 'XXII')).toThrow(LandSourceError)
    expect(() => parseBgldItem(xxii(1), row, 'XXII')).not.toThrow(LandEntryError)
    expect(() => parseBgldItem(item('2100-0679'), row, 'XXII')).toThrow(LandEntryError)
    const bare = item('22 - 2004').replace(/<div class="timeline__event__date">/g, '<div>')
    expect(() => parseBgldItem(bare, row, 'XXII')).toThrow(LandEntryError)
    const untitled = item('22 - 2004').replace('<h2>Einbringung</h2>', '<h2></h2>')
    expect(() => parseBgldItem(untitled, row, 'XXII')).toThrow(LandEntryError)
  })

  it('ends a period\'s read at the first item on the old page form, and says from which day it read whole', async () => {
    const log: string[] = []
    // As GP XXII's items of 2021 and earlier: 2100-0307's item answers with the old form's stub.
    const { items, completeFrom } = await bgldAntragReader.read(fixtureFetch(log, ['2100-0307']), XXIII)
    expect(log.at(-1)).toBe(bgldItemUrl(XXIII_ROWS.find((r) => r.number === '2100-0307')!.unid))
    expect(log.length).toBeLessThan(14 + 13)
    expect(items.map((m) => m.number)).toEqual(LAW_NUMBERS.slice(0, LAW_NUMBERS.indexOf('2100-0307')))
    // The day after the oldest motion read: one more of that day may stand behind the stub.
    const oldest = items.map((m) => m.date).sort()[0]!
    expect(completeFrom).toBe(new Date(Date.parse(`${oldest}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10))
    // A closed period whose first item is on the old form is read whole from the day after its end; a running one cannot say.
    expect((await bgldAntragReader.read(fixtureFetch([], ['2100-0679']), { ...XXIII, to: '2030-01-31' })).completeFrom).toBe('2030-02-01')
    await expect(bgldAntragReader.read(fixtureFetch([], ['2100-0679']), XXIII)).rejects.toThrow(LandEntryError)
  })

  it('follows from GP XXII and places an id in the period its shape names', () => {
    expect(bgldAntragReader.floor).toBe(22)
    expect(bgldAntragReader.periodsOfId!('22-2004')).toEqual([22])
    expect(bgldAntragReader.periodsOfId!('2100-0679')).toEqual([23])
    expect(bgldAntragReader.periodsOfId!('xix-1784-1')).toEqual([])
  })

  it('dates a reported motion by the report, also once the plenary treated it, and says no report it did not read', () => {
    // 2100-0359 as it stood before its Beschluss: Zuweisung an Landtag, then Behandlung im Landtag.
    const steps = bgldSteps(item('2100-0359'), bgldItemUrl('0'.repeat(32))).slice(0, -1)
    expect(steps.at(-1)!.title).toBe('Behandlung im Landtag')
    const report = steps.find((s) => s.title === 'Zuweisung an Landtag')!
    expect(bgldState(steps)).toEqual({ state: 'committee', stateLabel: 'Zuweisung an Landtag', stateDate: report.date })
    expect(report.date).not.toBe(steps.at(-1)!.date)
    // Without the report's step the plenary's treatment proves no report.
    expect(bgldState(steps.filter((s) => s !== report))).toMatchObject({ state: 'open', stateLabel: 'Behandlung im Landtag' })
  })

  it('passes a vote only in the forms read: a vote word, and Klubs only where every name is one', () => {
    expect(bgldVoteLabel('angenommen')).toEqual({ state: 'decided', label: 'angenommen' })
    expect(bgldVoteLabel('Mehrheitlich abgelehnt: SPÖ; GRÜNE gegen FPÖ; ÖVP')).toEqual({ state: 'rejected', label: 'Mehrheitlich abgelehnt: SPÖ; GRÜNE gegen FPÖ; ÖVP' })
    expect(bgldVoteLabel('Mehrheitlich abgelehnt: SPÖ; Abg. Muster gegen FPÖ')).toEqual({ state: 'rejected', label: 'Mehrheitlich abgelehnt' })
    expect(bgldVoteLabel('Antrag auf Rückverweisung an den Ausschuss')).toBeNull()
    const beschluss = { date: '2026-01-01', title: 'Beschluss', text: '', links: [], bold: 'vertagt auf Antrag des Abg. Muster' }
    expect(bgldState([beschluss])).toEqual({ state: 'unknown', stateLabel: 'Beschluss', stateDate: '2026-01-01' })
  })

  it('says an item on the register\'s old page form is not read, never that the register failed', () => {
    const row: BgldRow = { number: '22 - 859', kind: 'Selbständiger Antrag', betreff: '', unid: '237EFC1B28973F7BC12587AC002C3B31' }
    expect(() => parseBgldItem(item('22 - 859'), row, 'XXII')).toThrow(LandEntryError)
    expect(() => parseBgldItem(item('22 - 859'), row, 'XXII')).toThrow(/alten Seitenform/)
  })

  it('skips the empty step the register prints in 22 - 1498, and reads the rest', () => {
    const row: BgldRow = { number: '22 - 1498', kind: 'Selbständiger Antrag', betreff: '', unid: '8DEE7F84E03D1FD9C12589DD00270F4E' }
    const { antrag, report } = parseBgldItem(item('22 - 1498'), row, 'XXII')
    expect(antrag).toMatchObject({
      id: '22-1498',
      title: 'Gesetz, mit dem das Burgenländische Fischereigesetz 2022 geändert wird',
      date: '2023-06-29',
      clubs: ['SPÖ'],
      state: 'decided',
      stateLabel: 'angenommen',
      stateDate: '2023-09-21',
      committee: 'Rechtsausschuss + Agrarausschuss',
    })
    expect(report).toBe('2076')
  })

  it('reads GP XXIII whole: 14 pages, then only the 13 law motions\' items, with their states', async () => {
    const log: string[] = []
    const { items: motions, completeFrom } = await bgldAntragReader.read(fixtureFetch(log), XXIII)
    expect(completeFrom).toBeNull()
    expect(log).toHaveLength(14 + 13)
    expect(motions.map((m) => m.number)).toEqual(LAW_NUMBERS)
    const by = (n: string) => motions.find((m) => m.number === n)!
    expect(by('2100-0679')).toMatchObject({ state: 'decided', stateLabel: 'angenommen', stateDate: '2026-12-17', clubs: ['GRÜNE', 'SPÖ'], decidedTextUrl: null })
    expect(by('2100-0247')).toMatchObject({ state: 'rejected', stateLabel: 'abgelehnt', stateDate: '2025-10-16', clubs: ['FPÖ'], committee: 'Rechtsausschuss', decidedTextUrl: null })
    expect(by('2100-0530')).toMatchObject({
      state: 'open',
      stateLabel: 'Vertagungsgrund: die nächsten Verfassungsverhandlungen abwarten',
      stateDate: '2026-09-09',
      clubs: ['ÖVP'],
      title: 'Landesverfassungsgesetz, mit dem das Landes-Verfassungsgesetz über die Verfassung des Burgenlandes geändert wird',
    })
    // A step names no committee where it was not assigned first: the committee's sitting does.
    expect(by('2100-0327').committee).toBe('Rechtsausschuss')
    expect(by('2100-0497').title).toBe('Gesetz, mit dem das Burgenländische Kulturförderungsbeitragsgesetz 2024 geändert wird')
    const counts = motions.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.state]: (acc[m.state] ?? 0) + 1 }), {})
    expect(counts).toEqual({ decided: 10, rejected: 1, open: 2 })
    // Never a deputy: neither the movers of the Betreff nor a deputy's link among the Klubs.
    const all = JSON.stringify(motions)
    for (const word of ['Landtagsabgeordnete', 'Kolleginnen', 'Fürst', 'Paul-Kientzl', 'Molnár']) expect(all).not.toContain(word)
  })

  it('names no motion by RIS\'s own number; the report\'s Beilage ties 7 of 9 through the join keys', () => {
    expect(bgldAntragReader.idOfRoute({ kind: 'antrag', number: '2755', url: null }, { decidedAt: '2024-12-12', date: '2024-12-19' })).toBeNull()
    const items = LAW_NUMBERS.map((n) => parseBgldItem(item(n), XXIII_ROWS.find((r) => r.number === n)!, 'XXIII'))
    // RIS LgblAuth, 19.12.2026: Gesetzgebungsperiode, Initiativantrag, Ausschussbericht.
    const ris: [lgbl: string, ia: string, ab: string, id: string | null][] = [
      ['61/2026', '0716', '0746', '2100-0497'],
      ['16/2026', '0512', '0540', '2100-0360'],
      ['15/2026', '0511', '0539', '2100-0359'],
      // A Regierungsvorlage in the register (2100-0350), an Antrag in RIS: no motion's report.
      ['14/2026', '0490', '0533', null],
      ['2/2026', '0408', '0422', '2100-0307'],
      // The item names „ab 0465": RIS's number differs, and nothing is guessed.
      ['108/2025', '0430', '0473', null],
      ['97/2025', '0335', '0364', '2100-0271'],
      ['78/2025', '0334', '0363', '2100-0270'],
      ['53/2025', '0109', '0183', '2100-0109'],
    ]
    const law = ([lgbl, ia, ab]: (typeof ris)[number], period = 'XXIII.'): JoinLaw => {
      const [number, year] = lgbl.split('/').map(Number) as [number, number]
      return { year, number, route: { kind: 'antrag', number: ia, url: null, report: ab, period }, decidedAt: null, date: `${year}-01-01` }
    }
    const joins = joinMotionsToLaws(bgldAntragReader, items.map((i) => i.antrag), ris.map((r) => law(r)), null)
    for (const r of ris) {
      const tied = Object.entries(joins).find(([, j]) => `${j.law.number}/${j.law.year}` === r[0])?.[0] ?? null
      expect(tied).toBe(r[3] === null ? null : r[3].replace(/\s+/g, '').toLowerCase())
    }
    // The same report number in another period ties nothing.
    expect(joinMotionsToLaws(bgldAntragReader, items.map((i) => i.antrag), [law(ris[0]!, 'XXII.')], null)).toEqual({})
  })
})
