<script setup lang="ts">
/**
 * What an opened cell of the overview on `/vision` says: what one publisher
 * answers at one station, question by question; for the Gesetzblatt the one
 * sentence that holds for all ten, for the licence its words. Without a
 * station (`spalte` null) the whole row: every station, two abreast, and the
 * publisher's own pages, so a reader can look for themselves, after the way
 * to its checklist on the third part. A question
 * without a gap keeps its mark and its words too, so a Land that is sent its
 * row sees what it does publish as well as what is missing. Where a station
 * answers every question in the same words, as a register closed to programs
 * does, they stand once, under „Alle Fragen".
 */
import { BUND_ADDRESS_LIST, landAddressList } from '#shared/utils/quellenAdressen'
import type { VisionStelle } from '#shared/utils/visionAddress'
import { VISION_BESTAND, VISION_FRAGEN, VISION_STATIONEN, VISION_STELLEN, visionAntworten, visionStand, type VisionAntwort } from '~/utils/visionBestand'
import { visionListHref } from '~/utils/visionHaekchen'
import type { VisionMarkKind } from '~/utils/visionMarks'
import { VISION_UEBERBLICK_DE as DE } from '~/utils/visionTexte'

const props = defineProps<{ stelle: VisionStelle; spalte: string | null }>()

interface Teil {
  key: string
  name: string
  mark: VisionMarkKind
  /** The mark in words. */
  worte?: string
  antworten?: { key: string; name: string; stand: VisionAntwort; worte: string }[]
  text?: string
}
const teile = computed((): Teil[] => {
  const { lizenz } = VISION_BESTAND[props.stelle]
  return [
    ...VISION_STATIONEN.map((key): Teil => {
      const mark = visionStand(props.stelle, key)
      const antworten = visionAntworten(props.stelle, key)
      const [erste] = antworten
      const einheitlich = antworten.length > 1 && antworten.every((a) => a.stand === erste!.stand && a.worte === erste!.worte)
      return {
        key,
        name: key === 'parlament' && props.stelle !== 'bund' ? DE.landtag : DE.stationen[key],
        mark,
        worte: DE.stand[mark],
        antworten: (einheitlich ? [erste!] : antworten).map(({ frage, stand, worte }) => ({ key: frage, name: einheitlich ? DE.alleFragen : VISION_FRAGEN[frage], stand, worte })),
      }
    }),
    { key: 'gesetzblatt', name: DE.stationen.gesetzblatt, mark: 'ja', text: DE.gesetzblatt },
    { key: 'lizenz', name: DE.stationen.lizenz, mark: lizenz.stand, worte: lizenz.label ?? DE.lizenz[lizenz.stand], text: lizenz.worte },
  ]
})
const gezeigt = computed(() => (props.spalte ? teile.value.filter((t) => t.key === props.spalte) : teile.value))
const stellenName = computed(() => VISION_STELLEN.find((s) => s.key === props.stelle)!.name)
const adressen = computed(() => (props.stelle === 'bund' ? BUND_ADDRESS_LIST : landAddressList(props.stelle)).map((a) => ({ label: a.label, href: a.href, external: true as const })))
</script>

<template>
  <div class="grid gap-x-10 gap-y-6" :class="!spalte && '@[44rem]:grid-cols-2'">
    <section v-for="t in gezeigt" :key="t.key">
      <h4 class="font-sans text-sm text-ink-secondary">
        <span class="font-semibold text-ink"><template v-if="spalte">{{ stellenName }} ·&nbsp;</template>{{ t.name }}</span><template v-if="t.worte">: {{ t.worte }}</template>
      </h4>
      <dl v-if="t.antworten" class="mt-3" :class="spalte ? 'space-y-2.5' : 'space-y-2'">
        <div v-for="a in t.antworten" :key="a.key" :class="spalte && 'grid gap-x-6 @[44rem]:grid-cols-[17.5rem_minmax(0,1fr)]'">
          <dt class="flex items-start gap-2.5 font-medium text-ink">
            <VisionMark :mark="a.stand" class="mt-[0.3125rem]" />
            <span>{{ a.name }}<span class="sr-only"> {{ DE.antwort[a.stand] }}</span></span>
          </dt>
          <dd class="pl-8.5" :class="spalte && '@[44rem]:pl-0'">{{ a.worte }}</dd>
        </div>
      </dl>
      <p v-else class="mt-2">{{ t.text }}</p>
    </section>
    <div v-if="!spalte" class="@[44rem]:col-span-2">
      <LinkRow :links="[{ label: DE.liste, to: visionListHref(stelle) }]" />
      <LinkRow :links="adressen" />
    </div>
  </div>
</template>
