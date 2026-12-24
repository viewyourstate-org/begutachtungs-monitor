<script setup lang="ts">
/**
 * What the checklist on `/vision/aenderungen` leads to, before the list
 * itself (24.12.2026): where every document stands once each box is ticked,
 * and in which structure. In the columns of the list below it, so that one
 * reads as the other's end.
 */
import { VISION_LISTE_DE } from '~/utils/visionHaekchen'

const DE = VISION_LISTE_DE.amEnde
const COLUMNS = '@[44rem]:grid @[44rem]:grid-cols-[11.75rem_13rem_minmax(0,1fr)] @[44rem]:gap-x-6'
</script>

<template>
  <TableFrame class="@container mt-4">
    <div class="hidden border-b border-hairline px-5 py-2.5 text-xs font-semibold text-ink-secondary" :class="COLUMNS" aria-hidden="true">
      <span>{{ DE.wo }}</span><span>{{ VISION_LISTE_DE.struktur }}</span><span>{{ DE.was }}</span>
    </div>
    <dl class="divide-y divide-hairline">
      <div v-for="o in DE.orte" :key="o.wo" class="px-5 py-3 text-sm leading-snug" :class="COLUMNS">
        <dt class="font-medium text-ink">{{ o.wo }}</dt>
        <dd class="mt-1 font-medium text-ink @[44rem]:mt-0">{{ o.struktur }}<span v-if="o.dazu" class="font-normal text-ink-secondary">, {{ o.dazu }}</span></dd>
        <dd class="mt-1 text-ink-secondary @[44rem]:mt-0">{{ o.was }}</dd>
      </div>
    </dl>
  </TableFrame>
</template>
