import { describe, expect, it } from 'vitest'
import { RECHTSLAGE_ROW_PARAM } from '../shared/utils/rechtslage'
import { rechtslageOpenRow, rechtslageRowLink, rechtslageToggleTo } from '../app/utils/rechtslageTable'

/* 04.12.2026, the branch's review: /rechtslage keeps its one open row in the address, as /datenlage does. */
describe('the addresses of /rechtslage\'s tables', () => {
  it('reads the open row from the query, and none from an empty or repeated parameter', () => {
    expect(rechtslageOpenRow({ [RECHTSLAGE_ROW_PARAM]: 'tirol' })).toBe('tirol')
    expect(rechtslageOpenRow({})).toBeNull()
    expect(rechtslageOpenRow({ [RECHTSLAGE_ROW_PARAM]: '' })).toBeNull()
    expect(rechtslageOpenRow({ [RECHTSLAGE_ROW_PARAM]: ['tirol', 'wien'] })).toBeNull()
  })

  it('a row\'s control opens it, or closes it when it is the open one, keeps the rest of the query and drops the hash', () => {
    expect(rechtslageToggleTo({ quellen: 'x' }, 'tirol')).toEqual({ query: { quellen: 'x', [RECHTSLAGE_ROW_PARAM]: 'tirol' } })
    expect(rechtslageToggleTo({ quellen: 'x', [RECHTSLAGE_ROW_PARAM]: 'tirol' }, 'tirol')).toEqual({ query: { quellen: 'x' } })
    expect(rechtslageToggleTo({ [RECHTSLAGE_ROW_PARAM]: 'wien' }, 'tirol')).toEqual({ query: { [RECHTSLAGE_ROW_PARAM]: 'tirol' } })
  })

  it('a link to a row opens it and carries its hash, so it lands there without JavaScript too', () => {
    expect(rechtslageRowLink({ [RECHTSLAGE_ROW_PARAM]: 'bund' }, 'volksrechte-bund')).toEqual({ query: { [RECHTSLAGE_ROW_PARAM]: 'volksrechte-bund' }, hash: '#volksrechte-bund' })
  })
})
