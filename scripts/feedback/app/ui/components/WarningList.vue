<script setup lang="ts">
/**
 * What looks wrong in a rewrite (`checkRewrite`). The checks only warn:
 * a fixed-up rewrite would hide that the model leaked, so the reader sees
 * the word and decides.
 */
import { T } from '../text'
import type { RewriteWarning } from '../../../types'

defineProps<{ warnings: readonly RewriteWarning[] }>()
</script>

<template>
  <div v-if="warnings.length" class="text-sm">
    <p class="font-semibold">
      {{ T.warningsHead }}
    </p>
    <ul class="mt-1 list-disc space-y-1 pl-5">
      <li v-for="(w, i) in warnings" :key="i">
        {{ T.warning(w) }}
        <mark v-if="'match' in w">{{ w.match }}</mark>
      </li>
    </ul>
  </div>
</template>
