<!--
  How the drafts an Antrag or a committee's motion carries were matched to
  it — the „Methode" behind the credit line of the motion's frame, where
  its row „Ministerialentwurf" / „Ministerialentwürfe" names them
  (`EntwurfFrame`, 05.12.2026). Until then the motion's page said only
  „… über den Wortlaut zugeordnet" and not how much of each draft stands in
  it. The draft's page says the same from its side
  (`MethodAntragZuordnung`); the shared words are `itemKind.ts`'s.

  A `<dl>` in the caller's `prose-flow`, the term the answer itself
  (docs/decisions/ui.md, „A method text is the credit line in full
  sentences").
-->
<template>
  <dl>
    <div>
      <dt>{{ MOTION_MATCH_TERM_DE }}</dt>
      <dd>
        {{ MOTION_MATCH_NO_LINK_DE }}
        {{ carriedSharesDe(shares) }}
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import type { CarriedDraftsView } from '~/utils/entwurfFrame'
import { MOTION_MATCH_NO_LINK_DE, MOTION_MATCH_TERM_DE, carriedSharesDe } from '~/utils/itemKind'

/** Each draft the motion carries, with its shares (`carriedDraftsDe`). */
defineProps<{ shares: CarriedDraftsView['shares'] }>()
</script>
