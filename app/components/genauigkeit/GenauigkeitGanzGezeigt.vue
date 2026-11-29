<script setup lang="ts">
/**
 * How many changed §§ the monitor writes out whole, as a square of 100
 * (29.11.2026, maintainer, read from a journalist's side; until then
 * `GenauigkeitTrichter`, a funnel of four shrinking bars with a sentence
 * under each). The same picture as the two annex squares
 * (`GenauigkeitHundert`), so the page's three figures read alike, and one
 * split a reader can quote: „63 von 100 ganz gezeigt". What `ganzTeile`
 * puts where, and why, stands there.
 *
 * Under the square, the reasons a § is not written out whole, each with
 * its squares of 100 and its why, in the order of the steps: a § ends at
 * the first it fails. Then what the funnel said beside its last figure (the
 * §§ shown on the draft's own text) and, folded, how each reason stands at
 * a § on a draft's page, with the counts.
 */
import { formatNumberDe } from '#shared/utils/format'
import { FUNNEL_GROUP_DE, type WegFunnel, ganzTeile } from '#shared/utils/genauigkeit'
import { lesefassungCauseText } from '~/utils/lesefassung'

const props = defineProps<{
  funnel: WegFunnel
  /** The Ministerialentwürfe counted. */
  drafts: number
}>()

const teile = computed(() => ganzTeile(props.funnel))
const rows = computed(() => props.funnel.stufen.filter((s) => s.row))
</script>

<template>
  <div>
    <GenauigkeitHundert caption="Von 100 geänderten Paragraphen der Ministerialentwürfe" :parts="teile.parts" />
    <h4 class="mt-5 text-sm font-medium text-ink">Warum nicht ganz ausgeschrieben, von 100</h4>
    <dl class="mt-2 divide-y divide-hairline border-y border-hairline text-sm">
      <div v-for="r in teile.reasons" :key="r.key" class="grid grid-cols-[4.5rem_1fr] gap-x-3 py-2">
        <dt class="contents">
          <span class="text-right font-semibold whitespace-nowrap tabular-nums text-ink">{{ r.of100 }}</span>
          <span class="font-medium text-ink">{{ r.label }}</span>
        </dt>
        <dd class="col-start-2 mt-0.5 text-ink-secondary">{{ r.why }}</dd>
      </div>
    </dl>
    <!-- Shown on the draft's own text, not confirmed by the annex (20.11.2026): said beside the figure, never folded into it unsaid. -->
    <p v-if="teile.witnessed" class="mt-3 text-sm text-ink-secondary">
      Bei {{ teile.witnessed }} der {{ teile.parts[0]!.of100 }} ganz gezeigten lautet die Textgegenüberstellung anders: Der
      Monitor hat den Entwurf ein zweites Mal gelesen, aus seinem PDF, und am Paragraphen stehen beide Wortlaute.
    </p>
    <Disclosure size="sm" tone="secondary" class="mt-3">
      <template #summary>Wie es am Paragraphen steht</template>
      <!-- The whole the shares are of (24.11.2026): /datenlage cites it as this page's figure. -->
      <p class="mt-1 text-sm text-ink">
        Gezählt sind {{ formatNumberDe(funnel.total) }} geänderte Paragraphen in
        {{ formatNumberDe(drafts) }} Ministerialentwürfen, {{ formatNumberDe(funnel.shown) }} davon ganz gezeigt.
      </p>
      <dl class="mt-3 space-y-3 text-sm">
        <div v-for="s in rows" :key="s.key">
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
