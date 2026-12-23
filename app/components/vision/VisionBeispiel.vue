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
import { visionOpenAt, type VisionMarkKind, type VisionZeile } from '~/utils/visionMarks'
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
  adresse: key,
  key,
  name: VISION_FRAGEN[key],
  zellen: VISION_BEISPIEL_STATIONEN.map((s) => {
    const { stand, heute, ziel, form } = VISION_BEISPIEL[key][s.key]
    if (ansicht.value === 'ziel') return { mark: stand ? 'ja' : 'entfaellt', worte: `${FORM.ziel}: ${ziel}` }
    return stand ? { mark: stand, worte: `${form ?? FORM.form[stand]}: ${heute}` } : { mark: null, worte: FORM.betrifftNicht }
  }),
})))

const route = useRoute()
const offen = computed(() => visionOpenAt(route.query[VISION_QUESTION_PARAM], Object.keys(VISION_FRAGEN), VISION_BEISPIEL_STATIONEN.map((s) => s.key)))
</script>

<template>
  <div>
    <p v-for="e in DE.einstieg" :key="e" class="mt-3 leading-relaxed text-ink-secondary">{{ e }}</p>

    <TableFrame class="mt-6">
      <div class="border-b border-hairline px-5 pt-4 pb-3">
        <h3 class="card-heading">{{ DE.tabelle }}</h3>
        <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ DE.erklaerung }}</p>
        <ListTabs v-model="ansicht" :options="ANSICHTEN" :group-label="FORM.ansicht" class="mt-2" />
        <VisionLegende :eintraege="legende" class="mt-3" />
      </div>
      <VisionMatrix :caption="`${FORM.caption}, ${ansicht === 'heute' ? 'heute' : 'im Ziel'}`" :namen="FORM.frage" :spalten="VISION_BEISPIEL_STATIONEN" :zeilen="zeilen" :param="VISION_QUESTION_PARAM" :offen="offen" breit>
        <template #panel="{ zeile, spalte }">
          <VisionFrageDetail :frage="zeile.key" :spalte="spalte" />
        </template>
      </VisionMatrix>
    </TableFrame>
    <p class="mt-3 text-sm leading-relaxed text-ink-secondary">{{ DE.notiz[ansicht] }}</p>
    <p class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ DE.fakten }}</p>

    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.antwort.heading }}</h3>
    <p class="mt-2 leading-relaxed text-ink-secondary">{{ DE.antwort.text }}</p>
    <dl class="mt-4 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
      <div v-for="z in DE.antwort.zeilen" :key="z.wer" class="grid gap-x-8 gap-y-1.5 px-5 py-4 leading-relaxed sm:grid-cols-2 lg:grid-cols-[13.5rem_minmax(0,1fr)_minmax(0,1fr)]">
        <dt class="font-semibold text-ink sm:col-span-full lg:col-span-1">{{ z.wer }}</dt>
        <dd class="text-ink">{{ z.was }}</dd>
        <dd class="text-ink-secondary"><span class="font-semibold text-ink">{{ z.dann[0] }}</span>{{ z.dann[1] }}</dd>
      </div>
    </dl>
    <p class="mt-3 leading-relaxed text-ink-secondary">
      {{ DE.antwort.danach.before }}<ExternalLink :href="DE.antwort.danach.link.href" class="link-inline">{{ DE.antwort.danach.link.label }}</ExternalLink>{{ DE.antwort.danach.after }}
    </p>

    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.lueckenHeading }}</h3>
    <dl class="mt-3 grid gap-x-8 gap-y-4 md:grid-cols-3">
      <div v-for="l in DE.luecken" :key="l.lead">
        <dt class="font-semibold text-ink">{{ l.lead }}</dt>
        <dd class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ l.text }}</dd>
      </div>
    </dl>
    <p class="mt-6 leading-relaxed text-ink-secondary">{{ DE.gut }}</p>
  </div>
</template>
