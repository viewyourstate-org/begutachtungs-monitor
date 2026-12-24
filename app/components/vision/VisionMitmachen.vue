<script setup lang="ts">
/**
 * What one can do now, the end of the third part (24.12.2026): open one's
 * own list and begin, or write to us.
 *
 * AT THE END, FOR A REASON TO ACT (maintainer, 24.12.2026: the page needs a
 * call to act at its very end). How to report a tick stood in the middle
 * until then, between the proposal and the worries, where nobody had one to
 * report. The time line before it leads here: the next point on it is
 * anyone's to set.
 *
 * BLUE, as the door on a draft's page is (maintainer, 24.12.2026). No solid
 * button in it: those are the doors into lawmaking, and a mail to us is
 * none, so the copy button stays quiet.
 *
 * THE LISTS ARE LINKS, one per publisher: whoever has read down here has
 * the select far above. They load with the page, so they work without
 * JavaScript too, and a program that reads the page finds all ten.
 *
 * NO LINE OF THE MAIL'S IS A LINK BUT THE ADDRESS. For some hours three
 * occasions each opened a prepared mail; in a browser without a mail program
 * the click did nothing and said nothing. So the address stands written out,
 * and the button copies it for everyone alike. A mail is a hint and no proof:
 * a box changes when we have seen it at a public address ourselves.
 */
import { ACT_CARD_CLASS } from '~/utils/deadlines'
import { VISION_STELLEN } from '~/utils/visionBestand'
import { visionListHref } from '~/utils/visionHaekchen'
import { VISION_MITMACHEN_DE as DE } from '~/utils/visionMelden'

const { email, mailto } = useContact()

const ROW = 'grid gap-x-6 gap-y-1 px-5 py-4 leading-relaxed sm:grid-cols-[14rem_minmax(0,1fr)]'
</script>

<template>
  <!-- The wrapper keeps the prose section's list style off the box. -->
  <div>
    <div class="mt-6 divide-y divide-accent-200 rounded-xl border" :class="ACT_CARD_CLASS">
      <section :class="ROW">
        <h3 class="card-heading">{{ DE.liste.label }}</h3>
        <div>
          <p class="text-ink-secondary">{{ DE.liste.text }}</p>
          <ul role="list" class="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            <li v-for="s in VISION_STELLEN" :key="s.key"><NuxtLink :to="visionListHref(s.key)" class="link-inline">{{ s.name }}</NuxtLink></li>
          </ul>
        </div>
      </section>
      <section :class="ROW">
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
        </div>
      </section>
    </div>
  </div>
</template>
