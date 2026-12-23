<script setup lang="ts">
/**
 * /workshop — the next feedback workshop: when, how to come, and on the day
 * the link into the video room (23.12.2026). One address for every workshop
 * to come; what it says follows `shared/utils/workshop.ts`, also when none
 * is planned. The banner leads here (`WorkshopBanner`).
 *
 * REGISTERING IS A MAIL, and nobody has to: a form or a list of names would
 * be personal data to store and to run, the reason e-mail alerts are not
 * built either. What happens to such a mail: `/datenschutz#mail`.
 *
 * Not in the sitemap: for most of the year it says that none is planned.
 */
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { WORKSHOP_ICS_PATH, upcomingWorkshop, workshopDayDe, workshopRoom, workshopSpanDe } from '#shared/utils/workshop'
import type { Fact } from '~/components/ui/FactList.vue'

usePageSeo({
  title: PAGE_NAME_DE['/workshop'],
  description: 'Der nächste Online-Workshop zum Begutachtungs-Monitor: Termin, Anmeldung und der Link zum Videoraum.',
})

const contact = useContact()
/* Decided on the server and carried in the payload, as the banner's stage. */
const now = useState('workshop-now', () => Date.now())
const workshop = upcomingWorkshop(new Date(now.value))
const room = workshopRoom(new Date(now.value))
const day = workshop ? workshopDayDe(workshop) : ''
const facts: Fact[] = workshop
  ? [
      { key: 'wann', title: 'Wann', text: `${day} ${workshop.start.slice(0, 4)}, ${workshopSpanDe(workshop)}` },
      { key: 'wo', title: 'Wo', text: 'Online, im Browser und ohne Konto' },
      { key: 'kosten', title: 'Kosten', text: 'Kostenlos' },
    ]
  : []
</script>

<template>
  <div class="mx-auto w-full max-w-2xl">
    <h1 class="page-title">
      {{ PAGE_NAME_DE['/workshop'] }}
    </h1>
    <template v-if="workshop">
      <p class="mt-3 leading-relaxed text-ink-secondary">
        Was hilft am Begutachtungs-Monitor, was fehlt, was ist schwer zu
        verstehen? Nach einer kurzen Vorführung an einem Gesetz gehört die
        Zeit den Fragen und Wünschen der Teilnehmenden. Vorwissen braucht es
        keines.
      </p>
      <FactList :facts="facts" class="mt-6" />
      <!-- On the day the banner says „Teilnehmen": the room comes first, and
           a mail that helps with the planning is no longer asked for. -->
      <ProseSection v-if="room" id="videoraum" heading="Zum Videoraum" first>
        <p>
          <ExternalLink :href="room" class="link-inline">Videoraum öffnen</ExternalLink>.
          Der Raum läuft bei einem anderen Anbieter; dort gelten dessen
          Bestimmungen.
        </p>
      </ProseSection>
      <template v-else>
        <ProseSection id="anmelden" heading="Anmelden" first>
          <p>
            Eine kurze E-Mail an
            <a :href="contact.mailtoWith(`Anmeldung: Workshop am ${day}`)" class="link-inline">{{ contact.email }}</a>
            genügt. Sie hilft beim Planen; wer sich nicht anmeldet, kann
            trotzdem kommen. Was mit der E-Mail geschieht, steht unter
            <NuxtLink to="/datenschutz#mail" class="link-inline">Datenschutz</NuxtLink>.
          </p>
          <p>
            <a :href="WORKSHOP_ICS_PATH" class="link-inline">Termin in den Kalender übernehmen</a>
          </p>
        </ProseSection>
        <ProseSection id="videoraum" heading="Zum Videoraum">
          <p>
            Der Link zum Videoraum steht am Tag des Workshops auf dieser Seite.
          </p>
        </ProseSection>
      </template>
    </template>
    <template v-else>
      <p class="mt-3 leading-relaxed text-ink-secondary">
        Derzeit ist kein Workshop geplant. Der nächste Termin steht auf dieser
        Seite, sobald er feststeht. Wünsche und Fehler nimmt der Monitor
        jederzeit per E-Mail an
        <a :href="contact.mailto" class="link-inline">{{ contact.email }}</a>
        entgegen.
      </p>
    </template>
  </div>
</template>
