<script setup lang="ts">
/**
 * How the checklist and the proposal are kept right (24.12.2026): three
 * mails, prepared so that nothing is forgotten that we need to look it up,
 * and the bare address for everything else. A mail is a hint and no proof:
 * a box changes when we have seen it at a public address ourselves.
 */
import { mailtoOf } from '~/utils/contact'
import { VISION_MELDEN_DE as DE } from '~/utils/visionMelden'

const { email, mailto } = useContact()
</script>

<template>
  <div>
    <ul role="list" class="mt-6 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
      <li v-for="m in DE.mails" :key="m.betreff" class="gap-x-6 px-5 py-4 leading-relaxed sm:grid sm:grid-cols-[14rem_minmax(0,1fr)]">
        <a :href="mailtoOf(email, m.betreff, m.text)" class="link-nav">{{ m.label }}</a>
        <p class="text-ink-secondary">{{ m.dazu }}</p>
      </li>
    </ul>
    <p class="mt-3 text-sm leading-relaxed text-ink-secondary">{{ DE.sonst }} <a :href="mailto" class="link-inline">{{ email }}</a></p>
  </div>
</template>
