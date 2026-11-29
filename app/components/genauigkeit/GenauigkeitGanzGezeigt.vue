<script setup lang="ts">
/**
 * How many changed §§ the monitor writes out whole, as one stacked bar
 * (29.11.2026, maintainer; a funnel of four shrinking bars until then, then
 * for a day a square of 100): ganz gezeigt in ink, the rest hollow, and
 * under the rest its reasons, each with its share and its why, in the order
 * of the steps — a § ends at the first it fails (`ganzRows`). One split a
 * reader can quote: „63 % ganz gezeigt".
 *
 * Under the chart, what the funnel said beside its last figure (the §§
 * shown on the draft's own text) and, folded, how each reason stands at a §
 * on a draft's page, with the counts.
 */
import { formatNumberDe } from '#shared/utils/format'
import { FUNNEL_GROUP_DE, type WegFunnel, ganzTeile } from '#shared/utils/genauigkeit'
import { ganzRows } from '~/utils/genauigkeitRows'
import { lesefassungCauseText } from '~/utils/lesefassung'

const props = defineProps<{
  funnel: WegFunnel
  /** Which Ministerialentwürfe the §§ do not come from (`funnelDraftsDe`). */
  drafts: string
}>()

const rows = computed(() => {
  const t = ganzTeile(props.funnel)
  return ganzRows(t.parts, t.reasons)
})
const steps = computed(() => props.funnel.stufen.filter((s) => s.row))
</script>

<template>
  <div>
    <ChartFigure :caption="`Von ${formatNumberDe(funnel.total)} geänderten Paragraphen der Ministerialentwürfe`">
      <StackChart :rows="rows" />
    </ChartFigure>
    <!-- Shown on the draft's own text, not confirmed by the annex (20.11.2026): said beside the figure, never folded into it unsaid. -->
    <p v-if="funnel.witnessed" class="mt-3 text-sm text-ink-secondary">
      Bei {{ formatNumberDe(funnel.witnessed) }} der {{ formatNumberDe(funnel.shown) }} ganz gezeigten lautet die
      Textgegenüberstellung anders: Der Monitor hat den Entwurf ein zweites Mal gelesen, aus seinem PDF, und am
      Paragraphen stehen beide Wortlaute.
    </p>
    <Disclosure size="sm" tone="secondary" class="mt-3">
      <template #summary>Wie es am Paragraphen steht</template>
      <!-- The whole the shares are of (24.11.2026): /datenlage cites it as this page's figure. -->
      <p class="mt-1 text-sm text-ink">
        Gezählt sind {{ formatNumberDe(funnel.total) }} geänderte Paragraphen,
        {{ formatNumberDe(funnel.shown) }} davon ganz gezeigt.
        {{ drafts }}
      </p>
      <dl class="mt-3 space-y-3 text-sm">
        <div v-for="s in steps" :key="s.key">
          <dt class="font-medium text-ink">{{ FUNNEL_GROUP_DE[s.key] }}: {{ formatNumberDe(s.dropped) }} Paragraphen</dt>
          <dd class="mt-1">
            <ul class="list-none space-y-1 pl-0 text-ink-secondary">
              <li v-for="c in s.row!.causes" :key="c.cause" class="grid grid-cols-[3rem_1fr] gap-x-2">
                <span class="text-right tabular-nums text-ink">{{ formatNumberDe(c.count) }}</span>
                <span>{{ lesefassungCauseText(c.cause) }}</span>
              </li>
            </ul>
          </dd>
        </div>
      </dl>
    </Disclosure>
  </div>
</template>
