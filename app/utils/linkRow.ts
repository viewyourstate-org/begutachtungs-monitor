import type { RouteLocationRaw } from 'vue-router'

/**
 * An item of `LinkRow`: a page of the site (`to`), a page elsewhere
 * (`href` with `external`, through `ExternalLink`), or a place on the same
 * page (`href` alone, a plain anchor that keeps the address's query).
 */
export type LinkRowItem =
  | { readonly label: string; readonly to: RouteLocationRaw }
  | { readonly label: string; readonly href: string; readonly external: true }
  | { readonly label: string; readonly href: string }
