/** What the monitor gives out of a Land's Stellungnahmen (`server/utils/laender/statements.ts`): no private person's name, in no address either. */
import { describe, expect, it } from 'vitest'
import { STATEMENT_WORD_RE, landStatement, submitterOfLabel } from '../server/utils/laender/statements'

const PAGE = 'https://www.land.example/entwurf/7'

describe('landStatement', () => {
  it('links an organisation to its file', () => {
    expect(landStatement('Arbeiterkammer', 'https://www.land.example/Stellungnahme%20AK.pdf', PAGE, 1)).toEqual({ name: 'Arbeiterkammer', url: 'https://www.land.example/Stellungnahme%20AK.pdf' })
  })

  it('links an unnamed one to its file only where the address is a number: the shapes of Salzburg, Wien, Oberösterreich and Tirol', () => {
    for (const file of [
      'https://service.salzburg.gv.at/pub/get/attachment/10893755',
      'https://www.wien.gv.at/pdf/ma53/lgbl-entwurf/2026007s13.pdf',
      'https://www2.land-oberoesterreich.gv.at/internetltgbeilagen/0.08920092201168917.pdf?id=22539&l=2',
      'https://www2.land-oberoesterreich.gv.at/internetltgbeilagen/8.646729046832835E-4.pdf?id=22592',
      'https://dokumente.tirol.gv.at/get/dd9ad974-8225-4365-8055-52ea47552734',
    ]) expect(landStatement(null, file, PAGE, 3), file).toEqual({ name: null, url: file })
  })

  it('links every other unnamed one to the Land\'s page, numbered', () => {
    for (const file of [
      'https://apps.bgld.gv.at/x/fldFile/Stellungnahme%20Muster.pdf',
      'https://www.ktn.gv.at/x/LG-18119-2023-92%20_Maria%20Muster.pdf',
      'https://www.land.example/Ada.pdf',
      null,
    ]) expect(landStatement(null, file, PAGE, 3), String(file)).toEqual({ name: null, url: `${PAGE}#stellungnahme-3`, onPage: true })
  })
})

describe('landStatement, where a person was cut off the name', () => {
  const file = 'https://apps.bgld.gv.at/x/fldFile/Stellungnahme%20Ada%20Muster.pdf'

  it.each([
    ['Bgm. Ada Muster Gemeinde Musterdorf', 'Gemeinde Musterdorf'],
    ['Ada Muster für WKO Steiermark', 'WKO Steiermark'],
    ['Beispiel AG; Mag. Ada Muster', 'Beispiel AG'],
  ])('%s links to the Land\'s page, for the file may carry the person', (submitter, name) => {
    expect(landStatement(submitter, file, PAGE, 2)).toEqual({ name, url: `${PAGE}#stellungnahme-2`, onPage: true })
  })

  it('keeps a file whose address is a number', () => {
    const numbered = 'https://service.salzburg.gv.at/pub/get/attachment/10893755'
    expect(landStatement('Ada Muster für WKO Steiermark', numbered, PAGE, 2)).toEqual({ name: 'WKO Steiermark', url: numbered })
    // What a reader took the submitter out of counts too.
    expect(landStatement('Gemeinde Musterdorf', file, PAGE, 2, 'Gemeinde Musterdorf, Ada Muster').onPage).toBe(true)
  })
})

describe('the word Stellungnahme, as the Länder type it', () => {
  it('is known mistyped, joined by an underscore and in the plural, and not inside another word', () => {
    for (const label of ['Stellungnahme', 'Stellungnahmen', 'Stellungahme von X', 'Stellnungnahme X', 'Stellungnahmne X', 'Stellungname X', 'Stelllungnahme X', 'Stellungnahme_X', 'AK – Stellungnahme', 'Stellunganhme X', 'Stellungnahem X', 'Stlellungnahme X', 'Stellungnaghme X']) {
      expect(STATEMENT_WORD_RE.test(label), label).toBe(true)
    }
    for (const label of ['Verordnung über die Stellungnahmefrist', 'Textgegenüberstellung', 'Steiermärkisches Familien- und Nachnamensänderungsgesetz', 'Stellplatzverordnung', 'Stellungskommission']) {
      expect(STATEMENT_WORD_RE.test(label), label).toBe(false)
    }
  })

  it('gives the submitter behind it', () => {
    expect(submitterOfLabel('Stellungnahme der Arbeiterkammer')).toBe('Arbeiterkammer')
    expect(submitterOfLabel('Ergänzende Stellungnahme_Gemeinde_Leoben')).toBe('Gemeinde Leoben')
    expect(submitterOfLabel('Stellungnahme_der_Gemeinde_Leoben')).toBe('Gemeinde Leoben')
  })

  it('gives nobody where the body named may not be who wrote it', () => {
    for (const label of ['AK Tirol – Stellungnahme', 'Maria Muster, Stellungnahme zum Gesetz der Gemeinde Leoben', 'Maria Muster Stellungnahme Gemeinde Leoben', 'Stellungnahme zum Gesetz der Gemeinde Leoben']) {
      expect(submitterOfLabel(label), label).toBe('')
    }
  })
})
