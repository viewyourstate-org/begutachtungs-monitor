<script setup lang="ts">
/**
 * Whether the committee heard Auskunftspersonen, under the row of its step
 * (08.12.2026): in „Im Parlament" the row „Bericht" of „Im Ausschuss" after
 * the report's link, on an Anliegen the committee's row that names its report or its
 * deliberation (`anliegenView`). The words are `app/utils/committeeHearing.ts`'s.
 *
 * true: the sentence, its source in brackets — „(laut Bericht)" where the
 * row links the report, else the Sammelbericht itself (`sammelbericht`) —, and the term
 * „Auskunftspersonen" that opens its definition (`TermNote`), as the
 * Wortmeldungsart does under a debate. false: nothing, never „keine
 * Anhörung" — a report that does not mention one proves no absence.
 * null: nothing here. On a Vorlage's page the gap is a row of the
 * committee's frame („Auskunftspersonen", 12.12.2026); an Anliegen states
 * it with its step's other gaps (`anliegenSectionGaps`).
 * Never a name: none travels.
 */
import type { CommitteeHearing } from '#shared/types'
import { COMMITTEE_HEARING_DE, committeeHeardDe } from '~/utils/committeeHearing'

defineProps<{
  hearing: CommitteeHearing
  /** A Petition's or Bürgerinitiative's Sammelbericht, which the committee's row does not link: the source names it. Absent where the row links the report. */
  sammelbericht?: { href: string; label: string } | null
}>()
</script>

<template>
  <div v-if="hearing.heard === true" class="mt-1">
    <p v-if="sammelbericht" class="leading-snug">
      {{ COMMITTEE_HEARING_DE.heard }}{{ COMMITTEE_HEARING_DE.bySammelbericht.before }}<ExternalLink :href="sammelbericht.href" class="link-inline">{{ sammelbericht.label }}</ExternalLink>{{ COMMITTEE_HEARING_DE.bySammelbericht.after }}
    </p>
    <p v-else class="leading-snug">{{ committeeHeardDe() }}</p>
    <div class="flex flex-wrap items-center text-sm text-ink-secondary">
      <TermNote term="auskunftspersonen" />
    </div>
  </div>
</template>
