<script setup lang="ts">
/**
 * The questions a reader has at each station of a law's way, with ten marks
 * per question for the ten who make laws (`visionStationen.ts`). A question
 * opens to who answers it and in which words; a name leads to the line of
 * its checklist on the third part, which says what it takes and who can do
 * it. So this part asks for the reader and the third answers for the
 * publisher (`docs/decisions/vision.md`).
 *
 * THE HEAD NAMES THE MARKS and stays in sight, as in every table on a sheet
 * (`TableFrame`); on a narrow one it stands once over the marks.
 *
 * Every opened answer is in the page, closed: a program that fetches the
 * address gets all of them. `details`, so it opens without JavaScript, and
 * two can stand open side by side to compare. What was open is open again
 * after Back from a list a name led to, for as long as the window lives.
 */
import type { VisionAntwort } from '~/utils/visionBestand'
import { VISION_STATIONEN_DE as DE, VISION_STATIONSFRAGEN, visionGleicheAntworten, visionZuFrage } from '~/utils/visionStationen'

const LEGENDE = (Object.keys(DE.legende) as VisionAntwort[]).map((mark) => ({ mark, label: DE.legende[mark] }))
const gruppen = VISION_STATIONSFRAGEN.map((g) => ({
  ...g,
  fragen: g.fragen.map((f) => {
    const antworten = visionZuFrage(f)
    return { ...f, marks: antworten.map((a) => a.stand), zahl: DE.zahl(antworten), antworten: visionGleicheAntworten(antworten) }
  }),
}))
const offen = useState<string[]>('vision-fragen', () => [])
const merken = (key: string, event: Event) => {
  const rest = offen.value.filter((k) => k !== key)
  offen.value = (event.target as HTMLDetailsElement).open ? [...rest, key] : rest
}
/* From 44rem question, marks and figure side by side; below it the marks take a line of their own under both. */
const ROW = 'grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-2 @[44rem]:grid-cols-[minmax(0,1fr)_20.5rem_8.5rem] @[44rem]:items-center @[44rem]:gap-x-6'
</script>

<template>
  <div>
    <TableFrame class="@container mt-6">
      <div class="border-b border-hairline px-5 py-3.5">
        <VisionLegende :eintraege="LEGENDE" />
      </div>
      <div class="sticky top-0 z-10 border-b border-hairline bg-surface px-5 py-2.5 text-xs font-semibold text-ink-secondary" aria-hidden="true">
        <div :class="ROW">
          <span class="hidden pl-6 @[44rem]:block">{{ DE.kopf.frage }}</span>
          <VisionZehnKopf class="col-span-full @[44rem]:col-span-1" />
          <span class="hidden @[44rem]:block">{{ DE.kopf.zahl }}</span>
        </div>
      </div>
      <section v-for="(g, gi) in gruppen" :key="g.key" :class="gi > 0 && 'border-t border-hairline'">
        <div class="px-5 pt-4 pb-1">
          <h3 class="card-heading">{{ g.name }}</h3>
          <p class="mt-0.5 text-sm leading-relaxed text-ink-secondary">{{ g.wer }}</p>
        </div>
        <details v-for="f in g.fragen" :key="f.key" :open="offen.includes(f.key)" class="group/frage" @toggle="merken(f.key, $event)">
          <summary class="cursor-pointer list-none px-5 py-2.5 text-sm leading-snug text-ink focus-ring-off hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
            <span :class="ROW">
              <span class="flex items-start gap-2 font-medium">
                <UIcon name="i-lucide-chevron-down" class="mt-0.5 size-4 shrink-0 text-ink-muted transition-transform group-open/frage:rotate-180" aria-hidden="true" />
                {{ f.frage }}
              </span>
              <span class="max-w-21 text-right text-ink-secondary tabular-nums @[21rem]:max-w-none @[21rem]:whitespace-nowrap @[44rem]:order-last @[44rem]:text-left">{{ f.zahl.ja }}<span class="sr-only"> beantwortet</span>{{ f.zahl.gesperrt }}</span>
              <VisionZehn :marks="f.marks" class="col-span-full @[44rem]:col-span-1" />
            </span>
          </summary>
          <dl class="my-1 space-y-2.5 border-y border-hairline bg-page py-4 pr-5 pl-11 text-sm leading-relaxed">
            <div v-for="a in f.antworten" :key="a.stellen[0]!.key" class="grid gap-x-6 @[44rem]:grid-cols-[14rem_minmax(0,1fr)]">
              <dt class="flex items-start gap-2.5">
                <VisionMark :mark="a.stand" class="mt-[0.3125rem]" />
                <span><template v-for="(s, i) in a.stellen" :key="s.key">{{ i ? ', ' : '' }}<NuxtLink :to="s.href" class="link-inline">{{ s.name }}</NuxtLink></template><span class="sr-only">: {{ DE.legende[a.stand] }}</span></span>
              </dt>
              <dd class="pl-8.5 text-ink-secondary @[44rem]:pl-0">{{ a.worte }}</dd>
            </div>
          </dl>
        </details>
        <p v-if="g.ueberall" class="px-5 pt-1.5 text-sm leading-relaxed text-ink-secondary">{{ DE.ueberall }} {{ g.ueberall }}</p>
        <div class="h-3" />
      </section>
    </TableFrame>
    <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="DE.asOf" />
  </div>
</template>
