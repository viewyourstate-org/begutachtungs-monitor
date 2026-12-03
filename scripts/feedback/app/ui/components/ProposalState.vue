<script setup lang="ts">
/** Where the model is with an entry, in words, while there is no proposal to show. */
import { computed } from 'vue'
import { T } from '../text'
import type { Proposal } from '../../../types'

const props = defineProps<{ proposal: Proposal; modelOn: boolean }>()
const line = computed(() => {
  const p = props.proposal
  if (p.state === 'queued') return T.proposalQueued
  if (p.state === 'working') return T.proposalWorking
  if (p.state === 'failed') return T.proposalFailed(p.why)
  if (p.state === 'none') return props.modelOn ? T.proposalNone : T.proposalOff
  return ''
})
</script>

<template>
  <div v-if="line">
    <div v-if="proposal.state === 'working'" class="working-stripe mb-2" aria-hidden="true" />
    <p class="text-sm text-ink-secondary">
      {{ line }}
    </p>
  </div>
</template>
