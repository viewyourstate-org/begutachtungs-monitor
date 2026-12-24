import { describe, expect, it } from 'vitest'
import { withoutSignatureStamp, withoutStampRuns } from '../server/utils/laender/texts/signatureStamp'

/** Steiermark's signature stamp in the margin of each page, as pdf.js hands it over (23.12.2026). */
describe('the signature stamp', () => {
  const LONG = 'Das elektronische Original dieses Dokumentes wurde amtssigniert. Hinweise zur Prüfung dieser\nelektronischen Signatur bzw. der Echtheit des Ausdrucks finden Sie unter: https://as.stmk.gv.at'
  const SHORT = 'Das elektronische Original dieses Dokumentes wurde amtssigniert.\nHinweise zur Prüfung finden Sie unter https://as.stmk.gv.at.'

  it('is taken off the page\'s last sentence, in both its wordings', () => {
    expect(withoutSignatureStamp(`(2) Die Bewilligungen sind und${LONG}`)).toBe('(2) Die Bewilligungen sind und')
    expect(withoutSignatureStamp(`14. § 11 entfällt.${SHORT}`)).toBe('14. § 11 entfällt.')
  })

  it('leaves law on signatures as it stands', () => {
    const law = 'Die Übermittlung ist mit einer qualifizierten elektronischen Signatur zu versehen. Das elektronische Original ist aufzubewahren.'
    expect(withoutSignatureStamp(law)).toBe(law)
  })

  it('is taken from the runs of the margin alone', () => {
    const run = (s: string, x: number) => ({ s, x })
    const page = { width: 595, runs: [run('der Echtheit', 85), run('Das elektronische Original dieses Dokumentes wurde amtssigniert.', 571), run('Hinweise zur Prüfung finden Sie unter https://as.stmk.gv.at.', 563), run('12', 570)] }
    expect(withoutStampRuns(page).runs.map((r) => r.s)).toEqual(['der Echtheit', '12'])
  })
})
