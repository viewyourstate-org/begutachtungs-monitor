<script setup lang="ts">
/**
 * What the full text could not search, or found and cannot show
 * (10.12.2026): each a gap sentence of its own, never folded into „kommt
 * nicht vor". One component since 11.12.2026, for the two places that run
 * the full text: the Bund's list (`DraftListView`) and the site search's
 * Bund answer (`SearchDraftsGroup`), so the two say the same.
 *
 * Whether the answer is complete enough for „kommt nicht vor" is
 * `fullTextComplete` (`fullTextHits.ts`), the same four fields.
 */
import type { BegutSearchResponse } from '#shared/types'
import { countLabelDe, formatNumberDe } from '#shared/utils/format'

defineProps<{
  fullText: Pick<BegutSearchResponse, 'vorlagenUnread' | 'vorlagenUnplaced' | 'vorlagenUnjoined' | 'truncated' | 'readLimit'>
}>()
</script>

<template>
  <GapNote v-if="fullText.vorlagenUnread" kind="unavailable" text="der Volltext der Regierungsvorlagen. Gesucht ist nur in den Begutachtungen." class="mt-3 text-sm text-ink-secondary" />
  <GapNote v-if="fullText.vorlagenUnplaced" kind="unavailable" :text="`zu welcher Seite ${countLabelDe(fullText.vorlagenUnplaced, 'Regierungsvorlage', 'Regierungsvorlagen')} mit diesem Wort ${fullText.vorlagenUnplaced === 1 ? 'gehört' : 'gehören'}.`" class="mt-3 text-sm text-ink-secondary" />
  <GapNote v-if="fullText.vorlagenUnjoined" kind="outOfScope" :text="`${countLabelDe(fullText.vorlagenUnjoined, 'Regierungsvorlage', 'Regierungsvorlagen')} mit diesem Wort, die der Monitor keiner seiner Seiten zuordnen kann.`" class="mt-3 text-sm text-ink-secondary" />
  <!-- Proven is only that RIS has more hits, not that they belong to the
       period: the sentence says the cut, nothing more. -->
  <GapNote v-if="fullText.truncated" kind="outOfScope" :text="`Begutachtungen mit diesem Wort nach den ${formatNumberDe(fullText.readLimit)} mit der jüngsten Frist. Mehr liest eine Suche nicht.`" class="mt-3 text-sm text-ink-secondary" />
</template>
