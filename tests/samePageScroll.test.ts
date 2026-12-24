import { describe, expect, it } from 'vitest'
import { samePageScroll } from '../app/utils/samePageScroll'

const at = (query: Record<string, string>, hash = '') => ({ query, hash })
const saved = { left: 0, top: 2488 }

describe('samePageScroll', () => {
  it('stays where the query alone changes, also when it drops the hash a deep link came with', () => {
    expect(samePageScroll(at({ gp: 'XXVIII' }), at({}), null)).toBe(false)
    expect(samePageScroll(at({ zeile: 'tirol' }), at({}, '#volksrechte'), null)).toBe(false)
  })

  it('stays on Back between two states of the query', () => {
    expect(samePageScroll(at({}), at({ gp: 'XXVIII' }), saved)).toBe(false)
  })

  it('goes back to where the reader stood when a link had changed the query and led to an anchor', () => {
    expect(samePageScroll(at({ dokument: 'entwurf' }), at({ dokument: 'ris' }, '#dokument-ris'), saved)).toBe(saved)
  })

  it('goes to a hash, forward again too', () => {
    expect(samePageScroll(at({}, '#liste'), at({}), null)).toBe('hash')
    expect(samePageScroll(at({ dokument: 'ris' }, '#dokument-ris'), at({ dokument: 'entwurf' }), saved)).toBe('hash')
  })

  it('goes to the top, or back, when only the hash goes', () => {
    expect(samePageScroll(at({}), at({}, '#liste'), null)).toEqual({ left: 0, top: 0 })
    expect(samePageScroll(at({}), at({}, '#liste'), saved)).toBe(saved)
  })
})
