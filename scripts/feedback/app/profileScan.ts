/**
 * Whether a text of the reading was written to disk (03.12.2026). Two
 * callers: every reading searches its window's profile for the month's
 * texts before deleting it (`run.ts`), so a Chrome update that starts
 * keeping them is noticed in the month it happens; and
 * `pnpm feedback:browser-check` searches every file written anywhere
 * during a run with made-up entries (`../browserCheck.ts`).
 *
 * A text is searched as UTF-8 and as UTF-16: Chrome keeps form contents in
 * its session files as UTF-16, and the measurement found the rewrite there
 * in that encoding only. A compressed file (LevelDB's blocks,
 * Snappy) would hide a text from this search; the reading app uses no
 * storage that writes one, and the measurement found none with a text in
 * it.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/** Texts shorter than this are not searched: they would match by chance. */
export const MIN_PROBE_CHARS = 20
const PROBE_CHARS = 40
const MAX_FILE_BYTES = 200_000_000

/**
 * What to search for, per text: a stretch of 40 characters from its
 * middle, in both encodings. Chrome stores a text whole or not at all, so
 * a stretch finds it, and a stretch alone means the probe is no copy of
 * the text.
 */
export function probesOf(texts: Iterable<string>): Buffer[] {
  const out: Buffer[] = []
  for (const text of texts) {
    if (text.length < MIN_PROBE_CHARS) continue
    const start = Math.max(0, Math.floor((text.length - PROBE_CHARS) / 2))
    const probe = text.slice(start, start + PROBE_CHARS)
    out.push(Buffer.from(probe, 'utf8'), Buffer.from(probe, 'utf16le'))
  }
  return out
}

export interface ScanOptions {
  /** Only files changed at or after this time (ms since the epoch). */
  since?: number
  /** Paths below these are not entered. */
  skip?: string[]
}

export interface ScanResult {
  /** Files read. */
  scanned: number
  /** Files that hold a probe, as absolute paths. */
  hits: string[]
}

/** Every regular file below the roots, links not followed. */
export function filesHolding(roots: string[], probes: Buffer[], opts: ScanOptions = {}): ScanResult {
  const result: ScanResult = { scanned: 0, hits: [] }
  const seen = new Set<string>()
  const walk = (dir: string) => {
    let list
    try {
      list = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const d of list) {
      const path = join(dir, d.name)
      if (opts.skip?.some((s) => path === s || path.startsWith(`${s}/`))) continue
      if (d.isDirectory()) {
        walk(path)
        continue
      }
      if (!d.isFile() || seen.has(path)) continue
      seen.add(path)
      let buf: Buffer
      try {
        const st = statSync(path)
        if (st.size > MAX_FILE_BYTES || (opts.since !== undefined && st.mtimeMs < opts.since)) continue
        buf = readFileSync(path)
      } catch {
        continue
      }
      result.scanned++
      if (probes.some((p) => buf.includes(p))) result.hits.push(path)
    }
  }
  for (const root of roots) walk(root)
  return result
}
