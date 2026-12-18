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
         wherever „Entwurf" holds all (18.12.2026; under „Alle Arten" until
         then), so that every law with a page is found in the list; the one
         gap is said here. -->
    <div v-if="bund">
      <dt>Budgetgesetze und „Begutachtung nicht feststellbar“ stehen nicht unter „Ohne Entwurf“</dt>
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
        Gesetzgebungsperiode verfallen. Initiativanträge und Staatsverträge
        stehen in jedem Stand in der Liste; ein Initiativantrag, der Gesetz
        wurde, in einer Zeile mit seinem Gesetz.
      </dd>
    </div>
    <!-- „Eingebracht von" (17.12.2026, Klubs only since 18.12.2026,
         `app/utils/movers.ts`): where the Klubs come from, what a set
         collects, and where a draft carried by an Antrag stands. Chosen
         under „Klubs" beside „Ministerien" since 18.12.2026
         (`byKindsStanding`), one or the other. -->
    <div v-if="bund">
      <dt>Wer einen Antrag eingebracht hat, steht so, wie das Parlament es verzeichnet</dt>
      <dd>
        Einen Initiativantrag bringen Abgeordnete ein, nicht Klubs. Der
        Monitor nennt die Klubs dieser Abgeordneten, wie die Liste des
        Parlaments sie zum Antrag führt; „eingebracht von NEOS, ÖVP und SPÖ“
        heißt: von Abgeordneten dieser Klubs. Bei einem Ausschussantrag nennt
        er den Ausschuss; für ihn verzeichnet das Parlament keine Klubs.
        Unter „Klubs“ steht jeder Klub und jede Gruppe von Klubs,
        die einen Antrag der Gesetzgebungsperiode eingebracht haben. Eine
        Auswahl nimmt die Initiativanträge, die genau diese Klubs gemeinsam
        eingebracht haben, nicht die eines Teils von ihnen und nicht die, an
        denen weitere Klubs beteiligt sind. Zeilen, die unter „Eingebracht
        als“ einen anderen angekreuzten Weg nahmen, bleiben stehen. Ausgewählt
        wird nach Ministerium oder nach Klubs, nicht nach beidem. Die Klubs
        gibt es nur, wo Initiativanträge Zeilen der Liste sind: wenn bei
        „Entwurf“ nichts oder „Ohne Entwurf“ gewählt ist. Ein
        Ministerialentwurf, dessen Text als Initiativantrag ins Parlament
        kam, steht unter den Klubs, die diesen Antrag eingebracht haben.
      </dd>
    </div>
    <!-- The route on a list of the Länder (18.12.2026, `facetsStanding`):
         drawn only where it can apply, so the list says once why it is not
         elsewhere. -->
    <div v-if="laenderListed">
      <dt>„Eingebracht als“ gibt es nur unter „Ohne Entwurf“</dt>
      <dd>
        Ob ein Landesgesetz als Regierungsvorlage oder als Initiativantrag in
        den Landtag kam, nennt das RIS nicht für jedes Land. Die Auswahl
        steht deshalb nur bei den Gesetzen ohne Entwurf, die Salzburg
        belegt<template v-if="!salzburgListed">, und damit nicht auf dieser
          Liste</template>.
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
