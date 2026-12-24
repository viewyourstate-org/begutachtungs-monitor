<script setup lang="ts">
/**
 * The checklist on `/vision/aenderungen` (24.12.2026), in two lists: one of
 * the ten who make laws at a time, chosen over the sheet, and under it what
 * is done once for all ten. A line per document, under who is responsible
 * (`VisionListenzeilen`). The data and the rule for a tick:
 * `visionHaekchen.ts`.
 *
 * TWO LISTS, NOT ONE (maintainer, 24.12.2026): the shared part stood at the
 * end of every publisher's list, under a band that had to say it is the
 * same in each. Now the choice moves only what it chooses.
 *
 * THE LEGEND HEADS THE SHEET, over the choice, as on the overview and
 * `/wege`: all three boxes for whichever list, so choosing moves nothing.
 * It holds for the second list too, which stands under the same heading.
 *
 * EVERYTHING IS IN THE ADDRESS: `?quelle=tirol` is the list one sends to
 * Tirol, `&dokument=vorlage` a line of it, opened. The ten are links, so
 * the choice works without JavaScript, and an open line stays open when the
 * publisher changes: that is how one compares.
 *
 * WHERE THE TEN DO NOT FIT ONE ROW THEY ARE A SELECT (maintainer,
 * 24.12.2026): wrapped into three rows, one had to search for the chosen
 * one. By the sheet's width, not the window's: the names need 52.5rem, the
 * rest is room for another system's font, and then they wrap. The links stay
 * in the page, hidden, for a program that reads it.
 *
 * The chosen name is on the tab or in the select, so the heading that
 * repeated it is there for a screen reader alone, over its h4.
 *
 * Without a choice it is the Bund's, the first in the order of the page.
 */
import { VISION_SOURCE_PARAM, visionSourceId } from '#shared/utils/visionAddress'
import { VISION_STELLEN } from '~/utils/visionBestand'
import { VISION_GEMEINSAM, VISION_LISTE_DE as DE, visionListe, type VisionHaken } from '~/utils/visionHaekchen'
import { VISION_LISTE_COLUMNS, visionOpenAt } from '~/utils/visionMarks'

const route = useRoute()
const router = useRouter()

const wahl = VISION_STELLEN.map((s) => ({ ...s, id: visionSourceId(s.key) }))
const wahlTo = (id: string) => ({ query: { ...route.query, [VISION_SOURCE_PARAM]: id } })
const stelle = computed(() => {
  const id = visionOpenAt(route.query[VISION_SOURCE_PARAM], wahl.map((s) => s.id), [])?.zeile
  return wahl.find((s) => s.id === id) ?? wahl[0]!
})
const gewaehlt = computed({ get: () => stelle.value.id, set: (id) => void router.replace(wahlTo(id)) })
const wahlId = useId()

const LEGENDE = Object.keys(DE.legende) as VisionHaken[]
</script>

<template>
  <div>
    <TableFrame class="@container mt-6">
      <ul role="list" class="flex flex-wrap gap-x-5 gap-y-1.5 border-b border-hairline px-5 py-3.5 text-sm text-ink-secondary">
        <li v-for="s in LEGENDE" :key="s" class="flex items-start gap-2"><VisionKaestchen :stand="s" class="mt-0.5" />{{ DE.legende[s] }}</li>
      </ul>
      <nav :aria-label="DE.wahl" class="hidden border-b border-hairline px-5 pt-2 @[54rem]:block">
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
      <div class="border-b border-hairline px-5 py-3 @[54rem]:hidden">
        <label :for="wahlId" class="sr-only">{{ DE.wahl }}</label>
        <TokenSelect :id="wahlId" v-model="gewaehlt" block>
          <TokenOption v-for="s in wahl" :key="s.id" :value="s.id">{{ s.name }}</TokenOption>
        </TokenSelect>
      </div>
      <h3 class="sr-only" aria-live="polite">{{ stelle.name }}</h3>
      <div class="hidden border-b border-hairline px-5 py-2.5 text-xs font-semibold text-ink-secondary" :class="VISION_LISTE_COLUMNS" aria-hidden="true">
        <span class="pl-6">{{ DE.dokument }}</span><span>{{ DE.struktur }}</span><span>{{ DE.angaben }}</span>
      </div>
      <VisionListenzeilen :gruppen="visionListe(stelle.key)" :stelle="stelle.key" />
    </TableFrame>
    <PageSubsection :heading="DE.fuerAlle" class="mt-8">
      <TableFrame class="@container">
        <VisionListenzeilen :gruppen="VISION_GEMEINSAM" />
      </TableFrame>
    </PageSubsection>
    <SectionCredits :sources="[]" :marked="false" own="Zusammenfassung" :as-of="DE.asOf" />
    <p class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ DE.stand2026 }} <ExternalLink :href="DE.belege.href" class="link-inline">{{ DE.belege.label }}</ExternalLink></p>
    <VisionAssistent :stelle="stelle" class="mt-4" />
  </div>
</template>
