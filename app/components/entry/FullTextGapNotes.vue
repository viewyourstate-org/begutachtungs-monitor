<script setup lang="ts">
/**
 * What the full text could not search, or found and cannot show
 * (10.12.2026): gap sentences, each lead word once (25.12.2026), never
 * folded into „kommt nicht vor". One component since 11.12.2026, for the two places that run
 * the full text: the Bund's list (`DraftListView`) and the site search's
 * Bund answer (`SearchDraftsGroup`), so the two say the same.
 *
 * Whether the answer is complete enough for „kommt nicht vor" is
 * `fullTextComplete` (`fullTextHits.ts`), the same four fields.
 */
import type { BegutSearchResponse } from '#shared/types'
import { countLabelDe, formatNumberDe } from '#shared/utils/format'
import { gapDe } from '#shared/utils/gaps'

const props = defineProps<{
  fullText: Pick<BegutSearchResponse, 'vorlagenUnread' | 'vorlagenUnplaced' | 'vorlagenUnjoined' | 'truncated' | 'readLimit'>
}>()

const vorlagen = (n: number) => countLabelDe(n, 'Regierungsvorlage', 'Regierungsvorlagen')
const notes = computed(() => {
  const { vorlagenUnread, vorlagenUnplaced, vorlagenUnjoined, truncated, readLimit } = props.fullText
  return [
    vorlagenUnread && gapDe('unavailable', 'der Volltext der Regierungsvorlagen. Gesucht ist nur in den Begutachtungen.'),
    vorlagenUnplaced > 0 && gapDe('unavailable', `zu welcher Seite ${vorlagen(vorlagenUnplaced)} mit diesem Wort ${vorlagenUnplaced === 1 ? 'gehört' : 'gehören'}.`),
    vorlagenUnjoined > 0 && gapDe('outOfScope', `${vorlagen(vorlagenUnjoined)} mit diesem Wort, die der Monitor keiner seiner Seiten zuordnen kann.`),
    // Proven is only that RIS has more hits, not that they belong to the
    // period: the sentence says the cut, nothing more.
    truncated && gapDe('outOfScope', `Begutachtungen mit diesem Wort nach den ${formatNumberDe(readLimit)} mit der jüngsten Frist. Mehr Begutachtungen liest eine Suche nicht.`),
  ]
})
</script>

<template>
  <GapNotes :notes="notes" class="mt-3 text-sm text-ink-secondary" />
</template>
