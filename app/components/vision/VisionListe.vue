<script setup lang="ts">
/**
 * The checklist on `/vision/aenderungen` (24.12.2026): one of the ten who
 * make laws at a time, chosen over the sheet, a line per document under who
 * is responsible, and at the end what is done once for all ten. The data
 * and the rule for a tick: `visionHaekchen.ts`.
 *
 * EVERYTHING IS IN THE ADDRESS: `?quelle=tirol` is the list one sends to
 * Tirol, `&dokument=vorlage` a line of it, opened. The ten are links, so
 * the choice works without JavaScript, and an open line stays open when the
 * publisher changes: that is how one compares.
 *
 * WHAT A LINE OPENS IS IN THE PAGE, HIDDEN, for every line: a program that
 * fetches the address gets the whole list with its words, not the closed
 * lines alone.
 *
 * Without a choice it is the Bund's, the first in the order of the page.
 */
import { VISION_DOC_PARAM, VISION_SOURCE_PARAM, visionSourceId } from '#shared/utils/visionAddress'
import { VISION_STELLEN } from '~/utils/visionBestand'
import { VISION_GEMEINSAM, VISION_LISTE_DE as DE, VISION_LISTENZEILEN, visionListe, type VisionHaken } from '~/utils/visionHaekchen'
import { visionOpenAt, visionToggleTo } from '~/utils/visionMarks'

const route = useRoute()
const stelle = computed(() => {
  const id = visionOpenAt(route.query[VISION_SOURCE_PARAM], VISION_STELLEN.map((s) => visionSourceId(s.key)), [])?.zeile
  return VISION_STELLEN.find((s) => visionSourceId(s.key) === id) ?? VISION_STELLEN[0]!
})
const gruppen = computed(() => [...visionListe(stelle.value.key), ...VISION_GEMEINSAM])

const wahl = VISION_STELLEN.map((s) => ({ ...s, id: visionSourceId(s.key) }))
const wahlTo = (id: string) => ({ query: { ...route.query, [VISION_SOURCE_PARAM]: id } })

const offen = computed(() => visionOpenAt(route.query[VISION_DOC_PARAM], VISION_LISTENZEILEN, []))
const isOpen = (key: string) => offen.value?.zeile === key
const toggleTo = (key: string) => visionToggleTo(route.query, VISION_DOC_PARAM, { zeile: key, spalte: null }, offen.value)
const stay = useStayPut(() => offen.value)

/* Only the states this list holds: „für Programme gesperrt" would puzzle where nothing is. */
const legende = computed(() => {
  const da = new Set<VisionHaken>(gruppen.value.flatMap((g) => g.zeilen.flatMap((z) => z.angaben.map((a) => a.stand))))
  return (Object.keys(DE.legende) as VisionHaken[]).filter((s) => da.has(s))
})

const COLUMNS = '@[44rem]:grid @[44rem]:grid-cols-[11.75rem_13rem_minmax(0,1fr)] @[44rem]:gap-x-6'
</script>

<template>
  <div>
    <TableFrame class="@container mt-6">
      <nav :aria-label="DE.wahl" class="border-b border-hairline px-5 pt-2">
        <ul role="list" class="flex flex-wrap gap-x-4.5">
          <li v-for="s in wahl" :key="s.key" class="-mb-px">
            <NuxtLink
              :to="wahlTo(s.id)"
              replace
              :aria-current="s.key === stelle.key ? 'true' : undefined"
              class="inline-flex min-h-target items-center border-b-2 text-sm"
              :class="s.key === stelle.key ? 'border-ink font-medium text-ink' : 'border-transparent text-ink-secondary hover:border-baseline hover:text-ink'"
            >
              <!-- As wide as its bold name, always, so choosing one moves nothing (`ListTabs`). -->
              <span class="grid">
                <span class="col-start-1 row-start-1">{{ s.name }}</span>
                <span class="invisible col-start-1 row-start-1 font-medium" aria-hidden="true">{{ s.name }}</span>
              </span>
            </NuxtLink>
          </li>
        </ul>
      </nav>
      <div class="border-b border-hairline px-5 pt-4 pb-3">
        <h3 class="text-lg font-semibold text-ink" aria-live="polite">{{ stelle.name }}</h3>
        <ul role="list" class="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-secondary">
          <li v-for="s in legende" :key="s" class="flex items-start gap-2"><VisionKaestchen :stand="s" class="mt-0.5" />{{ DE.legende[s] }}</li>
        </ul>
      </div>
      <div class="hidden border-b border-hairline px-5 py-2.5 text-xs font-semibold text-ink-secondary" :class="COLUMNS" aria-hidden="true">
        <span class="pl-6">{{ DE.dokument }}</span><span>{{ DE.struktur }}</span><span>{{ DE.angaben }}</span>
      </div>
      <section v-for="(g, gi) in gruppen" :key="g.name" :class="gi > 0 && 'border-t border-hairline'">
        <!-- The rest is the same under every publisher, and nobody ticks it alone. -->
        <div v-if="g === VISION_GEMEINSAM[0]" class="border-b border-hairline bg-page px-5 py-3">
          <h3 class="text-lg font-semibold text-ink">{{ DE.fuerAlle.name }}</h3>
          <p class="text-sm leading-relaxed text-ink-secondary">{{ DE.fuerAlle.text }}</p>
        </div>
        <div class="px-5 pt-4 pb-1">
          <h4 class="card-heading">{{ g.name }}</h4>
          <p v-if="g.dazu" class="text-sm leading-relaxed text-ink-secondary">{{ g.dazu }}</p>
        </div>
        <ul role="list" class="pb-2">
          <li v-for="z in g.zeilen" :id="`dokument-${z.key}`" :key="z.key" :data-deep-link="isOpen(z.key) || undefined" class="scroll-mt-4">
            <div class="relative px-5 py-3 text-sm leading-snug text-ink hover:bg-hover" :class="COLUMNS">
              <div class="flex items-start gap-2">
                <UIcon name="i-lucide-chevron-down" class="mt-0.5 size-4 shrink-0 text-ink-muted transition-transform" :class="isOpen(z.key) && 'rotate-180'" aria-hidden="true" />
                <NuxtLink
                  :to="toggleTo(z.key)"
                  replace
                  :aria-expanded="isOpen(z.key) ? 'true' : 'false'"
                  :aria-controls="`dokument-${z.key}-details`"
                  class="font-medium focus-ring-off after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent"
                  @click="stay"
                >{{ z.name }}</NuxtLink>
              </div>
              <!-- On a phone the entries stand under the structure they belong in. -->
              <VisionPunkt v-if="z.struktur" :stand="z.struktur.stand" :name="z.struktur.name" class="mt-2.5 ml-6 font-medium @[44rem]:mt-0 @[44rem]:ml-0">
                <span v-if="z.struktur.heute" class="font-normal text-ink-secondary"> ({{ z.struktur.heute === 'fehlt' ? DE.fehltHeute : `${DE.heute} ${z.struktur.heute}` }})</span>
              </VisionPunkt>
              <ul role="list" class="mt-2.5 ml-6 grid grid-cols-1 gap-x-5 gap-y-2 @[22rem]:grid-cols-2 @[44rem]:mt-0 @[44rem]:ml-0" :class="!z.struktur && '@[44rem]:col-span-2'">
                <li v-for="a in z.angaben" :key="a.key">
                  <VisionPunkt :stand="a.stand" :name="a.name"><span v-if="a.seit" class="text-ink-secondary"> ({{ DE.seit }} {{ a.seit }})</span></VisionPunkt>
                </li>
              </ul>
            </div>
            <div :id="`dokument-${z.key}-details`" :hidden="!isOpen(z.key)" class="my-1 border-y border-hairline bg-page px-5 py-4">
              <VisionListenDetail :zeile="z" :stelle="stelle.key" />
            </div>
          </li>
        </ul>
      </section>
    </TableFrame>
    <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="DE.asOf" />
    <p class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ DE.stand2026 }} <ExternalLink :href="DE.belege.href" class="link-inline">{{ DE.belege.label }}</ExternalLink></p>
    <VisionAssistent :stelle="stelle" class="mt-4" />
  </div>
</template>
