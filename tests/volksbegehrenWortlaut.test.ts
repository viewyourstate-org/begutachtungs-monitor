/**
 * What a Volksbegehren asks for, read from its Beilage
 * (`server/utils/parliament/volksbegehrenWortlaut.ts`), and the rule that
 * nothing of the section naming the Bevollmächtigte comes along.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readVolksbegehrenBeilage, volksbegehrenResult, volksbegehrenWortlaut } from '../server/utils/parliament/volksbegehrenWortlaut'

const beilage = (name: string): string =>
  readFileSync(new URL(`./fixtures/volksbegehren/${name}.html`, import.meta.url), 'utf8')

const OPENING = '<p>1. Die Unterstützer dieses Volksbegehrens haben die Einleitung eines Verfahrens für ein Volksbegehren mit folgendem Wortlaut beantragt:</p>'

describe('volksbegehrenWortlaut — recorded Beilagen', () => {
  it('reads the demand since 2018, without the repeated name and without the reasons, and says that reasons follow', () => {
    expect(volksbegehrenWortlaut(beilage('XXVIII-I-2'), 'Volksbegehren "Essen nicht wegwerfen!"')).toEqual({
      paragraphs: [
        'Der Bundesverfassungsgesetzgeber wird aufgefordert dem Beispiel von Frankreich, Italien und Tschechien zu folgen und strenge Gesetze zur Bekämpfung von Lebensmittelverschwendung zu beschließen. Lebensmittelhersteller und Supermärkte sollen verpflichtet werden nicht mehr verkaufsfähige, aber noch genießbare Lebensmittel an gemeinnützige Organisationen zu spenden.',
      ],
      reasons: true,
    })
  })

  it('keeps a numbered demand whole: its own „2.“ is no section', () => {
    const w = volksbegehrenWortlaut(beilage('XXVII-I-1796'), 'Kinderrechte-Volksbegehren')!.paragraphs
    expect(w[0]).toBe('Der Bundesverfassungsgesetzgeber möge:')
    expect(w.some((p) => p.startsWith('2. den Import von Produkten'))).toBe(true)
    expect(w.at(-1)).toBe('5. die staatliche Unterhaltsgarantie umsetzen.')
  })

  it('reads the form of the Volksbegehrengesetz 1973, the name repeated in capitals', () => {
    expect(volksbegehrenWortlaut(beilage('XXV-I-781'), 'EU-AUSTRITTS-VOLKSBEGEHREN')?.paragraphs).toEqual([
      'Der Nationalrat möge den Austritt der Republik Österreich aus der Europäischen Union mit Bundesverfassungsgesetz, welches einer Volksabstimmung zu unterzeihen ist, beschließen',
    ])
  })

  it('takes nothing of the reasons or of the Bevollmächtigte', () => {
    for (const [name, title] of [['XXVIII-I-2', 'Volksbegehren "Essen nicht wegwerfen!"'], ['XXVII-I-1796', 'Kinderrechte-Volksbegehren'], ['XXV-I-781', 'EU-AUSTRITTS-VOLKSBEGEHREN']] as const) {
      const text = volksbegehrenWortlaut(beilage(name), title)!.paragraphs.join(' ')
      expect(text).not.toContain('Platzhalter')
      expect(text).not.toMatch(/Begründung:|bevollmächtigt/i)
    }
  })
})

describe('volksbegehrenWortlaut — the edges', () => {
  it('is null without the opening sentence, and where nothing stands before the reasons', () => {
    expect(volksbegehrenWortlaut('<p>Volksbegehren „X“</p><p>Wir fordern etwas.</p>', 'X')).toBeNull()
    expect(volksbegehrenWortlaut(`${OPENING}<p>„X“</p><p>Begründung:</p><p>Weil.</p>`, 'X')).toBeNull()
  })

  it('reads a demand that begins in the opening paragraph after its colon', () => {
    const html = '<p>… mit folgendem Wortlaut beantragt: Der Nationalrat möge X beschließen.</p><p>Begründung: Weil.</p>'
    expect(volksbegehrenWortlaut(html, 'X')).toEqual({ paragraphs: ['Der Nationalrat möge X beschließen.'], reasons: true })
  })

  it('stops at a „2.“ that opens the Bevollmächtigte, and at any paragraph naming one', () => {
    expect(volksbegehrenWortlaut(`${OPENING}<p>Wir fordern X.</p><p>2.</p><p>Namhaft gemachte Bevollmächtigte</p><p>Name Platzhalter</p>`, 'Y'))
      .toEqual({ paragraphs: ['Wir fordern X.'], reasons: false })
    expect(volksbegehrenWortlaut(`${OPENING}<p>Wir fordern X.</p><p>Zustellungsbevollmächtigter: Name Platzhalter</p>`, 'Y'))
      .toEqual({ paragraphs: ['Wir fordern X.'], reasons: false })
  })
})

describe('volksbegehrenResult — the Bundeswahlbehörde’s total', () => {
  it('reads the row „Österreich“ in each way the Beilagen set it', () => {
    expect(volksbegehrenResult(beilage('XXVIII-I-2-ergebnis'))).toEqual({ valid: 126767, entitled: 6334187, share: '2,00' })
    // Thousands by spaces (2004).
    expect(volksbegehrenResult(beilage('XXII-I-550-ergebnis'))).toEqual({ valid: 627559, entitled: 5962024, share: '10,53' })
    // A stray comma in the entitled („6,335.137", 2015).
    expect(volksbegehrenResult(beilage('XXV-I-781-ergebnis'))).toEqual({ valid: 261056, entitled: 6335137, share: '4,12' })
    // „Eintra-gungen" broken across a line (2020).
    expect(volksbegehrenResult(beilage('XXVII-I-345-ergebnis'))).toEqual({ valid: 135087, entitled: 6382377, share: '2,12' })
  })

  const table = (cells: string[]) =>
    `<p>… folgendes Ergebnis der Eintragungen … festgestellt:</p><p>Wien</p><p>1.125.885</p><p>26.390</p><p>2,34</p>${cells.map((c) => `<p>${c}</p>`).join('')}`

  it('reads nothing where the row does not hold together, never a wrong figure', () => {
    // Count and entitled swapped: the share does not fit.
    expect(volksbegehrenResult(table(['Österreich', '126.767', '6.334.187', '2,00']))).toBeNull()
    // A share that is not the count over the entitled.
    expect(volksbegehrenResult(table(['Österreich', '6.334.187', '126.767', '3,00']))).toBeNull()
    // A cell that is no number.
    expect(volksbegehrenResult(table(['Österreich', '6.334.187', 'rund 126.000', '2,00']))).toBeNull()
    // No result at all (a Beilage cut before it).
    expect(volksbegehrenResult(beilage('XXVIII-I-2'))).toBeNull()
  })

  it('reads the demand and the result in one pass', () => {
    const r = readVolksbegehrenBeilage(beilage('XXVIII-I-2'), 'Volksbegehren "Essen nicht wegwerfen!"')
    expect(r.wortlaut?.reasons).toBe(true)
    expect(r.result).toBeNull()
  })
})

describe('volksbegehrenWortlaut — the guards a new, unread demand passes', () => {
  const demandOf = (paragraphs: string[], end = '<p>Begründung:</p><p>Weil.</p>') =>
    volksbegehrenWortlaut(`${OPENING}${paragraphs.map((p) => `<p>${p}</p>`).join('')}${end}`, 'Y')

  it('shows a demand that ends at its boundary and looks like one', () => {
    expect(demandOf(['Der Nationalrat möge mindestens 1300 Postfilialen ab 1.1.2024 gesetzlich sichern.'])?.paragraphs).toHaveLength(1)
  })

  it('shows nothing where the cut ran to the end of the document', () => {
    expect(demandOf(['Wir fordern X.'], '')).toBeNull()
  })

  it('shows nothing longer than the longest demand so far allows', () => {
    expect(demandOf(['Wir fordern X. '.repeat(120)])).toBeNull()
  })

  it('shows nothing that carries an address, a birth date or a deputy', () => {
    expect(demandOf(['Wir fordern X.', 'Name Platzhalter, Musterstraße 12, 1010 Wien'])).toBeNull()
    expect(demandOf(['Wir fordern X.', 'Name Platzhalter, geb. 01.01.1970'])).toBeNull()
    expect(demandOf(['Wir fordern X.', '1. Stellvertreterin: Name Platzhalter'])).toBeNull()
  })
})

describe('readVolksbegehrenBeilage — why a demand was refused', () => {
  const refusal = (body: string) => readVolksbegehrenBeilage(body, 'Y').refused

  it('names each refusal, and none where the demand is taken', () => {
    expect(readVolksbegehrenBeilage(beilage('XXVIII-I-2'), 'Volksbegehren "Essen nicht wegwerfen!"').refused).toBeNull()
    expect(refusal('<p>Ein anderes Dokument.</p>')).toBe('no-opening')
    expect(refusal(`${OPENING}<p>Begründung:</p>`)).toBe('empty')
    expect(refusal(`${OPENING}<p>Wir fordern X.</p>`)).toBe('no-boundary')
    expect(refusal(`${OPENING}<p>${'Wir fordern X. '.repeat(120)}</p><p>Begründung:</p>`)).toBe('too-long')
    expect(refusal(`${OPENING}<p>Musterstraße 12</p><p>Begründung:</p>`)).toBe('address')
    expect(refusal(`${OPENING}<p>wohnhaft in Y</p><p>Begründung:</p>`)).toBe('personal')
  })
})
