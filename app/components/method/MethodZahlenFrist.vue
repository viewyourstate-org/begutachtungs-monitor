<!--
  How the Frist of `/zahlen#frist` was counted (28.11.2026; until then in
  the page's closing chapter „So wurde gezählt"): where it starts, where it
  ends, and the one outside count it can be held against.

  A `<dl>` in the caller's `prose-flow`, each term the answer itself
  (docs/decisions/ui.md, „A method text is the credit line in full
  sentences"). Every number comes in from `shared/utils/bedingungen.ts`;
  nothing is typed here.
-->
<script setup lang="ts">
defineProps<{
  /** `fristStartDe()`: RIS's entry, and the drafts RIS lacks, to be linked. */
  start: { ris: string; parliament: { drafts: { citation: string; path: string }[]; rest: string } | null }
  /** `startComparedDe()`. */
  compared: string
  /** `endDiffersDe()`: one sentence per draft whose end differs; none, no entry. */
  endDiffers: string[]
  /** `apaComparisonDe()`, and where the APA's figure stands (`APA_FRIST_COUNT`). */
  apa: { text: string; source: string; href: string }
}>()
</script>

<template>
  <dl>
    <div>
      <dt>Die Frist beginnt mit dem Tag, den das Ministerium im RIS angibt</dt>
      <dd>
        {{ start.ris }}<template v-if="start.parliament">
          {{ ' ' }}<template v-for="(d, i) in start.parliament.drafts" :key="d.citation"><template v-if="i">{{ i === start.parliament.drafts.length - 1 ? ' und ' : ', ' }}</template><NuxtLink :to="d.path" class="link-inline">{{ d.citation }}</NuxtLink></template>
          {{ start.parliament.rest }}</template>
        {{ compared }}
      </dd>
    </div>
    <div v-if="endDiffers.length">
      <dt>Die Frist endet mit dem Tag, den das Parlament nennt</dt>
      <dd>
        <template v-for="(s, i) in endDiffers" :key="s"><template v-if="i">{{ ' ' }}</template>{{ s }}</template>
      </dd>
    </div>
    <div>
      <dt>Zum Vergleich: die Zählung der APA</dt>
      <dd>{{ apa.text }} <ExternalLink :href="apa.href" class="link-inline">{{ apa.source }}</ExternalLink></dd>
    </div>
  </dl>
</template>
