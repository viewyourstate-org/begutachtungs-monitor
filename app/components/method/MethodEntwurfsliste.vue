<!--
  What the list of drafts leaves out by design and how a row gets its span —
  the „Methode" at the foot of each level's list (14.11.2026). The list's
  notes say only what is true of the list now (docs/decisions.md, „The
  list's notes"); what holds always is here.

  Since the lists were split by level (10.12.2026) each item stands only on
  a list it is true of: the Vorlagen and Anträge on the Bund's, the Länder's
  span on theirs, Salzburg's budget laws where Salzburg is listed. A
  sentence true on one page and false on another is the fault to avoid.

  A `<dl>` in the caller's `prose-flow`, each term the answer itself
  (docs/decisions.md, „A method text is the credit line in full sentences").
-->
<script setup lang="ts">
import type { LandCode } from '#shared/types'

const props = defineProps<{
  /** The Bund's rows are in the list. */
  bund: boolean
  /** The Länder whose rows are in the list. */
  laender: readonly LandCode[]
}>()

const laenderListed = computed(() => props.laender.length > 0)
/* Salzburg's laws are the Länder's that say „ohne Begutachtung" (`OHNE_LANDS`). */
const salzburgListed = computed(() => props.laender.includes('sbg'))
</script>

<template>
  <dl>
    <div v-if="bund || salzburgListed">
      <dt>Budgetgesetze stehen nicht unter den Gesetzen ohne Entwurf</dt>
      <dd>
        <template v-if="bund && salzburgListed">Beim Bund wie in Salzburg</template><template
          v-else-if="bund"
        >Beim Bund</template><template v-else>In Salzburg</template>: Sie entstehen im Budgetverfahren.
      </dd>
    </div>
    <!-- What the one-line note above the rows names (`withoutDraftGapDe`,
         16.11.2026): the states it means, and where the Anträge stand.
         The Bund's rows only. -->
    <div v-if="bund">
      <dt>Vorlagen und Anträge ohne Entwurf stehen nicht in jedem Stand in der Liste</dt>
      <dd>
        Regierungsvorlagen des Bundes ohne Entwurf, Ausschussanträge und
        Gesetzesanträge aus dem Bundesrat stehen in der Liste, solange eine
        Stellungnahme zu ihnen möglich ist, und wieder, sobald ihr Gesetz
        kundgemacht ist. Dazwischen fehlen sie: beschlossen und noch nicht
        kundgemacht, abgelehnt, zurückgezogen, miterledigt oder mit der
        Gesetzgebungsperiode verfallen. Initiativanträge stehen in jedem Stand
        unter „Alle Initiativanträge“, die offenen auch unter „Stellungnahme
        möglich“.
      </dd>
    </div>
    <div>
      <dt>In welchem Zeitraum eine Zeile steht</dt>
      <dd>
        <template v-if="laenderListed">
          Ein Entwurf eines Landes steht in dem Zeitraum, in dem seine
          Begutachtung begann, ein Landesgesetz in dem seiner Kundmachung<template v-if="bund">;
            beim Bund zählt die Gesetzgebungsperiode, der das Parlament oder das RIS
            einen Entwurf oder ein Gesetz zuordnet</template>.
        </template>
        <template v-else>
          Es zählt die Gesetzgebungsperiode, der das Parlament oder das RIS
          einen Entwurf oder ein Gesetz zuordnet.
        </template>
      </dd>
    </div>
    <!-- „Eigener Zeitraum" (18.11.2026, `rowDay`): the day each row is cut by,
         and the one limit a team splitting its review by weeks needs to know. -->
    <div>
      <dt>„Eigener Zeitraum“ zählt ab dem Beginn der Begutachtung</dt>
      <dd>
        Für jeden Entwurf zählt der Tag, an dem seine Begutachtung begann, für
        ein Gesetz ohne Entwurf der Tag seiner Kundmachung. Wann ein Entwurf
        online ging, kennt der Monitor nicht: Meist ist es derselbe
        Tag<template v-if="laenderListed">, ein Land kann einen Entwurf aber auch später
          einstellen</template>.
      </dd>
    </div>
    <div>
      <dt>Was jede Quelle veröffentlicht</dt>
      <dd>
        Das und wie weit der Monitor ihr folgt, steht in der
        <NuxtLink to="/datenlage" class="link-inline">Datenlage</NuxtLink>.
      </dd>
    </div>
  </dl>
</template>
