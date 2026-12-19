<!--
  How a Landtag motion's page is read (19.12.2026, branch review): the
  „Methode" in the credit line under „Im Landtag" (`LandAntragPage`). A `<dl>`
  in the caller's `prose-flow`, the term the answer itself
  (docs/decisions/ui.md, „A method text is the credit line in full
  sentences"). The entry on the tie only where the monitor made it
  (`LandAntragJoin.by` 'route' or 'key'); where the register names the
  Landesgesetzblatt itself it is the register's, and no entry claims it.
-->
<script setup lang="ts">
import type { LandAntragJoin } from '#shared/types'

defineProps<{
  /** How the motion was tied to its law, or null where it is tied to none. */
  by: LandAntragJoin['by'] | null
}>()
</script>

<template>
  <dl>
    <div>
      <dt>Die Angaben sind aus dem Register des Landtags</dt>
      <dd>
        Titel, Nummer, Tag der Einbringung, Ausschuss und Stand, wie das
        Register sie nennt, und die Klubs, wo es sie nennt. Abgeordnete nennt
        der Monitor nicht. Den Text des Antrags zeigt er nicht; er steht im
        Register.
      </dd>
    </div>
    <div v-if="by === 'route'">
      <dt>Das Landesgesetzblatt hat der Monitor zugeordnet</dt>
      <dd>
        Das Rechtsinformationssystem nennt beim Landesgesetzblatt die Nummer
        dieses Antrags; über sie verbindet der Monitor beide.
      </dd>
    </div>
    <div v-else-if="by === 'key'">
      <dt>Das Landesgesetzblatt hat der Monitor zugeordnet</dt>
      <dd>
        Das Rechtsinformationssystem nennt beim Landesgesetzblatt den Bericht
        des Ausschusses, den auch das Register bei diesem Antrag nennt; über
        ihn verbindet der Monitor beide. Wo zwei Anträge denselben Bericht
        nennen, ordnet er keinen zu.
      </dd>
    </div>
  </dl>
</template>
