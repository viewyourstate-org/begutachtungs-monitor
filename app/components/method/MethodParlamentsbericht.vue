<!--
  How the debates and the Parlamentskorrespondenz's articles at a step are
  read, whether the committee heard Auskunftspersonen (08.12.2026) and how
  it voted (26.12.2026): the „Methode" in the credit line under „Im
  Parlament" (`ParliamentStationSection`)
  and under an Anliegen's step that shows any of them. A `<dl>` in the caller's `prose-flow`, the term the answer itself
  (docs/decisions/ui.md, „A method text is the credit line in full
  sentences"). Each entry only where its thing is shown, so no sentence
  stands on a page it is not true of.
-->
<template>
  <dl>
    <div v-if="articles">
      <dt>Die Meldungen sind von der Parlamentskorrespondenz</dt>
      <dd>
        Datum und Titel, wie das Parlament sie schreibt; der Titel als Zitat.
        Eine Meldung behandelt oft mehrere Gegenstände, und ihr Titel kann von
        einem anderen sprechen. Der Link führt zu ihrem Abschnitt über diesen
        Gegenstand; hat der Abschnitt eine eigene Überschrift, steht sie unter
        dem Titel, außer der Titel sagt schon dasselbe oder die Meldung ließ sich
        gerade nicht lesen. An einem Schritt stehen die neuesten {{ ARTICLES_SHOWN }}; alle
        stehen auf der Seite des Gegenstands beim Parlament.
      </dd>
    </div>
    <div v-if="placed">
      <dt>Einige Meldungen hat der Monitor einem Schritt zugeordnet</dt>
      <dd>
        Die meisten ordnet der Verlauf des Parlaments selbst einem Schritt zu.
        Die übrigen ordnet der Monitor zu: „Neu im …ausschuss“ {{ arrivalAt }},
        sonst dem Schritt, den das erste der Wörter „Nationalrat“, „Bundesrat“
        oder „Ausschuss“ im Titel nennt, sonst dem Schritt, in dessen Zeitraum
        ihr Datum fällt. Was so keinem Schritt zuzuordnen ist, steht unter
        „{{ PARLIAMENT_RECORD_DE.unplacedTitle }}“.
      </dd>
    </div>
    <div v-if="debates">
      <dt>Die Wortmeldungen stehen im Verlauf des Parlaments</dt>
      <dd>
        In seiner Reihenfolge, mit dem Namen, wie das Parlament ihn schreibt,
        und dem Link auf die Seite der Person beim Parlament. Die
        Wortmeldungsart sagt, wie sich jemand zu Wort gemeldet hat, nicht, wie
        abgestimmt wurde. Protokoll und Video stehen beim Parlament; der
        Monitor verlinkt sie und liest sie nicht. Einen Namen zeigt der
        Monitor nur, wo das Parlament die Seite des Mitglieds verlinkt.
      </dd>
    </div>
    <div v-if="hearing">
      <dt>Ob der Ausschuss Auskunftspersonen angehört hat, steht in seinem Bericht</dt>
      <dd>
        Der Monitor sucht im Text des Berichts die Sätze, mit denen der
        Ausschuss eine Anhörung festhält, etwa „als Auskunftspersonen
        beigezogen“ oder „Hearing mit Expertinnen und Experten“; ein
        abgelehnter Antrag auf eine Anhörung zählt nicht.
        <template v-if="sammelbericht">
          Ein Sammelbericht zählt nur, wo er dieses Anliegen bei der Anhörung
          nennt.
        </template>
        Sagt der Bericht nichts davon, sagt die Seite auch nichts, denn dass
        es keine Anhörung gab, belegt das nicht. Wer angehört wurde, zeigt
        der Monitor nicht.
      </dd>
    </div>
    <div v-if="committeeVote">
      <dt>Wie der Ausschuss abgestimmt hat, steht bei seinem Bericht</dt>
      <dd>
        Das Parlament nennt im Verlauf des Berichts, welche Klubs dafür und
        welche dagegen waren. Der Text des Berichts sagt es meist noch
        einmal. Nennen beide verschiedene Ergebnisse, zeigt der Monitor
        keines. Hat der Ausschuss über Teile getrennt abgestimmt, nennt das
        Parlament die Ergebnisse, aber nicht, zu welchem Teil sie gehören.
        <template v-if="committeeRefused">
          Hat der Ausschuss den Antrag abgelehnt, sagt die Seite, wer für
          den Antrag war und wer dagegen; im Verlauf des Berichts steht es
          umgekehrt, nämlich wer für die Ablehnung war.
        </template>
        Danach stimmt der Nationalrat ab, und die Klubs können dort anders
        stimmen als im Ausschuss.
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
import { ARTICLES_SHOWN } from '#shared/utils/articlesShown'
import { PARLIAMENT_RECORD_DE } from '~/utils/parliamentRecord'

defineProps<{
  /** Articles of the Parlamentskorrespondenz are shown. */
  articles: boolean
  /** One of them was placed at its step by the monitor. */
  placed: boolean
  /** A debate is shown. */
  debates: boolean
  /** Where an arrival's article stands, in the dative: „dem Ausschuss" in „Im Parlament", „der Einbringung" on an Anliegen. */
  arrivalAt: string
  /** The step says whether the committee heard Auskunftspersonen, or why it cannot (`committeeHearingShown`). */
  hearing?: boolean
  /** The step says how the committee voted, or why it cannot (`committeeVoteRow`). */
  committeeVote?: boolean
  /** That vote refused the item (`CommitteeVote.refused`). */
  committeeRefused?: boolean
  /** That reading is a Sammelbericht's, for one of its items. */
  sammelbericht?: boolean
}>()
</script>
