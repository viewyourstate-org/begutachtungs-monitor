/**
 * A site's pause after a block, kept on disk: `<stateDir>/pauses/<name>.json`
 * holds the moment until which nothing is asked, and nothing else.
 *
 * WHY IT IS ON DISK (30.11.2026): the pause lived in the process, so a
 * deploy forgot it and the new process asked at once — into the block that
 * had just begun. On 23.11. Steiermark's 403 at 08:50 was followed by one at
 * 09:28 from a restarted server, half an hour into the two hours it was to
 * wait (`SitePacer`).
 *
 * Synchronous on purpose: a block is rare and the file is a few bytes, and
 * the pacer must not await between reading the clock and booking a turn.
 * Never throws — a broken disk costs the pause its memory, not the site its
 * answer.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { stateDir } from '../cache/stateDir'

export interface PauseStore {
  /** When the stored pause ends, as a timestamp; 0 for none. */
  load(): number
  save(until: number): void
}

const SUBDIR = 'pauses'

/** `name` is joined into the path as it is, so it is a constant of the code, never request input. */
export function pauseFile(name: string): PauseStore {
  let warned = false
  const warnOnce = (err: unknown): void => {
    if (warned) return
    warned = true
    console.warn(`[pause] ${name}: a restart forgets the pause until this is fixed:`, err)
  }
  return {
    load() {
      try {
        const until = (JSON.parse(readFileSync(join(stateDir(SUBDIR), `${name}.json`), 'utf8')) as { blockedUntil?: unknown }).blockedUntil
        return typeof until === 'number' && Number.isFinite(until) ? until : 0
      } catch (err) {
        if ((err as { code?: string }).code !== 'ENOENT') warnOnce(err)
        return 0
      }
    },
    save(until) {
      const file = join(stateDir(SUBDIR), `${name}.json`)
      try {
        mkdirSync(stateDir(SUBDIR), { recursive: true })
        writeFileSync(`${file}.tmp`, JSON.stringify({ blockedUntil: until }), 'utf8')
        renameSync(`${file}.tmp`, file)
      } catch (err) {
        warnOnce(err)
      }
    },
  }
}
