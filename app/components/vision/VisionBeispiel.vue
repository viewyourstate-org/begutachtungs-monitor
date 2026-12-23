<script setup lang="ts">
/**
 * The example on `/vision`: one law of one Land, its story, the seven
 * questions at each of its stations (`VisionMatrix`) and what became of the
 * Stellungnahmen.
 *
 * HEUTE AND ZIEL IN ONE PLACE: a switch over the table draws the same cells
 * as they are and as they would be. It is client state and no address: it
 * changes the picture, not what the page holds, and an opened row says both
 * at once, so without JavaScript nothing is missing.
 */
import { VISION_QUESTION_PARAM } from '#shared/utils/visionAddress'
import { VISION_FRAGEN, type VisionFrage } from '~/utils/visionBestand'
import { VISION_BEISPIEL, VISION_BEISPIEL_DE as DE, VISION_BEISPIEL_STATIONEN } from '~/utils/visionBeispiel'
import { visionOpenRow, type VisionMarkKind, type VisionZeile } from '~/utils/visionMarks'
import { VISION_FORM_DE as FORM } from '~/utils/visionTexte'

type Ansicht = 'heute' | 'ziel'
const ansicht = ref<Ansicht>('heute')
const ANSICHTEN: { value: Ansicht; label: string }[] = [
  { value: 'heute', label: FORM.heute },
  { value: 'ziel', label: FORM.ziel },
]
const eintraege = (legende: Partial<Record<VisionMarkKind, string>>) => (Object.keys(legende) as VisionMarkKind[]).map((mark) => ({ mark, label: legende[mark]! }))
const legende = computed(() => eintraege(ansicht.value === 'heute' ? FORM.legendeHeute : FORM.legendeZiel))

const zeilen = computed(() => (Object.keys(VISION_FRAGEN) as VisionFrage[]).map((key): VisionZeile<VisionFrage> => ({
  id: `frage-${key}`,
  key,
  name: VISION_FRAGEN[key],
  zellen: VISION_BEISPIEL_STATIONEN.map((s) => {
    const { stand, heute, ziel, form } = VISION_BEISPIEL[key][s.key]
    if (ansicht.value === 'ziel') return { mark: stand ? 'ja' : 'entfaellt', worte: `${FORM.ziel}: ${ziel}` }
    return stand ? { mark: stand, worte: `${form ?? FORM.form[stand]}: ${heute}` } : { mark: null, worte: FORM.betrifftNicht }
  }),
})))

const route = useRoute()
const offen = computed(() => visionOpenRow(route.query[VISION_QUESTION_PARAM], zeilen.value.map((z) => z.id)))
</script>

<template>
  <div>
    <p v-for="e in DE.einstieg" :key="e" class="mt-3 max-w-prose leading-relaxed text-ink-secondary">{{ e }}</p>

    <TableFrame class="mt-6">
      <div class="border-b border-hairline px-4 pt-4 pb-3">
        <h3 class="card-heading">{{ DE.tabelle }}</h3>
        <p class="mt-1 max-w-prose text-sm leading-relaxed text-ink-secondary">{{ DE.erklaerung }}</p>
        <ListTabs v-model="ansicht" :options="ANSICHTEN" :group-label="FORM.ansicht" class="mt-2" />
        <VisionLegende :eintraege="legende" class="mt-3" />
      </div>
      <VisionMatrix :caption="`${FORM.caption}, ${ansicht === 'heute' ? 'heute' : 'im Ziel'}`" :namen="FORM.frage" :spalten="VISION_BEISPIEL_STATIONEN" :zeilen="zeilen" :param="VISION_QUESTION_PARAM" :offen="offen" breit>
        <template #panel="{ zeile }">
          <VisionFrageDetail :frage="zeile.key" />
        </template>
      </VisionMatrix>
    </TableFrame>
    <p class="mt-3 max-w-prose text-sm leading-relaxed text-ink-secondary">{{ DE.notiz[ansicht] }}</p>
    <p class="mt-2 max-w-prose text-sm leading-relaxed text-ink-secondary">{{ DE.fakten }}</p>

    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.antwort.heading }}</h3>
    <p class="mt-2 max-w-prose leading-relaxed text-ink-secondary">{{ DE.antwort.text }}</p>
    <dl class="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
      <div v-for="z in DE.antwort.zeilen" :key="z.wer" class="grid gap-x-6 gap-y-1 px-5 py-3 text-sm leading-relaxed sm:grid-cols-[12rem_minmax(0,1fr)_minmax(0,1fr)]">
        <dt class="font-semibold text-ink">{{ z.wer }}</dt>
        <dd class="text-ink-secondary">{{ z.was }}</dd>
        <dd class="text-ink">{{ z.dann }}</dd>
      </div>
    </dl>
    <p class="mt-3 max-w-prose leading-relaxed text-ink-secondary">
      {{ DE.antwort.danach.before }}<ExternalLink :href="DE.antwort.danach.link.href" class="link-inline">{{ DE.antwort.danach.link.label }}</ExternalLink>{{ DE.antwort.danach.after }}
    </p>

    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.lueckenHeading }}</h3>
    <dl class="mt-3 grid gap-x-8 gap-y-4 md:grid-cols-3">
      <div v-for="l in DE.luecken" :key="l.lead">
        <dt class="font-semibold text-ink">{{ l.lead }}</dt>
        <dd class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ l.text }}</dd>
      </div>
    </dl>
    <p class="mt-6 max-w-prose leading-relaxed text-ink-secondary">{{ DE.gut }}</p>
  </div>
</template>
