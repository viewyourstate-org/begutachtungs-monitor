<script setup lang="ts">
/**
 * „Wer was ändern kann": the changes by institution, each with today and
 * the goal side by side, who does it already and what it needs; place,
 * format, course and legal basis in a fold of its own. The id of a change is
 * the address the example's table, the overview and the other changes link
 * to.
 */
import { VISION_AENDERN_DE as DE, VISION_BRAUCHT_DE, VISION_INSTITUTIONEN, visionAenderungId, type VisionAenderung } from '~/utils/visionAenderungen'

const COLUMNS = 'sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_minmax(0,7fr)] sm:gap-x-6'
const mehr = (a: VisionAenderung): { was: string; text: readonly { lead?: string; text: string }[] }[] => [
  { was: DE.felder.ort, text: [{ text: a.wo }] },
  { was: DE.felder.format, text: typeof a.format === 'string' ? [{ text: a.format }] : a.format },
  { was: DE.felder.ablauf, text: [{ text: a.ablauf }] },
  { was: DE.felder.grundlage, text: [{ text: a.grundlage }] },
]
</script>

<template>
  <div>
    <section v-for="i in VISION_INSTITUTIONEN" :key="i.name" class="mt-6 rounded-xl border border-hairline bg-surface">
      <header class="grid gap-y-2 px-5 pt-4 pb-3 text-sm leading-relaxed text-ink-secondary" :class="i.gibt && COLUMNS">
        <div>
          <h3 class="text-lg font-semibold text-ink">{{ i.name }}</h3>
          <p>{{ i.wer }}</p>
        </div>
        <div v-if="i.bekommt">
          <p class="font-medium text-ink">{{ DE.felder.bekommt }}</p>
          <ul class="list-disc pl-4">
            <li v-for="b in i.bekommt" :key="b">{{ b }}</li>
          </ul>
        </div>
        <div v-if="i.gibt">
          <p class="font-medium text-ink">{{ DE.felder.gibt }}</p>
          <ul class="list-disc pl-4">
            <li v-for="g in i.gibt" :key="g">{{ g }}</li>
          </ul>
        </div>
      </header>
      <ol role="list">
        <li v-for="a in i.aenderungen" :id="visionAenderungId(a.nr)" :key="a.nr" class="scroll-mt-6 border-t border-hairline px-5 pt-4 pb-2 target:bg-selected-on-surface last:rounded-b-xl">
          <div class="grid gap-y-3 text-sm leading-relaxed" :class="COLUMNS">
            <div>
              <h4 class="flex gap-2 card-heading"><span class="tabular-nums">{{ a.nr }}</span><span>{{ a.titel }}</span></h4>
              <p class="mt-1 text-ink-secondary">{{ DE.felder.braucht }} <span class="font-medium text-ink">{{ VISION_BRAUCHT_DE[a.braucht] }}</span></p>
              <p v-if="a.dazu" class="text-ink-secondary"><VisionText :text="a.dazu" /></p>
            </div>
            <div>
              <p class="font-medium text-ink">{{ DE.felder.heute }}</p>
              <p class="text-ink-secondary">{{ a.heute }}</p>
            </div>
            <div>
              <p class="font-medium text-ink">{{ DE.felder.kuenftig }}</p>
              <p class="text-ink">{{ a.ort }}: {{ a.neu }}</p>
              <p class="mt-1 text-ink-secondary">{{ DE.felder.vorbild }}: {{ a.schon }}</p>
            </div>
          </div>
          <Disclosure tone="secondary" class="mt-1">
            <template #summary>{{ DE.mehr }}<span class="sr-only"> zu {{ a.titel }}</span></template>
            <dl class="mt-1 mb-2 space-y-2 text-sm leading-relaxed">
              <div v-for="m in mehr(a)" :key="m.was" class="grid gap-x-6 sm:grid-cols-[6rem_minmax(0,1fr)]">
                <dt class="font-medium text-ink">{{ m.was }}</dt>
                <dd class="max-w-prose text-ink-secondary">
                  <p v-for="t in m.text" :key="t.text"><span v-if="t.lead" class="font-medium text-ink">{{ t.lead }}: </span><VisionText :text="t.text" /></p>
                </dd>
              </div>
            </dl>
          </Disclosure>
        </li>
      </ol>
    </section>
  </div>
</template>
