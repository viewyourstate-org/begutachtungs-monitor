<script setup lang="ts">
/**
 * The box of an EU list's preview (11.12.2026): on `/eu` under each list's
 * heading with its first rows (`LEVEL_PREVIEW_ROWS`), and on the homepage
 * in the EU's row with the first of „Vorhaben der EU" — one piece, so the
 * two cannot drift. The rows are the list's own, under its column header
 * (`EuFensterRows`, `EuUmsetzungRows`, `EuEciRows`); the caller cuts them.
 *
 * The loading line and the failure stand in the rows' place, with the way
 * to ask again (`ListBoxState`, `previewBoxState`); none in the list's
 * words. What the list says beside the same count (the portal's page cap)
 * stands in the box's head while rows stand; without rows it takes their
 * place, under the words for none where there are such.
 */
import type { EuEciRowView } from '~/utils/euEciList'
import type { EuFensterRowView } from '~/utils/euFenster'
import type { EuUmsetzungRowView } from '~/utils/euUmsetzung'
import type { ListBoxStatus } from '~/utils/listState'

defineProps<{
  /** Which list, and its rows as that list draws them. */
  list:
    | { kind: 'fenster'; rows: readonly EuFensterRowView[] }
    | { kind: 'umsetzung'; rows: readonly EuUmsetzungRowView[] }
    | { kind: 'eci'; rows: readonly EuEciRowView[] }
  state: ListBoxStatus
  /** The words for none, where the answer allows the claim. */
  empty: string | null
  /** The gap sentences the list says beside the same count. */
  notes: readonly string[]
}>()

defineEmits<{ retry: [] }>()
</script>

<template>
  <ListBox>
    <template v-if="list.rows.length && notes.length" #header>
      <GapNote v-for="n in notes" :key="n" :text="n" class="text-sm text-ink-muted" />
    </template>
    <EuFensterRows v-if="list.kind === 'fenster'" :rows="list.rows" :state="state" @retry="$emit('retry')" />
    <EuUmsetzungRows v-else-if="list.kind === 'umsetzung'" :rows="list.rows" :state="state" @retry="$emit('retry')" />
    <EuEciRows v-else :rows="list.rows" :state="state" @retry="$emit('retry')" />
    <!-- An answer without rows: the words for none and the list's gap
         sentences, once for the three lists, in the rows' place. -->
    <div v-if="!state && !list.rows.length" class="px-4 py-3 text-sm text-ink-muted">
      <p v-if="empty">
        {{ empty }}
      </p>
      <GapNote v-for="n in notes" :key="n" :text="n" />
    </div>
  </ListBox>
</template>
