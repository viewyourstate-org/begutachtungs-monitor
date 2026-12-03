<script setup lang="ts">
/**
 * The reading app's window (03.12.2026): three steps over one reading.
 * The state comes whole from the server after every change (`api.ts`,
 * `follow`); this window keeps nothing of it anywhere but in memory.
 */
import { onMounted, onUnmounted, watch } from 'vue'
import FinishPane from './components/FinishPane.vue'
import OverviewPane from './components/OverviewPane.vue'
import ReadingHead from './components/ReadingHead.vue'
import ReviewPane from './components/ReviewPane.vue'
import { follow } from './api'
import { lost, notice, state, view } from './store'
import { T } from './text'

onMounted(() => {
  void follow((next) => {
    state.value = next
    lost.value = false
  }, () => {
    lost.value = true
  })
})

// Once „Abschließen" has started, the other two steps have nothing left to show.
watch(() => state.value?.reading.phase, (phase) => {
  if (phase && phase !== 'open') view.value = 'abschliessen'
})

/** Decisions not carried out are lost with the window; Chrome asks first. */
function guard(event: BeforeUnloadEvent): void {
  const reading = state.value?.reading
  if (reading?.phase === 'open' && reading.entries.some((e) => e.staged)) event.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', guard))
onUnmounted(() => window.removeEventListener('beforeunload', guard))
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
    <ReadingHead />
    <p v-if="lost" role="status" class="mt-4 font-semibold">
      {{ T.lost }}
    </p>
    <p v-if="notice" role="alert" class="mt-4 rounded-md border border-hairline bg-surface px-4 py-2">
      {{ notice }}
    </p>
    <main class="mt-6">
      <template v-if="state">
        <OverviewPane v-if="view === 'uebersicht'" />
        <ReviewPane v-else-if="view === 'durchgehen'" />
        <FinishPane v-else />
      </template>
    </main>
  </div>
</template>
