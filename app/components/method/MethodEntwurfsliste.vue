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
    <!-- The Bund's laws no draft's row holds (10.12.2026, `others`): rows
         under „Alle Arten", so that every law with a page is found in the
         list; the one gap is said here. -->
    <div v-if="bund">
      <dt>Budgetgesetze und „Begutachtung nicht feststellbar“ stehen nur unter „Alle Arten“</dt>
      <dd>
        Budgetgesetze entstehen im Budgetverfahren. Bei einem Gesetz mit
        „Begutachtung nicht feststellbar“
        lässt sich aus den Quellen nicht belegen, ob ihm ein
        Ministerialentwurf in Begutachtung vorausging. Unter den Gesetzen
        ohne Entwurf steht deshalb keines von beiden. Ein Bundesgesetz, zu
        dem das Parlament keinen Gegenstand führt, hat keine Zeile: Der
        Monitor hat keine Seite, auf die eine Zeile verweisen könnte. Ebenso
        fehlt ein Gesetz, solange eine Liste des Parlaments, die der Monitor
        für seine Prüfung braucht, gerade nicht abrufbar ist.
      </dd>
    </div>
    <div v-if="salzburgListed">
      <dt>Budgetgesetze stehen nicht unter den Gesetzen ohne Entwurf</dt>
      <dd>In Salzburg: Sie entstehen im Budgetverfahren.</dd>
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
    <!-- „Eingebracht von" (17.12.2026, `app/utils/movers.ts`): where the
         Klubs come from, what the governing Klubs' option collects (exactly
         their set, 18.12.2026) and by which period's government, its source,
         and what no option holds. -->
    <div v-if="bund">
      <dt>Wer einen Antrag eingebracht hat, steht so, wie das Parlament es verzeichnet</dt>
      <dd>
        Einen Initiativantrag bringen Abgeordnete ein, nicht Klubs. Der
        Monitor nennt die Klubs dieser Abgeordneten, wie die Liste des
        Parlaments sie zum Antrag führt; „eingebracht von NEOS, ÖVP und SPÖ“
        heißt: von Abgeordneten dieser Klubs. Bei einem Ausschussantrag nennt
        er den Ausschuss; für ihn verzeichnet das Parlament keine Klubs.
        Unter „Eingebracht von“ steht jeder Klub und jede Gruppe von Klubs,
        die einen Antrag der Gesetzgebungsperiode eingebracht haben. Eine
        Auswahl nennt die Klubs der Parteien, die zuletzt in der
        Gesetzgebungsperiode die Bundesregierung gebildet haben (laut
        Bundeskanzleramt, „Regierungen seit 1945“); sie nimmt die Anträge,
        die genau diese Klubs gemeinsam eingebracht haben, nicht die eines
        oder zweier von ihnen und nicht die, an denen weitere Klubs beteiligt
        sind, und das für jeden Antrag der Periode, auch aus der Zeit vor
        dieser Regierung. Ein
        Ministerialentwurf, dessen Text als
        Antrag ins Parlament kam, steht unter keiner Auswahl von
        „Eingebracht von“; seine Zeile nennt den Antrag, und der Antrag
        selbst steht unter seinen Klubs.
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
