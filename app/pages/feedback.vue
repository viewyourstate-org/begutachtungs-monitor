<script setup lang="ts">
/**
 * „Feedback zum Monitor" (30.11.2026): what readers write to the monitor,
 * as rewrites and never the originals, and what became of it. The form
 * (`SiteFeedbackForm`) stands here too, for a reader who comes by link
 * rather than through the button on every page.
 *
 * WHAT THE PAGE STATES AND WHERE ELSE. How an entry is handled stands here
 * in four steps; what is stored and for how long stands on `/datenschutz`
 * only, and this page links there: on this site each fact stands on one
 * page. Nobody is named; it is always „jemand aus dem Verein".
 *
 * THE DATA. Two files in the public repository
 * (`shared/utils/siteFeedbackData.ts`), read at build time like
 * `/genauigkeit`'s record; `siteFeedbackView` makes the section of them,
 * and `tests/siteFeedbackRounds.test.ts` checks every round before it
 * ships. Today the date the state line is measured against: a month whose
 * round is due and missing is named as such.
 *
 * TODAY IS WORKED OUT ONCE, on the server, and carried to the browser in
 * the payload (`useState`, 01.12.2026). Worked out again in the browser,
 * with the reader's clock, it could name another day around a month's end
 * or on a device whose clock is wrong: a hydration mismatch, and the line
 * „Die Auswertung für … steht noch aus" could flip.
 *
 * OFF unless `siteFeedback` is set: an inbox is a promise to read it, and a
 * copy run by someone else must not inherit one (`nuxt.config.ts`).
 */
import entriesData from '#shared/data/site-feedback-entries.json'
import groupsData from '#shared/data/site-feedback-groups.json'
import type { SiteFeedbackEntriesFile, SiteFeedbackGroupsFile } from '#shared/utils/siteFeedbackData'
import { siteFeedbackView } from '#shared/utils/siteFeedbackRounds'
import { isSiteFeedbackOn } from '#shared/utils/siteFeedback'
import { todayIso } from '#shared/utils/format'
import { siteFeedbackStateDe } from '~/utils/siteFeedbackPage'
import { PUBLISHER } from '~/utils/publisher'

if (!isSiteFeedbackOn(useRuntimeConfig().public.siteFeedback)) {
  throw createError({ statusCode: 404, statusMessage: 'Seite nicht gefunden', fatal: true })
}

usePageSeo({
  title: 'Feedback zum Monitor',
  description:
    'Was dem Begutachtungs-Monitor geschrieben wird, in eigenen Worten neu gefasst, und was daraus geworden ist: was umgesetzt wird, was nicht, und warum.',
})

const contact = useContact()

const ENTRIES: SiteFeedbackEntriesFile = entriesData
const GROUPS: SiteFeedbackGroupsFile = groupsData
const today = useState('site-feedback-today', () => todayIso())
const view = siteFeedbackView(ENTRIES, GROUPS, today.value)
</script>

<template>
  <div class="mx-auto w-full max-w-2xl">
    <h1 class="page-title">
      Feedback zum Monitor
    </h1>
    <p class="mt-3 leading-relaxed text-ink-secondary">
      Hier steht, was dem Monitor geschrieben wird, in eigenen Worten neu
      gefasst, und was daraus geworden ist: was umgesetzt wird, was nicht,
      und warum.
    </p>

    <ProseSection id="umgang" heading="Was mit Ihrem Feedback geschieht" first>
      <p>
        Niemand antwortet einzeln auf ein Feedback. Wenn Sie eine Antwort
        möchten, schreiben Sie an
        <a :href="contact.mailto" class="link-inline">{{ contact.email }}</a>.
      </p>
      <p>
        Jemand aus dem Verein {{ PUBLISHER.shortName }}, der den Monitor
        betreibt, liest jedes Feedback einmal. Dabei wird es in eigenen
        Worten neu gefasst, ohne Namen und ohne alles, woran man eine Person
        erkennt. Der ursprüngliche Text wird danach gelöscht.
      </p>
      <p>
        Am Ende jedes Monats ordnet ein KI-Dienst die Neufassungen zu
        Anliegen und entwirft, was aus ihnen geworden ist. Jemand aus dem
        Verein liest das, bevor es hier erscheint.
      </p>
      <p>
        Was dabei gespeichert wird und wie lange, steht in der
        <NuxtLink to="/datenschutz#feedback" class="link-inline">Datenschutzerklärung</NuxtLink>.
      </p>
    </ProseSection>

    <ProseSection id="schreiben" heading="Feedback schreiben">
      <!-- The form's root is no paragraph, so `prose-flow` spaces it not:
           the wrapper gives it the paragraph gap under the heading. -->
      <ClientOnly>
        <div class="mt-3">
          <SiteFeedbackForm plain />
        </div>
        <template #fallback>
          <p>
            Das Formular erscheint hier, sobald die Seite geladen ist; es
            braucht JavaScript. Ohne JavaScript erreichen Sie den Monitor unter
            <a :href="contact.mailto" class="link-inline">{{ contact.email }}</a>.
          </p>
        </template>
      </ClientOnly>
    </ProseSection>

    <ProseSection id="anliegen" heading="Was eingegangen ist und was daraus wurde">
      <p>{{ siteFeedbackStateDe(view.state) }}</p>
      <p v-if="view.empty">
        Bisher steht hier nichts: Noch ist kein Feedback gelesen worden.
      </p>
      <SiteFeedbackGroups v-else :view="view" />
    </ProseSection>
  </div>
</template>
