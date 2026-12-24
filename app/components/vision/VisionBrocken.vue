<script setup lang="ts">
/**
 * „Was am meisten bringt" (24.12.2026): the few things most empty boxes hang
 * on, before the ten lists (`visionBrocken.ts`). Rows as in the sheets above
 * and below, in two groups: what takes an agreement, what each can do alone.
 *
 * THE FIGURE FIRST: how many boxes the row would fill is why it stands here,
 * and what the rows are ordered by. No bar beside it: a bar would make 46
 * sentences on a licence look like more work than opening the RIS.
 */
import { VISION_DOC_PARAM } from '#shared/utils/visionAddress'
import { VISION_BROCKEN_DE as DE, visionBrocken } from '~/utils/visionBrocken'

const route = useRoute()
const { gruppen } = visionBrocken()
const ROW = 'grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 px-5 py-4 @[44rem]:grid-cols-[5.5rem_minmax(0,1fr)_13rem] @[44rem]:gap-x-6'
</script>

<template>
  <!-- The wrapper keeps the prose section's list style off the rows. -->
  <div>
    <div class="@container mt-6 rounded-xl border border-hairline bg-surface">
      <section v-for="(g, gi) in gruppen" :key="g.name" :class="gi > 0 && 'border-t border-hairline'">
        <h3 class="px-5 pt-4 card-heading">{{ g.name }}</h3>
        <ul role="list" class="divide-y divide-hairline">
          <li v-for="b in g.brocken" :key="b.key" :class="ROW">
            <p class="text-sm leading-snug text-ink-secondary"><span class="block font-heading text-3xl leading-none text-ink">{{ b.zahl }}</span> {{ DE.kaestchen }}</p>
            <div>
              <h4 class="font-medium text-ink">
                <NuxtLink v-if="b.zeile" :to="{ query: { ...route.query, [VISION_DOC_PARAM]: b.zeile }, hash: `#dokument-${b.zeile}` }" class="link-inline">{{ b.name }}</NuxtLink><template v-else>{{ b.name }}</template>
              </h4>
              <p class="mt-0.5 text-sm leading-relaxed text-ink-secondary">{{ b.text }}</p>
            </div>
            <p class="col-start-2 text-sm leading-relaxed text-ink-secondary @[44rem]:col-start-3 @[44rem]:pt-0.5"><span class="font-medium text-ink">{{ DE.wer }}:</span> {{ b.wer }}</p>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
