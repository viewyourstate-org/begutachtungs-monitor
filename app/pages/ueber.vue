<script setup lang="ts">
import { EXCEPT_CLOSED_DE, LAND_DRAFTS_CLOSED, laenderReadDe } from '#shared/utils/laender'
import { isSiteFeedbackOn } from '#shared/utils/siteFeedback'
import { REPORT_LABEL_DE } from '~/utils/contact'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { PUBLISHER } from '~/utils/publisher'
import { BUND_DRAFTS_PATH, LEVEL_PAGE_NAME_DE } from '#shared/utils/levelPaths'

usePageSeo({
  title: PAGE_NAME_DE['/ueber'],
  description:
    'Worum es beim Gesetzgebungsmonitor geht, wie er funktioniert, woher die Daten stammen und wo seine Grenzen liegen.',
})

const { siteFeedback: siteFeedbackSwitch } = useRuntimeConfig().public
const siteFeedback = isSiteFeedbackOn(siteFeedbackSwitch)
const contact = useContact()
</script>

<template>
  <div class="mx-auto w-full max-w-2xl">
    <h1 class="page-title">
      {{ PAGE_NAME_DE['/ueber'] }}
    </h1>

    <ProseSection id="mission" heading="Worum es geht" first>
      <!-- 16.11.2026: the section still described the Bund's Begutachtung
           alone. It follows the order of the monitor's goal: a law through
           its making, where one can take part, what became of the input,
           and then the other routes. -->
      <p>
        Der Gesetzgebungsmonitor folgt einem Gesetz durch seine Entstehung
        und zeigt, wo man sich beteiligen kann. Er beginnt in der
        Begutachtung, in der jede und jeder Stellung nehmen kann: welche
        Entwürfe des Bundes und {{ laenderReadDe('gen') }} gerade offen sind, wann die
        Fristen enden und welche Organisationen Stellung genommen haben.
      </p>
      <p>
        Genauso wichtig ist der Blick zurück: Was wurde aus dem Entwurf und
        aus den Stellungnahmen? Der Monitor verfolgt den Weg vom Entwurf über
        die Regierungsvorlage und das Parlament bis zur Kundmachung,
        vergleicht die Fassungen, wo die Quellen es zulassen, und zeigt
        Änderungen so deutlich wie Stillstand. Nachverfolgung, nicht
        Bewertung.
      </p>
      <p>
        Dazu kommen Gesetze, die ohne Begutachtung entstehen, das EU-Recht
        von der Konsultation der Kommission bis zur Umsetzung in Österreich
        und die Anliegen an den Bund: Petitionen, Bürgerinitiativen und
        Volksbegehren. Alle Wege auf einen Blick zeigt die Seite
        <NuxtLink to="/wege" class="link-inline">Wege</NuxtLink>.
      </p>
      <!-- Phrased as a question, not as a plan: a question the tool asks
           does not age, a roadmap does. That is exactly what the section
           „Woran gearbeitet wird" failed on — it never stood a single day
           without one of its items already being out of date. -->
      <p>
        Über viele Verfahren hinweg wird daraus eine Frage, die bisher
        niemand beantworten kann: Wie oft ändern sich Entwürfe nach der
        Begutachtung tatsächlich?
      </p>
    </ProseSection>

    <!-- 16.11.2026: one job per page. Licences stand on /quellen, the names
         rule and what the site does not do on /datenschutz, what a source
         publishes on /vision. This section names them and links; it
         repeats none of them. 05.12.2026: „hält sie kurz im
         Zwischenspeicher" read as all the server holds, while it also keeps
         files (the counts, Steiermark's closed periods, two daily copies);
         the sentence after it points to where those stand,
         /datenschutz#hosting. -->
    <ProseSection id="how" heading="Wie es funktioniert">
      <p>
        Alle Daten stammen aus amtlichen Quellen: vom Parlament, aus dem
        Rechtsinformationssystem des Bundes, von den Seiten einiger Landtage
        und {{ laenderReadDe('gen') }}, vom Datenportal data.gv.at, aus EUR-Lex und von der Europäischen Kommission.
        Der Monitor ruft sie bei Bedarf ab und hält sie kurz im
        Zwischenspeicher; eine eigene Datenbank gibt es nicht. Was sonst auf
        dem Server liegt, steht in der
        <NuxtLink to="/datenschutz#hosting" class="link-inline">Datenschutzerklärung</NuxtLink>.
      </p>
      <ul>
        <li>
          <NuxtLink to="/quellen" class="link-inline">Quellen und Lizenzen</NuxtLink>:
          welche Quelle unter welcher Lizenz steht.
        </li>
        <li>
          <NuxtLink to="/vision" class="link-inline">Vision für die österreichische Gesetzgebung</NuxtLink>:
          was der Bund und die Länder zu einem Gesetzesentwurf
          veröffentlichen, was fehlt und was es bräuchte.
        </li>
        <li>
          <NuxtLink to="/datenschutz" class="link-inline">Datenschutz</NuxtLink>:
          keine Konten, kein Tracking, keine eingebundenen Drittanbieter;
          Privatpersonen, die Stellungnahmen einbringen, werden gezählt, nie
          genannt.
        </li>
      </ul>
      <!-- Voluntary, and deliberately without the article number: no text
           the site shows about a draft is model-generated, and its own
           copy is reviewed by a person and owned by the Medieninhaber — the
           human-review exception of Art 50(4) AI Act. Citing it here would
           read as a legal opinion; the facts are what a reader can check. If
           a model ever produces what a page shows, this paragraph stops
           being true. The sentence names the two apart since 25.11.2026:
           the Medieninhaber is a Verein, and a Verein reviews nothing.
           28.11.2026: one page does show a model's reading, and the
           paragraph names it: on `/zahlen`, whether a Regierungsvorlage
           says what it took up was read by the assistant and checked by a
           person, with every passage quoted there. 29.11.2026: the same
           reading stands at each draft's Regierungsvorlage („Sagt die
           Regierungsvorlage, was sie übernommen hat?", `TakenUpFact`), so
           the paragraph names both places.
           A Vorlage the reading did not cover is searched there by ordinary
           software at request time, which the first sentence covers.
           29.11.2026 (maintainer): the last sentence says „gelesen", where
           it said „geprüft". A person reads every text and answers for it;
           „geprüft" claimed that a person held each fact against its
           source. The reading of the Vorlagen keeps „geprüft" for
           the classes with a passage; the others are checked in samples,
           and the sentence says so (30.11.2026). The sentence is a standing claim, kept true by
           a rule: no text a reader sees goes live before a person has read
           it (`docs/decisions/legal.md`). -->
      <p>
        Beim Programmieren und Formulieren hilft ein KI-Assistent. Was der
        Monitor zu einem Entwurf zeigt, erzeugt aber kein Sprachmodell:
        Fristen, Zahlen und Texte kommen aus den amtlichen Quellen, die
        Vergleiche rechnet gewöhnliche Software, und beim Aufruf einer Seite
        wird kein KI-System befragt. Eine Ausnahme steht auf der Seite
        <NuxtLink to="/zahlen#uebernommen" class="link-inline">Begutachtung im Bund in Zahlen</NuxtLink>
        und bei den Entwürfen unter „Die Regierungsvorlage“:
        Ob eine Regierungsvorlage sagt, was sie aus der Begutachtung
        übernommen hat, hat ein KI-Assistent gelesen. Ein Mensch hat jede
        Einordnung geprüft, zu der dort eine Stelle im Wortlaut steht, die
        übrigen nur in Stichproben. Jeden Text dieser Website hat
        ein Mensch gelesen; verantwortet wird er vom Medieninhaber.
      </p>
    </ProseSection>

    <!-- 11.12.2026: the links and what they do stand on /abonnieren, one
         fact on one page; the section and its anchor stay for whoever
         linked here. -->
    <ProseSection id="subscribe" heading="Abonnieren">
      <p>
        Neue Entwürfe und ihre Fristen lassen sich ohne Registrierung als
        Kalender oder RSS-Feed abonnieren, für den Bund und jedes Land{{ EXCEPT_CLOSED_DE }}
        einzeln, eine gefilterte Liste auch als eigenen RSS-Feed, mit dem
        Kalender oder Feed-Reader, den man ohnehin nutzt:
        <NuxtLink to="/abonnieren" class="link-inline">{{ PAGE_NAME_DE['/abonnieren'] }}</NuxtLink>.
      </p>
    </ProseSection>

    <!-- 24.11.2026: promise and aim are two sentences. The paragraph said
         „zielt auf … AAA" with one named exception, which read as AAA held
         everywhere else; it is not (line length, reading level). AA is
         what a reader can hold the monitor to, AAA the direction. The
         second paragraph says what nobody has tested and what lies outside
         the monitor, so the section is the whole answer to „is it
         accessible?" and a mail can link it. -->
    <ProseSection id="a11y" heading="Barrierefreiheit">
      <p>
        Der Monitor sagt WCAG 2.2 auf Konformitätsstufe AA zu und zielt auf
        AAA. Zugesagt heißt: Was Stufe AA nicht erfüllt, ist ein Fehler und
        wird behoben. Stufe AAA erreicht er, wo es geht, etwa beim Kontrast:
        Alle Textfarben haben ein Kontrastverhältnis von mindestens 7:1.
        Bedeutung hängt nie an Farbe allein, und die Seite ist vollständig
        per Tastatur nutzbar. Bedienelemente sind auf Touch-Geräten
        mindestens 44 Pixel groß, mit der Maus mindestens 36 – das erfüllt
        Stufe AA, nicht AAA. Reduzierte Bewegung wird respektiert. In den
        Textvergleichen werden gestrichene und neue Stellen auch für
        Screenreader angesagt. Links auf fremde Seiten öffnen durchgehend ein
        neues Fenster und sagen es an.
      </p>
      <p>
        Unabhängig geprüft ist das noch nicht, und auch nicht mit Menschen
        getestet, die Hilfstechnik nutzen. Die verlinkten amtlichen
        Dokumente sind oft PDF; ihre Zugänglichkeit liegt bei der Stelle,
        die sie veröffentlicht. Eine Fassung in einfacher oder Leichter
        Sprache gibt es nicht. Wer auf eine Barriere
        stößt, hilft dem Projekt mit einem Hinweis an
        <a
          :href="contact.mailto"
          class="link-inline"
        >{{ contact.email }}</a>.
      </p>
    </ProseSection>

    <ProseSection id="history" heading="Vorgeschichte">
      <p>
        <ExternalLink
          href="https://github.com/Forum-Informationsfreiheit/OffenesParlament"
          class="link-inline"
        >OffenesParlament.at</ExternalLink>, ein Projekt des Forum Informationsfreiheit, hat
        Ministerialentwürfe in Begutachtung schon vor rund zehn Jahren
        beobachtbar gemacht, inklusive E-Mail-Benachrichtigungen. Es blieb in
        der Beta und ist seit Jahren offline; der Quellcode ist unter der
        BSD-2-Clause-Lizenz archiviert. Der Gesetzgebungsmonitor baut diesen
        Ausschnitt auf den heutigen offiziellen Schnittstellen neu – und
        ergänzt, was damals nicht versucht wurde: die Nachverfolgung, was aus
        den Entwürfen wurde.
      </p>
      <!-- Stays for good, unlike the note in the header (`SITE_NAME_SHOWS_FORMER`):
           older links and texts carry the former name. -->
      <p>
        Bis Dezember 2026 hieß der Monitor Begutachtungs-Monitor.
      </p>
    </ProseSection>

    <!-- 18.11.2026: the answer to „how far can I rely on it?", in one place
         a reader can link. Until then the site said only what the monitor
         is not (Impressum, footer, „Grenzen"). Three statements, each one
         the code keeps: what is passed through is the source's; what is
         derived is ours and says so; a missing assignment proves no
         absence. The figures stand on /genauigkeit (the comparisons, since
         19.11.2026), the legal sentence on /impressum#unofficial; none is
         repeated here. The counts of the assignments stood on /datenlage
         until 23.12.2026. -->
    <ProseSection id="reliability" heading="Wie verlässlich die Angaben sind">
      <p>
        Fristen, Zahlen und Dokumente übernimmt der Monitor aus den
        amtlichen Quellen und verlinkt jede Angabe auf ihr Original. Sie
        sind so vollständig und so richtig wie die Quelle selbst.
        <!-- Only Kärnten's letters give the monitor a Frist to reckon (`deadlineFrom`). -->
        <template v-if="!LAND_DRAFTS_CLOSED.includes('ktn')">
          Nennt ein Land keine Frist, rechnet der Monitor sie aus dem
          Schreiben des Landes und sagt das dazu.
        </template>
      </p>
      <p>
        Was der Monitor selbst ableitet, sagt er dazu: welche
        Regierungsvorlage oder welcher Antrag und welche Kundmachung zu
        einem Entwurf gehören und zu welchem Landesgesetz ein Antrag im
        Landtag führte,
        wo die Quelle es nicht nennt oder ihre Angabe nicht zum Entwurf
        passt, die Textvergleiche, die Zählungen auf der Seite
        <NuxtLink to="/zahlen" class="link-inline">Begutachtung im Bund in Zahlen</NuxtLink>
        und wie sich der Gesetzestext eines Antrags seit seiner
        Einbringung geändert hat, in der Liste
        <NuxtLink :to="BUND_DRAFTS_PATH" class="link-inline">{{ LEVEL_PAGE_NAME_DE[BUND_DRAFTS_PATH] }}</NuxtLink>.
        Unter jedem
        solchen Abschnitt steht, was vom Monitor stammt, und „Methode“ öffnet
        dort, wie es entsteht. Eine fehlende
        Zuordnung heißt, dass der Monitor keine gefunden hat, nicht, dass es
        keine gibt. Wo etwas fehlt, steht dabei, warum. Wie die Textvergleiche
        geprüft sind, was dabei herauskommt und was nicht gemessen ist, steht unter
        <NuxtLink to="/genauigkeit" class="link-inline">Genauigkeit</NuxtLink>.
      </p>
      <p>
        Der Monitor ist
        <NuxtLink to="/impressum#unofficial" class="link-inline">kein amtliches Angebot</NuxtLink>.
        Wo es darauf ankommt, gilt das verlinkte Original.
      </p>
    </ProseSection>

    <!-- Concrete limits rather than a blanket label (the word „Prototyp"
         devalued the data and warned nobody about the text comparison,
         where an error can actually arise). No date and no claim about the
         rest of the site: both went stale (16.11.2026). -->
    <ProseSection id="limits" heading="Grenzen">
      <ul>
        <li>
          Der Textvergleich ist eine Ableitung, keine amtliche Fassung. Bei
          Novellen vergleicht er die Änderungs<em>anweisungen</em>; wie das
          Gesetz danach lautet, zeigt der Monitor nur für die
          Paragraphen, die die Textgegenüberstellung des Ministeriums
          bestätigt oder bei denen der Gesetzestext des Entwurfs in zwei
          Fassungen (XML und PDF) dasselbe sagt wie unser Ergebnis; dort
          steht beim Paragraphen, worin die Textgegenüberstellung abweicht.
          <template v-if="!LAND_DRAFTS_CLOSED.includes('ktn')">
            In Kärnten druckt die Textgegenüberstellung nur die Anweisungen;
            dort setzt der Monitor den neuen Wortlaut selbst zusammen, und
            jeder solche Paragraph trägt „nicht geprüft“.
          </template>
          Im Zweifel gilt das verlinkte Original. Welche Fehler
          seine Prüfungen fangen und welche nicht, steht unter
          <NuxtLink to="/genauigkeit" class="link-inline">Genauigkeit</NuxtLink>.
        </li>
        <li>
          Benachrichtigungen gibt es nur als Feed und Kalender, nicht per
          E-Mail.
        </li>
        <li>
          Es wird keine Historie geführt: Fristverlängerungen und das
          Anwachsen der Stellungnahmen sind im Nachhinein nicht ablesbar.
          Angekündigte, noch nicht gestartete Begutachtungen kennen die
          Quellen nicht.
        </li>
      </ul>
    </ProseSection>

    <!-- 16.11.2026: says in so many words who receives the money and that
         nothing is given for it. 25.11.2026: the Verein runs the monitor,
         but it has no account yet, so the recipient is still a private
         person and the paragraph says „nicht an den Verein". The Impressum's
         „Beteiligungsverhältnisse" says both, the costs too;
         `/datenschutz#donations` says to whom a donation goes. Change the
         three together. -->
    <ProseSection id="support" heading="Unterstützen">
      <p>
        Der Monitor ist werbefrei und ohne Bezahlschranke. Betrieben wird er
        vom Verein {{ PUBLISHER.shortName }}; die Kosten für Server, Domains
        und E-Mail trägt bisher Manuel Meindl als Privatperson, und der Verein hat noch
        kein eigenes Konto. Wer das Projekt unterstützen möchte, kann das über
        <ExternalLink
          href="https://liberapay.com/manuelmeindl/donate"
          class="link-inline"
        >Liberapay</ExternalLink>
        tun – oder per Überweisung an Manuel Meindl, IBAN
        <span class="select-all font-medium text-ink">AT59 1501 3002 3104 4157</span>.
        Beiträge sind deshalb freiwillige Zuwendungen an ihn persönlich, nicht
        an den Verein, und ohne Gegenleistung: Sie decken Server, Domains und
        E-Mail, was darüber hinausgeht, fließt in die Weiterentwicklung. Steuerlich
        absetzbar sind sie nicht.
      </p>
    </ProseSection>

    <!-- The address and what to do about a mistake (17.11.2026). „Fragen,
         Hinweise und Feedback" asked nobody in particular; the invitation
         to work with the project is the footer's first line, on every
         page. -->
    <ProseSection id="contact" heading="Kontakt">
      <p>
        Eine Adresse für alles:
        <a
          :href="contact.mailto"
          class="link-inline"
        >{{ contact.email }}</a>. Es antwortet Manuel Meindl. Den Monitor
        betreibt der Verein {{ PUBLISHER.shortName }}; die Angaben dazu
        stehen im
        <NuxtLink to="/impressum#owner" class="link-inline">Impressum</NuxtLink>.
      </p>
      <!-- 30.11.2026: where „Feedback zum Monitor" is on, it is the first
           way named, and „Fehler melden" opens its field instead of a mail
           (`SectionCredits`). A copy without it keeps the paragraph below.
           Since 01.12.2026 its first mention opens the field, as „Fehler
           melden" does, and leads to `/feedback` without script. -->
      <p v-if="siteFeedback">
        Eine Angabe stimmt nicht, ein Paragraph ist falsch zugeordnet, etwas
        fehlt oder ist schwer zu verstehen: Jeder solche Hinweis hilft, über
        <SiteFeedbackLink />
        auf jeder Seite (ohne Absender, ohne Antwort),
        per E-Mail oder als
        <ExternalLink
          href="https://github.com/viewyourstate-org/begutachtungs-monitor/issues"
          class="link-inline"
        >GitHub-Issue</ExternalLink>.
        Was aus dem Feedback wird, steht auf der Seite
        <NuxtLink to="/feedback" class="link-inline">„Feedback und Änderungen“</NuxtLink>.
        Wo der Monitor selbst vergleicht, zählt oder einordnet, steht unter
        dem Abschnitt „{{ REPORT_LABEL_DE }}“; das öffnet dasselbe Feld und
        trägt Seite und Abschnitt gleich ein.
      </p>
      <p v-else>
        Eine Angabe stimmt nicht, ein Paragraph ist falsch zugeordnet, etwas
        fehlt oder ist schwer zu verstehen: Jeder solche Hinweis hilft, per
        E-Mail oder als
        <ExternalLink
          href="https://github.com/viewyourstate-org/begutachtungs-monitor/issues"
          class="link-inline"
        >GitHub-Issue</ExternalLink>.
        Wo der Monitor selbst vergleicht, zählt oder einordnet, steht unter
        dem Abschnitt „{{ REPORT_LABEL_DE }}“; der Link dort trägt die Seite gleich in
        die Nachricht ein.
      </p>
    </ProseSection>
  </div>
</template>
