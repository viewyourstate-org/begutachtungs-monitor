<script setup lang="ts">
/**
 * The topics Parliament assigned a draft, in its header under the ministry
 * (03.12.2026): „Thema: Bildung" / „Themen: Bildung, Soziales". Each topic
 * leads into the period's list under it — the way from one draft to „more
 * like this", as the ministry's name leads into its own list
 * (`MinistryLinks`).
 *
 * The topic is Parliament's tag, not the monitor's reading; „laut
 * Parlament" left the lead on 03.12.2026 (maintainer's decision), which now
 * speaks as the list's tick boxes do. Links inside a sentence take commas,
 * never a middle dot (`docs/decisions/ui.md`) — commas only, the comma
 * outside the links, and `link-inline`, the byline's link, with no
 * `tap-target` for the reason `MinistryLinks` gives.
 *
 * COMMAS ONLY (03.12.2026), also where a label has commas of its own
 * („Inneres und Recht, Klima, Umwelt und Energie"): Parliament's labels
 * already list their parts with commas, so a comma list of labels loses
 * nothing a reader needs, and where a label must stay whole it does — here
 * as one link, in the filter as one tick box. Rejected: a semicolon between
 * the labels wherever one carries a comma — correct typography, but heavier
 * than the ambiguity it removed.
 *
 * Renders nothing for a draft without topics: untagged and unknown both
 * leave the header as it was, since neither is something to say here.
 */
import { topicLeadDe, topicLinkFor } from '~/utils/topics'

const props = defineProps<{
  topics: readonly string[]
  gp: string
}>()

const links = computed(() => props.topics.map((label) => topicLinkFor(label, props.gp)))
</script>

<template>
  <p v-if="links.length">
    {{ topicLeadDe(links.length) }}<template v-for="(t, i) in links" :key="t.label">
      <NuxtLink
        :to="t.to"
        :aria-label="t.title"
        :title="t.title"
        class="link-inline"
      >{{ t.label }}</NuxtLink><template v-if="i < links.length - 1">, </template>
    </template>
  </p>
</template>
