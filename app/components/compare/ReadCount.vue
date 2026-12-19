<script setup lang="ts">
/**
 * „N von M als gelesen markiert" in a group's header (19.12.2026, `DiffGroup`): the
 * reader's „Gelesen" marks among the group's §§ (`DiffUnitFold`). Said only
 * where one is read. Not a control and no definition: the words say it.
 *
 * A component of its own so that a tick re-renders this pill and nothing
 * else: counted in the section's template, every tick re-rendered the whole
 * comparison (58/ME: 413 units). The marks come from the section's folds
 * (`useUnitFolds`), the §§ as the group's fingerprints.
 */
import { READ_PILL } from '~/utils/diffBadges'
import { READ_MARKS_DE } from '~/utils/readMarks'
import { injectUnitFolds } from '~/composables/useUnitFolds'

const props = defineProps<{ prints: readonly string[] }>()

const folds = injectUnitFolds('ReadCount')
const read = computed(() => folds.readCount(props.prints))
</script>

<template>
  <span v-if="read && prints.length" :class="READ_PILL">
    {{ READ_MARKS_DE.count(read, prints.length) }}
  </span>
</template>
