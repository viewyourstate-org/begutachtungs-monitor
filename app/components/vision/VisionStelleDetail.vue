<script setup lang="ts">
/**
 * What an opened cell of the overview on `/vision` says: what one publisher
 * answers at one station, question by question; for the Gesetzblatt what
 * holds for all ten, after a gap of its own, for the licence its words. Without a
 * station (`spalte` null) the whole row: every station, two abreast, and the
 * publisher's own pages, so a reader can look for themselves, after the way
 * to its checklist on the third part. A question
 * without a gap keeps its mark and its words too, so a Land that is sent its
 * row sees what it does publish as well as what is missing. Questions
 * answered in the same words, as by a register closed to programs, stand
 * together, and the words once.
 */
import { BUND_ADDRESS_LIST, landAddressList } from '#shared/utils/quellenAdressen'
import type { VisionStelle } from '#shared/utils/visionAddress'
import { VISION_BESTAND, VISION_FRAGEN, VISION_STATIONEN, VISION_STELLEN, visionAntworten, visionStand, type VisionAntwort, type VisionFrage } from '~/utils/visionBestand'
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
  antworten?: { fragen: { key: VisionFrage; name: string }[]; stand: VisionAntwort; worte: string }[]
  text?: string
}
const teile = computed((): Teil[] => {
  const { lizenz, gesetzblatt } = VISION_BESTAND[props.stelle]
  const blatt = gesetzblatt ? 'teils' as const : 'ja' as const
  return [
    ...VISION_STATIONEN.map((key): Teil => {
      const mark = visionStand(props.stelle, key)
      const antworten: Teil['antworten'] = []
      for (const { frage, stand, worte } of visionAntworten(props.stelle, key)) {
        const gleiche = antworten.find((a) => a.stand === stand && a.worte === worte)
        const eintrag = { key: frage, name: VISION_FRAGEN[frage] }
        if (gleiche) gleiche.fragen.push(eintrag)
        else antworten.push({ fragen: [eintrag], stand, worte })
      }
      return {
        key,
        name: key === 'parlament' && props.stelle !== 'bund' ? DE.landtag : DE.stationen[key],
        mark,
        worte: DE.stand[mark],
        antworten,
      }
    }),
    { key: 'gesetzblatt', name: DE.stationen.gesetzblatt, mark: blatt, worte: DE.stand[blatt], text: [gesetzblatt, DE.gesetzblatt].filter(Boolean).join(' ') },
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
        <div v-for="a in t.antworten" :key="a.fragen[0]!.key" :class="spalte && 'grid gap-x-6 @[44rem]:grid-cols-[17.5rem_minmax(0,1fr)]'">
          <dt v-for="f in a.fragen" :key="f.key" class="flex items-start gap-2.5 font-medium text-ink">
            <VisionMark :mark="a.stand" class="mt-[0.3125rem]" />
            <span>{{ f.name }}<span class="sr-only"> {{ DE.antwort[a.stand] }}</span></span>
          </dt>
          <dd class="pl-8.5" :class="spalte && '@[44rem]:col-start-2 @[44rem]:row-start-1 @[44rem]:pl-0'" :style="spalte && a.fragen.length > 1 ? { gridRowEnd: `span ${a.fragen.length}` } : undefined">{{ a.worte }}</dd>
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
