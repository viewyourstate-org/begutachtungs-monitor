<script setup lang="ts">
/**
 * /workshop — the next feedback workshop: when, and the way into the video
 * room (23.12.2026). One address for every workshop to come; what it says
 * follows `shared/utils/workshop.ts`, also when none is planned. The banner
 * leads here (`WorkshopBanner`).
 *
 * The date and its two buttons are the door card of the detail pages
 * (`DoorCard`): the one thing to do here, in the box that means it.
 *
 * Not in the sitemap: for most of the year it says that none is planned.
 */
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { isSiteFeedbackOn } from '#shared/utils/siteFeedback'
import { WORKSHOP_ICS_PATH, upcomingWorkshop, workshopDayDe, workshopSpanDe, workshopTimeDe } from '#shared/utils/workshop'
import type { PageDoor } from '~/utils/pageDoors'

const contact = useContact()
const siteFeedback = isSiteFeedbackOn(useRuntimeConfig().public.siteFeedback)
const now = useWorkshopNow()
const workshop = computed(() => upcomingWorkshop(now.value))

usePageSeo({
  title: PAGE_NAME_DE['/workshop'],
  description: () => workshop.value
    ? 'Der nächste Online-Workshop zum Begutachtungs-Monitor: Termin und Link zum Videoraum.'
    : 'Online-Workshops zum Begutachtungs-Monitor. Derzeit ist keiner geplant.',
})

const door = computed<PageDoor | null>(() => {
  const next = workshop.value
  return next && {
    id: 'workshop',
    section: null,
    frist: false,
    heading: `${workshopDayDe(next)} ${next.start.slice(0, 4)}, ${workshopSpanDe(next)}`,
    note: `Online und kostenlos, ohne Anmeldung und ohne Konto: einfach um ${workshopTimeDe(next)} in den Videoraum kommen.`,
    actions: [{ kind: 'link', href: next.room.url, label: 'Zum Videoraum' }],
    icsHref: WORKSHOP_ICS_PATH,
    icsLabel: 'Termin in den Kalender (.ics)',
  }
})
</script>

<template>
  <div class="mx-auto w-full max-w-2xl">
    <h1 class="page-title">
      {{ PAGE_NAME_DE['/workshop'] }}
    </h1>
    <template v-if="workshop && door">
      <p class="mt-3 leading-relaxed text-ink-secondary">
        Was hilft am Begutachtungs-Monitor, was fehlt, was ist schwer zu
        verstehen? Nach einer kurzen Vorführung an einem Gesetz gehört die
        Zeit den Fragen und Wünschen der Teilnehmenden. Vorwissen braucht es
        keines.
      </p>
      <DoorCard :door="door" />
      <p class="mt-3 text-sm text-ink-secondary">
        Der Videoraum läuft bei {{ workshop.room.provider }}. Dort gilt eine eigene
        <ExternalLink :href="workshop.room.privacyUrl" class="link-inline">Datenschutzerklärung</ExternalLink>.
      </p>
    </template>
    <template v-else>
      <p class="mt-3 leading-relaxed text-ink-secondary">
        Derzeit ist kein Workshop geplant. Der nächste Termin steht auf dieser
        Seite, sobald er feststeht. Wünsche und Fehler nimmt der Monitor
        jederzeit entgegen,
        <template v-if="siteFeedback">
          über <SiteFeedbackLink /> (ohne Absender, ohne Antwort) oder
        </template>
        per E-Mail an
        <a :href="contact.mailto" class="link-inline">{{ contact.email }}</a>.
      </p>
    </template>
  </div>
</template>
