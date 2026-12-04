<script setup lang="ts">
/**
 * Every waiting entry at once (03.12.2026, maintainer): drop what needs no
 * reading twice, then let the model rewrite the rest with one button. The
 * model works through them one after another; each proposal appears in
 * its card as it arrives. Keeping is one decision per entry: on its card
 * (04.12.2026, maintainer) or in „Durchgehen", where its text can also be
 * changed. There is no „accept all".
 */
import { computed } from 'vue'
import EntryCard from './EntryCard.vue'
import UiButton from './UiButton.vue'
import { api } from '../api'
import { act, state } from '../store'
import { T } from '../text'

const reading = computed(() => state.value!.reading)
const entries = computed(() => reading.value.entries)
const modelOn = computed(() => reading.value.model !== null)
const toPropose = computed(() => entries.value.filter((e) =>
  e.staged?.kind !== 'drop' && (e.proposal.state === 'none' || e.proposal.state === 'failed')))
const inQueue = computed(() => entries.value.filter((e) => e.proposal.state === 'queued' || e.proposal.state === 'working').length)
const kept = computed(() => entries.value.filter((e) => e.staged?.kind === 'keep').length)
const dropped = computed(() => entries.value.filter((e) => e.staged?.kind === 'drop').length)

const proposeAll = () => act(() => api.propose())
</script>

<template>
  <section aria-labelledby="overview-head">
    <h2 id="overview-head" class="sr-only">
      {{ T.steps.uebersicht }}
    </h2>
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <UiButton variant="primary" :disabled="!modelOn || !toPropose.length || reading.phase !== 'open'" @click="proposeAll">
        {{ T.proposeAll(toPropose.length) }}
      </UiButton>
      <p class="text-sm text-ink-secondary" aria-live="polite">
        {{ inQueue ? T.proposing(inQueue) : (modelOn && entries.length && !toPropose.length ? T.proposeNone : '') }}
      </p>
    </div>

    <div class="mt-4 space-y-1 text-sm">
      <p>{{ T.tally(kept, dropped, entries.length - kept - dropped) }}</p>
      <p class="text-ink-secondary">
        {{ T.expired(reading.expired) }}
      </p>
      <p v-for="u in reading.unreadable" :key="u.name">
        <span class="font-semibold">{{ T.unreadableLead }}</span> {{ T.unreadable(u.name, u.why) }}
      </p>
    </div>

    <div class="relative mt-6">
      <div v-if="inQueue" class="working-stripe absolute inset-x-0 -top-3" aria-hidden="true" />
      <ol v-if="entries.length" class="space-y-3" :aria-busy="inQueue > 0">
        <li v-for="entry in entries" :key="entry.name">
          <EntryCard :entry="entry" :model-on="modelOn" />
        </li>
      </ol>
      <p v-else>
        {{ T.nothingWaits }}
      </p>
    </div>
  </section>
</template>
