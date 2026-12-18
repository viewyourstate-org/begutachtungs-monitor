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
        wurde, in einer Zeile mit seinem Gesetz. Unter „Ohne Entwurf“ steht
        jeder Initiativantrag, dessen Text auf keinen Entwurf in Begutachtung
        zurückgeht, auch offen, abgelehnt oder zurückgezogen; einer, der
        Gesetz wurde, nach der Einordnung seines Gesetzes. Ob ein Antrag auf
        einen Entwurf zurückgeht, hat der Monitor für die XXVI. bis XXVIII.
        GP erfasst; in einer anderen Periode stehen unter „Ohne Entwurf“ nur
        die Anträge, die Gesetz wurden.
      </dd>
    </div>
    <!-- „Eingebracht von" (18.12.2026, maintainer's decision): the kinds,
         OR, what each holds, the value selects, and where the Klubs come
         from. One paragraph for the one control. -->
    <div v-if="bund">
      <dt>„Eingebracht von“: Ministerien, Klubs, Ausschüsse</dt>
      <dd>
        Unter „Ministerien“ steht, was von der Regierung kommt: jeder Entwurf
        eines Ministeriums, was auch aus ihm wurde, eine Regierungsvorlage
        ohne Entwurf, ein Gesetz aus einer Regierungsvorlage und ein
        Staatsvertrag. Unter „Klubs“ steht, was ein Initiativantrag ist oder
        als einer ins Parlament kam, unter „Ausschüsse“, was ein Antrag eines
        Ausschusses ist oder als einer kam. Ein Ministerialentwurf, dessen
        Text als Antrag ins Parlament kam, steht unter beiden Arten. Mehrere
        angekreuzt heißt: unter einer von ihnen. Ein Gesetzesantrag des
        Bundesrates steht nur, wenn nichts angekreuzt ist. Ein Ministerium
        engt nur „Ministerien“ ein, eine Auswahl von Klubs nur „Klubs“.
        Einen Initiativantrag bringen Abgeordnete ein, nicht Klubs. Der
        Monitor nennt die Klubs dieser Abgeordneten, wie die Liste des
        Parlaments sie zum Antrag führt; „eingebracht von NEOS, ÖVP und SPÖ“
        heißt: von Abgeordneten dieser Klubs. Eine Auswahl nimmt, was genau
        diese Klubs gemeinsam eingebracht haben, nicht einen Teil von ihnen
        und nicht mehr Klubs. Bei einem Ausschussantrag nennt der Monitor den
        Ausschuss; für ihn verzeichnet das Parlament keine Klubs.
      </dd>
    </div>
    <!-- „Eingebracht von" on a list of the Länder (18.12.2026,
         `facetsStanding`, `LAND_ROUTE_IN_RIS`): what each kind holds, where
         the route comes from and whose laws stand under neither. -->
    <div v-if="laenderListed">
      <dt>„Eingebracht von“: Landesregierung und Klubs</dt>
      <dd>
        Unter „Landesregierung“ stehen die Entwürfe des Landes und die
        Landesgesetze, die als Regierungsvorlage in den Landtag kamen, unter
        „Klubs“ die Landesgesetze, die als Antrag kamen. Woher ein Gesetz kam,
        liest der Monitor aus dem RIS. Für Kärnten, Niederösterreich und Tirol
        nennt das RIS es nicht, für Wien nur bei Anträgen, für Oberösterreich
        seit 2024 nicht; solche Gesetze stehen unter keiner der beiden
        Auswahlen. Ob der Text eines Entwurfs des Landes als Antrag in den
        Landtag kam, erfasst der Monitor nicht. Anträge, die noch im Landtag
        liegen oder abgelehnt wurden, stehen noch nicht in der Liste.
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
