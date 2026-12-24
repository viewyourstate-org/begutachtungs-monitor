<script setup lang="ts">
/**
 * How the checklist and the proposal are kept right (24.12.2026): the
 * address, and what belongs in a mail for each of three occasions. A mail is
 * a hint and no proof: a box changes when we have seen it at a public
 * address ourselves.
 *
 * THE OCCASIONS ARE NO LINKS. For some hours each opened a prepared mail;
 * in a browser without a mail program the click did nothing and said
 * nothing (maintainer, the same day). So the address stands written out,
 * the button copies it for everyone alike, and the lines name what the
 * prepared mails asked for.
 */
import { VISION_MELDEN_DE as DE } from '~/utils/visionMelden'

const { email, mailto } = useContact()
</script>

<template>
  <div>
    <p class="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <a :href="mailto" class="link-inline font-medium wrap-anywhere">{{ email }}</a>
      <CopyButton :text="email" :what="DE.was" neutral>{{ DE.kopieren }}</CopyButton>
    </p>
    <p class="mt-6 text-ink-secondary">{{ DE.hinein }}</p>
    <ul role="list" class="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
      <li v-for="a in DE.anlaesse" :key="a.label" class="gap-x-6 px-5 py-4 leading-relaxed sm:grid sm:grid-cols-[14rem_minmax(0,1fr)]">
        <p class="font-medium text-ink">{{ a.label }}</p>
        <p class="text-ink-secondary">{{ a.dazu }}</p>
      </li>
    </ul>
  </div>
</template>
