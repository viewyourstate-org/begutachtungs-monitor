import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { pauseFile } from '../server/utils/laender/pauseFile'

describe('pauseFile', () => {
  let dir: string
  let before: string | undefined
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'pause-'))
    before = process.env.BM_STATE_DIR
    process.env.BM_STATE_DIR = dir
  })
  afterEach(() => {
    if (before === undefined) delete process.env.BM_STATE_DIR
    else process.env.BM_STATE_DIR = before
    rmSync(dir, { recursive: true, force: true })
  })

  it('holds the moment and nothing else, and a second reader finds it', () => {
    pauseFile('stmk').save(1_790_000_000_000)
    expect(JSON.parse(readFileSync(join(dir, 'pauses', 'stmk.json'), 'utf8'))).toEqual({ blockedUntil: 1_790_000_000_000 })
    expect(pauseFile('stmk').load()).toBe(1_790_000_000_000)
  })

  it('reads no file, and a broken one, as no pause', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(pauseFile('stmk').load()).toBe(0)
    expect(warn).not.toHaveBeenCalled()
    pauseFile('stmk').save(1)
    writeFileSync(join(dir, 'pauses', 'stmk.json'), '{')
    expect(pauseFile('stmk').load()).toBe(0)
    expect(warn).toHaveBeenCalledOnce()
    warn.mockRestore()
  })
})
