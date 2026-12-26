<script setup lang="ts">
/**
 * Quellen und Lizenzen: which source the monitor reads and under which terms
 * (16.11.2026). Until then this was a section of the Impressum, and by then
 * 420 of its 576 lines.
 *
 * One entry per source, and each says three things in this order: the
 * licence, what is taken, the link. What the Bund and the Länder publish
 * and what they do not is `/vision`; how names are handled is `/datenschutz#names`.
 * Neither is repeated here.
 *
 * Per dataset, never across the board. How each reading came about, so the
 * wording is not levelled again:
 *   - RIS (22.11.2026): the entry names the Land law in force and the
 *     Landesgesetzblätter too. The pages of a Land's laws and the Länder's
 *     comparisons read both from the same open data (`LrKons`, `LgblAuth`;
 *     the dataset „RIS Daten" licenses all its distributions CC BY 4.0,
 *     docs/api-exploration.md), and until then the entry said „geltendes
 *     Bundesrecht und das Bundesgesetzblatt" alone.
 *   - Parliament. The dataset pages were read line by line (23.09.2026,
 *     corrected 30.09.2026): result lists and Geschichtsseiten of the
 *     stations after the Begutachtung are CC BY 4.0, the documents are
 *     „freie Werke"; the Begutachtung's own data carries no grant; and the
 *     Regierungsvorlagen page excludes „sämtliche Informationen zu
 *     Stellungnahmen" from free use and licensing alike. „Aktuelle
 *     Beteiligungen" (list 143) says „Ministerialentwürfe und Stellungnahmen
 *     fallen nicht darunter", so its grant never reached list 142.
 *     The Zustimmungen are a column of list 142, the statements' list,
 *     so they stand in the entry on Stellungnahmen (05.12.2026; until then
 *     among the Begutachtung's data, whose list 81 has no such column).
 *   - The Kurzinformation is Parliament's editorial work on the Ressort's
 *     material, not metadata (19.09.2026, `pnpm corpus:kurzinfo`), so it is
 *     named.
 *   - The comparisons read the draft's Gesetzestext and Erläuterungen from
 *     Parliament's copy where one exists (23.09.2026). The same documents
 *     stand in RIS under CC BY; the entry names what is shown instead of
 *     claiming a licence. Open: docs/decisions/legal.md, „Open questions".
 *   - Petitionen and Bürgerinitiativen (dataset pages read 14. and
 *     15.11.2026): lists and Geschichtsseiten CC BY 4.0, the statements area
 *     excluded. No dataset is named for Volksbegehren, so none is claimed.
 *   - EUR-Lex (legal notice read in a browser on 04.11.2026): metadata is
 *     CC0 1.0; what is taken is metadata and a link, no text of an act.
 *   - The Commission's portal and the register of the European Citizens'
 *     Initiative (legal notices checked 14./15.11.2026): EU-owned content is
 *     CC BY 4.0, third parties' content is not covered, logos excluded.
 *   - The Länder (22.–30.10.2026): no licence is claimed where none is
 *     stated. Wien states CC BY 4.0 for its pages; Tirol's
 *     Verordnungsentwürfe come from data.gv.at under CC BY 4.0. That the
 *     comparisons read the Länder's documents is said once (15.11.2026).
 *     Since 05.12.2026 the paragraph says what is shown and leaves what is
 *     missing of it to the Land's list and the draft's page (until
 *     23.12.2026 to `/datenlage`): „je Land so weit, wie es sie
 *     veröffentlicht" claimed more than the readers do (then no Landtag
 *     steps for Burgenland, Steiermark and Vorarlberg; no Stellungnahmen for
 *     Niederösterreich and Vorarlberg, which publish them), and a second
 *     account of the readers beside theirs drifts. It names the
 *     Ausschussbericht, read as text for Oberösterreich, from 12.12.2026
 *     to 15.12.2026 the text the Landtag passed, read for Tirol until its
 *     Landtag said it does not let programs read its Landtagsevidenz, and
 *     since 17.12.2026 again, read for Steiermark (`LAND_PLENUM_TEXT.stmk`:
 *     the Landtagsbeschluss's „Gesetzestext") and since 26.12.2026 for
 *     Vorarlberg (the „Gesetzesbeschluss" on the page of the
 *     Gesetzesvorhaben), and keeps
 *     „Stellungnahmen verlinkt er beim Land" word for word, because
 *     `docs/decisions/legal.md` rests a rule on that sentence.
 *   - Oberösterreich has an entry of its own since 05.12.2026 (maintainer):
 *     the Land's terms of use, section „Informationsweiterverwendung",
 *     read at the source that day, release „sämtliche Informationen, Daten
 *     und Dokumente auf den Internetseiten des Landes Oberösterreich" for
 *     reuse free of charge, unless stated otherwise at the single item,
 *     with a source line („z.B. ‚Quelle: Land Oberösterreich'"), and not
 *     what the Land offers „auf externen Internetseiten". The entry gives
 *     the terms in the Land's own words. Until 26.12.2026 it said that they
 *     leave open whether the Landtag's information system is such a page;
 *     the system's own pages link these terms (every page saved from it in
 *     October and December 2026), and the entry says that. It opens
 *     with no label of ours: „Keine Open-Data-Lizenz, aber eine Erlaubnis"
 *     made the entry after it, „Keine Open-Data-Lizenz ausgewiesen", read
 *     as „no permission" (maintainer, 05.12.2026). The credit lines name
 *     „Land Oberösterreich" (`landPublisherDe`).
 *   - Volksbegehren (05.12.2026): the entry says what is shown of them,
 *     as the Begutachtung's does; until then it named no field at all.
 *     Since 08.12.2026 also the topics (of every Anliegen) and a
 *     Volksbegehren's Wortlaut, read from its Beilage (not its Begründung),
 *     and the Bundeswahlbehörde's total of the Eintragungen the same Beilage
 *     reprints (`docs/research/volksbegehren-eintragung.md`). No licence is
 *     claimed for the Beilage: the entry says what is shown, not that
 *     Parliament's „freie Werke" covers it.
 *
 * Read again at the sources on 04.12.2026, nothing changed: Parliament's
 * overview „Daten und Lizenz" („25 Datensätze, die unter CC BY 4.0
 * lizenziert sind") and its pages for Regierungsvorlagen, Beschlüsse,
 * Ausschussberichte, Petitionen, Bürgerinitiativen and „Aktuelle
 * Beteiligungen", each with the wording quoted above; data.gv.at's
 * catalogue for „RIS Daten Version 2.6" (CC BY 4.0) and for Tirol's
 * Verordnungsbegutachtungen, whose files carry CC BY 4.0 (each of the 597
 * in the register, read whole on 26.12.2026). The same catalogue tags
 * Parliament's Petitionen, Bürgerinitiativen, Beschlüsse and
 * Ausschussberichte CC BY 3.0 AT, in entries last changed in June 2024;
 * Parliament's own pages say 4.0, and they are the licensor's word. The
 * Länder's and the EU's notices were not read again that day.
 *
 * A new source ships only with its entry here (CLAUDE.md, „Legal").
 */
import { DATEN_BACK_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import type { LandCode } from '#shared/types'
import { LAND_CODES, LAND_DRAFTS_CLOSED, LAND_DRAFTS_MISSING, LAND_DRAFTS_MISSING_GAPS_DE, LAND_NAME } from '#shared/utils/laender'
import { isClosedUrl } from '#shared/utils/closedSources'
import { EU_ADDRESSES, LAND_ADDRESSES, landtagRegisterAddress, type LandAddresses, type SourceAddress } from '#shared/utils/quellenAdressen'
import { LAND_ANTRAEGE_CLOSED, LAND_ANTRAEGE_READ, landRegistersClosedDe, landtageDe } from '#shared/utils/landAntraege'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { VISION_GAPS_PATH, VISION_OVERVIEW_PATH } from '#shared/utils/visionAddress'

usePageSeo({
  title: DATEN_TITLE_DE.quellen,
  description:
    'Aus welchen amtlichen Quellen der Gesetzgebungsmonitor seine Daten bezieht und unter welcher Lizenz jede steht: RIS, Parlament, die Länder, EUR-Lex und die Europäische Kommission.',
})

const CC_BY = 'https://creativecommons.org/licenses/by/4.0/deed.de'

/**
 * Where each Land's pages stand on this page, said for every Land: in an
 * entry of its own (`own-entry`), or among the Länder that state no
 * open-data licence and no other permission for the pages the monitor reads
 * (`no-licence-stated`). Steiermark and Vorarlberg stand in entries of
 * their own since 24.12.2026 (`DATA_GV`, maintainer), and before them Wien,
 * Oberösterreich and Burgenland (`WIEN`, `OOE`: Oberösterreich's terms of use permit
 * reuse; `BGLD`: asked on 05.12.2026, the Land answered on 15.12.2026 that it
 * has no objection to the drafts being linked and their deadlines, contents
 * and published Stellungnahmen shown, and that no consent is needed, because
 * the exception of its Impressum for official, free information covers
 * them. The entry gives the Land's position, not a licence and not a
 * consent, which the Land did not grant but called unnecessary, and names
 * the Landtag's pages, which the answer does not reach: they left the list
 * of the Länder without a licence with the Land, 20.12.2026). Tirol's
 * Verordnungsentwürfe have an entry of their own too (`TIROL_VERORDNUNGEN`);
 * its list stood among the others until 26.12.2026 and is not read since
 * (`closedSources.ts`: the Land wants an application first). A Land's place is
 * stated, never derived: the typecheck holds the map complete, so a new
 * Land cannot land in the list unread.
 *
 * `also` names a second system read for a Land in the list, the
 * Landtag's: Tirol's stood here from the start until 15.12.2026, when the
 * Landtag said it does not let programs read its Landtagsevidenz and the
 * reading ended; Niederösterreich's from 19.12. to 24.12.2026 (neither is
 * read, `closedSources.ts`); Salzburg's was read and not
 * named until 05.12.2026. Its address is the one
 * `docs/research/landtagsregister.md` records, and it records the system
 * with no terms of its own. The addresses and their names live in
 * `shared/utils/quellenAdressen.ts` since 05.12.2026, where the Länder's rows on
 * `/vision` link them too; `also` is the Land's `landtag`.
 */
const LICENCE_PLACE = {
  bgld: 'own-entry',
  ktn: 'no-licence-stated',
  noe: 'no-licence-stated',
  ooe: 'own-entry',
  sbg: 'no-licence-stated',
  stmk: 'own-entry',
  t: 'no-licence-stated',
  vbg: 'own-entry',
  w: 'own-entry',
} as const satisfies Record<LandCode, 'own-entry' | 'no-licence-stated'>
/* A Land whose drafts are not read (`closedSources.ts`) is no source, so not among them; a sentence after them names it. */
const WITHOUT_LICENCE: readonly LandCode[] = LAND_CODES.filter((land) => LICENCE_PLACE[land] === 'no-licence-stated' && !LAND_DRAFTS_MISSING.includes(land))
const LAENDER_WITHOUT_LICENCE: { name: string; label: string; href: string; also?: SourceAddress }[] = WITHOUT_LICENCE.map((land) => {
  const { drafts, landtag }: LandAddresses = LAND_ADDRESSES[land]
  return { name: LAND_NAME[land], ...drafts, ...(landtag && !isClosedUrl(landtag.href) ? { also: landtag } : {}) }
})

/** Oberösterreich's addresses and the terms its entry rests on (read 05.12.2026). */
const OOE = {
  terms: 'https://www.land-oberoesterreich.gv.at/nutzungsbedingungen.htm',
  land: LAND_ADDRESSES.ooe.drafts,
  landtag: LAND_ADDRESSES.ooe.landtag,
}
const WIEN = LAND_ADDRESSES.w.drafts
const WIEN_LANDTAG = LAND_ADDRESSES.w.landtag

/**
 * The Landtage whose registers of motions the monitor reads (19.12.2026,
 * `docs/decisions/legal.md`, „A Landtag's register of motions is read as
 * the Landtag's material"; `LAND_ANTRAEGE_READ`), each linked to its
 * register, Steiermark's being PALLAST. What each may be reused under
 * stands register by register: Steiermark's and Vorarlberg's entries on
 * data.gv.at (`DATA_GV`), the Land's terms Oberösterreich's register links,
 * and that Burgenland's Landtag says nothing of it (26.12.2026, when the two
 * were read again). A register read again needs its own word there
 * (`tests/closedSources.test.ts`). Those with a reader that are not read are named
 * after them (24.12.2026, `closedSources.ts`), and Wien's entry speaks of
 * its register only while it is read.
 */
const ANTRAG_REGISTERS: { name: string; href: string }[] = LAND_ANTRAEGE_READ
  .map((land) => ({ name: LAND_NAME[land], href: landtagRegisterAddress(land).href }))
const WIEN_LANDTAG_READ = LAND_ANTRAEGE_READ.includes('w')
/**
 * The entries on data.gv.at under which Steiermark's Landtag, the Land
 * Vorarlberg and its Landtag publish CC BY 4.0, read there on 24.12.2026.
 * Steiermark's names the interface the monitor reads, for documents of
 * every kind. Vorarlberg's names the page of drafts and says nothing of the
 * documents it links; its Landtag's names the homepage and, in its words,
 * the Landtagsinformationssystem. `vbgProjects`, read on 26.12.2026, is the
 * Land's second: it names the list of the pages per Gesetzesvorhaben, counts
 * the drafts, the Stellungnahmen, the Vorlagen, the Beschlüsse and the
 * Landesgesetzblätter among what stands there, and says nothing of the
 * licence of the documents either.
 */
const DATA_GV = {
  stmk: 'https://www.data.gv.at/datasets/e0937f4e-bfc0-4622-8043-0cede443d772~~1',
  vbg: 'https://www.data.gv.at/datasets/9566318b-82d3-48bc-af8c-70b447f44782',
  vbgProjects: 'https://www.data.gv.at/datasets/4b1770f3-12d7-4b1c-b2c3-24d268e2f047',
  vbgLandtag: 'https://www.data.gv.at/datasets/b28ef8f2-5749-443f-9bc8-053e4e32f68c',
}
const STMK = LAND_ADDRESSES.stmk.drafts
const VBG = LAND_ADDRESSES.vbg.drafts
const VBG_PROJECTS = LAND_ADDRESSES.vbg.vorhaben
const VBG_LANDTAG = LAND_ADDRESSES.vbg.landtag
const BGLD = LAND_ADDRESSES.bgld.drafts
const BGLD_LANDTAG = LAND_ADDRESSES.bgld.landtag
const TIROL_VERORDNUNGEN = LAND_ADDRESSES.t.verordnungen
</script>

<template>
  <div class="mx-auto w-full max-w-2xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <h1 class="page-title">
      {{ DATEN_TITLE_DE.quellen }}
    </h1>
    <p class="mt-3 leading-relaxed text-ink-secondary">
      Alle Daten stammen aus amtlichen Quellen, und jede hat eigene
      Bedingungen. Bei jedem Text auf einer Entwurfsseite steht, woher er
      stammt; Gliederung und Markierung sind vom Monitor. Was der Bund und die
      Länder zu einem Gesetzesentwurf veröffentlichen und was nicht, steht unter
      <NuxtLink :to="VISION_OVERVIEW_PATH" class="link-inline">{{ PAGE_NAME_DE[VISION_GAPS_PATH] }}</NuxtLink>.
    </p>

    <ProseSection id="bund" heading="Bund" first>
      <dl>
        <div id="ris">
          <dt>Rechtsinformationssystem des Bundes (Bundeskanzleramt)</dt>
          <dd>
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>.
            Entwurfstexte, Vorblätter und Erläuterungen der Ministerien, Beginn und Ende
            der Begutachtungsfristen,
            Textgegenüberstellungen, die Regierungsvorlagen der
            Bundesregierung mit ihren Erläuterungen, geltendes Bundes- und
            Landesrecht, das Bundesgesetzblatt und die Landesgesetzblätter.
          </dd>
        </div>
        <div id="parlament-stationen">
          <dt>Parlamentsdirektion: Stationen nach der Begutachtung</dt>
          <dd>
            Ergebnislisten und Geschichtsseiten:
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>.
            Die Dokumente selbst bezeichnet das Parlament als freie Werke,
            „ohne Lizenzierung frei nutzbar“. Regierungsvorlagen, Anträge
            und Abänderungsanträge, Staatsverträge, Ausschussberichte und
            Beschlüsse, samt den Abstimmungen nach Klubs, den Klubs, die
            einen Antrag einbringen, den Themen, die das Parlament Vorlagen
            und Anträgen zuordnet, und den Wortmeldungen in den Debatten
            (Name, Klub, Wortmeldungsart). Aus den Berichten der
            Ausschüsse des Nationalrates liest der Monitor, wie der Ausschuss
            über eine Vorlage oder einen Initiativantrag abgestimmt hat und ob
            er Auskunftspersonen angehört hat.
          </dd>
        </div>
        <div id="parlament-korrespondenz">
          <dt>Parlamentsdirektion: Parlamentskorrespondenz</dt>
          <dd>
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>,
            nach dem Parlament „inklusive Text“. Der Monitor zeigt Datum und
            Titel der Meldungen über einen Gegenstand an dem Schritt, über
            den sie berichten, verlinkt den Abschnitt der Meldung zu diesem
            Gegenstand und zeigt seine Überschrift, wo er eine hat und sie mehr
            sagt als der Titel.
          </dd>
        </div>
        <div id="parlament-protokolle">
          <dt>Parlamentsdirektion: Stenographische Protokolle</dt>
          <dd>
            Ergebnislisten:
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>.
            Die Protokolle selbst bezeichnet das Parlament als freie Werke.
            Der Monitor verlinkt die Seite einer Wortmeldung im Protokoll und
            liest die Protokolle nicht.
          </dd>
        </div>
        <div id="parlament-mediathek">
          <dt>Parlamentsdirektion: Mediathek</dt>
          <dd>
            Keine offene Lizenz. Der Monitor verlinkt das Video einer
            Wortmeldung und zeigt nichts daraus.
          </dd>
        </div>
        <div id="parlament-anliegen">
          <dt>Parlamentsdirektion: Petitionen und Bürgerinitiativen</dt>
          <dd>
            Ergebnislisten und Geschichtsseiten:
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>.
            Petitionen an den Nationalrat und an den Bundesrat und
            parlamentarische Bürgerinitiativen, samt der Zahl der
            Unterstützungen, den Themen, die das Parlament ihnen zuordnet,
            den Wortmeldungen in den Debatten und den überreichenden
            Abgeordneten. Für Volksbegehren führt das Parlament keinen
            eigenen Datensatz und nennt keine Lizenz; der Monitor zeigt von
            ihnen Titel, Daten, Themen, die Schritte im Nationalrat und die
            Wortmeldungen in den Debatten, dazu ihren Wortlaut und die Zahl
            der gültigen Eintragungen, wie sie die Bundeswahlbehörde
            festgestellt hat, aus der Beilage, in der der Nationalrat das
            Volksbegehren abdruckt. Die Wortmeldungen – wer wann gesprochen
            hat – übernimmt er als Tatsachen, nicht als Werk.
          </dd>
        </div>
        <div id="parlament-begutachtung">
          <dt>Parlamentsdirektion: Begutachtungsverfahren</dt>
          <dd>
            Keine Open-Data-Lizenz. Der Monitor zeigt Fristen,
            Geschäftszahlen, die Zahl der Einreichungen, die
            Kurzinformation des Parlaments zu einem Entwurf und die Themen, die
            es ihm zuordnet. Im
            Textvergleich zeigt er Gesetzestext und Erläuterungen in der
            Fassung des Parlaments – Dokumente des Ministeriums, die das RIS unter
            CC BY 4.0 führt.
          </dd>
        </div>
        <div id="parlament-stellungnahmen">
          <dt>Parlamentsdirektion: Stellungnahmen</dt>
          <dd>
            Keine Open-Data-Lizenz: Das Parlament nimmt „sämtliche
            Informationen zu Stellungnahmen“ von der freien Nutzung und
            Lizenzierung aus, in der Begutachtung wie im parlamentarischen
            Verfahren. Der Monitor zeigt Zahl, Datum und Zustimmungen der
            Stellungnahmen und die Namen einreichender Organisationen. Die
            Texte übernimmt er nicht; er
            verlinkt sie auf
            <ExternalLink href="https://www.parlament.gv.at" class="link-inline">parlament.gv.at</ExternalLink>.
          </dd>
        </div>
      </dl>
    </ProseSection>

    <ProseSection id="laender" heading="Länder">
      <p>
        Von den Seiten der Länder und Landtage zeigt der Monitor Titel und
        Frist der Entwürfe, wer sie wann beschlossen hat und das
        Landesgesetzblatt dazu, wo das Land das beim Entwurf nennt, die
        Schritte im Landtag samt den Abstimmungen, wo die Quelle sie nennt,
        von den Initiativanträgen
        {{ landtageDe(LAND_ANTRAEGE_READ) }}
        Titel, Nummer, Daten, Stand, Ausschuss und, wo das Register sie nennt,
        die Klubs, die sie eingebracht haben, und die Namen der Organisationen,
        die Stellung genommen haben, in Oberösterreich auch
        die Kurzinformation des Landes und seine Hinweise zu einem Entwurf.
        Aus Entwurf, Erläuterungen,
        Textgegenüberstellung, Vorlage, Ausschussbericht und dem Text, den
        der Landtag beschlossen hat, zeigt er Stellen im Wortlaut, jeweils
        mit Link auf das Dokument. Stellungnahmen
        verlinkt er beim Land. Was davon bei einem Land fehlt, steht in
        seiner Liste und auf der Seite des Entwurfs.
      </p>
      <dl>
        <div id="wien">
          <dt>Stadt Wien</dt>
          <dd>
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>
            für die Seiten auf
            <ExternalLink :href="WIEN.href" class="link-inline">{{ WIEN.label }}</ExternalLink>,
            die das angeben. Ob das auch für die verlinkten Entwürfe und
            Stellungnahmen gilt, sagen die Seiten nicht.
            <template v-if="WIEN_LANDTAG_READ">
              Die Anträge des Landtags liest der Monitor aus
              <ExternalLink :href="WIEN_LANDTAG.href" class="link-inline">{{ WIEN_LANDTAG.label }}</ExternalLink>;
              dort steht kein Hinweis auf eine Lizenz (siehe
              <a href="#landtag-antraege" class="link-inline">„Anträge in den Landtagen“</a>).
            </template>
          </dd>
        </div>
        <div id="tirol-verordnungen">
          <dt>Land Tirol: Verordnungsentwürfe der Landesregierung</dt>
          <dd>
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>,
            aus dem
            <ExternalLink
              :href="TIROL_VERORDNUNGEN.href"
              class="link-inline"
            >{{ TIROL_VERORDNUNGEN.label }}</ExternalLink>.
          </dd>
        </div>
        <div id="oberoesterreich">
          <dt>Land Oberösterreich</dt>
          <dd>
            Nach den
            <ExternalLink :href="OOE.terms" class="link-inline">Nutzungsbedingungen des Landes</ExternalLink>
            stehen Informationen, Daten und Dokumente auf
            <ExternalLink :href="OOE.land.href" class="link-inline">{{ OOE.land.label }}</ExternalLink>
            kostenlos zur Weiterverwendung bereit, mit Quellenangabe, unter
            Wahrung der Rechte Dritter und soweit bei der einzelnen Information nichts anderes festgelegt
            ist. Auf dieselben Bedingungen verlinken auch die Seiten im
            <ExternalLink :href="OOE.landtag.href" class="link-inline">{{ OOE.landtag.label }}</ExternalLink>.
          </dd>
        </div>
        <div id="landtag-antraege">
          <dt>Anträge in den Landtagen</dt>
          <dd>
            Aus den Registern der Landtage von
            <template v-for="(land, i) in ANTRAG_REGISTERS" :key="land.name"><template v-if="i">{{ i === ANTRAG_REGISTERS.length - 1 ? ' und ' : ', ' }}</template><ExternalLink :href="land.href" class="link-inline">{{ land.name }}</ExternalLink></template>
            zeigt der Monitor zu jedem Antrag von Abgeordneten, der einen
            Gesetzesentwurf trägt, Titel, Nummer, Daten, Stand, Ausschuss und
            die Klubs, wo das Register sie nennt, mit Link auf den Antrag im
            Register. Abgeordnete nennt er nicht, den Text eines Antrags zeigt
            er nicht. Auf data.gv.at steht
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>
            beim <ExternalLink :href="DATA_GV.stmk" class="link-inline">Landtag Steiermark</ExternalLink>
            für die Schnittstelle, aus der der Monitor liest, und beim
            <ExternalLink :href="DATA_GV.vbgLandtag" class="link-inline">Vorarlberger Landtag</ExternalLink>
            für seine Homepage samt Landtagsinformationssystem. Zum Register in
            Oberösterreich siehe
            <a href="#oberoesterreich" class="link-inline">„Land Oberösterreich“</a>.
            Im Register und im Impressum des Burgenländischen Landtags steht
            nichts zur Weiterverwendung.
            <template v-if="LAND_DRAFTS_CLOSED.includes('ktn')">Die Website des
              Landes Kärnten ist für Programme gesperrt</template><template v-else>Kärnten
              veröffentlicht seine Anträge nur als Liste je Sitzung ohne
              Gesetzesentwurf</template>, Tirol erlaubt Programmen den Zugriff auf seine
            Landtagsevidenz nicht; aus diesen beiden Ländern zeigt der Monitor
            keine Anträge.
            <template v-if="LAND_ANTRAEGE_CLOSED.length">{{ landRegistersClosedDe(LAND_ANTRAEGE_CLOSED) }}</template>
          </dd>
        </div>
        <div id="burgenland">
          <dt>Land Burgenland</dt>
          <dd>
            Keine Open-Data-Lizenz. Gegen die Verlinkung der Entwürfe auf
            <ExternalLink :href="BGLD.href" class="link-inline">{{ BGLD.label }}</ExternalLink>
            und die Darstellung ihrer Fristen, Inhalte und veröffentlichten
            Stellungnahmen hat das Land keine Bedenken. Eine Zustimmung hält
            es nicht für nötig, weil es die Entwürfe als öffentlich
            verfügbare, kostenlose Informationen ansieht (auf Anfrage,
            15.12.2026).
            <template v-if="!LAND_ANTRAEGE_CLOSED.includes('bgld')">
              Für die Seiten des Landtags
              (<ExternalLink :href="BGLD_LANDTAG.href" class="link-inline">{{ BGLD_LANDTAG.label }}</ExternalLink>)
              gilt die Antwort nicht; dort steht kein Hinweis auf eine Lizenz (siehe
              <a href="#landtag-antraege" class="link-inline">„Anträge in den Landtagen“</a>).
            </template>
          </dd>
        </div>
        <div id="steiermark">
          <dt>Land Steiermark</dt>
          <dd>
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>
            für die Dokumente der Schnittstelle
            (<ExternalLink :href="STMK.href" class="link-inline">{{ STMK.label }}</ExternalLink>),
            laut
            <ExternalLink :href="DATA_GV.stmk" class="link-inline">Eintrag auf data.gv.at</ExternalLink>.
            Der Eintrag spricht von den Dokumenten des Landtags. Ob das auch für
            die Entwürfe der Landesregierung gilt, die dort liegen, sagt er nicht.
          </dd>
        </div>
        <div id="vorarlberg">
          <dt>Land Vorarlberg</dt>
          <dd>
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>
            für zwei Seiten auf vorarlberg.at, laut je einem Eintrag auf
            data.gv.at: die
            <ExternalLink :href="VBG.href" class="link-inline">Begutachtungsentwürfe</ExternalLink>
            (<ExternalLink :href="DATA_GV.vbg" class="link-inline">Eintrag zu den Begutachtungsentwürfen</ExternalLink>)
            und die
            <ExternalLink :href="VBG_PROJECTS.href" class="link-inline">laufenden und kürzlich abgeschlossenen Gesetzesvorhaben</ExternalLink>
            (<ExternalLink :href="DATA_GV.vbgProjects" class="link-inline">Eintrag zu den Gesetzesvorhaben</ExternalLink>).
            Ob das auch für die Seiten der einzelnen Gesetzesvorhaben und die
            verlinkten Dokumente gilt, sagen die Einträge nicht. Zum
            <ExternalLink :href="VBG_LANDTAG.href" class="link-inline">{{ VBG_LANDTAG.label }}</ExternalLink>
            siehe
            <a href="#landtag-antraege" class="link-inline">„Anträge in den Landtagen“</a>.
          </dd>
        </div>
        <div id="laender-ohne-lizenz">
          <dt>Alle anderen Seiten der Länder</dt>
          <dd>
            Keine Open-Data-Lizenz ausgewiesen:
            <template v-for="(land, i) in LAENDER_WITHOUT_LICENCE" :key="land.name"><template v-if="i">, </template>{{ land.name }}
              (<ExternalLink :href="land.href" class="link-inline">{{ land.label }}</ExternalLink><template v-if="land.also">
                und
                <ExternalLink :href="land.also.href" class="link-inline">{{ land.also.label }}</ExternalLink></template>)</template>.
            Das Land Niederösterreich verlangt für die Weiterverwendung eine
            schriftliche Genehmigung. Der Monitor hat im Dezember 2026 darum
            gebeten, eine Antwort steht aus.
            <GapNotes :notes="LAND_DRAFTS_MISSING_GAPS_DE" />
          </dd>
        </div>
      </dl>
    </ProseSection>

    <ProseSection id="eu" heading="Europäische Union">
      <dl>
        <div id="eurlex">
          <dt>Amt für Veröffentlichungen der EU (EUR-Lex, Cellar)</dt>
          <dd>
            Metadaten, die das Amt laut seinem
            <ExternalLink
              href="https://eur-lex.europa.eu/content/legal-notice/legal-notice.html?locale=de"
              class="link-inline"
            >rechtlichen Hinweis</ExternalLink>
            der Public Domain widmet (CC0 1.0). Zu Rechtsakten und Vorschlägen
            der Kommission: Titel, Nummern, Daten, Fristen, Fundstellen und die
            Schritte des Verfahrens; zu Richtlinien die Maßnahmen, die
            Österreich als Umsetzung gemeldet hat. Die Texte der Rechtsakte
            verlinkt der Monitor auf
            <ExternalLink :href="EU_ADDRESSES.eurLex.href" class="link-inline">EUR-Lex</ExternalLink>.
          </dd>
        </div>
        <div id="kommission">
          <dt>Europäische Kommission: Portal „Ihre Meinung zählt“</dt>
          <dd>
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>
            für Inhalte der Kommission, laut ihrem
            <ExternalLink href="https://commission.europa.eu/legal-notice_de" class="link-inline">rechtlichen Hinweis</ExternalLink>;
            der Monitor gibt sie gekürzt und in eigener Darstellung wieder.
            Vorhaben mit offener Rückmeldefrist und je Vorhaben Titel,
            Stadium, Art des Rechtsakts, Zeitraum und Zahl der Rückmeldungen,
            vom
            <ExternalLink
              :href="EU_ADDRESSES.portal.href"
              class="link-inline"
            >Portal</ExternalLink>.
            Die Rückmeldungen selbst stammen von Dritten: Ihre Texte übernimmt
            der Monitor nicht; er nennt einreichende Organisationen mit Datum,
            Art und Land der Rückmeldung und verlinkt sie im Portal.
          </dd>
        </div>
        <div id="buergerinitiative">
          <dt>Europäische Kommission: Register der Europäischen Bürgerinitiative</dt>
          <dd>
            <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>
            für Inhalte der Europäischen Union, laut ihrem
            <ExternalLink href="https://european-union.europa.eu/legal-notice_de" class="link-inline">rechtlichen Hinweis</ExternalLink>;
            der Monitor gibt sie gekürzt und in eigener Darstellung wieder.
            Titel, Stand, die Tage des Verfahrens, die Zahl der
            Unterstützungen und die Links zum Sammelsystem und zur Antwort der
            Kommission, vom
            <ExternalLink :href="EU_ADDRESSES.eci.href" class="link-inline">Register</ExternalLink>.
            Namen von Organisatorinnen, Organisatoren und Geldgebern, Logos
            und die Texte der Initiativen übernimmt der Monitor nicht.
          </dd>
        </div>
      </dl>
    </ProseSection>

    <ProseSection id="eigenes" heading="Der Monitor selbst">
      <p>
        Der Quellcode ist unter der
        <ExternalLink
          href="https://github.com/viewyourstate-org/begutachtungs-monitor"
          class="link-inline"
        >AGPL-3.0 veröffentlicht</ExternalLink>.
      </p>
      <!-- 16.11.2026, decided by the maintainer: a licence in place of
           „dürfen unter Nennung der Quelle weiterverwendet werden", which
           left open whether a text may be shortened or translated and how
           to credit it. Only the monitor's own writing: the sources keep
           their terms, and the name and the § mark are not licensed. A CC
           grant cannot be withdrawn for what was published under it. -->
      <p id="eigene-texte">
        Die eigenen Texte des Monitors – Erklärungen, Methodentexte, die
        Beschreibung der Wege und der Rechtslage zu Begutachtung und
        Volksrechten, die Vision für die österreichische Gesetzgebung – stehen unter
        <ExternalLink :href="CC_BY" class="link-inline">CC BY 4.0</ExternalLink>.
        Als Quellenangabe genügt „Gesetzgebungsmonitor“ mit einem Link auf
        die Seite. Das gilt nicht für das Material der amtlichen Quellen, für
        das die Bedingungen oben gelten, und nicht für den Namen und das
        Zeichen des Monitors.
      </p>
      <p>
        Wie der Monitor mit Namen aus diesen Quellen umgeht, steht in der
        <NuxtLink to="/datenschutz#names" class="link-inline">Datenschutzerklärung</NuxtLink>.
      </p>
    </ProseSection>
  </div>
</template>
