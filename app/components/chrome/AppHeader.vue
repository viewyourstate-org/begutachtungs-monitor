<script setup lang="ts">
// Used only in the template: imported explicitly (a template-only helper is not auto-imported at runtime).
import { DATEN_PAGES, DATEN_PATH } from '#shared/utils/daten'
import { isAtOrBelow, levelOfPath } from '#shared/utils/levelPaths'
import { SITE_NAME, SITE_NAME_FORMER_NOTE_DE } from '#shared/utils/siteName'
import { SITE_NAV, type SiteNavId } from '~/utils/siteNav'

const route = useRoute()

/*
 * Five items, capped there: a nav that stays scannable is the IA.
 *
 * The levels, top down (10.12.2026, maintainer's decision): „EU · Bund ·
 * Länder · Wege · Daten" for „Entwürfe · Anliegen · EU-Recht · Wege ·
 * Daten". The header said what a page lists; it now says whose lawmaking
 * it is, in the order a law travels: the EU act, the federal draft, the Land's law. With
 * Austria alone the EU is the top of one ladder, no longer a jurisdiction
 * beside the countries. Anliegen have no label of their own because they
 * exist at every level: each level's label leads to the level's own page
 * (10.12.2026), which names its Anliegen beside its lists, with the rows
 * that end next. No dropdown: collapsed on a phone, and with no room to
 * say what a page is (`docs/decisions/ui.md`). A level's label is
 * current on every page of its level (`levelOfPath`): its lists and each
 * single draft, law, Anliegen or act, so a Salzburg draft marks „Länder".
 * „Wege" is current on the routes page.
 *
 * „Daten" since 29.11.2026 (maintainer): the pages that explain the data
 * (`/zahlen`, `/genauigkeit`, `/vision`, `/rechtslage`, `/quellen`,
 * `/zugriffe`) share one label, current on its page and on each page it
 * leads to (`also`). „Über" stands in the footer, beside Impressum and
 * Datenschutz, as on most sites.
 */
type NavItem = { label: string; to: string; current: (path: string) => boolean }

/* The items' words and addresses: `SITE_NAV`, which the homepage reads too. */
const CURRENT: Record<SiteNavId, (path: string) => boolean> = {
  eu: (path) => levelOfPath(path) === 'eu',
  bund: (path) => levelOfPath(path) === 'bund',
  laender: (path) => levelOfPath(path) === 'laender',
  wege: (path) => levelOfPath(path) === 'wege',
  daten: (path) => [DATEN_PATH, ...DATEN_PAGES.map((p) => p.path)].some((to) => isAtOrBelow(path, to)),
}
const navItems: readonly NavItem[] = SITE_NAV.map((item) => ({ label: item.label, to: item.to, current: CURRENT[item.id] }))

/*
 * The site search (`/suche`, 17.11.2026), from every page: most readers
 * arrive on an item's page from a feed or a search engine and never see the
 * homepage's field. A link to the page, not a field in the header — the
 * page has the form and the room for its answers. Not a sixth nav item on a
 * phone, where a sixth label does not fit (below): there it is a magnifier
 * at the end of the wordmark's row, with its name for screen readers — the
 * row's left corner stays the wordmark's, the way home. The wordmark
 * measured 238.2 px of the 288 px row at 320 px (17.11.2026): with the
 * 44 px target the gap is `gap-1`, 1.8 px to spare; a wider system serif
 * wraps the wordmark, it never overflows. From `sm`
 * it is the nav's LAST item, the word alone like the other labels
 * (18.11.2026; until then the first item, with a magnifier before the
 * word): the top right is where readers look for a search, and the word
 * needs no symbol beside it. Only one of the two is ever displayed.
 */
const SEARCH = { label: 'Suche', to: '/suche' } as const

/* The project's motto, the same in every language of the site. Two halves,
   because the first is highlighted: it is the name a move of the site would
   give it (set aside on 09.12.2026, `docs/decisions/foundations.md`). Shown
   once the former name is gone from the header (template below). */
const MOTTO_NAME = 'view your state'
const MOTTO_REST = ' – state your view'

/* The search is current on its page. */
const searchCurrent = computed(() => isAtOrBelow(route.path, SEARCH.to))
</script>

<template>
  <header class="border-b border-hairline bg-surface">
    <!-- Marker rule: the identity color as a quiet signature across the
         viewport. Decorative (no contrast obligation). -->
    <div class="h-0.75 bg-mark" aria-hidden="true" />
    <div
      class="page-frame flex flex-wrap items-end justify-between gap-x-6 pt-2"
    >
      <!-- The nav stands on the header's bottom line (19.11.2026): no
           padding below the row, so the links end on the border and the
           current page's line lies on it, as a tab on its page. The
           wordmark keeps its 8 px below; on a phone, and between `sm` and
           the width where both fit, that is the gap to the nav's row. -->
      <!-- Target size: 44px on touch, 36px with a mouse (main.css) -->
      <!-- The start page's one way in since „Aktuell" left the nav
           (16.11.2026), so its name says where it leads; `aria-current` on
           the start page, like a nav label on its own. -->
      <!-- The wordmark's row: on a phone the whole width, with the search's
           magnifier at its end; from `sm` the wordmark alone. -->
      <div class="flex w-full items-center justify-between gap-1 pb-2 sm:w-auto">
        <!-- The motto under the wordmark (19.11.2026): it says what the name
             does not — the site is about taking part, not only watching —
             and it carries the name a move of the site would give it
             (ViewYourState; set aside on 09.12.2026), so that name would
             arrive as something readers already know. Inside the
             link, so one target covers both lines: the link's name is its
             visible text plus a hidden „zur Startseite" (an `aria-label`
             would leave the motto out of the name, WCAG 2.5.3). English on a
             German page, so `lang` tells a screen reader how to speak it
             (WCAG 3.1.2). -->
        <NuxtLink
          to="/"
          :aria-current="route.path === '/' ? 'page' : undefined"
          class="inline-grid min-h-target grid-cols-[auto_auto] items-center gap-x-2 gap-y-0.5 rounded-sm py-1 text-ink"
        >
          <!-- § on the marker tile — same mark as favicon and og:image.
               Decorative next to the wordmark, hence aria-hidden. The tile
               belongs to the name's line and the motto hangs under the name
               (19.11.2026): a tile grown to both lines (40 px filled, then
               an outline) was the heaviest thing in the header, and at
               320 px the name wrapped beside it. -->
          <span
            aria-hidden="true"
            class="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-mark font-heading text-[15px] font-semibold text-ink"
          >§</span>
          <span class="font-heading text-lg leading-tight font-semibold">{{ SITE_NAME }}</span>
          <!-- One line under the name, never two (25.12.2026, maintainer): for
               readers who come by the former name that name (`siteName.ts`),
               and the motto again once it is gone. With both, three names
               stood in the header, and the highlighted motto drew the eye
               before the new one. -->
          <span v-if="SITE_NAME_FORMER_NOTE_DE" class="col-start-2 text-xs text-ink-secondary">{{ SITE_NAME_FORMER_NOTE_DE }}</span>
          <!-- The highlighter (yellow's one meaning) under the motto's first
               half: „view your state" is the name a move would give the
               site (ViewYourState; set aside on 09.12.2026), and the header
               points to it. A stroke over
               30–90 % of the line, not a filled box: lower, at 12 px it
               read as a thick underline through the descenders. The marked
               words in ink (13.5:1 on mark). -->
          <span v-else lang="en" class="col-start-2 text-xs text-ink-secondary"><span class="bg-[linear-gradient(transparent_30%,var(--color-mark)_30%,var(--color-mark)_90%,transparent_90%)] text-ink">{{ MOTTO_NAME }}</span>{{ MOTTO_REST }}</span>
          <span class="sr-only">, zur Startseite</span>
        </NuxtLink>
        <!-- No line under the icon alone (17.11.2026): an underline marks
             a word, and under a lone symbol it reads as a stray stroke. The
             current page and the hover are the ink, as the labels' text;
             `aria-current` says it to a screen reader. -->
        <NuxtLink
          :to="SEARCH.to"
          :aria-label="SEARCH.label"
          :aria-current="searchCurrent ? 'page' : undefined"
          class="inline-flex min-h-target min-w-11 items-center justify-center transition-colors sm:hidden"
          :class="searchCurrent ? 'text-ink' : 'text-ink-secondary hover:text-ink'"
        >
          <UIcon name="i-lucide-search" class="size-5" aria-hidden="true" />
        </NuxtLink>
      </div>
      <nav aria-label="Hauptnavigation">
        <!-- Wraps rather than scrolls the page: a nav item is not worth a
             horizontal scrollbar on the whole document. But it should not
             have to (measured 10.12.2026, headless Chrome, the system font
             at 14 px: the labels on the live site, the row as built). The
             five labels take 171.9 px („EU" 18.4, „Bund" 33.5, „Länder"
             44.9, „Wege" 36.8, „Daten" 38.3), against 251.3 px for the
             five before. „EU" alone would be an 18 px wide target, so every
             link, the search word too, carries `px-2`, and the list takes
             it back at its edges with `-mx-2`: the first label's text
             starts on the page frame, the last one's ends on it. Below
             360 px the gap is `gap-x-1`: 5 × 16 + 4 × 4 = 96 px of padding
             and gaps. Built, the row stands on one line at 320 px: 267.9 px
             from the first link's box to the last one's, 251.9 px from
             text to text, in a column of 288 px (276.6 px beside a
             scrollbar). From 360 px, `sm` included, `gap-x-2`: 283.9 px
             in a column of 328 px, 24 px from text to text, as the
             `sm:gap-x-6` before. A sixth label does not fit at 320 px
             with these targets. -->
        <ul class="-mx-2 flex flex-wrap items-center gap-x-1 gap-y-1 min-[360px]:gap-x-2">
          <li v-for="item in navItems" :key="item.to">
            <!-- Hover is the site's one hover state, the 2 px underline
                 (16.11.2026): the step from secondary ink to ink alone was
                 not visible. At the active label's place, in the secondary
                 ink, so the current page — ink text, ink line — still
                 reads as the stronger of the two.
                 The line is an inset shadow at the link's bottom edge, not
                 a text underline (19.11.2026): an underline's place depends
                 on the font, the link's edge is the header's border. It
                 spans the padded box, the whole target (10.12.2026).
                 The current label is NOT heavier (16.11.2026; `font-medium`
                 until then): a heavier word is a wider word, so the labels
                 after it moved on every page change. Reserving the width for
                 all five would cost the few pixels the row has to spare at
                 320 px (see above). Colour and line carry it. -->
            <NuxtLink
              :to="item.to"
              :aria-current="item.current(route.path) ? 'page' : undefined"
              class="inline-flex min-h-target items-end rounded-t-sm px-2 pb-2.5 text-sm transition-colors"
              :class="
                item.current(route.path)
                  ? 'text-ink shadow-[inset_0_-2px_0_var(--color-ink)]'
                  : 'text-ink-secondary hover:text-ink hover:shadow-[inset_0_-2px_0_var(--color-ink-secondary)]'
              "
            >
              {{ item.label }}
            </NuxtLink>
          </li>
          <li class="hidden sm:block">
            <NuxtLink
              :to="SEARCH.to"
              :aria-current="searchCurrent ? 'page' : undefined"
              class="inline-flex min-h-target items-end rounded-t-sm px-2 pb-2.5 text-sm transition-colors"
              :class="
                searchCurrent
                  ? 'text-ink shadow-[inset_0_-2px_0_var(--color-ink)]'
                  : 'text-ink-secondary hover:text-ink hover:shadow-[inset_0_-2px_0_var(--color-ink-secondary)]'
              "
            >
              {{ SEARCH.label }}
            </NuxtLink>
          </li>
        </ul>
      </nav>
    </div>
  </header>
</template>
