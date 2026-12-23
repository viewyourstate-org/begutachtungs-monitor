<script setup lang="ts">
/**
 * An opened row of the overview on `/vision`: what one publisher answers at
 * each station, question by question, then the Gesetzblatt, which is the
 * same for all ten, and the licence. A question without a gap keeps its
 * mark and its words too, so a Land that is sent the row sees what it does
 * publish as well as what is missing. Where a station answers every
 * question in the same words, as a register closed to programs does, they
 * stand once, under „Alle Fragen". Last, the publisher's own pages, so
 * a reader can look for themselves.
 */
import { BUND_ADDRESS_LIST, landAddressList } from '#shared/utils/quellenAdressen'
import type { VisionStelle } from '#shared/utils/visionAddress'
import { VISION_BESTAND, VISION_FRAGEN, VISION_STATIONEN, visionAntworten, visionStand } from '~/utils/visionBestand'
import { VISION_UEBERBLICK_DE as DE } from '~/utils/visionTexte'

const props = defineProps<{ stelle: VisionStelle }>()

const stationen = computed(() => VISION_STATIONEN.map((key) => {
  const stand = visionStand(props.stelle, key)
  const antworten = visionAntworten(props.stelle, key)
  const [erste] = antworten
  const einheitlich = antworten.length > 1 && antworten.every((a) => a.stand === erste!.stand && a.worte === erste!.worte)
  return {
    key,
    name: key === 'parlament' && props.stelle !== 'bund' ? DE.landtag : DE.stationen[key],
    stand,
    worte: DE.stand[stand],
    antworten: (einheitlich ? [erste!] : antworten).map((a) => ({ ...a, name: einheitlich ? DE.alleFragen : VISION_FRAGEN[a.frage] })),
  }
}))
const lizenz = computed(() => VISION_BESTAND[props.stelle].lizenz)
const adressen = computed(() => (props.stelle === 'bund' ? BUND_ADDRESS_LIST : landAddressList(props.stelle)).map((a) => ({ label: a.label, href: a.href, external: true as const })))
</script>

<template>
  <div class="grid gap-x-10 gap-y-6 @[44rem]:grid-cols-2">
    <section v-for="s in stationen" :key="s.key">
      <h3 class="flex flex-wrap items-center gap-x-2 border-b border-hairline pb-1.5 font-sans text-sm font-semibold text-ink">
        <VisionMark :mark="s.stand" />
        {{ s.name }}
        <span class="font-normal text-ink-secondary">{{ s.worte }}</span>
      </h3>
      <dl class="mt-2 space-y-2">
        <div v-for="a in s.antworten" :key="a.frage" class="flex gap-2">
          <VisionMark :mark="a.stand" class="mt-1.5" />
          <div class="min-w-0">
            <dt class="font-medium text-ink">
              {{ a.name }}<span class="sr-only"> {{ DE.antwort[a.stand] }}</span>
            </dt>
            <dd>{{ a.worte }}</dd>
          </div>
        </div>
      </dl>
    </section>
    <section>
      <h3 class="flex items-center gap-2 border-b border-hairline pb-1.5 font-sans text-sm font-semibold text-ink">
        <VisionMark mark="ja" />
        {{ DE.stationen.gesetzblatt }}
      </h3>
      <p class="mt-2">{{ DE.gesetzblatt }}</p>
    </section>
    <section>
      <h3 class="flex flex-wrap items-center gap-x-2 border-b border-hairline pb-1.5 font-sans text-sm font-semibold text-ink">
        <VisionMark :mark="lizenz.stand" />
        {{ DE.stationen.lizenz }}
        <span class="font-normal text-ink-secondary">{{ lizenz.label ?? DE.lizenz[lizenz.stand] }}</span>
      </h3>
      <p class="mt-2">{{ lizenz.worte }}</p>
    </section>
    <LinkRow class="@[44rem]:col-span-2" :links="adressen" />
  </div>
</template>
