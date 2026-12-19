/**
 * A stub reader for development only (19.12.2026): the Länder list and a
 * motion's page can be looked at before a Land's reader is in. The service
 * asks it only under `import.meta.dev` (`antraegeService.ts`), so a build
 * never does.
 *
 * `NUXT_DEV_LANDTAG_ANTRAEGE` names a JSON file, per Land its motions as
 * a reader returns them and, optionally, the motion's id each RIS route
 * number names (`idOfRoute`):
 *
 *   { "w": { "items": [LandAntrag, …], "routes": { "12/2026": "w-12-2026" } } }
 *
 * Read on every call, so the file can be edited while the server runs. No
 * request leaves the process.
 */
import { readFileSync } from 'node:fs'
import type { LandCode } from '#shared/types'
import type { LandAntragRead, LandAntragReader } from './common'

interface StubLand {
  items: LandAntragRead[]
  routes?: Record<string, string>
}

export function devStubReaders(path: string | undefined): Partial<Record<LandCode, LandAntragReader>> {
  if (!path) return {}
  const read = (): Partial<Record<LandCode, StubLand>> => JSON.parse(readFileSync(path, 'utf8')) as Partial<Record<LandCode, StubLand>>
  const out: Partial<Record<LandCode, LandAntragReader>> = {}
  for (const land of Object.keys(read()) as LandCode[]) {
    out[land] = {
      land,
      read: async () => read()[land]?.items ?? [],
      idOfRoute: (route) => (route.number ? read()[land]?.routes?.[route.number] ?? null : null),
    }
  }
  return out
}
