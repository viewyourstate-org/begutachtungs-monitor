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
  says how.

  Only the route that carries the draft (`carriesDraft`) comes here: the
  frame names that one alone. Where an Antrag carries only a part, the
  sentence stays in the body (`MotionPathNote`), because there it changes
  what the section says, not how it was found.
-->
<template>
  <dl>
    <div>
      <dt>Die Zuordnung ist von uns, über den Wortlaut</dt>
      <dd>
        Einen Verweis zwischen Entwurf und Antrag führt das Parlament nicht.
        {{ sharePercentDe(path.draftShare) }} des Entwurfstexts stehen wörtlich im Antrag.
        <template v-if="antragIsLarger">
          Der Antrag („{{ path.motion.title }}“) enthält darüber hinaus weitere Änderungen.
        </template>
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import type { MotionPath } from '#shared/types'
import { sharePercentDe } from '#shared/utils/motionPath'

const props = defineProps<{ path: MotionPath }>()

/** The Antrag holds much more than this draft (159/ME in the Gewaltschutzgesetz 2019). */
const antragIsLarger = computed(() => props.path.motionShare < 0.5)
</script>
