import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LandCode } from '../shared/types'
import { euUnavailableParts, laenderFailedTerm, type ListGap, listGapOf, type ListGapPart, unreadLaenderGaps } from '../shared/utils/draftList/notes'
import { TOPIC_DE } from '../shared/utils/draftList/topics'
import { LAND_CODES } from '../shared/utils/laender'
import { landListGapsDe } from '../shared/utils/laenderCoverage'
import { type GapInParts, mergeGapNotes, mergeGaps } from '../shared/utils/mergeGaps'
import { leadWordsTwice, pointsBack } from './helpers/gapRules'

describe('gaps of one place say each lead word once', () => {
  it('joins what is missing by semicolons and says the reasons after it', () => {
    expect(mergeGapNotes([
      'Nicht im Monitor: Entwürfe aus Kärnten. Die Website des Landes Kärnten ist für Programme gesperrt.',
      'Nicht im Monitor: die Entwürfe von Vorarlberg, sobald ihre Begutachtung endet.',
    ])).toEqual([
      'Nicht im Monitor: Entwürfe aus Kärnten; die Entwürfe von Vorarlberg, sobald ihre Begutachtung endet. Die Website des Landes Kärnten ist für Programme gesperrt.',
    ])
  })

  it('puts what failed just now first, and leaves a line without a lead word where it stood', () => {
    expect(mergeGapNotes([
      'Darunter Entwürfe der XXVII. Gesetzgebungsperiode, deren Begutachtungsfrist noch läuft.',
      'Nicht im Monitor: a.',
      'Nicht veröffentlicht: b.',
      'Nicht vollständig in dieser Liste: Tirol.',
      'Gerade nicht abrufbar: c.',
      'Nicht im Monitor: d.',
      null,
    ])).toEqual([
      'Darunter Entwürfe der XXVII. Gesetzgebungsperiode, deren Begutachtungsfrist noch läuft.',
      'Gerade nicht abrufbar: c.',
      'Nicht veröffentlicht: b.',
      'Nicht vollständig in dieser Liste: Tirol.',
      'Nicht im Monitor: a; d.',
    ])
  })

  it('hands back a gap that stands alone under its lead word as it came', () => {
    const one = 'Nicht im Monitor: die Zahl; es sind zu viele. Er nennt sie.'
    expect(mergeGapNotes([one])).toEqual([one])
    expect(mergeGapNotes([])).toEqual([])
  })

  it('says a reason two gaps share once', () => {
    expect(mergeGapNotes([
      'Nicht im Monitor: Entwürfe vor Juni 2015. Der Monitor liest diese Entwürfe noch nicht.',
      'Nicht im Monitor: Verordnungsentwürfe. Der Monitor liest diese Entwürfe noch nicht.',
    ])).toEqual(['Nicht im Monitor: Entwürfe vor Juni 2015; Verordnungsentwürfe. Der Monitor liest diese Entwürfe noch nicht.'])
  })

  it('keeps two reasons in the same words where they lead to different pages', () => {
    const gap = (what: string, href: string): GapInParts<ListGapPart> => ({ kind: 'outOfScope', parts: [{ text: `${what}. Beide stehen ` }, { text: 'im RIS', link: { href } }, { text: '.' }] })
    const hrefs = (gaps: GapInParts<ListGapPart>[]) => mergeGaps(gaps, (kind, parts) => ({ kind, parts })).flatMap((g) => g.parts.flatMap((p) => (p.link && 'href' in p.link ? [p.link.href] : [])))
    expect(hrefs([gap('der Entwurf', '/1'), gap('die Begründung', '/2')])).toEqual(['/1', '/2'])
    expect(hrefs([gap('der Entwurf', '/1'), gap('die Begründung', '/1')])).toEqual(['/1'])
  })

  it('says it once, too, where one of the two carries it on with the way to the Land', () => {
    expect(mergeGapNotes([
      'Nicht im Monitor: Entwürfe aus Kärnten. Die Website des Landes Kärnten ist für Programme gesperrt – beim Land nachsehen.',
      'Nicht im Monitor: Initiativanträge im Landtag Kärnten. Die Website des Landes Kärnten ist für Programme gesperrt.',
    ])).toEqual(['Nicht im Monitor: Entwürfe aus Kärnten; Initiativanträge im Landtag Kärnten. Die Website des Landes Kärnten ist für Programme gesperrt – beim Land nachsehen.'])
  })

  it('keeps a gap that is a whole sentence whole, behind what the others lack', () => {
    expect(mergeGapNotes([
      'Nicht veröffentlicht: Das Bundesgesetzblatt dieser Periode steht nicht im RIS; geprüft ist das nicht.',
      'Nicht veröffentlicht: ob ein Gesetz ohne Entwurf entstand.',
    ])).toEqual(['Nicht veröffentlicht: ob ein Gesetz ohne Entwurf entstand. Das Bundesgesetzblatt dieser Periode steht nicht im RIS; geprüft ist das nicht.'])
    expect(mergeGapNotes([
      'Nicht lesbar: Für 2 der 62 Gesetze nennen RIS und Parlament verschiedene Tage.',
      'Nicht lesbar: Für 1 der 62 Gesetze fehlt ein Tag.',
    ])).toEqual(['Nicht lesbar: Für 2 der 62 Gesetze nennen RIS und Parlament verschiedene Tage. Für 1 der 62 Gesetze fehlt ein Tag.'])
  })

  it('takes neither an ordinal nor an abbreviation for the end of a sentence, but a year', () => {
    expect(mergeGapNotes([
      'Nicht im Monitor: die Anträge der XXII. GP vor dem 3. Jänner nach § 5 Abs. 2 und BGBl. I Nr. 4. Die Periode ist abgeschlossen.',
      'Nicht im Monitor: die Entwürfe vor Juni 2015. Der Monitor liest diese Entwürfe noch nicht.',
    ])).toEqual([
      'Nicht im Monitor: die Anträge der XXII. GP vor dem 3. Jänner nach § 5 Abs. 2 und BGBl. I Nr. 4; die Entwürfe vor Juni 2015. Die Periode ist abgeschlossen. Der Monitor liest diese Entwürfe noch nicht.',
    ])
  })

  it('never cuts a title at a full stop inside its quotation marks', () => {
    expect(mergeGapNotes([
      'Nicht im Monitor: „Nein zum Tunnel. Für die Region“, Frist bis 25.01.2027. Die Liste des Landes Tirol nennt noch keine Geschäftszahl.',
      'Nicht im Monitor: Entwürfe aus Kärnten.',
    ])).toEqual([
      'Nicht im Monitor: „Nein zum Tunnel. Für die Region“, Frist bis 25.01.2027; Entwürfe aus Kärnten. Die Liste des Landes Tirol nennt noch keine Geschäftszahl.',
    ])
  })

  it('is not asked of the parts of a Landesgesetzblatt not read: „an dieser Stelle“ would point at the other gap’s place', () => {
    const section = readFileSync('app/components/land/LandLawDiffSection.vue', 'utf8')
    const caveats = [...section.matchAll(/<ComparisonCaveats\b[^>]*:notes="([^"]*)"/g)].map((m) => m[1]!)
    expect(caveats.length).toBeGreaterThan(0)
    expect(caveats.filter((notes) => notes.includes('unreadNote'))).toEqual([])
    expect(section).toContain('<GapNote v-if="unreadNote" :text="unreadNote" />')
  })

  it('keeps every link in its sentence, and a gap with a control for itself', () => {
    const link = (href: string) => ({ text: 'beim Land nachsehen', link: { href, external: true } })
    const gaps: (GapInParts<ListGapPart> & { id: string })[] = [
      { id: 'ktn', kind: 'outOfScope', parts: [{ text: 'Entwürfe aus Kärnten. Die Website des Landes Kärnten ist gesperrt – ' }, link('https://k.example'), { text: '.' }] },
      { id: 'retry', kind: 'unavailable', parts: [{ text: 'die Entwürfe – ' }, { text: 'erneut versuchen', link: { action: 'retryLaender' } }, { text: '.' }] },
      { id: 'stmk', kind: 'unavailable', parts: [{ text: 'Steiermark – ' }, link('https://s.example'), { text: '.' }] },
      { id: 't', kind: 'outOfScope', parts: [{ text: 'ein Entwurf in Tirol – ' }, link('https://t.example'), { text: '.' }] },
    ]
    const out = mergeGaps(gaps, (kind, parts, from) => ({ id: from.map((g) => g.id).join(' '), kind, parts }), (g) => g.id === 'retry')
    expect(out).toEqual([
      gaps[2],
      gaps[1],
      {
        id: 'ktn t',
        kind: 'outOfScope',
        parts: [
          { text: 'Entwürfe aus Kärnten; ein Entwurf in Tirol – ' },
          link('https://t.example'),
          { text: '. Die Website des Landes Kärnten ist gesperrt – ' },
          link('https://k.example'),
          { text: '.' },
        ],
      },
    ])
  })
})

describe('the Länder that were not read', () => {
  const at = (land: 'stmk' | 't' | 'w', listUrl: string | null = `https://${land}.example`) => ({ land, state: 'unavailable' as const, listUrl })

  it('names one with the way to its list, several with their names as the links', () => {
    expect(unreadLaenderGaps([at('stmk')]).map((g) => g.text)).toEqual(['Gerade nicht abrufbar: Steiermark – beim Land nachsehen.'])
    const [both] = unreadLaenderGaps([at('stmk'), at('t', null), at('w')])
    expect(both!.text).toBe('Gerade nicht abrufbar: Steiermark, Tirol und Wien.')
    // A Land without an address stands as its name alone.
    expect(both!.parts.flatMap((p) => (p.link ? [p.text] : []))).toEqual(['Steiermark', 'Wien'])
  })

  it('takes what is missing of them in the form their number asks for', () => {
    const lead = { one: (land: LandCode) => laenderFailedTerm([land]), many: 'die Entwürfe der Länder ' }
    expect(unreadLaenderGaps([at('stmk')], lead)[0]!.text).toBe('Gerade nicht abrufbar: die Entwürfe des Landes Steiermark – beim Land nachsehen.')
    expect(unreadLaenderGaps([at('w', null)], lead)[0]!.text).toBe('Gerade nicht abrufbar: die Entwürfe Wiens.')
    expect(unreadLaenderGaps([at('stmk'), at('t')], lead)[0]!.text).toBe('Gerade nicht abrufbar: die Entwürfe der Länder Steiermark und Tirol.')
  })
})

/* The list's sentences over every case the oracle freezes (`tests/draftListOracle.test.ts`). */
describe('the notes of a list of drafts', () => {
  const cases = JSON.parse(readFileSync(new URL('./fixtures/draftListOracle.json', import.meta.url), 'utf8')) as Record<string, { said: { gaps?: ListGap[] } }>
  const said = Object.entries(cases).map(([id, c]) => ({ id, gaps: c.said.gaps ?? [] }))

  it('say each lead word once, but for the one with a button of its own', () => {
    expect(said.filter((s) => s.gaps.some((g) => g.kind)).length).toBeGreaterThan(100)
    expect(said.flatMap((s) => leadWordsTwice(s.gaps).map((kind) => `${s.id} · ${kind}`))).toEqual([])
  })

  it('open no reason with a word that points back: other gaps can stand between the two', () => {
    const texts = [
      ...said.flatMap((s) => s.gaps.map((g) => g.text)),
      // Said beside other gaps on a Land's list and in its feed, which the frozen answers do not reach.
      ...LAND_CODES.flatMap(landListGapsDe),
      ...(['alle', 'bund', 'laender'] as const).map((side) => listGapOf('eu', 'unavailable', euUnavailableParts(side)).text),
      listGapOf('thema', 'unavailable', [TOPIC_DE.unavailable.before, TOPIC_DE.unavailable.strong, TOPIC_DE.unavailable.after]).text,
    ]
    expect([...new Set(texts.filter(pointsBack))]).toEqual([])
  })
})
