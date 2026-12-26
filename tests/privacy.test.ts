import { describe, expect, it } from 'vitest'
import { ORG_OPENINGS } from '../server/utils/parliament/orgAllowlist'
import { classifySubmitter, readUpstreamFlag } from '../server/utils/parliament/privacy'

describe('classifySubmitter', () => {
  describe('organisations — the name is preserved', () => {
    it.each([
      'Bundeskanzleramt; Verfassungsdienst',
      'Vegane Gesellschaft Österreich',
      'Wirtschaftskammer Österreich',
      'Bundesministerium für Finanzen',
      'Österreichischer Gewerkschaftsbund',
      'Amt der Oö. Landesregierung',
      'Universität Wien, Institut für Staatsrecht',
      'Verein für Konsumenteninformation',
      'Arbeiterkammer Wien',
      'Stadt Graz',
      'Land Tirol',
      'Österreichische Gesundheitskasse',
      'Caritas Österreich',
      'Rechtsanwaltskammer Wien',
    ])('%s → organisation', (name) => {
      expect(classifySubmitter(name)).toEqual({ kind: 'organisation', name })
    })

    it('recognizes legal forms (GmbH, AG, e.U.)', () => {
      expect(classifySubmitter('Muster Consulting GmbH')).toEqual({
        kind: 'organisation',
        name: 'Muster Consulting GmbH',
      })
      expect(classifySubmitter('Verbund AG')).toEqual({
        kind: 'organisation',
        name: 'Verbund AG',
      })
      // e.U. is a legal form too, but it names its owner — see „an e.U.
      // under its owner’s name is the owner" below.
      expect(classifySubmitter('Tischlerei und Montage e.U.')).toEqual({
        kind: 'organisation',
        name: 'Tischlerei und Montage e.U.',
      })
    })

    it('strong org signals beat the comma pattern', () => {
      expect(classifySubmitter('Wirtschaftskammer Österreich, Abteilung Sozialpolitik')).toEqual({
        kind: 'organisation',
        name: 'Wirtschaftskammer Österreich, Abteilung Sozialpolitik',
      })
    })

    /* The classes the corpus audit of 2026-09-15 found filed as "Privatperson"
     * (scripts/audit/classifier.ts): 334+ rows in GP XXVIII, led by the
     * ministries' short form. Every string here is a real list-142 spelling. */
    it.each([
      'BM f. Finanzen',
      'BM f. Arbeit, Soziales, Gesundheit, Pflege und Konsumentenschutz',
      'Datenschutzbehörde',
      'Datenschutzbehörde; Datenschutzbehörde',
      'Finanzmarktaufsicht (FMA); Internationale Angelegenheiten & Legistik',
      'Oberlandesgericht Wien; Geschäftsabteilung der Präsidentin',
      'Landesgericht Korneuburg',
      'Staatsanwaltschaft Innsbruck, Staatsanwaltschaft Feldkirch',
      'Oö. Umweltanwaltschaft',
      'Kinder- und Jugendanwaltschaften Österreichs',
      'Oesterreichische Nationalbank; Rechtsabteilung',
      'Presseclub Concordia',
      'Chaos Computer Club Wien (C3W)',
      'Österreichische Liga für Menschenrechte',
      'Islamische Föderation Wien; Frauenjugendabteilung',
      'Kuratorium für Verkehrssicherheit (KFV)',
      'VIVID - Fachstelle für Suchtprävention',
      'Umweltschutzorganisation GLOBAL 2000',
      'GLOBAL 2000',
      'Greenpeace in Zentral- und Osteuropa',
      'ÖKOBÜRO - Allianz der Umweltbewegung',
      'Anwältin für Gleichbehandlungsfragen für Menschen mit Behinderungen',
      'LEFÖ-IBF Interventionsstelle für Betroffene des Frauenhandels; NGO',
      'VCÖ',
      'ÖVI',
      'ÖHGB; Rechtsabteilung',
      'WEISSER RING',
      // "Vier Pfoten; Stiftung für Tierschutz" belongs here by kind, but it
      // is an allowlist HEAD match and prints "Vier Pfoten" alone — see
      // "allowlist display names" below.
      'Die Österreichischen Rechtsanwälte; Österreichischer Rechtsanwaltskammertag',
      'Österreichische Kinderfreunde; Bundesorganisation',
      'Österreichischer Werberat; Gesellschaft zur Selbstkontrolle der Werbewirtschaft',
      'Österreichische HochschülerInnenschaft; Bundesvertretung',
      'Bund Österreichischer Frauenvereine; National Council of Women - Austria',
      'Neustart, gemeinnütziger Verein',
      'WU Wien, Institut für Österreichisches und Europäisches Wirtschaftsstrafrecht',
      'Österreichischer Mieter-, Siedler und Wohnungseigentümerbund - ÖMB',
    ])('%s → organisation (audit class)', (name) => {
      expect(classifySubmitter(name)).toEqual({ kind: 'organisation', name })
    })

    it('matches the Ö-initial abbreviations (ASCII \\b never did)', () => {
      for (const name of ['ÖAMTC; Rechtsdienste', 'ÖGB; Volkswirtschaft', 'SPÖ Wien', 'ARBÖ ; Rechtsabteilung', 'ÖH BOKU']) {
        expect(classifySubmitter(name).kind, name).toBe('organisation')
      }
    })

    /* The class list 142 flags `I` and the name heuristic filed as "person"
     * (2026-09-27): 3 of the 21 Stellungnahmen on 313 d.B. (GP XXVIII), and
     * 27 rows across GP XXVIII/XXVII in all. Real list-142 spellings. The
     * flag is what found them; the patterns are what publish them, so each
     * holds WITHOUT a flag too. */
    it.each([
      'Energie-Control ; Recht',
      'Österreichs E-Wirtschaft; Energiepolitik & Strategie',
      'Österreichs E-Wirtschaft',
      'Oesterreichs Energie; Generalsekretariat',
      'Arbeiter-Samariter-Bund Österreichs',
      'Parlamentarisches Datenschutzkomitee',
      'Parlamentarisches Datenschutzkommitee',
      'Parlamentarisches Datenschutzkomitee (PDK)',
      'Komitee 3 Gemeinden – 1 Ziel',
    ])('%s → organisation (upstream I, read as person until 2026-09-27)', (name) => {
      expect(classifySubmitter(name)).toEqual({ kind: 'organisation', name })
      expect(classifySubmitter(name, 'I')).toEqual({ kind: 'organisation', name })
    })

    /* The whole review queue of 2026-09-28 (flag `I`, filed as "person"),
     * one real list-142 spelling per pattern added that day. Like the block
     * above, each holds without the flag: the pattern publishes, not `I`. */
    it.each([
      'Datenschutzrat',
      'Büro des Fiskalrates',
      'Rat für Forschung und Technologieentwicklung',
      'Unabhängiger Monitoringausschuss zur Umsetzung der UN-BRK',
      'Zentralausschuss für APS in Kärnten',
      'Finanzprokuratur; Geschäftsfeld VII',
      'Generalprokuratur beim OGH',
      'Bildungsdirektion Tirol',
      'ORF Generaldirektion',
      'Präsidentschaftskanzlei',
      'UN-Flüchtlingshochkommissariat UNHCR',
      'FH Campus Wien; Rektorat',
      'TU Wien; Senat',
      'Begutachtungssenat des Oberlandesgerichtes Linz',
      'Der Präsident des Oberlandesgerichtes Graz',
      'Danube Private University; Rektorat',
      'Gustav Mahler Privatuniverstität für Musik',
      'Hochschulkollegium der PH Tirol',
      'Psychoanalytisches Seminar Innsbruck (PSI)',
      'Arbeitskreis der Automobilimporteure',
      'ARGE Pflegedirektoren Salzburg',
      'IG Bildende Kunst',
      'Amnesty International',
      'Austrian Nursing Directors Association',
      'Open Knowledge Foundation',
      'European Writers\' Council',
      'Management Center Innsbruck',
      'Austrian Convention Bureau; Dachverband der österreichischen Kongress- und Tagungsindustrie',
      'SBA Research gGmbH; DECSYS - Decentralized Systems Group',
      'TikTok Technology Limited',
      'Entain Plc',
      'Facebook Ireland Inc.',
      'Die Tagespresse Medien FlexCo; FlexCo',
      'Bündnis gegen Armut und Wohnungsnot',
      'Bürgerbewegung #BürgerVerändernGemeinsam',
      'Radlobby Vorarlberg',
      'Echte Demokratie - Volksbegehren',
      'Union für die Rechte von Gefangenen',
      'Demokratische Alternative; Vorstand',
      'VÖS - Bund der Steuerzahler',
      'Volkshilfe',
      'Stabsstelle Ukraine Flüchtlingskoordination',
      'Ombudstelle für Studierende',
      'Naturhistorisches Museum Wien; Generaldirektion',
      'Israelitische Kultusgemeinde Wien',
      'SOS-Kinderdorf; Geschäftsführung',
      'Landtagsklub der Grünen Steiermark',
      'Wiener Stadtwerke Gruppe; Public Affairs',
      'Südwind-Magazin',
      'Landesumweltanwalt Tirol',
      'PSY-Weiterbildungseinrichtungen Österreichweit',
      'Zentralanstalt für Meteorologie und Geodynamik (ZAMG)',
      'Naturschutzfreunde',
      'Verkehrswende Tulln-Klosterneuburg',
      'Aktienforum',
      'NÖ Landesvereins für Erwachsenenschutz; Erwachsenenvertretung, Bewohnervertretung',
      'AK Österreich, Bundesarbeitskammer',
      'BM für Bildung, Wissenschaft und Forschung; Zentralausschuss im Bereich Wissenschaft und Forschung',
    ])('%s → organisation (upstream I, read as person until 2026-09-28)', (name) => {
      expect(classifySubmitter(name)).toEqual({ kind: 'organisation', name })
      expect(classifySubmitter(name, 'I')).toEqual({ kind: 'organisation', name })
    })

    it('reads decomposed umlauts as the letters they are (NFC)', () => {
      // Upstream: "Steirische Landesgeschäftsstelle des Österreichischen …".
      const decomposed = 'Steirische Landesgeschäftsstelle des Österreichischen Hebammengremiums'
      expect(classifySubmitter(decomposed)).toEqual({
        kind: 'organisation',
        name: decomposed.normalize('NFC'),
      })
    })

    it('allowlisted brand-style names without org keywords', () => {
      expect(classifySubmitter('epicenter.works')).toEqual({
        kind: 'organisation',
        name: 'epicenter.works',
      })
      expect(classifySubmitter('EPICENTER.WORKS')).toEqual({
        kind: 'organisation',
        name: 'EPICENTER.WORKS',
      })
      // Not allowlisted, no org signal → stays safely hidden.
      expect(classifySubmitter('example.works')).toEqual({ kind: 'person', name: null })
    })
  })

  describe('private persons — the name is ALWAYS suppressed (GDPR)', () => {
    it.each([
      'Mustermann, Maria',
      'Huber Franz, Mag.',
      'Musteriadis, Ioannis',
      'Dr. Mustermann, Maria',
      'Berger-Steiner, Anna Lena',
      'van der Bellen, Alexander',
      'Univ.-Prof. Dr. Huber, Josef',
      'Mag.a Steiner, Julia',
    ])('%s → person without a name', (name) => {
      expect(classifySubmitter(name)).toEqual({ kind: 'person', name: null })
    })

    /* Surnames that carry an org keyword inside the word. What guards them
     * is the word boundary in the pattern — but the BARE comma form never
     * reaches the weak org patterns at all: `classifyByName` returns on
     * PERSON_COMMA_FORM_RE first, and only the strong signals are asked
     * before it. The shape that puts the boundary under load is the same
     * name WITH an affiliation: there `leadsWithPersonName` asks
     * `carriesOrgSignal` about the naming segment, and a keyword firing
     * inside the surname hands the row to the affiliation's keyword, which
     * publishes it whole — the 239-row error of GP XXVII.
     *
     * So each boundary is pinned by one affiliated case: drop the `\b`
     * around "liga" or "bank", or the lookbehind or the lookahead on the
     * acronym list, and exactly one of these fails. The acronym list is
     * case-sensitive, so only an all-caps surname can reach ÖH or NEOS at
     * all — that is why the two spellings are both here. A false org signal
     * in the head defeats `leadsWithUnsignedSegment` as surely as it
     * defeats `leadsWithPersonName`, so the second guard does not cover for
     * a broken boundary here.
     *
     * The digit case is carried by `leadsWithUnsignedSegment` instead —
     * `isPersonShaped` refuses any naming segment with a digit, so nothing
     * that reads the name can help there. Synthetic stand-ins throughout:
     * the corpus spellings are real people, the fragment and its position
     * in the word are what is under test. */
    it.each([
      'Testliga, Dora',
      'Musterbank, Christine',
      'MUSTERMANN, PETER',
      'Muster, Ma8',
      'Testöh, Anna',
      'Neosmuster, Max',
      'Testliga, Dora; Universität Wien',
      'Musterbank, Christine; Verein Musterstadt',
      'MUSTERMANN, PETER; Universität Wien',
      'Muster, Ma8; Universität Wien',
      'Testöh, Anna; Universität Wien',
      'Neosmuster, Max; Universität Wien',
      'TESTÖH, ANNA; Universität Wien',
      'NEOSMUSTER, MAX; Universität Wien',
    ])('%s → person despite a keyword-like fragment', (name) => {
      expect(classifySubmitter(name)).toEqual({ kind: 'person', name: null })
      expect(classifySubmitter(name, 'P')).toEqual({ kind: 'person', name: null })
    })

    /* A person with an affiliation is a person. Before 2026-09-15 the
     * affiliation's keyword won and the whole string, name included, was
     * published as an organisation — 239 rows in GP XXVII. */
    it.each([
      'Huber, Anna; Universität Wien',
      'Huber, Anna; Raubal GmbH - Metallwarenfabrik',
      'Mustermann Gregor, Dr.; Rechtsanwalt; Beispiel & Mustermann Rechtsanwälte GesbR',
      'Mustermann, Florian; Dr. med. dent. Mustermann',
      'Huber Anna; Amt der Tiroler Landesregierung',
      'Huber, Anna, Universität Wien',
      'Huber Anna, Richterin am Landesgericht Wien',
      'Musterfrau BEd., Renate; Fachschule für Sozialberufe',
      'Dr. Huber, Anna; Institut für Strafrecht und Kriminologie',
      'Dr. Maria Musterfrau, hba Rechtsanwälte GmbH',
      'Mustermann Max; Parteifreier Gewerkschafter',
      'Huber, Anna; Österreichischer Staatsbürger',
      'huber, anna; österreichischer staatsbürger',
      'Anna Huber/Max Mayer, ÖHXY; Hochschüler_innenschaft an der XY',
      'Anna Huber und Max Mayer, Studienvertretung Physik',
    ])('%s → person (affiliation dropped with the name)', (name) => {
      expect(classifySubmitter(name)).toEqual({ kind: 'person', name: null })
    })

    /* The same shape where the HEAD is unreadable as a name. An adversarial
     * probe on 2026-09-23 composed these five and every one was published
     * whole: the head defeats `isPersonShaped` — all caps reads as an
     * acronym, a digit or a zero-width space breaks the comma form, "Dr.
     * med. univ." leaves a residue no shape matches, and the PLZ suffix was
     * only recognised at the end of the string — and the affiliation's
     * keyword then decided. `leadsWithUnsignedSegment` answers all five
     * without reading the name: the head carries no organisation word.
     * At every flag, because `I` is the live case — column 19 is populated
     * on 100 % of rows, so a leak at `I` is a leak in production. */
    it.each([
      'MUSTERMANN ANNA; Universität Wien',
      'Mustermann, Anna2; Universität Wien',
      'Mustermann,\u200BAnna; Universität Wien',
      'Mustermann, Anna, Dr. med. univ.; Muster Klinik',
      'Mustermann, Anna (1010 Wien); Universität Wien',
    ])('%s → person, whatever the head looks like', (name) => {
      for (const flag of [null, 'P', 'I'] as const) {
        expect(classifySubmitter(name, flag), `flag ${flag}`).toEqual({ kind: 'person', name: null })
      }
    })

    /* The price of that guard, measured over all 6.272 GP-XXVIII list-142
     * rows on 2026-09-23: six organisations whose naming segment carried no
     * org word at all. Four got a pattern, two an allowlist entry — the
     * guard costs no visible row, and this is the test that says so. */
    it.each([
      ['Fa. Softec, www.softec.at; Softec Austria', 'Fa. Softec, www.softec.at; Softec Austria'],
      [
        'apfl-ÖLI-ug Aktive Pflichtschullehrer:innen Wien; Personalvertretung',
        'apfl-ÖLI-ug Aktive Pflichtschullehrer:innen Wien; Personalvertretung',
      ],
      ['eBay; eBay Marketplaces GmbH', 'eBay'],
      ['akzente Salzburg; Fachstelle Suchtprävention', 'akzente Salzburg'],
      [
        'Klima- und Energiefonds; Österreichische Koordinationsstelle für Energiegemeinschaften',
        'Klima- und Energiefonds; Österreichische Koordinationsstelle für Energiegemeinschaften',
      ],
      ['AktionsGemeinschaft; Bundesorganisation', 'AktionsGemeinschaft; Bundesorganisation'],
    ])('the affiliation guard still publishes: %s', (raw, shown) => {
      expect(classifySubmitter(raw)).toEqual({ kind: 'organisation', name: shown })
      expect(classifySubmitter(raw, 'I')).toEqual({ kind: 'organisation', name: shown })
    })

    it('reads a zero-width space as the nothing it is', () => {
      // U+200B is not matched by `\s`, so the comma form saw "Mustermann,Anna"
      // as one token until the normalisation dropped it.
      expect(classifySubmitter('Mustermann,\u200BAnna')).toEqual({ kind: 'person', name: null })
      expect(classifySubmitter('Muster\uFEFFmann, Anna')).toEqual({ kind: 'person', name: null })
    })

    it('reads the "(postal code town)" suffix before a semicolon too', () => {
      expect(classifySubmitter('Huber, Franz (4880 St. Georgen im Attergau); Universität Wien')).toEqual({
        kind: 'person',
        name: null,
      })
    })

    it('leaves organisations whose own name is comma-shaped alone', () => {
      for (const name of [
        'Land Tirol, Abteilung Verfassungsdienst; Verfassungsdienst',
        'Bundeskanzleramt; Verfassungsdienst',
        'Amt der Kärntner Landesregierung; Abteilung 1 – Verfassungsdienst',
        'Wirtschaftskammer Österreich, Abteilung Sozialpolitik',
        'Universität Wien, Institut für Staatsrecht, Abteilung Verfassungsrecht',
        'Stadt Wien, MA 62; Verfassungsdienst',
        'Presseclub Concordia; Generalsekretariat',
        'Vier Pfoten/Tierschutz Austria; gemeinsame Stellungnahme',
        'Ärzte ohne Grenzen/Médecins Sans Frontières, Sektion Österreich',
      ]) {
        expect(classifySubmitter(name), name).toEqual({ kind: 'organisation', name })
      }
    })

    it('strips "(postal code town)" suffixes and classifies as person', () => {
      expect(classifySubmitter('Huber, Franz (4880 St. Georgen im Attergau)')).toEqual({
        kind: 'person',
        name: null,
      })
      expect(classifySubmitter('Mustermann, Maria (1010 Wien)')).toEqual({
        kind: 'person',
        name: null,
      })
    })

    it('last names that sound like org words do not leak', () => {
      expect(classifySubmitter('Land, Michael')).toEqual({ kind: 'person', name: null })
      expect(classifySubmitter('Kammer, Josef')).toEqual({ kind: 'person', name: null })
      expect(classifySubmitter('Kirchner, Maria')).toEqual({ kind: 'person', name: null })
      expect(classifySubmitter('Österreicher, Franz')).toEqual({ kind: 'person', name: null })
    })

    /* The shapes the 2026-09-27 patterns (`Österreichs`, `Komitee`,
     * `E-Control`) meet among persons in list 142 — every one of them
     * `P`-flagged there, so each is asserted WITHOUT the flag: the name
     * decides, the veto is not what holds them. Persons synthetic, the
     * affiliations as they stand upstream. */
    it.each([
      'Mustermann, Anna; Bürgerin Österreichs',
      'Mustermann, Max; Staatsbürger; innen Österreichs',
      'Mustermann Dr., Max; Christliche Partei Österreichs',
      'Mustermann, Max M.; Komitee zur Verteidigung der Grundrechte',
      'Anna Mustermann; Österreichs E-Wirtschaft',
      'Mustermann, Anna, Energie-Control Austria',
      'Mustermann Anna, Parlamentarisches Datenschutzkomitee',
    ])('a person filing with an org word of 2026-09-27 stays hidden: %s', (name) => {
      expect(classifySubmitter(name)).toEqual({ kind: 'person', name: null })
    })

    /* The same guard for the words of 2026-09-28, in the shapes persons file
     * them in list 142 — affiliation after a semicolon, after a comma, a
     * title before the name. Persons synthetic, affiliations real. Without
     * a flag, so the name shape is what holds them. */
    it.each([
      'Mustermann, Anna; Datenschutzrat',
      'Mustermann, Max; Rat für Forschung und Technologieentwicklung',
      'Mustermann, Max; GR Obmann des Umweltausschusses',
      'Mustermann Anna, Volkshilfe',
      'Anna Mustermann; FH Campus Wien',
      'Dr. Max Mustermann; Finanzprokuratur',
      'Mustermann, Anna; Amnesty International',
      'Mustermann, Max; Wiener Kinderfreunde',
      'Mustermann, Anna; Grüne Wirtschaft',
      'Mustermann, Max; KGS Group Max Mustermann und Partner',
      'Mustermann, Anna; Senat der Universität Wien',
      'Mustermann, Max; Präsident des Vereins Muster',
      'Mustermann, Anna; Volksschule',
      'Mustermann, Max, Richter des Oberlandesgerichtes Wien',
      'Mag. Anna Mustermann; ARGE Pflegedirektoren Salzburg',
      'Mustermann, Anna (1010 Wien); Bildungsdirektion Wien',
      'Müller, Anna; Universität Wien',
    ])('a person filing with an org word of 2026-09-28 stays hidden: %s', (name) => {
      expect(classifySubmitter(name)).toEqual({ kind: 'person', name: null })
    })

    /* Surnames and first names that contain a word the 2026-09-28 patterns
     * were cut around — each one a shape of the corpus (Murat, a surname in
     * -rat, Hub, Wende, Estelle), which is why the patterns take compounds
     * only. The names are synthetic. */
    it.each([
      'Rat, Anna',
      'Musterrat, Max',
      'Mustermann, Murat',
      'Hub, Anna',
      'Wende, Anna',
      'Mustermann, Estelle',
      'Estelle Mustermann',
      'Union, Max',
    ])('a name that contains a 2026-09-28 org word stays hidden: %s', (name) => {
      expect(classifySubmitter(name)).toEqual({ kind: 'person', name: null })
    })

    it('an org word in a head does not publish the person named after it', () => {
      // "Ausschuss" is taken as a compound only: the one bare "Ausschuss der
      // …" in the queue names a person inside the head itself.
      expect(
        classifySubmitter('Ausschuss der Abteilung der Angestellten und Mag. Anna Mustermann; Österreichische Tierärztekammer'),
      ).toEqual({ kind: 'person', name: null })
    })

    it('the P flag still vetoes what a 2026-09-28 pattern would publish', () => {
      expect(classifySubmitter('Datenschutzrat', 'P')).toEqual({ kind: 'person', name: null })
      expect(classifySubmitter('Volkshilfe; Anna Mustermann', 'P')).toEqual({ kind: 'person', name: null })
    })
  })

  /* The shapes of GP XXVI/XXVII that printed a person behind an organisation
   * head, flag `I` (measured 2026-09-28: 18 strings in XXVI, 14 in XXVII).
   * Real shapes, placeholder names. */
  describe('the printed name ends before a person', () => {
    it.each([
      // GP XXVI writes the star where later periods write the semicolon.
      ['Verbund AG*Mag. Maria Mustermann', 'Verbund AG'],
      ['ÖBB-Holding AG*Dr. Maria Mustermann*Leiterin Konzernrecht und Vorstandssekretariat', 'ÖBB-Holding AG'],
      ['Stadt Graz*Stadträtin Maria Mustermann*Umwelt, Frauen und Gleichstellung', 'Stadt Graz'],
      ['FH Campus Wien*Department Soziales', 'FH Campus Wien; Department Soziales'],
      // A title, or a name after a function word, ends the printed name.
      ['Universität Wien; Institut für Zivilrecht; Univ.-Ass. Mag. Max Mustermann, LL.B. (WU)', 'Universität Wien; Institut für Zivilrecht'],
      ['Gesellschaft für Wirtschaftsmediation; Obfrau; Mag. Maria Mustermann', 'Gesellschaft für Wirtschaftsmediation'],
      ['Universität Wien, Institut für Finanzrecht, Univ.-Prof. Dr. Maria Mustermann', 'Universität Wien, Institut für Finanzrecht'],
      ['Initiative Ärzte gegen Rauch (www.example.at); Vorstand, vertreten durch Max Mustermann & Maria Muster', 'Initiative Ärzte gegen Rauch (www.example.at); Vorstand'],
      ['Die Grünen UmweltlandesrätInnen Max Mustermann (Vorarlberg), Maria Muster (Tirol), Hans Huber (Salzburg) und Rudi Rot (Oberösterreich)', 'Die Grünen'],
      // A function without a name, and a segment naming no organisation, go too.
      ['Demokratische Alternative; Vorsitzender', 'Demokratische Alternative'],
      ['AK Wien; Klima, Umwelt und Verkehr', 'AK Wien'],
      // Departments stay.
      ['Bundeskanzleramt; Verfassungsdienst', 'Bundeskanzleramt; Verfassungsdienst'],
      ['Wiener Stadtwerke Gruppe; Public Affairs', 'Wiener Stadtwerke Gruppe; Public Affairs'],
      ['NEUSTART - Bewährungshilfe, Konfliktregelung, Soziale Arbeit', 'NEUSTART - Bewährungshilfe, Konfliktregelung, Soziale Arbeit'],
      ['Stadt Wien, MA 62; Verfassungsdienst', 'Stadt Wien, MA 62; Verfassungsdienst'],
      ['Oberlandesgericht Innsbruck - Der Vizepräsident, Landesgericht Innsbruck - Der Präsident', 'Oberlandesgericht Innsbruck - Der Vizepräsident, Landesgericht Innsbruck - Der Präsident'],
    ])('%s → %s', (raw, printed) => {
      expect(classifySubmitter(raw, 'I')).toEqual({ kind: 'organisation', name: printed })
    })

    it.each([
      // A person leading the string, however the rest reads.
      'Univ.-Prof. Dr. Maria Mustermann, Universität Wien, Rechtswissenschaftliche Fakultät',
      'Max Mustermann, Institut für Strafrecht und Kriminologie, Universität Wien',
      'Generalanwalt Max Mustermann*Justizanstalt Krems - Stein',
      'LandesrätInnen Max Mustermann (Oberösterreich), Maria Muster (Tirol)',
    ])('%s → person', (raw) => {
      expect(classifySubmitter(raw, 'I')).toEqual({ kind: 'person', name: null })
    })

    /* 30.09.2026: the two positions none of the rules above read — a
     * function the list did not know, and an untitled name joined by „und"
     * with its affiliation in brackets. Real shapes, placeholder names. */
    it.each([
      ['Die Grünen BundesrätInnen Maria Muster und Max Mustermann', 'Die Grünen'],
      ['Beispielverein - Verein zur Förderung von Informationssicherheit und Max Mustermann (TU Graz)', 'Beispielverein - Verein zur Förderung von Informationssicherheit'],
    ])('%s → %s', (raw, printed) => {
      expect(classifySubmitter(raw, 'I')).toEqual({ kind: 'organisation', name: printed })
    })

    it('reads two capitalised words after „und" as the organisation’s own, without the bracket', () => {
      // Each published whole before and after; the bare-name test without
      // the bracket cut 70 names like these over GP XXVI–XXVIII.
      for (const name of [
        'Industriellenvereinigung; Bereich Bildung und Gesellschaft',
        'Österreichische Gesellschaft für Laboratoriumsmedizin und Klinische Chemie',
        'Südwind - Verein für Entwicklungspolitik und Globale Gerechtigkeit',
        'Österreichische Gesellschaft für Psychosomatik und Psychotherapeutische Medizin (ÖGPPM)',
        'Fridays For Future & Klimavolksbegehren',
        'Graz-Köflacher Bahn und Busbetrieb GmbH',
        'Büro der Bundesministerin für EU und Verfassung',
      ]) {
        expect(classifySubmitter(name, 'I'), name).toEqual({ kind: 'organisation', name })
      }
    })

    it('an e.U. under its owner’s name is the owner', () => {
      expect(classifySubmitter('Maria Mustermann e.U.', 'I')).toEqual({ kind: 'person', name: null })
      expect(classifySubmitter('Maria Mustermann e.U.; Geschäftsführung', 'I')).toEqual({ kind: 'person', name: null })
      // The trade and the owner's surname: the shape cannot tell it from a
      // first name, and it names the owner either way. Until 30.09.2026 this
      // was the legal-form example of an organisation.
      expect(classifySubmitter('Tischlerei Huber e.U.', 'I')).toEqual({ kind: 'person', name: null })
      const brand = 'Beispiel - information security consulting e.U.'
      expect(classifySubmitter(brand, 'I')).toEqual({ kind: 'organisation', name: brand })
    })

    /* 25.12.2026: what the periods XXI–XXV write, read over every row of
     * list 142 since GP XVI. The dash with spaces stands where later periods
     * write the semicolon. Placeholder names; the shapes are the corpus's,
     * but for the few marked as precautions, which no row shows. */
    it.each([
      // Behind the organisation, after a dash, a comma or a colon.
      ['Die Grünen Andersrum - Mustermann Maria, Dr. Bundesrätin', 'Die Grünen Andersrum'],
      ['Beispiel Gesellschaft m.b.H. - GF Mag.ª (FH) Maria Mustermann', 'Beispiel Gesellschaft m.b.H.'],
      ['Institut für Umweltrecht, JKU Linz - Univ.-Prof. Dr. Max Mustermann, a. Univ.-Prof. Dr. Maria Muster', 'Institut für Umweltrecht, JKU Linz'],
      ['Energie-Control GmbH: Mustermann', 'Energie-Control GmbH'], // a precaution
      // „Nachname, Vorname" behind a dash, neither word a name by itself.
      ['Verein Beispiel - Mustermann, Maria', 'Verein Beispiel'],
      // The title or the function gives away the first name alone; the
      // surname before it goes too.
      ['Energie-Control GmbH: Mustermann, Max DI', 'Energie-Control GmbH'],
      ['Verein Beispiel, Mustermann, Dr. Max', 'Verein Beispiel'],
      ['Wien Energie GmbH - Mustermann, Maria, Leiterin', 'Wien Energie GmbH'],
      // The titles, the initial and „von" the lists did not know.
      ['Foto Beispiel GmbH, KommR. Max Mustermann', 'Foto Beispiel GmbH'],
      ['Beispiel Consulting Austria, Dkfm. Max Mustermann', 'Beispiel Consulting Austria'],
      ['Universität Salzburg, ADir. Max Mustermann', 'Universität Salzburg'],
      ['agentur beispiel services, Max Ch. Mustermann', 'agentur beispiel services'],
      ['Tierschutz-Union Deutschlands, Kooperationsleiter Max von Mustermann', 'Tierschutz-Union Deutschlands'],
      // A function before the name.
      ['Diözese Innsbruck: Bischof Max Mustermann', 'Diözese Innsbruck'],
      ['Research Institute Austria, geschäftsführender Vorstand Max Mustermann', 'Research Institute Austria'],
      ['Obmann der ÖVP-Bundesratsfraktion BR Max Mustermann; ÖVP Parlamentsklub', 'Obmann der ÖVP-Bundesratsfraktion'],
      // A later segment that opens with the person and goes on to an organisation.
      ['Studienvertretung Wirtschaftspädagogik; Max Mustermann, ÖH-WiPäd-Vorsitzender, Studienvertretung ÖH-Linz', 'Studienvertretung Wirtschaftspädagogik'],
    ])('%s → %s', (raw, printed) => {
      expect(classifySubmitter(raw, 'I')).toEqual({ kind: 'organisation', name: printed })
    })

    it.each([
      // The person first, the organisation behind the dash.
      'Maria Mustermann - Kulturverein Beispiel',
      'Max Mustermann - Muster Gastronomie KG',
      'Mustermann, Maria - Tierschutzverein Beispiel',
      // Cut at the title, only the surname would be left (a precaution).
      'Mustermann - Mag. Maria, Rechtsanwaltskammer Wien',
      // A function behind the name says that a person stands before it.
      'Max Mustermann von Muster, Vorsitzender des Senats der Universität Wien',
      'Dkfm. Max Mustermann, Mitglied des Kollegiums des Landesschulrates für Niederösterreich',
      'Tabak Trafik Max Mustermann, Ausschussmitglied des Landesgremiums der WKO-Steiermark',
      'Maria Mustermann mit Team, Leitung Kindergarten der Diözese Linz',
      // A title written without a space after the one before it.
      'Bürgerinitiative Beispiel & Stellungnahme von Univ.Doz.Dr. Max Mustermann',
      // A sole trader whose trade comes before the name, or without „e.U.".
      'Tabak Trafik Max Mustermann e.U.',
      'Max Mustermann - Cafe BEISPIEL e.U.',
      'Fa. Max Mustermann - muster jeans',
    ])('%s → person', (raw) => {
      expect(classifySubmitter(raw, 'I')).toEqual({ kind: 'person', name: null })
    })

    /* Precautions of the same day: the branch's review made these up, and
     * no row of list 142 has one of them. Each printed a name until then. */
    it.each([
      // Several persons, in capitals, with an initial, behind a short form.
      ['Verein Beispiel - Maria Mustermann und Paul Muster', 'Verein Beispiel'],
      ['Verein Beispiel - MAX MUSTERMANN', 'Verein Beispiel'],
      ['Verein Beispiel - Max MUSTERMANN', 'Verein Beispiel'],
      ['Verein Beispiel; Vorstand MAX MUSTERMANN', 'Verein Beispiel'],
      ['Universität Wien, M. Mustermann', 'Universität Wien'],
      ['Verein Beispiel - J.M. Mustermann', 'Verein Beispiel'],
      ['Verein Beispiel - GF Max Mustermann', 'Verein Beispiel'],
      ['Verein Beispiel - Bgm. Max Mustermann', 'Verein Beispiel'],
      ['Verein Beispiel - Mustermann, Max, Wien', 'Verein Beispiel'],
      // The title stands behind the name, in a part of its own.
      ['Beispiel GmbH - Mustermann, Max, DI', 'Beispiel GmbH'],
      ['Universität Wien, Mustermann - Mag. Max', 'Universität Wien'],
      ['Universität Wien: Mustermann - Mag. Max', 'Universität Wien'],
      ['Universität Wien, MUSTERMANN MAX - Dr.', 'Universität Wien'],
      ['Universität Wien, HR Max Mustermann - MSc', 'Universität Wien'],
      // Every function, and every form of a name behind it.
      ['Verein Beispiel Obmann Karl-Heinz Mustermann', 'Verein Beispiel'],
      ['Verein Beispiel Obmann Max A. Mustermann', 'Verein Beispiel'],
      ['Verein Beispiel Obmann M. Mustermann', 'Verein Beispiel'],
      ['Verein Beispiel Obmannstellvertreterin Maria Mustermann', 'Verein Beispiel'],
      ['Universität Wien Dekan Max Mustermann', 'Universität Wien'],
      ['Universität Wien, die Rektorin Maria Mustermann', 'Universität Wien'],
      ['Universität Wien, Obfrau Mustermann', 'Universität Wien'],
      ['Verein Beispiel - HR Mustermann, Max', 'Verein Beispiel'],
      // Behind a department, and the function in brackets.
      ['Verein Beispiel - Rechtsabteilung Mustermann, Max', 'Verein Beispiel'],
      ['Universität Wien, Mustermann, Max (Vorsitzender)', 'Universität Wien'],
      // A sole trader behind an organisation.
      ['Verein Beispiel; Max Mustermann e.U.', 'Verein Beispiel'],
      ['Verein Beispiel - Tabak Trafik Max Mustermann e.U.', 'Verein Beispiel'],
      // Typed in lower case, beside words that are not.
      ['Universität Wien; Rechtsabteilung max mustermann', 'Universität Wien'],
      ['Universität Wien, max mustermann (Obmann)', 'Universität Wien'],
      // „Albrecht" is no field of law.
      ['Verein Beispiel; Albrecht Mustermann', 'Verein Beispiel'],
      ['Universität Wien, Mustermann Ruprecht', 'Universität Wien'],
      // In brackets.
      ['Beispiel AG (Max Mustermann)', 'Beispiel AG'],
      ['Verein Beispiel (Mag. Max Mustermann)', 'Verein Beispiel'],
      ['Verein Beispiel (Mustermann, Max)', 'Verein Beispiel'],
      ['Verein Beispiel (Obmann Max Mustermann)', 'Verein Beispiel'],
      ['Verein Beispiel (Max Mustermann, Obmann)', 'Verein Beispiel'],
      ['Verein Beispiel (MAX MUSTERMANN)', 'Verein Beispiel'],
      ['Universität Graz; Institut für öffentliches Recht (i.A. Max Mustermann)', 'Universität Graz; Institut für öffentliches Recht'],
    ])('%s → %s (precaution)', (raw, printed) => {
      expect(classifySubmitter(raw, 'I')).toEqual({ kind: 'organisation', name: printed })
    })

    it.each([
      'Max Mustermann und Maria Muster - Verein Beispiel',
      'Max Mustermann/Maria Muster: Verein Beispiel',
      'Anna und Max Mustermann, Verein Beispiel',
      'MAX MUSTERMANN - Verein Beispiel',
      'MUSTERMANN Max - Verein Beispiel',
      'M. Mustermann - Verein Beispiel',
      'Max Mustermann jun. - Verein Beispiel',
      'HR Max Mustermann - Verein Beispiel',
      'Mustermann (Universität Wien) - Mag. Max',
      'Maria Mustermann mit Team, Bürgermeisterin der Stadtgemeinde Beispiel',
      'Maria Mustermann mit Team, stellvertretende Leiterin der Diözese Linz',
      'Tabak Trafik Max von Mustermann e.U.',
      'Tabak Trafik Max A. Mustermann e.U.',
      'max mustermann (Universität Wien)',
      'mustermann, max - Verein Beispiel',
      'Max Mustermann (Wirtschaftskammer Tirol, Abteilung Recht)',
      'Max Mustermann (Universität Graz; Institut für öffentliches Recht)',
      'Mustermann, Max, Universität Graz; Institut für öffentliches Recht',
      'Rechtsabteilung max mustermann, Universität Wien',
      // Cut before „vertreten durch", only the surname would be left.
      'Mustermann, vertreten durch Beispiel Rechtsanwälte GmbH',
      'Mustermann i.A. Verein Beispiel',
    ])('%s → person (precaution)', (raw) => {
      expect(classifySubmitter(raw, 'I')).toEqual({ kind: 'person', name: null })
    })

    it('keeps the departments, places and own names of organisations beside a dash', () => {
      for (const name of [
        'Statistik Austria; Zentrale Dienste - Rechtsangelegenheiten',
        'Amt der Kärntner Landesregierung; Abteilung 4 - Soziale Sicherheit',
        'Bundeskanzleramt - Sektion Zentrale Personalverwaltung',
        'BMSG, Sektion III - Konsumentenschutz',
        'Österreichische Tierärztekammer, Landesstelle Wien - Delegierte der Hauptversammlung',
        'Universität Graz; Institut für öffentliches Recht, Politikwissenschaft und Verwaltungslehre',
        'Universität Graz, stellv. Vorsitzender der Wahlkommission',
        'Österreichische Finanzmarktaufsicht FMA; Bereich: Integrierte Aufsicht',
        'Absolventenverband des Bundesseminars für das landwirtschaftliche Bildungswesen, Ober St. Veit',
        'Johannes Kepler Universität - JKU',
        'Gesunde Gemeinde Weibern, Aistersheim, Rottenbach',
        'Globale Verantwortung - Arbeitsgemeinschaft für Entwicklung und Humanitäre Hilfe',
        // Capitals, short names in brackets and the plural „Rechtsanwälte" are no person's.
        'OMAS GEGEN RECHTS - Plattform für zivilgesellschaftlichen Protest',
        'Studienvertretung Physik (StV Physik)',
        'Landwirtschaftskammer Österreich; Rechts-, Sozial-, Steuer- und Umweltpolitik',
        'ARGE der SchuldirektorInnen Tirols, ARGE der PflegedirektorInnen Tirols',
        'Verbund AG, Leiterin Konzernrecht',
        'DLA Piper Weiss-Tessbach, Rechtsanwälte GmbH',
        'V.EFB (Verein zur Verleihung des Zertifikates eines Entsorgungsfachbetriebes)',
        'Institut für Römisches Recht, Juristische Dogmengeschichte und Allgemeine Privatrechtsdogmatik',
      ]) {
        expect(classifySubmitter(name, 'I'), name).toEqual({ kind: 'organisation', name })
      }
    })

    it('an allowlisted name with a dash prints without the person behind it', () => {
      expect(classifySubmitter('Lebenswelt Heim - Bundesverband; Mag. Max Mustermann', 'I')).toEqual({
        kind: 'organisation',
        name: 'Lebenswelt Heim - Bundesverband',
      })
    })

    it('keeps the gender star, and a star with no word after it', () => {
      for (const name of ['Vereinigung der Richter*innen', 'Hochschüler*innenschaft der Universität Wien', 'Verein karitativer Arbeitgeber*innen (VkA*)']) {
        expect(classifySubmitter(name, 'I'), name).toEqual({ kind: 'organisation', name })
      }
    })
  })

  describe('non-public Stellungnahmen', () => {
    it('recognizes the placeholder', () => {
      expect(classifySubmitter('Nicht-öffentliche Stellungnahme')).toEqual({
        kind: 'nonpublic',
        name: null,
      })
    })

    it('recognizes the placeholder with a trailing citation too', () => {
      expect(classifySubmitter('Nicht-öffentliche Stellungnahme (410/SN-126/ME)')).toEqual({
        kind: 'nonpublic',
        name: null,
      })
    })
  })

  describe('edge cases → safe default person/null', () => {
    it.each([
      'Max Mustermann',
      'Kanzlei Huber',
      'jemand',
      'X',
      '???',
    ])('%s → person without a name', (name) => {
      expect(classifySubmitter(name)).toEqual({ kind: 'person', name: null })
    })

    it('empty/missing input → person without a name', () => {
      expect(classifySubmitter('')).toEqual({ kind: 'person', name: null })
      expect(classifySubmitter('   ')).toEqual({ kind: 'person', name: null })
      expect(classifySubmitter(null)).toEqual({ kind: 'person', name: null })
      expect(classifySubmitter(undefined)).toEqual({ kind: 'person', name: null })
    })

    it('a name is never non-null when kind is person or nonpublic', () => {
      const samples = [
        'Mustermann, Maria',
        'Huber Franz, Mag.',
        'Nicht-öffentliche Stellungnahme',
        'Irgendwas Unklares',
        'Huber, Franz (4880 St. Georgen im Attergau)',
      ]
      for (const sample of samples) {
        const result = classifySubmitter(sample)
        if (result.kind !== 'organisation') expect(result.name).toBeNull()
      }
    })
  })
  /**
   * List 142's own TYP flag (column 19). It records how the submitter
   * registered, so it sees a person standing behind an org-shaped name —
   * and it may only ever suppress a name, never publish one. Real shapes
   * from the corpus comparison of 2026-09-16 — the organisations stand as
   * they are upstream, the persons behind them are synthetic.
   */
  describe('the upstream TYP flag', () => {
    it('reads only the two documented values, never guesses', () => {
      expect(readUpstreamFlag('I')).toBe('I')
      expect(readUpstreamFlag('P')).toBe('P')
      expect(readUpstreamFlag('')).toBeNull()
      expect(readUpstreamFlag('i')).toBeNull()
      expect(readUpstreamFlag(null)).toBeNull()
      expect(readUpstreamFlag(undefined)).toBeNull()
      expect(readUpstreamFlag(1)).toBeNull()
    })

    it.each([
      // The class the name heuristic could not reach until 2026-09-28: the
      // naming segment is an organisation and the person stands behind it.
      // The string alone now prints the organisation without the person
      // (`printedName`); the flag still suppresses the row as a whole.
      ['Windland Energieerzeugungs GmbH; Max Mustermann', 'Windland Energieerzeugungs GmbH'],
      ['Verein Erneuerbare Energie Bregenzerwald, Max Mustermann', 'Verein Erneuerbare Energie Bregenzerwald'],
    ])('P suppresses a row whose string names a person behind the organisation: %s', (raw, printed) => {
      expect(classifySubmitter(raw)).toEqual({ kind: 'organisation', name: printed })
      expect(classifySubmitter(raw, 'P')).toEqual({ kind: 'person', name: null })
    })

    it('a string that opens with „i.A." is a person acting for an organisation', () => {
      expect(classifySubmitter('i.A. Mustermann, dabei-austria/ Dachverband')).toEqual({ kind: 'person', name: null })
    })

    it('never publishes a name on the flag alone — I changes nothing', () => {
      // Real institutions upstream flags as such; they stay "Privatperson"
      // until a human puts them in ORG_ALLOWLIST.
      for (const name of ['Datenschutzrat', 'KommAustria', 'Aktienforum']) {
        expect(classifySubmitter(name, 'I')).toEqual(classifySubmitter(name))
      }
    })

    it('leaves non-public rows alone — the flag says who filed, not what is published', () => {
      const nonpublic = { kind: 'nonpublic', name: null }
      expect(classifySubmitter('Nicht-öffentliche Stellungnahme', 'P')).toEqual(nonpublic)
      expect(classifySubmitter('Nicht-öffentliche Stellungnahme', 'I')).toEqual(nonpublic)
    })

    it('the allowlist outranks the flag — it is the escape hatch for a false veto', () => {
      const allowlisted = 'epicenter.works'
      expect(classifySubmitter(allowlisted).kind).toBe('organisation')
      expect(classifySubmitter(allowlisted, 'P').kind).toBe('organisation')
    })

    /* The 13 organisations whose staff filed through the private-person
     * registration, verified 2026-09-16 from the corpus comparison. Without
     * the allowlist the veto hides them; each matched exactly one upstream
     * string in GP XXVIII/XXVII and nothing else. */
    it.each([
      ['Bundestheater Holding GmbH, BTH', 'Bundestheater-Holding GmbH'],
      ['Patentanwaltskammer, Österr.', 'Österreichische Patentanwaltskammer'],
      ['Tirol Kliniken GmbH, Rechtsabteilung', 'Tirol Kliniken GmbH, Rechtsabteilung'],
      ['Fachstelle Suchtprävention, Soziale Dienste BGLD GmbH', 'Fachstelle Suchtprävention, Soziale Dienste BGLD GmbH'],
    ])('stays an organisation under a P flag: %s', (raw, shown) => {
      expect(classifySubmitter(raw, 'P')).toEqual({ kind: 'organisation', name: shown })
    })
  })

  /**
   * Parliament stores the submitter in two fields shaped "Nachname,
   * Vorname". An organisation that fills them in comes back inverted, and
   * was printed that way for as long as the row was public. A display name
   * de-inverts what the same string already says — it never invents one.
   */
  describe('allowlist display names', () => {
    it('prints the de-inverted name where the upstream string is inverted', () => {
      expect(classifySubmitter('Pressefreiheit, Institut für').name).toBe(
        'Institut für Pressefreiheit',
      )
      // Matched by the segment before the semicolon, like "Vier Pfoten".
      expect(
        classifySubmitter('GmbH, Verkehrsverbund Ost-Region (VOR); Verkehrsverbund Ost-Region (VOR) GmbH').name,
      ).toBe('Verkehrsverbund Ost-Region (VOR) GmbH')
    })

    it('prints the upstream string unchanged where no display name is given', () => {
      // The three entries that predate the mechanism must not have moved.
      expect(classifySubmitter('epicenter.works').name).toBe('epicenter.works')
      expect(classifySubmitter('WEISSER RING').name).toBe('WEISSER RING')
      // A full-string match keeps printing the full string.
      expect(classifySubmitter('Vier Pfoten').name).toBe('Vier Pfoten')
    })

    /* A head match prints the head alone. Until 2026-09-23 it printed the
     * whole string, so an allowlisted organisation with a person after the
     * semicolon — "Org; <Vorname Nachname>", a measured class — published
     * that person, and the upstream P flag could not veto it because the
     * allowlist outranks the flag. */
    it('prints the head alone where the head is what is allowlisted', () => {
      // Was 'Vier Pfoten; Stiftung für Tierschutz' — a department, harmless,
      // but the same code path that printed the tail below.
      expect(classifySubmitter('Vier Pfoten; Stiftung für Tierschutz').name).toBe('Vier Pfoten')
      expect(classifySubmitter('Vier Pfoten; Huber, Anna')).toEqual({
        kind: 'organisation',
        name: 'Vier Pfoten',
      })
    })

    it('a P flag cannot reach a head match — and no longer needs to', () => {
      expect(classifySubmitter('Vier Pfoten; Anna Huber', 'P')).toEqual({
        kind: 'organisation',
        name: 'Vier Pfoten',
      })
      expect(classifySubmitter('WEISSER RING; Huber, Anna', 'P')).toEqual({
        kind: 'organisation',
        name: 'WEISSER RING',
      })
      expect(classifySubmitter('epicenter.works; Mag. Thomas Muster', 'P')).toEqual({
        kind: 'organisation',
        name: 'epicenter.works',
      })
    })

    /* The entries of 2026-09-28 that exist because the head is an
     * organisation and the tail, in this data, names a person. The head is
     * what prints, whatever the flag says. */
    it('an allowlisted head of 2026-09-28 prints without the person behind it', () => {
      expect(classifySubmitter('Digital Society; DI Max Mustermann; Vizepräsident Interessensvertretung', 'I')).toEqual({
        kind: 'organisation',
        name: 'Digital Society',
      })
      expect(classifySubmitter('LinkedIn Ireland UC; Senior Manager, Public Policy; Anna Mustermann', 'I')).toEqual({
        kind: 'organisation',
        name: 'LinkedIn Ireland UC',
      })
      expect(classifySubmitter('ÖPU NÖ; Mag. Anna Mustermann, Vorsitzende der ÖPU-NÖ', 'I')).toEqual({
        kind: 'organisation',
        name: 'ÖPU NÖ',
      })
      expect(classifySubmitter('ASFINAG; Vorstand').name).toBe('ASFINAG')
      expect(classifySubmitter('KommAustria; Kommunikationsbehörde Austria').name).toBe('KommAustria')
      expect(classifySubmitter('Biogas; Bruck/Leitha GmbH & Co KG').name).toBe('Biogas Bruck/Leitha GmbH & Co KG')
    })

    it('leaves a string that is not allowlisted alone', () => {
      // Same shape as an entry, different organisation — must not borrow a name.
      expect(classifySubmitter('Pressefreiheit, Verein für').name).not.toBe(
        'Institut für Pressefreiheit',
      )
    })

    it('without a flag nothing changes — every other caller keeps its behaviour', () => {
      for (const name of ['Vegane Gesellschaft Österreich', 'Mustermann, Maria', '']) {
        expect(classifySubmitter(name, null)).toEqual(classifySubmitter(name))
      }
    })
  })
})

describe('reviewed public bodies the „Nachname, Vorname" shape misreads (28.09.2026)', () => {
  it.each([
    'Parlamentsdirektion, Rechts-, Legislativ- und Wissenschaftlicher Dienst',
    'Tierschutzombudspersonen K, NÖ, OÖ, Slzbg, Stmk, Tirol, Vlbg und Wien',
  ])('%s → organisation', (name) => {
    expect(classifySubmitter(name, 'I')).toEqual({ kind: 'organisation', name })
  })
})

describe('Länder Stellungnahmen: two public bodies read as persons until 23.10.2026', () => {
  it.each([
    // The comma form with the Landesgruppe behind it (Kärnten), and once in list 142 (GP XXVI, upstream I).
    'Österreichischer Städtebund, Landesgruppe Kärnten',
    'Österreichischer Städtebund, Landesgruppe Niederösterreich',
    // Tirol's office, like the Landesumweltanwalt.
    'Landesvolksanwältin',
  ])('%s → organisation', (name) => {
    expect(classifySubmitter(name)).toEqual({ kind: 'organisation', name })
  })

  it.each([
    'Mustermann, Maria; Landesvolksanwältin',
    'Mag. Maria Mustermann, Landesvolksanwältin',
    'Landesvolksanwältin Mag. Maria Mustermann',
    'Mustermann, Maria; Städtebund',
  ])('%s stays a person: the office or the Bund beside a name does not publish the name', (name) => {
    expect(classifySubmitter(name).kind).toBe('person')
  })
})

describe('an office beside a bare name is a person (published whole until 27.11.2026)', () => {
  it.each([
    'Landesvolksanwältin Maria Mustermann',
    'Maria Mustermann Landesvolksanwältin',
    'Landesumweltanwalt Max Mustermann',
    'Max Mustermann Landesumweltanwalt',
    'Landesumweltanwalt Tirol Max Mustermann',
    'Umweltanwalt des Landes Tirol Max Mustermann',
    'Umweltanwalt Max Mustermann',
    'Ombudsfrau Maria Mustermann',
  ])('%s → person, with or without a flag', (name) => {
    expect(classifySubmitter(name)).toEqual({ kind: 'person', name: null })
    expect(classifySubmitter(name, 'I')).toEqual({ kind: 'person', name: null })
  })

  it('cuts the office holder behind an organisation', () => {
    expect(classifySubmitter('Land Tirol; Landesumweltanwalt Max Mustermann', 'I')).toEqual({
      kind: 'organisation',
      name: 'Land Tirol',
    })
  })

  it.each([
    'Landesumweltanwalt Tirol',
    'Tiroler Landesumweltanwalt',
    'Kärntner Naturschutzbeirat/Umweltanwalt',
    // The authority, not its holder: a two-word place reads like a name, so
    // „-anwaltschaft" is not an office word here (old against new, 27.11.2026).
    'Staatsanwaltschaft Wiener Neustadt',
    'Anwaltschaft für Menschen mit Behinderung',
    'Katholische Jungschar Österreichs; Entwicklungspolitische Anwaltschaft und Bildung',
  ])('%s stays an organisation', (name) => {
    expect(classifySubmitter(name, 'I')).toEqual({ kind: 'organisation', name })
  })
})

describe('a person who writes for an organisation, with nothing between the two (26.12.2026)', () => {
  it.each([
    ['Ada Muster für WKO Steiermark', 'WKO Steiermark'],
    ['Mag. Ada Muster für die Wirtschaftskammer Steiermark', 'Wirtschaftskammer Steiermark'],
    ['ADA MUSTER f. WKO Steiermark', 'WKO Steiermark'],
    ['Ada Muster und Max Muster für WKO Steiermark', 'WKO Steiermark'],
    ['ADA MUSTER FÜR WKO STEIERMARK', 'WKO STEIERMARK'],
    ['Ada Muster für die Arbeiterkammer', 'Arbeiterkammer'],
    ['Ada Muster für die Österreichische Ärztekammer', 'Österreichische Ärztekammer'],
    ['Ada Muster als Vertreterin der Gemeinde St. Muster', 'Gemeinde St. Muster'],
    ['Ada Muster i.V. WKO Steiermark', 'WKO Steiermark'],
    ['Ada Muster im Namen der WKO Steiermark', 'WKO Steiermark'],
    ['Bgm. Ada Muster für die Gemeinde Musterdorf', 'Gemeinde Musterdorf'],
    ['Bgm. Ada Muster Gemeinde Musterdorf', 'Gemeinde Musterdorf'],
    ['Bürgermeisterin Ada Muster der Gemeinde Musterdorf', 'Gemeinde Musterdorf'],
    ['Obfrau Ada Muster WKO Steiermark', 'WKO Steiermark'],
  ])('%s prints %s alone', (submitter, name) => {
    expect(classifySubmitter(submitter)).toEqual({ kind: 'organisation', name })
    expect(classifySubmitter(submitter, 'P')).toEqual({ kind: 'person', name: null })
  })

  it.each([
    // A place, a matter or a cause is no organisation.
    'Ada Muster für Österreich',
    'Ada Muster für Steiermark',
    'Ada Muster für Tierschutz',
    'Mag. Ada Muster für Kinderschutz',
    'Mag. Ada Muster für Demokratie',
    'ada muster für gemeinde musterdorf',
    // What stands behind is more than an organisation: another person may be in it.
    'Ada Muster für Max Muster',
    'Ada Muster für WKO Steiermark, Max Muster',
    'Dr. Ada Muster für WKO Steiermark und Max Beispiel',
    'Ada Muster für ARGE Beispiel und Max Muster',
    'Dr. Ada Muster für die Gemeinde Musterdorf Max Beispiel',
    'Rechtsanwältin Dr. Ada Muster für Max Beispiel Gemeinde Musterdorf',
    'Obfrau Mag. Ada Muster Verein Beispiel und Kassier Max Beispiel',
    'Bgm. Ada Maria Muster Gemeinde Musterdorf, Beispiel (Obmann)',
    // What stands behind opens with something else, or with half a name.
    'Dr. Ada Muster Professorin für Strafrecht Universität Wien',
    'Rektorin Dr. Ada Muster Technische Universität Wien',
    'Bgm. Ada Maria Muster Gemeinde Musterdorf',
    'Geschäftsführerin Ada Muster Musterbau GmbH & Co KG',
    'Obfrau Mag. Ada Caritas Muster',
    'Dr. Ada Muster f. ÖGB Beispiel',
    // One word before it is a surname, half a name, or the organisation's own.
    'Bgm. Muster Gemeinde Musterdorf',
    'Bgm. Mag. Ada Landkammer',
    'Gemeinderat Musterdorf ÖVP',
    'Vorstand Haus Musterheim Verein Beispiel',
    // Where someone belongs, not for whom they write.
    'Ada Muster vom Verein Beispiel',
    'Ada Muster von der Gemeinde Musterdorf',
    'Mag. Ada Muster Gemeinde Musterdorf',
    'Bürgermeisterin Ada Muster, Gemeinde Musterdorf',
    // Behind a comma „für" can belong to a function.
    'Muster, Ada für WKO Steiermark',
    'Dr. Ada Muster, Beauftragte für Gleichbehandlungsfragen der Universität Musterstadt',
  ])('%s → person', (submitter) => {
    expect(classifySubmitter(submitter)).toEqual({ kind: 'person', name: null })
  })

  it.each([
    'Verein Eltern für Kinder Österreich',
    'Wiener Institut für Transaktionsanalyse',
    'Pharmazeutische Gehaltskasse für Österreich',
    'Pharmazeutische Gehaltskasse für Österreich; Das Sozial- und Wirtschaftsinstitut der österreichischen Apotheker',
    'bonus holsystem für verpackungen ges.m.b.h. & co kg',
    'Technisches Büro für Beispielplanung GmbH',
    'Soziale Dienste für Menschen mit Behinderung GmbH',
    'Steirische Kammer für Arbeiter und Angestellte',
    // The first word is a function's too.
    'Richter Pharma AG',
    'HR Consulting GmbH',
    'Vorstand Wiener Volkshilfe',
    'Vorstand Katholische Aktion Österreich',
    'Verein Beispiel; c/o Muster Richter Rechtsanwälte GmbH',
  ])('%s is an organisation’s own name and stays whole', (name) => {
    expect(classifySubmitter(name, 'I')).toEqual({ kind: 'organisation', name })
  })

  it('reads „Vizebgm." as a function behind an organisation too', () => {
    expect(classifySubmitter('Verein Beispiel Vizebgm. Ada Muster').name).toBe('Verein Beispiel')
    // Cut there, nothing is left that joined the other person.
    expect(classifySubmitter('Gemeinde Musterdorf, Ada Muster und Vizebgm. DI Max Beispiel').name).toBe('Gemeinde Musterdorf')
    expect(classifySubmitter('Verein Muster - Ada Muster und Bgm. DI Max Beispiel').name).toBe('Verein Muster')
  })
})

describe('a bare name with an organisation right behind it (26.12.2026)', () => {
  it.each([
    'Ada Muster Marktgemeinde Musterdorf',
    'Muster Ada Marktgemeinde Bad Musterdorf',
    'Ada Muster WKO Steiermark',
    'Ada Muster Bürgerinitiative Musterdorf',
    'Ada Muster Österreichischer Alpenverein',
    'Ada Muster Amt der Tiroler Landesregierung',
    'Ada Maria Muster Technische Universität Wien',
    'Ada von der Muster Gemeinde Musterdorf',
    'Ada Maria von Muster Technische Universität Wien',
    'Ada Maria M. Muster Gemeinde Musterdorf',
    'Ada Maria Muster an der Technischen Universität Wien',
    // In lower case behind a function, before a body the rule does not read.
    'Obmann ada muster Diakonie Wien',
    'Bgm. muster pro Greenpeace',
    'ada muster aus dem verein beispielhaus',
    'Ada Muster gemeinsam mit der Gemeinde Musterdorf',
    'Ada Muster Johannes Kepler Universität Linz',
    'Ada Muster an der Johannes Kepler Universität Linz',
    'Ada Muster aus der Gemeinde Musterdorf',
    'Ada Muster / Gemeinde Musterdorf',
    'Ada Muster & Verein Beispielhaus',
    'Ada Muster und Max Beispiel Gemeinde Musterdorf',
    'Ada Muster Rechtsabteilung Universität Wien',
    'ada muster gemeinde musterdorf',
    'Frau Ada Maria Muster, Gemeinde Musterdorf',
    'Hr. Max Maria Muster, Gemeinde Musterdorf',
    'Fr. Ada Muster Gemeinde Musterdorf',
    'frau ada maria muster, gemeinde musterdorf',
    'Ada und Max Muster Gemeinde Musterdorf',
    // Bodies by another word, and with a hyphen behind the word.
    'Ada Muster Gemeindeamt Musterdorf',
    'Ada Muster Bezirkshauptmannschaft Musterdorf',
    'Ada Muster Tiroler Landesregierung',
    'Ada Muster ÖVP-Gemeinderatsfraktion Musterdorf',
    'Ada Muster | Handelskammer Wien',
    // An association has no owner whose name it could carry, unlike a firm.
    'Ada Muster Verein Beispielhaus e.V.',
    'Ada Muster „Verein Beispielhaus“',
    'Ada Muster [Gemeinde Musterdorf]',
    'Ada Muster + Gemeinde Musterdorf',
    'Ada Muster -Gemeinde Musterdorf',
  ])('%s → person', (submitter) => {
    expect(classifySubmitter(submitter)).toEqual({ kind: 'person', name: null })
    expect(classifySubmitter(submitter, 'I')).toEqual({ kind: 'person', name: null })
  })

  it('is cut off behind an organisation', () => {
    expect(classifySubmitter('Verein Beispielhaus; Ada Muster Gemeinde Musterdorf', 'I').name).toBe('Verein Beispielhaus')
    expect(classifySubmitter('Verein Beispielhaus - Ada Muster Gemeinde Musterdorf', 'I').name).toBe('Verein Beispielhaus')
  })

  it('reads „pro" as taking a side: nobody is named, the body neither', () => {
    for (const s of ['Ada Muster pro Gemeinde Musterdorf', 'Ada Muster Pro Greenpeace', 'Aktion Zukunft pro Stadt Musterdorf']) {
      expect(classifySubmitter(s), s).toEqual({ kind: 'person', name: null })
    }
    expect(classifySubmitter('Verein Pro Musterbach').name).toBe('Verein Pro Musterbach')
  })

  it.each([
    'Johannes Kepler Universität Linz',
    'Johannes Kepler Universität Linz; Institut für Umweltrecht',
    'Refugee Law Clinic der Universität Graz',
    'Fachschaft Physik der Technischen Universität Wien',
    'PHVSO (Pädagogische Hochschulen des Verbunds Süd-Ost); Vorsitz Private Pädagogische Hochschule Burgenland',
    'Freie Evangelikale Gemeinde Feldkirch',
    'Liberale Jüdische Gemeinde in Österreich; Verein Or Chadasch',
    'Industriellenvereinigung; Bereich Bildung und Gesellschaft',
    // Said by its adjective, by a department's word, by a legal form.
    'Technische Universität Wien',
    'Abteilung Bildnerische Erziehung an der Universität für künstlerische und industrielle Gestaltung Linz',
    'Immo-Contract Baden Maklergesellschaft m.b.H.',
    'Flughafen Wien Aktiengesellschaft (VIE)',
    // Not one of the words the rule reads.
    'Chaos Computer Club Wien (C3W)',
    'Arbeiter-Samariter-Bund Österreichs Bundesverband',
  ])('%s is an organisation’s own name and stays whole', (name) => {
    expect(classifySubmitter(name, 'I')).toEqual({ kind: 'organisation', name })
  })

  it('looks the openings up in lower case', () => {
    expect([...ORG_OPENINGS].filter((opening) => opening !== opening.toLowerCase())).toEqual([])
  })
})

describe('a surname that ends in „-kammer" is no chamber (26.12.2026)', () => {
  it.each([
    'Ada Landkammer',
    'Bgm. Ada Maria Landkammer',
    'Ada Muster für Landkammer',
    'Ada Haslkammer für Tierschutz',
  ])('%s → person', (submitter) => {
    expect(classifySubmitter(submitter)).toEqual({ kind: 'person', name: null })
  })

  it.each([
    'Landwirtschaftskammern Österreichs',
    'Landeskammer für Land- und Forstwirtschaft in Steiermark',
    'Österreichische Zahnärztekammer',
    'Kammer der Wirtschaftstreuhänder',
    'Arztekammer für Tirol',
  ])('%s is one', (name) => {
    expect(classifySubmitter(name)).toEqual({ kind: 'organisation', name })
  })
})
