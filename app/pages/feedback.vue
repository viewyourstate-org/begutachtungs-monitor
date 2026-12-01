<script setup lang="ts">
/**
 * „Feedback zum Monitor" (30.11.2026): what readers write to the monitor,
 * as rewrites and never the originals, and what became of it. The form
 * (`SiteFeedbackPanel`) stands here too, for a reader who comes by link
 * rather than through the button on every page.
 *
 * WHAT THE PAGE STATES AND WHERE ELSE. That nobody answers, and what
 * happens to an entry, stands under the form (`SiteFeedbackNote`, the
 * dialog's too). It renders with the form: without script there is no
 * form, and the fallback names the address. Until 01.12.2026 it stood in a
 * section above the form, then in a fold under it; the maintainer asked
 * that the page get to the field first and say only what is necessary.
 * What is stored and for how long stands on `/datenschutz` only, and this
 * page links there: on this site each fact stands on one page. Nobody is
 * named.
 *
 * THE DATA. Two files in the public repository
 * (`shared/utils/siteFeedbackData.ts`), read at build time like
 * `/genauigkeit`'s record; `siteFeedbackView` makes the section of them,
 * and `tests/siteFeedbackRounds.test.ts` checks every round before it
 * ships. Today decides which „Umgesetzt" records are older than a year
 * and fold away, and, before the first round, whether the line above the
 * list can still announce it (01.12.2026).
 *
 * TODAY IS WORKED OUT ONCE, on the server, and carried to the browser in
 * the payload (`useState`, 01.12.2026). Worked out again in the browser,
 * with the reader's clock, it could name another day around a month's end
 * or on a device whose clock is wrong: a hydration mismatch, and a record
 * could fold on one side and not on the other.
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

if (!isSiteFeedbackOn(useRuntimeConfig().public.siteFeedback)) {
  throw createError({ statusCode: 404, statusMessage: 'Seite nicht gefunden', fatal: true })
}

usePageSeo({
  title: 'Feedback zum Monitor',
  description:
    'Was dem Begutachtungs-Monitor geschrieben wird, in eigenen Worten neu gefasst, und was daraus geworden ist: was umgesetzt wird, was nicht, und warum.',
})

const contact = useContact()

/* A JSON import reads `status` and the like as plain strings, so the first
   real round would fail the typecheck. The content is held to the types by
   `siteFeedbackProblems`, which `tests/siteFeedbackRounds.test.ts` runs over
   these very files (01.12.2026). */
const ENTRIES = entriesData as SiteFeedbackEntriesFile
const GROUPS = groupsData as SiteFeedbackGroupsFile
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

    <ProseSection id="schreiben" heading="Feedback schreiben" first>
      <!-- The dialog's sheet without its head: the heading above names it.
           No paragraph, so `prose-flow` spaces it not (`mt-4`). -->
      <ClientOnly>
        <div class="mt-4 overflow-clip rounded-xl border border-hairline bg-surface">
          <SiteFeedbackPanel />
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
      <!-- Empty, the line above says it all; a second sentence that nothing
           was read yet went on 01.12.2026. -->
      <SiteFeedbackGroups v-if="!view.empty" :view="view" />
    </ProseSection>
  </div>
</template>
