<script setup lang="ts">
/**
 * „Was kann ich tun?", the end of every part (24.12.2026): an answer for each
 * who may ask it. Who works in a government or a parliament opens their own
 * list, who sits in one asks or moves, everyone else gets the sentences to
 * send, and an AI assistant can help all three (`VisionAssistent`). On the
 * third part one can also talk about the structure with us, and write to us
 * (`kontakt`).
 *
 * AT THE END, WITH A LINK AT THE TOP (maintainer, 24.12.2026): a call to act
 * before the page has said what it is about asks for nothing one could judge,
 * and one that stands on the last page alone is found by nobody else. So the
 * section is on all three parts, and the frame leads to it from under the
 * lead (`VisionRahmen`).
 *
 * AN ANSWER PER READER, not one for all: a private person got the text for
 * an assistant three times and no word of their own.
 *
 * BLUE, as the door on a draft's page is (maintainer, 24.12.2026).
 *
 * THE LISTS ARE LINKS, one per publisher. They load with the page, so they
 * work without JavaScript too, and a program that reads the page finds all
 * ten.
 *
 * THE MAIL'S TEXT WORKS AS THE PROMPT DOES (`VisionKopiertext`): copied with
 * one button, read with the other. No mail opens by itself: in a browser
 * without a mail program such a click does nothing and says nothing. Whom to send them to is not said: the addresses of the
 * nineteen bodies are not checked.
 *
 * OUR OFFER TO TALK IS A ROW OF ITS OWN (maintainer, 25.12.2026), after the
 * rows that say who one is and first among the ways to go on: the structure
 * takes an agreement of ten, and that is where one begins. It stands on the
 * third part alone, as „Uns schreiben" does (maintainer, the same day): both
 * are about the proposal and the boxes, which one meets only there.
 *
 * Our own address stands written out, and a button copies it. A mail is a
 * hint and no proof: a box changes when we have seen it at a public address
 * ourselves.
 */
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { VISION_CHANGES_PATH, VISION_SOURCE_PARAM } from '#shared/utils/visionAddress'
import { ACT_CARD_CLASS } from '~/utils/deadlines'
import { VISION_STELLEN } from '~/utils/visionBestand'
import { visionGewaehlt, visionListHref } from '~/utils/visionHaekchen'
import { VISION_GESPRAECH_ID, VISION_MITMACHEN_DE as DE, visionAnfrageText } from '~/utils/visionMelden'
import { VISION_EINWAENDE_DE } from '~/utils/visionZiel'

/** `kontakt`: the two rows that lead to us. */
defineProps<{ kontakt?: boolean }>()
const { email, mailto } = useContact()
const { siteUrl } = useRuntimeConfig().public
const route = useRoute()
/** A section of the third part; there with the query, or the chosen list would close. */
const aufTeil3 = (hash: string) => ({ path: VISION_CHANGES_PATH, query: route.path === VISION_CHANGES_PATH ? route.query : {}, hash })
/** With the list one has open, where there is one. */
const anfrage = computed(() => {
  const stelle = visionGewaehlt(route.query[VISION_SOURCE_PARAM])
  return visionAnfrageText(`${siteUrl}${stelle ? visionListHref(stelle.key) : VISION_CHANGES_PATH}`)
})

const ROW = 'grid gap-x-6 gap-y-1 px-5 py-4 leading-relaxed sm:grid-cols-[14rem_minmax(0,1fr)]'
</script>

<template>
  <!-- The wrapper keeps the prose section's list style off the box. -->
  <div>
    <div class="mt-6 divide-y divide-accent-200 rounded-xl border" :class="ACT_CARD_CLASS">
      <section :class="ROW">
        <h3 class="card-heading">{{ DE.arbeit.label }}</h3>
        <div>
          <p class="text-ink-secondary">{{ DE.arbeit.text }}</p>
          <ul role="list" class="mt-1 flex flex-wrap gap-x-5">
            <li v-for="s in VISION_STELLEN" :key="s.key"><NuxtLink :to="visionListHref(s.key)" class="link-inline inline-flex min-h-target items-center">{{ s.name }}</NuxtLink></li>
          </ul>
          <p class="mt-1 text-ink-secondary">{{ DE.arbeit.einigung }}</p>
          <p class="mt-1 text-ink-secondary">{{ DE.arbeit.einwaende.before }}<NuxtLink :to="aufTeil3('#einwaende')" class="link-inline">{{ VISION_EINWAENDE_DE.heading }}</NuxtLink>{{ DE.arbeit.einwaende.after }}</p>
        </div>
      </section>
      <section :class="ROW">
        <h3 class="card-heading">{{ DE.politik.label }}</h3>
        <p class="text-ink-secondary">{{ DE.politik.text }}</p>
      </section>
      <section :class="ROW">
        <h3 class="card-heading">{{ DE.privat.label }}</h3>
        <div>
          <p class="text-ink-secondary">{{ DE.privat.text }}</p>
          <VisionKopiertext :text="anfrage.join('\n\n')" :was="DE.privat.was" :kopieren="DE.privat.kopieren" :ansehen="DE.privat.ansehen">
            <p v-for="satz in anfrage" :key="satz">{{ satz }}</p>
          </VisionKopiertext>
        </div>
      </section>
      <section v-if="kontakt" :id="VISION_GESPRAECH_ID" :class="ROW" class="scroll-mt-4">
        <h3 class="card-heading">{{ DE.gespraech.label }}</h3>
        <div class="space-y-1 text-ink-secondary">
          <p>{{ DE.gespraech.text.before }}<NuxtLink :to="aufTeil3('#vorschlag')" class="link-inline">{{ DE.gespraech.text.link }}</NuxtLink>{{ DE.gespraech.text.after }}</p>
          <p>{{ DE.gespraech.wie.before }}<a :href="mailto" class="link-inline wrap-anywhere">{{ email }}</a>{{ DE.gespraech.wie.after }}</p>
        </div>
      </section>
      <section :class="ROW">
        <h3 class="card-heading">{{ DE.assistent.label }}</h3>
        <VisionAssistent />
      </section>
      <section v-if="kontakt" :class="ROW">
        <h3 class="card-heading">{{ DE.schreiben.label }}</h3>
        <div>
          <p class="text-ink-secondary">{{ DE.schreiben.text }}</p>
          <p class="mt-2 flex flex-wrap items-center gap-x-5">
            <a :href="mailto" class="link-inline wrap-anywhere">{{ email }}</a>
            <CopyButton :text="email" :what="DE.schreiben.was" quiet class="-ml-2">{{ DE.schreiben.kopieren }}</CopyButton>
          </p>
          <ul role="list" class="mt-2 space-y-1 text-ink-secondary">
            <li v-for="a in DE.schreiben.anlaesse" :key="a.label"><span class="font-medium text-ink">{{ a.label }}:</span> {{ a.text }}</li>
          </ul>
          <p class="mt-2 text-ink-secondary">{{ DE.schreiben.wer.before }}<NuxtLink to="/ueber" class="link-inline">{{ PAGE_NAME_DE['/ueber'] }}</NuxtLink>{{ DE.schreiben.wer.after }}</p>
        </div>
      </section>
    </div>
  </div>
</template>
