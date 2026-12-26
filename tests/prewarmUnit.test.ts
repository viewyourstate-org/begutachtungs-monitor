/**
 * The prewarm unit's own limit against the sum of its lines' budgets
 * (`deploy/systemd/begutachtungs-monitor-prewarm.service`). systemd stops the
 * unit at `TimeoutStartSec`, and what stands last is then never warmed. The
 * sum in the comment had fallen behind the lines twice (16.11. and
 * 26.12.2026), so it is counted here.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LAND_ANTRAEGE_READ } from '../shared/utils/landAntraege'

const unit = readFileSync(join(import.meta.dirname, '..', 'deploy', 'systemd', 'begutachtungs-monitor-prewarm.service'), 'utf8')
const budgets = [...unit.matchAll(/^ExecStart=-?\/usr\/bin\/curl .*--max-time (\d+) /gm)].map((m) => Number(m[1]))

describe('the prewarm unit', () => {
  it('gives every line its budget: the limit covers their sum, and the comment names it', () => {
    const sum = budgets.reduce((a, b) => a + b, 0)
    expect(budgets).toHaveLength([...unit.matchAll(/^ExecStart=-?\/usr\/bin\/curl /gm)].length)
    expect(Number(/^TimeoutStartSec=(\d+)$/m.exec(unit)![1])).toBeGreaterThan(sum)
    expect(unit).toContain(`add up to ${sum.toLocaleString('de-DE')} s`)
  })

  it('asks for the motions of Länder whose registers are read, and never for Steiermark\'s', () => {
    const lands = /api\/laender\/antraege\?land=([a-z,]+)"/.exec(unit)![1]!.split(',')
    expect(lands).toEqual(LAND_ANTRAEGE_READ.filter((land) => land !== 'stmk'))
  })
})
