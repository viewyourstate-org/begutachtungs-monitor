<script setup lang="ts">
import type { MotionPath } from '#shared/types'
import { motionUrl, carriesDraft, routeWordDe, sharePercentDe } from '#shared/utils/motionPath'
import { bgblShort, formatDateDe } from '#shared/utils/format'

/**
 * The motion route — an Initiativantrag (30.09.2026) or, since 04.12.2026,
 * the committee's own motion (`routeWordDe`) — under „Die Regierungsvorlage"
 * on a draft that has none.
 *
 * THREE SENTENCES, each a fact the reader can check: which Antrag carried
 * the text and where it was promulgated; how that was matched — by wording,
 * because no pointer in the data connects the two, with the share that
 * matched; and, where it applies, that the Antrag was filed while the
 * Begutachtung still ran. Temporal, never causal: the page says WHEN, not
 * why, and not what the Stellungnahmen could have changed (framing rule).
 *
 * TWO STRENGTHS. Where the Antrag carries most of the draft (`carriesDraft`)
 * the route is the draft's; where it carries only a part (XXVIII/6/ME: 3 % of
 * the draft), the sentence says „ein Teil" and the rest of the section keeps
 * saying what it says without a Vorlage.
 *
 * WITHOUT THE LEAD (04.12.2026). Where the station frame names the Antrag
 * (`lead: false`), the frame states the first sentence and „Methode" in its
 * credit line the second (`MethodAntragZuordnung`): under the line as a
 * paragraph of its own it read as a warning rather than as the frame's
 * proof. Only the Einlangen during the Frist is left here.
 */
const props = withDefaults(defineProps<{
  path: MotionPath
  gp: string
  deadline: string | null
  lead?: boolean
}>(), { lead: true })

const carries = computed(() => carriesDraft(props.path))
const url = computed(() => motionUrl(props.gp, props.path))
/** The Antrag holds much more than this draft (159/ME in the Gewaltschutzgesetz 2019). */
const antragIsLarger = computed(() => props.path.motionShare < 0.5)
</script>

<template>
  <div>
    <p v-if="lead" class="text-sm text-ink" :class="carries ? 'font-medium' : ''">
      <template v-if="carries">Der Gesetzestext kam nicht als Regierungsvorlage ins Parlament, sondern als</template>
      <template v-else>Ein Teil dieses Gesetzestexts kam als</template>
      <ExternalLink :href="url" class="link-inline">{{ routeWordDe(path) }} {{ path.motion.citation }}</ExternalLink>
      <template v-if="!carries"> ins Parlament</template>
      und ist kundgemacht: {{ bgblShort(path.motion.bgblNumber) }}.
    </p>
    <p v-if="lead" class="mt-2 text-sm text-ink-secondary">
      Zugeordnet über den Wortlaut – einen Verweis zwischen Entwurf und Antrag
      führt das Parlament nicht:
      <template v-if="carries">
        {{ sharePercentDe(path.draftShare) }} des Entwurfstexts stehen wörtlich im Antrag.
        <template v-if="antragIsLarger">
          Der Antrag („{{ path.motion.title }}“) enthält darüber hinaus weitere Änderungen.
        </template>
      </template>
      <template v-else>
        Der Antrag steht zu {{ sharePercentDe(path.motionShare) }} wörtlich in diesem
        Entwurf, umfasst aber nur einen Teil davon ({{ sharePercentDe(path.draftShare) }}
        des Entwurfstexts).
      </template>
    </p>
    <p v-if="path.duringFrist" class="text-sm text-ink-secondary" :class="lead ? 'mt-2' : ''">
      Eingebracht wurde der Antrag am {{ formatDateDe(path.motion.einlangen) }}, noch
      während der Begutachtung<template v-if="deadline"> – die Frist für
        Stellungnahmen lief bis {{ formatDateDe(deadline) }}</template>.
    </p>
  </div>
</template>
