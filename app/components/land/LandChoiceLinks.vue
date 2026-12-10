<script setup lang="ts">
/**
 * The choice „Land" as it is drawn (10.12.2026): ten links as chips and,
 * under them, what the numbers count and which Land could not be read.
 * It asks nothing itself: the Länder's lists hand it their request through
 * `LandChoice`, the Länder's own page (`/laender`) the one its preview is
 * built from, so the chips and the rows under them cannot disagree.
 *
 * Ten real links in a labelled `nav`, not buttons: each leads to a page of
 * its own (a Land's list offers that Land's Landtag periods, and its
 * address can be handed on). Drawn as chips, the grammar of the list's
 * other choices (`ToggleChip`, `TopicChips`): an outline, and the current
 * Land the ticked chip's ink ring on its tinted ground, without the box, as
 * one Land is chosen and not several. Ink, not blue: selection is ink
 * (`docs/decisions/ui.md`, „Two hues, one meaning each"). Not the
 * underlined row of the header and of the list's stations: ten names do
 * not fit one line, a wrapped tab row reads as broken, and it stood as a
 * third row of tabs between those two. Chips wrap by nature; every one
 * keeps the minimum target size. The number in a chip is the topics'
 * count, tabular.
 *
 * What counts and how a Land that was not read is said:
 * `app/utils/landChoice.ts`. A number is shown, never spoken: the link's
 * name carries it in words for a screen reader („Salzburg, 5 Entwürfe in
 * Begutachtung").
 */
import type { LocationQueryRaw } from 'vue-router'
import type { LaenderResponse, LandCode } from '#shared/types'
import { formatNumberDe } from '#shared/utils/format'
import { LAND_CODES } from '#shared/utils/laender'
import type { HalfState } from '~/utils/draftFilters'
import { LAND_CHOICE_DE, landChoiceLinks, landOpenRows, unreadLaender } from '~/utils/landChoice'

const props = defineProps<{
  /** The page's Land, null on `/laender/alle`. */
  current: LandCode | null
  /** The Länder's own page: none of the ten links is the page, so none is marked. */
  overview?: boolean
  /** What every link carries: the list's filters without its span (`DraftListView`'s `carried`). */
  carried: LocationQueryRaw
  /** Where the request for the running Begutachtungen of all nine stands, and its answer. */
  state: HalfState
  answer: Pick<LaenderResponse, 'items' | 'sources'> | null | undefined
  /** The request is asked again after a failure. */
  retrying: boolean
}>()
defineEmits<{ retry: [] }>()

const rows = computed(() => landOpenRows(props.state, props.answer))
const links = computed(() => landChoiceLinks(rows.value, props.current, props.carried, props.overview))
const unread = computed(() => unreadLaender(rows.value))
</script>

<template>
  <div>
    <nav :aria-label="LAND_CHOICE_DE.label">
      <ul class="flex flex-wrap gap-2">
        <li v-for="link in links" :key="link.key" class="max-w-full">
          <!-- `exact`: the link to all Länder is a prefix of every Land's
               address and must not count as the current page there. -->
          <UButton
            :to="link.to"
            exact
            color="neutral"
            :variant="link.current ? 'subtle' : 'outline'"
            :aria-current="link.current ? 'page' : undefined"
            class="min-h-target max-w-full"
            :class="link.current && 'ring-ink'"
          >
            <span class="min-w-0">{{ link.name }}<template v-if="link.count !== null">&nbsp;<span class="tabular-nums" aria-hidden="true">{{ formatNumberDe(link.count) }}</span></template><span v-if="link.spoken" class="sr-only">, {{ link.spoken }}</span></span>
          </UButton>
        </li>
      </ul>
    </nav>
    <!-- Under the choice, once: what the numbers count, or the request's own
         state, and each Land that could not be read with the way to its
         own list, so a missing number is never read as a zero. -->
    <div class="mt-2 space-y-1 text-sm text-ink-muted">
      <p v-if="state === 'loading'">
        {{ LAND_CHOICE_DE.loading }}
      </p>
      <LaenderFailedNote
        v-else-if="state === 'failed'"
        :laender="LAND_CODES"
        :retrying="retrying"
        @retry="$emit('retry')"
      />
      <template v-else>
        <!-- One paragraph (maintainer, 10.12.2026): what the numbers count,
             and running on, whose number may be too low: the Länder whose
             running drafts the monitor does not hold in full. All nine are
             asked on every page, since every page shows all nine numbers. -->
        <p>
          {{ LAND_CHOICE_DE.counts }}
          <LandCoverageNote as="span" :lands="LAND_CODES" where="laufend" :lead="LAND_CHOICE_DE.incompleteLead" />
        </p>
        <GapNote v-for="s in unread" :key="s.land" :kind="s.gap">
          {{ LAND_CHOICE_DE.gapObject(s.land) }}<template v-if="s.listUrl"> –
            <ExternalLink :href="s.listUrl" class="link-inline font-medium">{{ LAND_CHOICE_DE.lookUp }}</ExternalLink></template>.
        </GapNote>
      </template>
    </div>
  </div>
</template>
