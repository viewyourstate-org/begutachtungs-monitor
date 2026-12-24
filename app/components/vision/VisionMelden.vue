<script setup lang="ts">
/**
 * How the checklist and the proposal are kept right (24.12.2026): one box,
 * read like a mail: whom it goes to, then what belongs in it, about a box
 * of the checklist or about the proposal. A mail is a hint and no proof: a
 * box changes when we have seen it at a public address ourselves.
 *
 * NO LINE IS A LINK BUT THE ADDRESS. For some hours three occasions each
 * opened a prepared mail; in a browser without a mail program the click did
 * nothing and said nothing (maintainer, the same day). So the address
 * stands written out, and the button copies it for everyone alike.
 *
 * ONE BOX AND NOTHING LOOSE. Address, button, a line „Das gehört in die
 * E-Mail:" and the box under it were four things at four places, and two of
 * the three occasions asked for nearly the same (maintainer, the same day:
 * the content is right, but too much floats about).
 */
import { VISION_MELDEN_DE as DE } from '~/utils/visionMelden'

const { email, mailto } = useContact()

const ROW = 'grid gap-x-6 px-5 py-4 leading-relaxed'
</script>

<template>
  <!-- The wrapper keeps the prose section's list style off the box. -->
  <div>
    <ul role="list" class="mt-6 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
      <!-- On a phone the button stands beside the label, so the address has the line to itself. -->
      <li :class="ROW" class="grid-cols-[1fr_auto] items-center sm:grid-cols-[14rem_auto_1fr]">
        <p class="font-medium text-ink">{{ DE.an }}</p>
        <p class="col-span-2 sm:col-span-1"><a :href="mailto" class="link-inline wrap-anywhere">{{ email }}</a></p>
        <CopyButton :text="email" :what="DE.was" quiet class="col-start-2 row-start-1 -mr-2 sm:col-start-3 sm:-ml-4 sm:mr-0 sm:justify-self-start">{{ DE.kopieren }}</CopyButton>
      </li>
      <li v-for="a in DE.anlaesse" :key="a.label" :class="ROW" class="sm:grid-cols-[14rem_minmax(0,1fr)]">
        <p class="font-medium text-ink">{{ a.label }}</p>
        <p class="text-ink-secondary">{{ a.dazu }}</p>
      </li>
    </ul>
  </div>
</template>
