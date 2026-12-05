<!--
  How the Antrag in „Die Regierungsvorlage" was matched to the draft — the
  „Methode" under the station frame where the frame names the Antrag
  (`view.viaMotion`, `RvStationSection`; 04.12.2026). Until then the
  sentence stood under the credit line as a paragraph of its own
  (`MotionPathNote`), where it read as a warning rather than as the proof of
  the frame's row.

  A `<dl>` in the caller's `prose-flow`, the term the answer itself
  (docs/decisions/ui.md, „A method text is the credit line in full
  sentences"): the line names „Zuordnung: Begutachtungs-Monitor", and this
  says how. The motion's own page says the same from its side
  (`MethodEntwurfZuordnung`); the shared words are `itemKind.ts`'s.

  Only the route that carries the draft (`carriesDraft`) comes here: the
  frame names that one alone. Where an Antrag carries only a part, the
  sentence stays in the body (`MotionPathNote`), because there it changes
  what the section says, not how it was found.

  Where the Antrag carries other consulted drafts too (`also`, 05.12.2026),
  it names them, linked, in place of „weitere Änderungen".
-->
<template>
  <dl>
    <div>
      <dt>{{ MOTION_MATCH_TERM_DE }}</dt>
      <dd>
        {{ MOTION_MATCH_NO_LINK_DE }}
        {{ sharePercentDe(path.draftShare) }} des Entwurfstexts stehen wörtlich im Antrag.
        <template v-if="others">
          {{ others.before }}<template v-for="(link, i) in others.links" :key="link.href">{{ i === 0 ? '' : i === others.links.length - 1 ? ' und ' : ', ' }}<NuxtLink :to="link.href" class="link-inline">{{ link.label }}</NuxtLink></template>{{ others.after }}
        </template>
        <template v-else-if="antragIsLarger">
          Der Antrag („{{ path.motion.title }}“) enthält darüber hinaus weitere Änderungen.
        </template>
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import type { MotionPath } from '#shared/types'
import { sharePercentDe } from '#shared/utils/motionPath'
import { MOTION_MATCH_NO_LINK_DE, MOTION_MATCH_TERM_DE, alsoCarriedDe } from '~/utils/itemKind'

const props = defineProps<{
  path: MotionPath
  /** The other consulted drafts the Antrag carries (`DraftDetail.motionAlsoCarries`). */
  also?: readonly { gp: string; inr: number }[]
}>()

/** The Antrag holds much more than this draft (159/ME in the Gewaltschutzgesetz 2019). */
const antragIsLarger = computed(() => props.path.motionShare < 0.5)
const others = computed(() => alsoCarriedDe(props.path.motion.title, props.also ?? []))
</script>
