import type { ComputedRef, InjectionKey } from 'vue'
import type { PageDoor } from '~/utils/pageDoors'

/**
 * The doors of the detail page a section stands in: `DetailPage` provides
 * them, each `DetailSection` draws the short cards of its own
 * (`app/utils/pageDoors.ts`).
 */
export const DETAIL_DOORS: InjectionKey<ComputedRef<PageDoor[]>> = Symbol('detail-doors')

/**
 * The chapter a block stands in, for `SectionDoors`: its id, and whether it
 * places its short cards at a marked spot (`DetailSection` `doorsInline`)
 * instead of its end.
 */
export const DETAIL_SECTION: InjectionKey<{ id: string; inline: boolean }> = Symbol('detail-section')

/**
 * The ids of the station chapters (`DetailSection`), named once: a chapter's
 * id, the state card's anchor into it and a door's `section` read the same
 * entry, so a misspelt id cannot cost a door its short card without a word
 * (05.12.2026). A chapter that does not render is a different case: in
 * development `DetailPage` warns in the console. Ids in circulation; never
 * renamed without keeping the old anchor working (CLAUDE.md).
 */
export const SECTION_ID = {
  entwurf: 'entwurf',
  begutachtung: 'begutachtung',
  rv: 'regierungsvorlage',
  parlament: 'parlament',
  bgbl: 'bundesgesetzblatt',
  landtag: 'landtag',
  lgbl: 'landesgesetzblatt',
} as const
