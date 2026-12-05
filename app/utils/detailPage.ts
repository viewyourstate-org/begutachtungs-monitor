import type { ComputedRef, InjectionKey } from 'vue'
import type { PageDoor } from '~/utils/pageDoors'

/**
 * The doors of the detail page a section stands in: `DetailPage` provides
 * them, each `DetailSection` draws the short cards of its own
 * (`app/utils/pageDoors.ts`).
 */
export const DETAIL_DOORS: InjectionKey<ComputedRef<PageDoor[]>> = Symbol('detail-doors')
