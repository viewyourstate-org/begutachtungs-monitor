<script setup lang="ts">
/**
 * The one step that cannot be undone, on a screen that lists what it does
 * (03.12.2026, maintainer): the kept rewrites as they will be published,
 * then one button that writes the file and deletes the originals, entry
 * by entry. After it, what happened, and the local commit.
 */
import { computed, ref } from 'vue'
import EntryFacts from './EntryFacts.vue'
import UiButton from './UiButton.vue'
import { api } from '../api'
import { act, state } from '../store'
import { T } from '../text'

const app = computed(() => state.value!)
const reading = computed(() => app.value.reading)
const kept = computed(() => reading.value.entries.filter((e) => e.staged?.kind === 'keep'))
const dropped = computed(() => reading.value.entries.filter((e) => e.staged?.kind === 'drop').length)
const left = computed(() => reading.value.entries.length - kept.value.length - dropped.value)
const somethingToDo = computed(() => kept.value.length + dropped.value > 0 || reading.value.expired > 0)
const result = computed(() => reading.value.result)
const closing = ref(false)

const apply = () => act(() => api.apply())
const commit = () => act(() => api.commit())
async function close(): Promise<void> {
  closing.value = true
  if (!(await act(() => api.close()))) closing.value = false
}
</script>

<template>
  <section aria-labelledby="finish-head" class="space-y-6">
    <template v-if="reading.phase === 'open'">
      <div>
        <h2 id="finish-head" class="text-2xl">
          {{ T.finishHead }}
        </h2>
        <p class="mt-1 text-sm">
          {{ T.finishTally(kept.length, dropped, left) }}
        </p>
      </div>
      <p>{{ T.finishWhat }}</p>

      <div v-if="kept.length" class="rounded-md border border-hairline bg-surface">
        <h3 class="border-b border-hairline px-4 py-2 font-semibold">
          {{ T.publishedHead }}
        </h3>
        <ol class="divide-y divide-hairline">
          <li v-for="e in kept" :key="e.name" class="px-4 py-3">
            <p class="text-sm font-semibold">
              {{ T.entryNo(e.n) }}
            </p>
            <EntryFacts :entry="e" />
            <p class="mt-1 break-words">
              {{ e.staged?.kind === 'keep' ? e.staged.text : '' }}
            </p>
          </li>
        </ol>
        <p class="border-t border-hairline px-4 py-2 text-sm text-ink-secondary">
          {{ T.publishedNote }}
        </p>
      </div>

      <p v-if="reading.expired" class="text-sm">
        {{ T.expired(reading.expired) }}
      </p>

      <div class="flex flex-wrap items-center gap-3">
        <UiButton v-if="somethingToDo" variant="primary" @click="apply">
          {{ T.finishButton }}
        </UiButton>
        <template v-else>
          <p>{{ T.finishNothing }}</p>
          <UiButton :disabled="closing" @click="close">
            {{ closing ? T.closing : T.close }}
          </UiButton>
        </template>
      </div>
    </template>

    <div v-else-if="reading.phase === 'applying'" aria-busy="true">
      <h2 id="finish-head" class="text-2xl">
        {{ T.finishHead }}
      </h2>
      <div class="working-stripe mt-3" aria-hidden="true" />
      <p class="mt-2" role="status">
        {{ T.applying }}
      </p>
    </div>

    <template v-else-if="result">
      <div>
        <h2 id="finish-head" class="text-2xl">
          {{ T.appliedHead }}
        </h2>
        <p class="mt-1 text-sm">
          {{ T.appliedTally(result.kept.length, result.dropped, result.left) }}
        </p>
      </div>

      <div v-if="result.writeFailed || result.notDeleted.length || result.expired" class="space-y-2" role="status">
        <p v-if="result.writeFailed" class="font-semibold">
          {{ T.writeFailed(result.writeFailed.why, result.writeFailed.notApplied) }}
        </p>
        <p v-for="n in result.notDeleted" :key="n.name" class="font-semibold">
          {{ T.deleteFailed(n.id, n.why) }}
        </p>
        <template v-if="result.expired">
          <p v-if="result.expired.failed">
            {{ T.expiredFailed(result.expired.failed) }}
          </p>
          <p v-else>
            {{ T.expiredCounted(result.expired.count, result.expired.month) }}
          </p>
          <p v-if="result.expired.resetFailed" class="font-semibold">
            {{ T.expiredResetFailed(result.expired.count, result.expired.resetFailed) }}
          </p>
        </template>
      </div>

      <div class="rounded-md border border-hairline bg-surface p-4">
        <h3 class="font-semibold">
          {{ T.commitHead }}
        </h3>
        <template v-if="app.commit.state === 'pending' || app.commit.state === 'failed'">
          <p v-if="app.commit.state === 'pending'" class="mt-2">
            {{ T.commitWhat(app.commit.change) }}
          </p>
          <p v-else class="mt-2 font-semibold">
            {{ T.commitFailed(app.commit.why) }}
          </p>
          <ol v-if="result.kept.length" class="mt-3 space-y-2">
            <li v-for="k in result.kept" :key="k.id" class="break-words">
              <span class="text-sm font-semibold">{{ k.id }}</span> {{ k.text }}
            </li>
          </ol>
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <UiButton variant="primary" @click="commit">
              {{ app.commit.state === 'failed' ? T.commitAgain : T.commitButton }}
            </UiButton>
            <p class="text-sm text-ink-secondary">
              {{ T.commitLater }}
            </p>
          </div>
        </template>
        <p v-else-if="app.commit.state === 'nothing'" class="mt-2">
          {{ T.commitNothing }}
        </p>
        <template v-else-if="app.commit.state === 'done'">
          <p class="mt-2">
            {{ T.committed(app.commit.hash, app.branch) }}
          </p>
          <p class="mt-2">
            {{ T.nextStep }}
          </p>
        </template>
      </div>

      <UiButton :variant="app.commit.state === 'pending' ? 'quiet' : 'primary'" :disabled="closing" @click="close">
        {{ closing ? T.closing : T.close }}
      </UiButton>
    </template>
  </section>
</template>
