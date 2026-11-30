<script setup lang="ts">
/**
 * „Feedback zum Monitor", the button at the bottom right of every page
 * (30.11.2026). It opens the dialog (`SiteFeedbackDialog`).
 *
 * NEUTRAL, NEVER BLUE. On this site a blue button is a door into
 * lawmaking; this one is a note to the monitor. A white pill with the
 * hairline edge and the popover's `shadow-sm`, the only shadow the site
 * gives a thing that floats over the page. No icon: the words say it.
 *
 * A LINK FIRST. Without script it leads to `/feedback`, where the form
 * stands on the page; once the page has hydrated a click opens the dialog
 * instead. `custom` on NuxtLink, so the address is the router's (a site
 * moved under a path keeps it right) and the only click handler is ours.
 * Not on `/feedback` itself, where the form already stands.
 *
 * IT NEVER COVERS WHAT IT FLOATS OVER (WCAG 2.2, 2.4.11). The wrapper stays
 * in the page's flow, as tall as the button and its distance from the
 * edge: the footer's last line can always be scrolled clear of it, at any
 * width. `scroll-padding-bottom` on the document (`main.css`) stops a
 * focused element or an anchor jump above it. On a short screen (a phone
 * held sideways, a laptop at 400 % zoom) a fixed button would cover a fifth
 * of it, so there it stands at the end of the page, below the footer.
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
</script>

<template>
  <div v-if="shown" class="site-feedback-dock h-[calc(4.5rem+env(safe-area-inset-bottom))] print:hidden short:page-frame short:flex short:h-auto short:justify-end short:pb-6">
    <NuxtLink v-slot="{ href }" :to="SITE_FEEDBACK_PATH" custom>
      <a
        :href="href"
        class="fixed right-[calc(1rem+env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 inline-flex min-h-target items-center rounded-full border border-hairline bg-surface px-4 text-sm font-medium text-ink shadow-sm hover:border-hover-edge forced-colors:border-[ButtonText] short:static"
        @click.prevent="feedback?.open()"
      >
        <!-- One flex item, so the space that opens the tail is kept. -->
        <span>{{ COPY.short }}<span class="sr-only sm:not-sr-only">{{ tail }}</span></span>
      </a>
    </NuxtLink>
  </div>
</template>
