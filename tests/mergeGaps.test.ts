import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { type ListGap, type ListGapPart, unreadLaenderGaps } from '../shared/utils/draftList/notes'
import { splitGap } from '../shared/utils/gaps'
import { type GapInParts, mergeGapNotes, mergeGaps } from '../shared/utils/mergeGaps'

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
      'Gerade nicht abrufbar: die Themen der Ministerialentwürfe. Diese Einträge fehlen in den Zahlen.',
      'Gerade nicht abrufbar: das Thema von 3 Einträgen. Diese Einträge fehlen in den Zahlen.',
    ])).toEqual(['Gerade nicht abrufbar: die Themen der Ministerialentwürfe; das Thema von 3 Einträgen. Diese Einträge fehlen in den Zahlen.'])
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
})

/* The list's sentences over every case the oracle freezes (`tests/draftListOracle.test.ts`). */
describe('the notes of a list of drafts', () => {
  const cases = JSON.parse(readFileSync(new URL('./fixtures/draftListOracle.json', import.meta.url), 'utf8')) as Record<string, { said: { gaps?: ListGap[] } }>
  const said = Object.entries(cases).flatMap(([id, c]) => (c.said.gaps ?? []).map((gap) => ({ id, gap })))

  it('say each lead word once, but for the one with a button of its own', () => {
    const seen = new Set<string>()
    const twice: string[] = []
    for (const { id, gap } of said) {
      if (!gap.kind || gap.parts.some((p) => p.link && 'action' in p.link)) continue
      const key = `${id} · ${gap.kind}`
      if (seen.has(key)) twice.push(key)
      seen.add(key)
    }
    expect(seen.size).toBeGreaterThan(100)
    expect(twice).toEqual([])
  })

  it('open no reason with a word that points back: other gaps can stand between the two', () => {
    const pointing = said.flatMap(({ gap }) => (gap.kind ? [splitGap(gap.text)!.rest] : [])).filter((t) => /[.;] (?:Sie|sie|Er|er|Es|es|Ihre|ihre|Seine|seine)\s/.test(t))
    expect([...new Set(pointing)]).toEqual([])
  })
})
