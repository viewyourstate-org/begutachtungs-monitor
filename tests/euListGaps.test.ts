import { describe, expect, it } from 'vitest'
import { EU_FENSTER_DE } from '../app/utils/euFenster'
import { EU_UMSETZUNG_DE } from '../app/utils/euUmsetzung'
import { EU_ECI_LIST_DE } from '../app/utils/euEciList'

/* The three EU lists say a failed source in the rows' place, under
 * `GapNote kind="unavailable"`: the lead word is the component's, so the
 * sentence is the fragment after it — never a second „konnte nicht gelesen
 * werden" of its own (ui.md, gap sentences). */
describe('the EU lists\' outage sentences', () => {
  it.each([
    ['windows', EU_FENSTER_DE.unread],
    ['directives', EU_UMSETZUNG_DE.unread],
    ['citizens\' initiatives', EU_ECI_LIST_DE.unread],
  ])('%s: a fragment after the lead word', (_, text) => {
    expect(text).toMatch(/^[a-zäöü]/)
    expect(text).not.toMatch(/gelesen werden|abrufbar/)
  })

  it('the deadline of one initiative in the list: the fragment after the lead word, once', () => {
    expect(EU_ECI_LIST_DE.unreadDay).toBe('Gerade nicht abrufbar: bis wann gesammelt wird; das Register hat nicht oder nicht lesbar geantwortet.')
  })
})
