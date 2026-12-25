<script setup lang="ts">
/**
 * Our proposal for the common data structure (`visionDatenstruktur.ts`,
 * 24.12.2026): the standards as headings, each explained in sight, and
 * under it the documents that use it. A document is a row like those of
 * „Fragen und Einwände": closed, the names of its entries; opened, what
 * stands in each. Under it all an example as a file.
 *
 * ONE LIST IN PLACE OF THREE (maintainer, 24.12.2026: the page says the
 * same things too often). The same documents stood in a table of where they
 * lie in the end, with the standards folded under it, and here once more
 * with the standard's name at each. Where they lie now stands under the
 * standard's name.
 *
 * AN OPENED DOCUMENT IS ROWS AND NOTHING ELSE (maintainer, 24.12.2026), with
 * a column of its own for what the RIS has today (25.12.2026), filled in
 * every row. Where there is no room for a third column the value stands
 * under the words and says itself what it is, as it does to a screen reader
 * at every width. A sentence over the rows stands where a value alone would
 * not say enough (`ris`). Where the rows have columns, each has its name
 * (maintainer, the same day): one named column of three looked unfinished.
 */
import { visionStandardId } from '#shared/utils/visionAddress'
import { VISION_VORSCHLAG, VISION_VORSCHLAG_DE as DE, type VisionDokumentVorschlag } from '~/utils/visionDatenstruktur'

/** The dot stays with the name before it, so that no line begins with one. */
const namen = (felder: readonly { name: string }[]) => felder.map((f) => f.name).join('\u00A0· ')
/** Every entry of a document says what the RIS has of it, or none does (`tests/vision.test.ts`). */
const mitSpalte = (d: VisionDokumentVorschlag) => d.felder.some((f) => f.imRis)
const SPALTEN = 'gap-x-6 @[44rem]:grid @[44rem]:grid-cols-[14rem_minmax(0,1fr)]'
/** An opened document's columns, for its rows and the names over them: name and words, and from 52rem what the RIS has beside them. */
const ZEILE = 'gap-x-6 @[44rem]:grid-cols-[12.5rem_minmax(0,1fr)]'
const ZEILE_RIS = '@[52rem]:grid-cols-[12.5rem_minmax(0,1fr)_10.5rem]'
</script>

<template>
  <div>
    <div class="@container mt-6 divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-surface">
      <section v-for="s in VISION_VORSCHLAG" :id="visionStandardId(s.key)" :key="s.key" class="scroll-mt-4">
        <div class="px-5 py-4" :class="SPALTEN">
          <div>
            <h3 class="card-heading first-letter:uppercase">{{ s.name }}</h3>
            <p class="text-sm leading-relaxed text-ink-secondary">{{ s.wo }}</p>
          </div>
          <p class="mt-1.5 text-sm leading-relaxed text-ink-secondary @[44rem]:mt-0.5">
            {{ s.text }}<template v-for="l in s.links" :key="l.href">{{ ' ' }}<ExternalLink :href="l.href" class="link-inline">{{ l.label }}</ExternalLink></template>
          </p>
        </div>
        <div v-if="s.dokumente.length" class="pb-2">
          <details v-for="d in s.dokumente" :key="d.key" class="group/vorschlag">
            <summary class="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)] gap-x-2 px-5 py-2.5 text-sm leading-relaxed focus-ring-off hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
              <UIcon name="i-lucide-chevron-down" class="mt-1 size-4 shrink-0 text-ink-muted transition-transform group-open/vorschlag:rotate-180" aria-hidden="true" />
              <span class="gap-x-6 @[44rem]:grid @[44rem]:grid-cols-[12.5rem_minmax(0,1fr)]">
                <span class="block font-medium text-ink">{{ d.name }}</span>
                <span class="block text-ink">{{ namen(d.felder) }}</span>
              </span>
            </summary>
            <div class="my-1 space-y-3 border-y border-hairline bg-page py-4 pr-5 pl-11 text-sm leading-relaxed text-ink-secondary">
              <p v-if="d.ris">{{ d.ris }}</p>
              <div class="hidden text-xs font-semibold @[44rem]:grid" :class="[ZEILE, mitSpalte(d) && ZEILE_RIS]" aria-hidden="true">
                <span>{{ DE.spalten.angabe }}</span><span>{{ DE.spalten.erklaerung }}</span><span v-if="mitSpalte(d)" class="hidden @[52rem]:block">{{ DE.imRis.spalte }}</span>
              </div>
              <dl class="space-y-2">
                <div v-for="f in d.felder" :key="f.name" class="grid" :class="[ZEILE, mitSpalte(d) && ZEILE_RIS]">
                  <dt class="font-medium text-ink">{{ f.name }}</dt>
                  <dd>
                    {{ f.text }}
                    <ul v-if="f.punkte" class="mt-1.5 list-disc space-y-1 pl-5">
                      <li v-for="p in f.punkte" :key="p.name"><span class="font-medium text-ink">{{ p.name }}:</span> {{ p.text }}</li>
                    </ul>
                    <p v-if="f.grenze" class="mt-1.5">{{ f.grenze }}</p>
                  </dd>
                  <dd v-if="f.imRis" class="text-ink @[44rem]:col-start-2 @[52rem]:col-start-3"><span class="text-ink-secondary @[52rem]:sr-only">{{ DE.imRis.spalte }}: </span>{{ DE.imRis.werte[f.imRis] }}</dd>
                </div>
              </dl>
            </div>
          </details>
        </div>
      </section>
    </div>
    <p class="mt-3 text-sm leading-relaxed text-ink-secondary">{{ DE.pflicht }}</p>
    <p class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ DE.aelteres }}</p>
    <p class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ DE.technik.before }}<ExternalLink :href="DE.technik.link.href" class="link-inline">{{ DE.technik.link.label }}</ExternalLink>{{ DE.technik.after }}</p>
    <Disclosure class="mt-4">
      <template #summary>{{ DE.beispiel.summary }}</template>
      <p class="mt-2 text-sm text-ink-secondary">{{ DE.beispiel.text }}</p>
      <div class="mt-3 grid gap-4 lg:grid-cols-2">
        <div v-for="b in DE.beispiel.dateien" :key="b.name" class="min-w-0">
          <h3 class="font-sans text-sm font-semibold text-ink">{{ b.name }}</h3>
          <pre class="mt-2 rounded-xl border border-hairline bg-surface px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap text-ink wrap-anywhere"><code>{{ b.text }}</code></pre>
        </div>
      </div>
    </Disclosure>
  </div>
</template>
