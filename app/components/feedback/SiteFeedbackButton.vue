<script setup lang="ts">
/**
 * „Feedback zum Monitor", the button at the bottom right of every page
 * (30.11.2026). It opens the dialog (`SiteFeedbackDialog`).
 *
 * NEUTRAL, NEVER BLUE. On this site a blue button is a door into
 * lawmaking; this one is a note to the monitor. Since 01.12.2026 it is the
 * site's neutral outline button (`UButton`, as „Suchen" and „Senden"):
 * until then a white pill, the only pill-shaped button on the site, and
 * the maintainer asked for one button shape. It keeps the popover's
 * `shadow-sm`, the only shadow the site gives a thing that floats over the
 * page, and in forced colours a border, because the button's ring is a
 * box shadow and vanishes there.
 *
 * A SPEECH BUBBLE BEFORE THE WORDS (01.12.2026, maintainer; until then no
 * icon): the button floats outside any context and says only „Feedback" on
 * a phone. Muted and decorative, as the calendar button's. „Senden" has
 * none: it stands under its field, as „Suchen" beside its own.
 *
 * OPAQUE UNDER THE POINTER TOO (01.12.2026). The outline button's hover
 * ground is the site's translucent ink (`--color-hover`), made for buttons
 * that stand on the page. This one lies over text: its white gave way on
 * hover and the line behind it showed through the label. So its hover and
 * pressed grounds are the same tint laid over the surface
 * (`--color-hover-on-surface`).
 *
 * IT APPEARS ONCE THE READER HAS SCROLLED (01.12.2026, `main.css`, CSS
 * only): on arrival nobody has feedback yet, and the first screen is where
 * a fixed button covers the most. It fades in and rises, unless the reader
 * asked for reduced motion; a hard step until the maintainer found it
 * abrupt (01.12.2026). On a page that does not scroll, without
 * scroll-driven animations and on a short screen it is always there; the
 * footer's link to `/feedback` is the way that always is.
 *
 * A LINK FIRST. Without script it leads to `/feedback`, where the form
 * stands on the page; once the page has hydrated a click opens the dialog
 * instead. `UButton` with `to` renders an `<a href>` through NuxtLink, so
 * the address is the router's (a site moved under a path keeps it right);
 * our handler runs before the router's `navigate`, which does nothing once
 * the click's default is prevented (vue-router's `guardEvent`).
 * Not on `/feedback` itself, where the form already stands.
 *
 * IT NEVER COVERS WHAT IT FLOATS OVER (WCAG 2.2, 2.4.11). The wrapper stays
 * in the page's flow, as tall as the button and its distance from the
 * edge: the footer's last line can always be scrolled clear of it, at any
 * width. `scroll-padding-bottom` on the document (`main.css`) stops a
 * focused element or an anchor jump above it. On a short screen (a phone
 * held sideways, a laptop at 400 % zoom) a fixed button would cover a fifth
 * of it, so there it stands at the end of the page, below the footer.
 * The wrapper carries the footer's white (12.12.2026, maintainer): it is
 * the page's last strip, and the beige under the footer read as a gap.
 *
 * Its visible words shorten on a phone; its name stays „Feedback zum
 * Monitor", which contains them (WCAG 2.5.3).
 */
import { SITE_FEEDBACK_DE, SITE_FEEDBACK_PATH } from '~/utils/siteFeedback'

const feedback = useSiteFeedback()
const route = useRoute()
const COPY = SITE_FEEDBACK_DE

const shown = computed(() => Boolean(feedback?.enabled) && route.path.replace(/\/$/, '') !== SITE_FEEDBACK_PATH)

/** A tail of the name that shows only from `sm`; screen readers always hear it. */
const tail = COPY.name.slice(COPY.short.length)

/** Hydrated, the dialog instead of the page; the prevented default stops the router too. */
function openDialog(event: MouseEvent) {
  event.preventDefault()
  feedback?.open()
}
</script>

<template>
  <div v-if="shown" class="site-feedback-dock bg-surface h-[calc(4.5rem+env(safe-area-inset-bottom))] print:hidden short:page-frame short:flex short:h-auto short:justify-end short:pb-6">
    <UButton
      color="neutral"
      variant="outline"
      icon="i-lucide-message-square"
      :ui="{ leadingIcon: 'size-4 text-ink-muted' }"
      :to="SITE_FEEDBACK_PATH"
      class="site-feedback-float fixed right-[calc(1rem+env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 min-h-target bg-surface shadow-sm hover:bg-hover-on-surface active:bg-hover-on-surface forced-colors:border forced-colors:border-[ButtonText] short:static"
      @click="openDialog"
    >
      <!-- One flex item, so the space that opens the tail is kept. -->
      <span>{{ COPY.short }}<span class="sr-only sm:not-sr-only">{{ tail }}</span></span>
    </UButton>
  </div>
</template>
