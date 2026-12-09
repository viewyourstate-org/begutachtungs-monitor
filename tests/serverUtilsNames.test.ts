import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * No two modules under `server/utils` export a value of the same name
 * (09.12.2026). Nitro auto-imports `server/utils`, and of two exports with
 * one name it can offer only one: the build warns and goes on, and a
 * caller that uses the name without an import receives whichever won.
 * `candidatesOf` stood in two modules from 05.12.2026 until this test; each
 * caller imported its own by hand, so nothing was wrong yet.
 *
 * Read from the source, as Nitro's scan reads it: the value exports of
 * each file (functions, constants, classes, re-exports by name). Types are
 * not auto-imported and may share a name. Overloads in one file are one
 * name.
 */
const ROOT = join(import.meta.dirname, '..')
const UTILS = join(ROOT, 'server', 'utils')

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts') ? [path] : []
  })
}

function valueExports(source: string): Set<string> {
  const names = new Set<string>()
  for (const m of source.matchAll(/^export (?:async )?(?:function\*? |const |let |class )(\w+)/gm)) names.add(m[1]!)
  for (const m of source.matchAll(/^export \{([^}]*)\}(?! from)/gm)) {
    for (const part of m[1]!.split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop()!.trim()
      if (name && !name.startsWith('type ')) names.add(name)
    }
  }
  return names
}

describe('server/utils exports', () => {
  it('give every value one module, so the auto-import cannot pick the wrong one', () => {
    const owners = new Map<string, string[]>()
    for (const file of sourceFiles(UTILS)) {
      for (const name of valueExports(readFileSync(file, 'utf8'))) {
        owners.set(name, [...(owners.get(name) ?? []), relative(ROOT, file)])
      }
    }
    const shared = [...owners].filter(([, files]) => files.length > 1).map(([name, files]) => `${name}: ${files.join(', ')}`)
    expect(shared).toEqual([])
  })

  it('reads the export forms it looks for', () => {
    const names = valueExports([
      'export function a() {}',
      'export async function b() {}',
      'export const c = 1',
      'export class D {}',
      'export { e as f }',
      'export type G = string',
      'export interface H {}',
    ].join('\n'))
    expect([...names].sort()).toEqual(['D', 'a', 'b', 'c', 'f'])
  })
})
