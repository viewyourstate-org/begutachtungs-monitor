<script setup lang="ts">
import type { MotionPath } from '#shared/types'
import { motionPagePath, carriesDraft, routeWordDe, sharePercentDe } from '#shared/utils/motionPath'
import { bgblShort, formatDateDe } from '#shared/utils/format'

/**
 * The motion route — an Initiativantrag (30.09.2026) or, since 04.12.2026,
 * the committee's own motion (`routeWordDe`) — under the frame of „Die
 * Regierungsvorlage" on a draft that has none.
 *
 * TWO STRENGTHS. Where the Antrag carries most of the draft (`carriesDraft`)
 * the route is the draft's: the frame names it („Keine Regierungsvorlage –
 * als … eingebracht" and the Antrag's row) and „Methode" in its credit line
 * says how it was matched (`MethodAntragZuordnung`, 04.12.2026; until then a
 * paragraph here, where it read as a warning rather than as the frame's
 * proof). Where it carries only a part (XXVIII/6/ME: 3 % of the draft), the
 * frame keeps saying what it says without a Vorlage, and the two sentences
 * here say which Antrag carried the part and how it was matched: there they
 * change what the section says, not only how it was found.
 *
 * AND WHEN. Either way, where it applies, the Antrag was filed while the
 * Begutachtung still ran. Temporal, never causal: the page says WHEN, not
 * why, and not what the Stellungnahmen could have changed (framing rule).
 */
const props = defineProps<{
  path: MotionPath
  gp: string
  deadline: string | null
}>()

const partial = computed(() => !carriesDraft(props.path))
/* The motion's page in the monitor (22.12.2026), which carries Parliament's link itself. */
const to = computed(() => motionPagePath(props.gp, props.path))
</script>

<template>
  <div class="space-y-2">
    <template v-if="partial">
      <p class="text-sm text-ink">
        Ein Teil dieses Gesetzestexts kam als
        <NuxtLink :to="to" class="link-inline">{{ routeWordDe(path) }} {{ path.motion.citation }}</NuxtLink>
        ins Parlament und ist kundgemacht: {{ bgblShort(path.motion.bgblNumber) }}<template v-if="path.motion.bgblDate">, {{ formatDateDe(path.motion.bgblDate) }}</template>.
      </p>
      <p class="text-sm text-ink-secondary">
        Zugeordnet über den Wortlaut – einen Verweis zwischen Entwurf und Antrag
        führt das Parlament nicht: Der Antrag steht zu {{ sharePercentDe(path.motionShare) }}
        wörtlich in diesem Entwurf, umfasst aber nur einen Teil davon
        ({{ sharePercentDe(path.draftShare) }} des Entwurfstexts).
      </p>
    </template>
    <p v-if="path.duringFrist" class="text-sm text-ink-secondary">
      Eingebracht wurde der Antrag am {{ formatDateDe(path.motion.einlangen) }}, noch
      während der Begutachtung<template v-if="deadline"> – die Frist für
        Stellungnahmen lief bis {{ formatDateDe(deadline) }}</template>.
    </p>
  </div>
</template>
