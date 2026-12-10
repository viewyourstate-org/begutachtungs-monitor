import { describe, expect, it } from 'vitest'
import { fetchKey } from '../app/utils/fetchKey'

describe('fetchKey', () => {
  it('never gives a switched-off fetch the key of a switched-on one', () => {
    expect(fetchKey('late', false, '/api/laender', { gp: 'XXVIII', status: 'all' }))
      .not.toBe(fetchKey('late', true, '/api/laender', { gp: 'XXVIII', status: 'all' }))
  })

  it('gives the same state, URL and query one key, whatever the order of the query', () => {
    expect(fetchKey('late', true, '/api/laender', { gp: 'XXVIII', status: 'all' }))
      .toBe(fetchKey('late', true, '/api/laender', { status: 'all', gp: 'XXVIII' }))
    // `undefined` is not sent, so it does not part two keys.
    expect(fetchKey('gesetze', true, '/api/ohne-begutachtung', { gp: undefined }))
      .toBe(fetchKey('gesetze', true, '/api/ohne-begutachtung', {}))
    expect(fetchKey('x', true, '/a', null)).toBe(fetchKey('x', true, '/a'))
  })

  it('parts a different query or URL', () => {
    expect(fetchKey('late', true, '/api/laender', { gp: 'XXVIII' })).not.toBe(fetchKey('late', true, '/api/laender', { gp: 'XXVII' }))
    expect(fetchKey('late', true, '/api/laender', { landtag: 'sbg-17' })).not.toBe(fetchKey('late', true, '/api/laender', { gp: 'sbg-17' }))
    expect(fetchKey('late', true, '/api/laender', {})).not.toBe(fetchKey('late', true, '/api/laender/gesetze', {}))
  })

  it('keeps two calls to one URL apart by their namespace', () => {
    // The list's Ministerialentwürfe and the pointer's: the same URL, other options.
    const query = { gp: 'XXVIII', status: 'open', station: 'rv' }
    expect(fetchKey('entwuerfe', true, '/api/drafts', query)).not.toBe(fetchKey('entwuerfe-andere-station', true, '/api/drafts', query))
  })

  it('keeps arrays and their order in the query', () => {
    expect(fetchKey('x', true, '/a', { thema: ['A', 'B'] })).not.toBe(fetchKey('x', true, '/a', { thema: ['B', 'A'] }))
  })
})
