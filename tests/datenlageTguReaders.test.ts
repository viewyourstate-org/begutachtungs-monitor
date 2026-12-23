import { describe, expect, it } from 'vitest'
import { DATENLAGE_SOURCES } from '../shared/utils/datenlage'
import { datenlageCellLabel, datenlageCellMonitor } from '../shared/utils/datenlageCell'
import { TGU_READ_LANDS } from '../server/utils/laender/landTguService'

/**
 * The monitor's own account of its sources and the readers of the Länder's Textgegenüberstellungen
 * (`READ_TGU`, `landTguService.ts`) say the same: a Land whose document the
 * monitor reads is never booked as one it does not read. Vorarlberg's cell
 * said „der Monitor liest es nicht" until its reader was switched on
 * (13.12.2026); a reader switched on later moves its Land's cell with it.
 */
describe('the account of the sources against the Textgegenüberstellung readers', () => {
  it('never says the monitor does not read a Land it has a reader for', () => {
    expect(TGU_READ_LANDS.length).toBeGreaterThan(0)
    for (const land of TGU_READ_LANDS) {
      const cell = DATENLAGE_SOURCES.find((s) => s.key === land)!.cells.tgu
      expect(datenlageCellMonitor(cell), land).not.toBe('none')
      expect(datenlageCellLabel(cell), land).not.toMatch(/liest es nicht/)
    }
  })
})
