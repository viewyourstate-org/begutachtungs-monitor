/**
 * The header's five items (10.12.2026): the levels top down, then „Wege"
 * and „Daten" — their words and addresses in one place, read by the header
 * (`AppHeader`) and by the homepage, a tile per level and a link each
 * for the other two (`app/utils/home.ts`). Where an item is current stays the header's.
 *
 * Pure module: `tests/home.test.ts`.
 */
import { DATEN_PATH } from '#shared/utils/daten'
import { SITE_LEVEL_LABEL_DE, SITE_LEVEL_PATH, SITE_LEVELS, WEGE_PATH, type SiteLevel } from '#shared/utils/levelPaths'

export type SiteNavId = SiteLevel | 'wege' | 'daten'

export interface SiteNavItem {
  id: SiteNavId
  label: string
  to: string
}

export const SITE_NAV: readonly SiteNavItem[] = [
  ...SITE_LEVELS.map((level): SiteNavItem => ({ id: level, label: SITE_LEVEL_LABEL_DE[level], to: SITE_LEVEL_PATH[level] })),
  { id: 'wege', label: 'Wege', to: WEGE_PATH },
  { id: 'daten', label: 'Daten', to: DATEN_PATH },
]
