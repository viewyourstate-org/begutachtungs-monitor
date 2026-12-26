<script setup lang="ts">
/**
 * Datenschutzerklärung — Art 13 and 14 GDPR.
 *
 * Deliberately no generated text: almost every standard clause (cookies,
 * analytics, newsletter, social-media plugins, server logs kept for 7 days)
 * describes something this project does not do. A statement claiming
 * processing that does not happen is as wrong as one that conceals some.
 *
 * Evidence for the claims here, so it can be changed along at the next
 * infrastructure change:
 *   - no access logs: the Caddyfile in deploy/bootstrap.sh has no `log`
 *     directive in a site block, and without one Caddy writes no access log;
 *     its error lines lose the whole request, the IP address with it, to
 *     the global log filter there (01.12.2026);
 *   - the IP address in memory for a while after the request (01.12.2026):
 *     server/utils/http/rateLimit.ts keeps it (an IPv6 address as its /64)
 *     with a count and a time. A key goes at the first sweep after its budget
 *     has refilled, and since 02.12.2026 a timer sweeps every minute
 *     (server/utils/http/limiters.ts): four minutes at the longest, for
 *     whoever sent feedback, two to three otherwise. So the sentence says
 *     „höchstens wenige Minuten“ since that day (maintainer); „meist“ stood
 *     there while the sweep waited for a request. No figure: it would tie
 *     the page to a setting. A longer budget or interval makes the sentence
 *     untrue (tests/rateLimit.test.ts);
 *   - no third parties at runtime: the fonts live in public/fonts, no CDN,
 *     no analytics service;
 *   - page views counted as daily sums and nothing else (30.10.2026):
 *     server/plugins/zaehlung.ts and server/utils/zaehlung/ — the class of
 *     the page, a bot flag from the user agent and the kind of program from
 *     a closed list (`programmArt`, 15.12.2026), the referrer's host; for the
 *     feed and the calendar the subscription (server/utils/zaehlung/abos.ts)
 *     and the subscribers a listed feed service states in its user agent
 *     (`abonnentenLautDienst`, server/utils/zaehlung/bots.ts), never for a
 *     list's feed (`abonnentenGelten`, abos.ts: every filter is an address
 *     of its own); a list's feed also by each filter value on its own from
 *     a closed set, never the combination (22.12.2026,
 *     `filterZaehlSchluessel`, server/utils/zaehlung/filter.ts), the search
 *     term only as `gesetzt`; no address, no user agent, no cookie is
 *     stored. Files under the
 *     StateDirectory, deploy/infrastructure.md; published whole on
 *     /zugriffe;
 *   - no cookie, and in the browser only the reader's own „Gelesen" marks
 *     (19.12.2026, maintainer; `app/utils/readMarks.ts`). No browser
 *     storage from 10.12.2026 until then: the one cookie, `quellen`, went
 *     with the homepage's Länder chips that set it (22.10.2026 to
 *     10.12.2026). The house rule `no-cookie`
 *     (scripts/rules/houseRules.ts) fails on useCookie, setCookie,
 *     document.cookie, a Set-Cookie header and any browser storage outside
 *     that one file, so the sentence cannot turn untrue unnoticed;
 *   - „Feedback zum Monitor" (30.11.2026), shown only where the feature is
 *     on (`siteFeedback`): what an entry carries and what it never carries,
 *     shared/utils/siteFeedback.ts and server/utils/siteFeedback/; the days
 *     on the server are printed from `SITE_FEEDBACK_KEEP_DAYS`, so the
 *     figure cannot drift from what the app deletes; the one reading, the
 *     local model and the deletion of the original, scripts/feedback/; what
 *     stands in the public file beside a rewrite (02.12.2026, maintainer):
 *     the month, the page and the claim, `SiteFeedbackEntry` in
 *     shared/utils/siteFeedbackData.ts, the last two only where they are
 *     the site's own (`publishedParts`, scripts/feedback/entriesFile.ts), so
 *     an entry can stand there without them; the
 *     round at the end of each month, .claude/skills/feedback-round. The
 *     section names the AI service because the rewrites go to it, and the
 *     bullet under „Was nicht passiert" carries the exception for the same
 *     reason: both change together. No person is named: it is „jemand aus
 *     dem Verein" (maintainer, 30.11.2026), which stays true whoever reads;
 *   - the workshops' video room (23.12.2026, maintainer): a link on
 *     `/workshop` and nothing embedded, its provider in
 *     shared/utils/workshop.ts. That nobody records is the Verein's own
 *     practice, held by no code: a recording needs this sentence changed
 *     first;
 *   - processors and locations: deploy/infrastructure.md;
 *   - the stored lists of Stellungnahmen hold no private person's name
 *     (25.12.2026, maintainer): server/utils/parliament/lastgood.ts writes
 *     what the classifier lets through, and server/plugins/
 *     lastGoodStatements.ts deletes at every start what a newer classifier
 *     withholds. One file per Ministerialentwurf, none for a Land's draft;
 *   - what the maps keep of a draft as a file (25.12.2026, maintainer): the
 *     fact and its fingerprint, server/utils/cache/factStore.ts. The
 *     entries on the server were searched for a person's name that day:
 *     none;
 *   - the daily copy of what some Länder take offline (26.12.2026,
 *     maintainer): which Länder, and which with documents, is `KEPT_LAENDER`
 *     in deploy/bin/laender-archive.mjs; tests/laenderArchive.test.ts holds
 *     the sentence to it. That it stores no Stellungnahme „soweit sie als
 *     solche bezeichnet sind" is `withheldReason` there; the condition stands
 *     under „Hosting" and under „Namen", and both change together;
 *   - private individuals without names: server/utils/parliament/privacy.ts
 *     for Parliament and the Länder, `namedOrganisationOf` in
 *     server/utils/eu/portalFeedback.ts for the Commission's portal (its
 *     limits and the six hours in memory stood in the Impressum's licence
 *     entry until 16.11.2026), and docs/decisions/anliegen.md, „Who is
 *     named", for who is never named there.
 * Art 14 (names from the official sources) is the part standard texts do not
 * know at all — here it is the actual content, in one section (`names`),
 * which is also where the pages' „Warum ohne Namen" links lead.
 */
import type { LandCode } from '#shared/types'
import { listDe } from '#shared/utils/draftList/listDe'
import { LAND_CODES, LAND_DRAFTS_CLOSED, LAND_NAME } from '#shared/utils/laender'
import { LAND_ANTRAEGE_READ } from '#shared/utils/landAntraege'
import { isSiteFeedbackOn, SITE_FEEDBACK_KEEP_DAYS } from '#shared/utils/siteFeedback'
import { REPORT_LABEL_DE } from '~/utils/contact'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { WORKSHOP_PATH } from '#shared/utils/workshop'

usePageSeo({
  title: PAGE_NAME_DE['/datenschutz'],
  description:
    'Welche Daten der Gesetzgebungsmonitor verarbeitet: kein Tracking, keine Zugriffsprotokolle, Seitenaufrufe nur als Summe je Tag, kein Cookie – und warum Privatpersonen nicht namentlich genannt werden.',
})

const contact = useContact()
const siteFeedback = isSiteFeedbackOn(useRuntimeConfig().public.siteFeedback)
/* The Länder whose own pages name who sent a Stellungnahme, as far as they are read (`LAND_DRAFTS_CLOSED`).
   Tirol's stand at its Verordnungsentwürfe, which come from data.gv.at: the sentence names that source by itself. */
const STATEMENT_LANDS: readonly LandCode[] = ['bgld', 'ktn', 'sbg', 'vbg', 'w']
const statementLands = listDe(STATEMENT_LANDS.filter((land) => !LAND_DRAFTS_CLOSED.includes(land)).map((land) => LAND_NAME[land]))
/* The Landtage whose pages are read and hold names: three for the drafts'
   way through the Landtag (Salzburg's its documents), and those whose
   register of motions is read (`LAND_ANTRAEGE_READ`). */
const landtageRead = listDe(LAND_CODES
  .filter((land) => land === 'ooe' || land === 'sbg' || land === 'stmk' || LAND_ANTRAEGE_READ.includes(land))
  .map((land) => LAND_NAME[land]))
</script>

<template>
  <div class="mx-auto w-full max-w-2xl">
    <h1 class="page-title">
      {{ PAGE_NAME_DE['/datenschutz'] }}
    </h1>
    <p class="mt-4 leading-relaxed text-ink-secondary">
      Der Monitor kennt keine Konten, bindet keine Drittanbieter ein und
      führt keine Zugriffsprotokolle. Er zählt Seitenaufrufe, aber nur als
      Summe je Tag. Er setzt kein Cookie.
      <template v-if="siteFeedback">Einen Text speichert er nur, wenn Sie ihm Feedback schreiben.</template>
      Deshalb ist diese
      Erklärung kurz – und sie beschreibt nur, was tatsächlich passiert.
    </p>

    <!-- The controller is the Medieninhaber, the Verein since 25.11.2026:
         one block for both pages (`PublisherAddress`). -->
    <ProseSection id="controller" heading="Verantwortlicher" first>
      <PublisherAddress />
      <p>
        Ein Datenschutzbeauftragter ist nicht bestellt; die Voraussetzungen
        des Art 37 DSGVO liegen nicht vor. Die vollständigen Angaben zum
        Medieninhaber stehen im
        <NuxtLink to="/impressum" class="link-inline">Impressum</NuxtLink>.
      </p>
    </ProseSection>

    <ProseSection id="visit" heading="Beim Aufruf dieser Website">
      <p>
        Damit eine Seite ausgeliefert werden kann, verarbeitet der Server
        technisch notwendig die IP-Adresse des Geräts, die angefragte
        Adresse und die vom Browser mitgeschickten Angaben. Die
        angefragte Adresse und die Angaben des Browsers werden nur für die
        Dauer der Anfrage verarbeitet. Die IP-Adresse bleibt danach noch kurz
        im Arbeitsspeicher, höchstens wenige Minuten, damit der Server zu viele
        Anfragen von einer Adresse begrenzen kann. Diese Daten werden
        <strong class="font-semibold text-ink">nicht protokolliert</strong>:
        Der Webserver führt kein Zugriffsprotokoll. Es entsteht also keine
        Aufzeichnung, wer wann welche Seite aufgerufen hat.
      </p>
      <p>
        Rechtsgrundlage ist Art 6 Abs 1 lit f DSGVO – das berechtigte
        Interesse, eine Website betreiben und gegen Angriffe schützen zu
        können. Die Verbindung ist durchgehend TLS-verschlüsselt.
      </p>
      <p>
        Was bleibt, ist eine Zahl: Der Aufruf erhöht die Zählung der
        Seitenaufrufe des Tages, beschrieben im nächsten Abschnitt.
      </p>
    </ProseSection>

    <ProseSection id="zaehlung" heading="Zählung der Seitenaufrufe">
      <p>
        Der Monitor zählt Seitenaufrufe je Art der Seite und Tag – etwa
        „Entwürfe des Bundes“, nicht den einzelnen Entwurf; die Entwürfe der
        Länder zusätzlich je Land –, und er zählt, von
        welcher Domain ein Besuch kam – die Adresse der verweisenden Seite
        ohne Pfad, also etwa <code>www.parlament.gv.at</code>, nicht die
        Unterseite. Abrufe des RSS-Feeds und des Fristen-Kalenders zählt er
        zusätzlich je Quelle oder Liste, die das Abonnement verfolgt – etwa den
        Bund, ein Ministerium, ein Land oder die Liste „Entwürfe des Bundes“.
        Bei Feeds einer gefilterten Liste zählt er
        außerdem, wie oft jeder gewählte Filterwert abgerufen wurde – etwa
        „Stellungnahme möglich“ oder ein Thema –, nie die Zusammenstellung
        eines Abrufs; von einem Suchbegriff nur, dass einer gesetzt war, nie
        seine Wörter. Gespeichert werden dabei keine IP-Adresse, kein Cookie,
        keine Gerätemerkmale und keine Kennung, und zu keinem Aufruf ein
        Zeitpunkt genauer als der Tag. Zu jedem Tag steht nur, wann seine
        Zahlen zuletzt geschrieben wurden. Einzelne Besuche lassen sich aus
        den Zahlen nicht rekonstruieren.
      </p>
      <p>
        Zugriffe bekannter Programme werden getrennt gezählt, je Art des
        Programms – etwa Suchmaschine, KI-Crawler oder Linkvorschau – und bei
        bekannten Anbietern je Anbieter, etwa Google oder OpenAI. Ob und von
        welchem Programm ein Zugriff kommt, erkennt der Server an der
        Browserangabe (User-Agent), die jede Anfrage mitschickt; sie wird
        dafür gelesen, aber nicht gespeichert, nur Art und Anbieter aus einer
        festen Liste. Manche Feeddienste wie Feedly nennen in dieser
        Angabe, wie viele bei ihnen den Feed abonniert haben; diese Zahl wird je
        Dienst, Abonnement und Tag gespeichert, die Angabe selbst nicht. Bei
        den Feeds einer Liste wird auch die Zahl nicht gespeichert.
      </p>
      <p>
        Die Zahlen sind öffentlich unter
        <NuxtLink to="/zugriffe" class="link-inline">Zugriffe auf den Monitor</NuxtLink>.
        Die gespeicherten Zahlen sind keine personenbezogenen Daten. Dass
        Browserangabe und verweisende Adresse während der Anfrage kurz
        ausgewertet werden, gehört zur Verarbeitung beim Aufruf und stützt
        sich auf dieselbe Rechtsgrundlage, Art 6 Abs 1 lit f DSGVO – das
        berechtigte Interesse zu wissen, ob und wie der Monitor genutzt wird.
      </p>
    </ProseSection>

    <ProseSection id="does-not-happen" heading="Was nicht passiert">
      <ul>
        <li>Kein Cookie. Im Browser bleibt nur, was Sie selbst als „Gelesen“ markieren.</li>
        <li>
          Kein Tracking, keine Analytik-Dienste, keine Profilbildung, keine
          automatisierte Entscheidungsfindung.
        </li>
        <li>
          Keine Ressourcen von Drittanbietern: keine fremden Schriften, kein
          CDN, keine eingebetteten Karten, Videos oder Social-Media-Elemente.
        </li>
        <li>Keine Benutzerkonten und keine Registrierung.</li>
        <li>
          Keine Weitergabe von Daten an Dritte und keine Übermittlung in
          Drittstaaten außerhalb der EU, mit {{ siteFeedback ? 'zwei Ausnahmen' : 'einer Ausnahme' }}: die Kopie von E-Mails, beschrieben unter
          <NuxtLink to="#mail" class="link-inline">„Kontaktaufnahme per E-Mail“</NuxtLink><template v-if="siteFeedback">, und die Neufassungen von Feedback, beschrieben unter
            <NuxtLink to="#feedback" class="link-inline">„Feedback zum Monitor“</NuxtLink></template>.
        </li>
      </ul>
      <p>
        Die Daten der amtlichen Quellen holt der Server selbst. Der Aufruf
        einer Seite erzeugt also keine Verbindung des Geräts zu
        parlament.gv.at oder einer anderen Quelle – dort wird nicht sichtbar,
        wer welchen Entwurf liest. Erst ein Klick auf einen Quellenlink führt
        dorthin; dann gelten die Bestimmungen der jeweiligen Seite.
      </p>
      <p>
        In der Google Search Console sieht der Verein, wie oft der Monitor in
        der Google-Suche erscheint und bei welchen Suchbegriffen. Auf den
        Seiten läuft dafür nichts, und der Monitor übermittelt Google keine
        Daten über Besuche.
      </p>
    </ProseSection>

    <ProseSection id="feeds" heading="RSS-Feed & Fristen-Kalender">
      <p>
        Feed und Kalender werden bewusst ohne Anmeldung angeboten: Das
        Programm auf dem Gerät ruft die Adresse regelmäßig ab, genau wie
        eine normale Seite. Es gibt keine Abonnentenliste und keine E-Mail-
        Adressen. Die Abrufe fließen in die
        <a href="#zaehlung" class="link-inline">Zählung</a> ein; wie viele
        Personen abonniert haben, lässt sich daraus nicht ablesen. Gespeichert
        wird nur, was manche Feeddienste selbst über die Zahl ihrer Abonnements
        angeben (siehe Zählung).
      </p>
    </ProseSection>

    <ProseSection id="mail" heading="Kontaktaufnahme per E-Mail">
      <p>
        Wer an <a :href="contact.mailto" class="link-inline">{{ contact.email }}</a> schreibt, übermittelt damit
        Absenderadresse, Betreff und Inhalt der Nachricht. Diese werden nur
        verwendet, um zu antworten, Hinweisen nachzugehen und Gespräche zu
        vereinbaren, für die sich jemand meldet. Rechtsgrundlage ist
        Art 6 Abs 1 lit f DSGVO (berechtigtes Interesse an der Beantwortung
        von Anfragen und an richtigen Angaben im Monitor). Die Nachrichten
        werden gelöscht, sobald sie nicht mehr gebraucht werden, spätestens
        nach zwei Jahren.
      </p>
      <p>
        Die Nachrichten liegen in einem Postfach bei der INWX GmbH (Berlin,
        Deutschland); dorthin wird auch weitergeleitet, was an die frühere
        Adresse des Monitors geht. Von jeder Nachricht geht eine Kopie an ein
        privates Postfach bei GMX (Deutschland).
      </p>
    </ProseSection>

    <!-- 30.11.2026, with the form. Only where the feature is on: a copy
         without the form takes no entry and must not describe one. The
         days are the constant the app deletes by. -->
    <ProseSection v-if="siteFeedback" id="feedback" heading="Feedback zum Monitor">
      <p>
        Wer dem Monitor über
        <SiteFeedbackLink />
        schreibt, übermittelt den Text, die Adresse der Seite, von der aus
        geschrieben wurde, und den Zeitpunkt. Wer das Feld über „{{ REPORT_LABEL_DE }}“ öffnet,
        übermittelt außerdem, worauf sich der Hinweis bezieht, etwa
        „Markierung“. Ein Name oder eine E-Mail-Adresse wird nicht
        abgefragt, und zum Text wird keine IP-Adresse gespeichert.
      </p>
      <p>
        Die Texte liegen auf dem Server, bis sie gelesen sind, längstens
        {{ SITE_FEEDBACK_KEEP_DAYS }} Tage. Jemand aus dem Verein liest jedes Feedback einmal. Dabei
        schlägt ein Sprachmodell auf dem Rechner dieser Person eine
        Neufassung in eigenen Worten vor, die keine Namen, keine
        Kontaktdaten und nichts enthalten soll, woran man eine Person
        erkennt. Das Sprachmodell läuft nur auf diesem Rechner; der
        ursprüngliche Text wird an keinen Dienst gesendet, auch an keinen
        KI-Dienst. Die Person prüft jede Neufassung am ursprünglichen Text
        und entscheidet, ob sie übernommen wird. Der ursprüngliche Text wird
        danach gelöscht und nirgends sonst gespeichert.
        Die Neufassung liegt im öffentlichen
        Quellcode des Monitors und ist damit veröffentlicht. Mit ihr stehen
        dort der Monat, die Adresse der Seite und, bei einem Hinweis über
        „{{ REPORT_LABEL_DE }}“, worauf er sich bezieht. Am Ende jedes
        Monats ordnet ein KI-Dienst (Anthropic, USA) die Neufassungen zu
        Anliegen und entwirft, was aus ihnen geworden ist; das erscheint auf
        der Seite
        <NuxtLink to="/feedback" class="link-inline">„Feedback und Änderungen“</NuxtLink>,
        nachdem jemand aus dem Verein es gelesen hat. Rechtsgrundlage ist
        Art 6 Abs 1 lit f DSGVO (berechtigtes Interesse an der Verbesserung
        des Monitors).
      </p>
    </ProseSection>

    <!-- 23.12.2026, with `/workshop`: the one service readers are asked into. -->
    <ProseSection id="workshops" heading="Workshops">
      <p>
        <NuxtLink :to="WORKSHOP_PATH" class="link-inline">Workshops</NuxtLink>
        finden in einem Videoraum von Freifunk München statt. Das ist ein
        eigener Dienst mit eigener Datenschutzerklärung; der Monitor verlinkt
        ihn nur. Der Verein zeichnet Workshops nicht auf.
      </p>
    </ProseSection>

    <!-- 25.11.2026: the account is a person's, not the Medieninhaber's. The
         Verein has none yet; `/impressum#shares` says why. -->
    <ProseSection id="donations" heading="Spenden">
      <p>
        Wer per Überweisung spendet, übermittelt Name, IBAN und Betrag an das
        private Konto von Manuel Meindl, nicht an den Verein. Diese Angaben
        stehen nur in seinem Kontoauszug und werden nicht weiterverwendet.
        Liberapay ist ein
        eigener Dienst mit eigener Datenschutzerklärung; der Monitor
        verlinkt ihn nur.
      </p>
    </ProseSection>

    <ProseSection id="hosting" heading="Hosting">
      <p>
        Die Website läuft auf einem Server der netcup GmbH (Karlsruhe,
        Deutschland) im Rechenzentrum Nürnberg. Domains, DNS und das
        E-Mail-Postfach liegen bei der INWX GmbH (Berlin,
        Deutschland). Beide sind Auftragsverarbeiter im Sinn des Art 28
        DSGVO und verarbeiten ausschließlich innerhalb der EU.
      </p>
      <p>
        Eine eigene Datenbank gibt es nicht; die Parlamentsdaten liegen im
        Arbeitsspeicher des Servers. Veröffentlichte Gesetzes- und
        Entwurfstexte aus dem Parlament und dem RIS werden zusätzlich bis zu
        30 Tage auf dem Server zwischengespeichert; Stellungnahmen sind nicht
        darunter. Dokumente der Länder, die der Monitor liest, hält der
        Server bis zu einem Tag im Arbeitsspeicher. Was er aus den
        Antragsregistern der Landtage liest (Nummer, Titel, Daten, Stand,
        Ausschuss, Klubs, keine Namen), hält er bis zu sechs Stunden, für
        abgeschlossene Landtagsperioden bis zu zwei Wochen.
      </p>
      <p>
        Vom Parlament bleibt je Ministerialentwurf die zuletzt erfolgreich
        abgerufene Liste der Stellungnahmen als kleine Datei gespeichert,
        ohne die Namen von Privatpersonen. Vom Landtag Steiermark bleiben als
        Datei auf dem Server: aus abgeschlossenen Perioden Titel, Daten,
        Geschäftszahlen und Dokumentnamen der Entwürfe, Regierungsvorlagen
        und Landtagsbeschlüsse; aus der laufenden Periode dasselbe von den
        Regierungsvorlagen, höchstens zwei Wochen lang. Stellungnahmen sind
        nicht darunter. Als Datei bleibt auch gespeichert, was der Monitor in
        den Entwürfen des Bundes und der Länder über EU-Recht und in jenen
        der Länder über Bundesrecht gefunden hat: die genannten Rechtsakte,
        Links zu den Dokumenten der Entwürfe, Beginn und Ende der
        Begutachtung und vereinzelt der Satz aus dem Vorblatt zum EU-Recht.
        Namen von Personen sind nicht darunter. Einmal am Tag legt der Server
        außerdem eine Kopie ab, aus der keine Seite des Monitors liest: die
        Listen der Entwürfe aus Niederösterreich, Salzburg, Tirol, Vorarlberg
        und Wien mit Titeln, Daten, Stand und Links zu den Dokumenten, dazu
        die Dokumente der Tiroler Verordnungsentwürfe und der Wiener Entwürfe.
        Der Grund: Salzburg nimmt die Frist eines Entwurfs weg, sobald sie
        abgelaufen ist, die anderen vier Länder nehmen ganze Entwürfe wieder
        aus ihren Listen. Die Kopie bleibt ohne Ablaufdatum gespeichert. Nicht
        als Datei gespeichert werden Begleitschreiben und Stellungnahmen,
        soweit sie als solche bezeichnet sind, Dateien, denen ein Land keinen
        Namen gibt, und Dokumente, die die Seite eines Landes vom Abruf durch
        Programme ausschließt.
      </p>
      <p>
        Die Zählung der Seitenaufrufe liegt als eine kleine Datei je Tag auf
        demselben Server.
        <template v-if="siteFeedback">Feedback zum Monitor liegt dort, bis es gelesen ist, längstens {{ SITE_FEEDBACK_KEEP_DAYS }} Tage.</template>
      </p>
    </ProseSection>

    <ProseSection id="names" heading="Namen aus den amtlichen Quellen">
      <p>
        Stellungnahmen kommen auch von Privatpersonen, und die amtlichen
        Quellen veröffentlichen ihre Namen. Das ist kein Grund, sie
        weiterzuverbreiten:
        <strong class="font-semibold text-ink">Der Monitor nennt keine
          Privatperson, die eine Stellungnahme einbringt.</strong>
        Ihre Stellungnahmen stehen „Ohne Namen“ und werden gezählt. Dateien,
        in denen das Land Steiermark Stellungnahmen gesammelt veröffentlicht,
        öffnet der Monitor nicht; er nennt nur, wie viele es gibt.
      </p>
      <ul>
        <li>
          Im Zweifel steht eine Stellungnahme ohne Namen – auch die einer
          Organisation, die der Monitor nicht sicher als solche erkennt.
        </li>
        <li>
          Namentlich genannt werden Organisationen – Kammern, Verbände,
          Vereine, Behörden, Unternehmen – und Ministerien als Absender von
          Entwürfen, dazu das Mitglied der Bundesregierung, das einen
          Entwurf übermittelt hat, in dieser amtlichen Funktion.
          Rechtsgrundlage ist Art 6 Abs 1 lit f DSGVO: das
          öffentliche Interesse an der Nachvollziehbarkeit von Gesetzgebung
          überwiegt, weil es um die Beteiligung an einem öffentlichen
          Verfahren geht, nicht um private Lebensführung.
        </li>
        <li>
          Wer ein öffentliches Amt hat, wird für eine eigene Handlung in
          diesem Amt genannt, so wie die amtliche Quelle es tut: Mitglieder
          des Nationalrates, des Bundesrates, eines Landtages und der
          Regierungen, Staatssekretärinnen und Staatssekretäre, die
          Präsidentin oder der Präsident des
          Rechnungshofes, Volksanwältinnen und Volksanwälte. Eigene
          Handlungen sind eine Wortmeldung in einer Debatte, eine
          überreichte Petition, die Berichterstattung im Ausschuss eines
          Landtages und eine Stimme ohne Klub. Was ein Klub gemeinsam tut,
          steht beim Klub: bei Anträgen und Abänderungsanträgen, wer sie
          eingebracht hat, und bei Abstimmungen, wie abgestimmt wurde. Der
          Monitor zählt, reiht und filtert nichts nach Personen.
          Rechtsgrundlage wie oben.
        </li>
        <li>
          Bei Petitionen und Bürgerinitiativen nennt der Monitor nicht, wer
          sie als Erste oder Erster unterzeichnet hat, und die Liste der
          Unterstützenden liest er nicht. Bei Volksbegehren nennt er die
          Bevollmächtigten und ihre Stellvertretung nicht. Den Wortlaut
          eines Volksbegehrens zeigt er, wie ihn der Nationalrat in seiner
          Beilage abdruckt, auch wo er Inhaber öffentlicher Ämter nennt.
          Wen ein Ausschuss als
          Auskunftsperson anhört, nennt er nicht; er sagt nur, dass der
          Ausschuss Auskunftspersonen angehört hat. Den Text des Berichts
          liest er beim Abruf und speichert ihn nicht.
        </li>
        <li>
          Titel der Parlamentskorrespondenz und die Überschriften ihrer
          Abschnitte zitiert der Monitor unverändert; sie können Personen nennen, über die das Parlament berichtet, auch
          solche ohne öffentliches Amt.
        </li>
        <li>
          Wer der Europäischen Kommission eine Rückmeldung gegeben hat, liest
          der Monitor erst, wenn jemand danach fragt: zunächst die neuesten
          1.000 Rückmeldungen, weitere nur, wenn jemand sie anfordert,
          höchstens 5.000 je Frist. Die Namen der
          Organisationen hält er höchstens sechs Stunden im Arbeitsspeicher
          und speichert sie nicht.
        </li>
        <li>
          Es werden keine Profile gebildet und keine Personen über Verfahren
          hinweg verknüpft. Texte von Stellungnahmen gibt der Monitor nicht
          wieder. Er speichert auch keine, soweit sie als solche bezeichnet
          sind.
        </li>
      </ul>
      <p>
        Weil diese Daten nicht bei den Betroffenen erhoben wurden, gilt
        Art 14 DSGVO. Sie stammen von der Parlamentsdirektion
        (<ExternalLink
          href="https://www.parlament.gv.at/recherchieren/open-data/"
          class="link-inline"
        >parlament.gv.at</ExternalLink>), von den Seiten der Länder
        {{ statementLands }}, der Landtage
        {{ landtageRead }}, vom Datenportal data.gv.at (Verordnungsentwürfe
        aus Tirol) und vom Portal „Ihre Meinung zählt“
        der Europäischen Kommission; die Adressen stehen unter
        <NuxtLink to="/quellen" class="link-inline">Quellen und Lizenzen</NuxtLink>.
      </p>
      <p>
        Wer findet, dass ein Name hier nicht stehen sollte, bekommt das ohne
        Diskussion korrigiert – eine kurze
        E-Mail an
        <a
          :href="contact.mailto"
          class="link-inline"
        >{{ contact.email }}</a>
        genügt. Bei der Quelle bleibt der Eintrag davon unberührt; dafür ist
        sie zuständig.
      </p>
    </ProseSection>

    <ProseSection id="rights" heading="Rechte der Betroffenen">
      <p>
        Es besteht das Recht auf Auskunft (Art 15), Berichtigung (Art 16),
        Löschung (Art 17), Einschränkung der Verarbeitung (Art 18),
        Datenübertragbarkeit (Art 20) und Widerspruch gegen Verarbeitungen
        auf Grundlage berechtigter Interessen (Art 21 DSGVO). Eine
        formlose Nachricht an
        <a
          :href="contact.mailto"
          class="link-inline"
        >{{ contact.email }}</a>
        reicht.
      </p>
      <p>
        Unabhängig davon besteht ein Beschwerderecht bei der
        <ExternalLink
          href="https://www.dsb.gv.at"
          class="link-inline"
        >österreichischen Datenschutzbehörde</ExternalLink>, Barichgasse 40–42, 1030 Wien,
        <a href="mailto:dsb@dsb.gv.at" class="link-inline">dsb@dsb.gv.at</a>.
      </p>
    </ProseSection>

    <ProseSection id="version" heading="Stand">
      <p>
        26. Dezember 2026. Ändert sich etwas an der Verarbeitung, wird diese
        Erklärung vorher angepasst.
      </p>
    </ProseSection>
  </div>
</template>
