# Umsetzungsplan: Textgegenüberstellungen der Steiermark und Vorarlbergs

Zur Recherche `tgu-steiermark-vorarlberg.md`, entschieden am 03.12.2026
(Optionen 6.1 A, 6.2 A, 6.3 A). Jedes Paket auf einem eigenen Zweig, in
einer eigenen Sitzung; Commit, Merge und Deploy je mit Freigabe (Skill
`ship`).

## Stand des Baus

| Paket | Stand |
|---|---|
| 0. Takt für PALLAST | erledigt (03.12.2026, `db59bb93`) |
| 1. Seiten mit Farbe | gebaut, Zweig `tgu-vorarlberg-reader` (13.12.2026: auf `main` gesetzt, Review offen) |
| 2. Leser für Vorarlberg | gebaut, derselbe Zweig |
| 3. Messen und zeigen: Vorarlberg | gemessen 13.12.2026, derselbe Zweig |
| 4. Steiermark | gebaut und gemessen 23.12.2026, Zweig `stmk-tgu`; zwei Formen statt einer (unten) |

## 0. Takt für PALLAST (unabhängig, zuerst)

PALLAST verträgt eine Abfrage alle 5 bis 10 Sekunden (auf Anfrage,
01.12.2026). `STMK_PACER` in `server/utils/laender/steiermark.ts` von
1 Sekunde auf 10. Der Kommentar dort nennt den Grund ohne Absender. Prüfen,
was der Takt für eine Seite heißt, die ein steirisches Dokument erst holen
muss (Wartezeit in der Warteschlange); wenn sie zu lang wird, sagt die Seite
„Gerade nicht abrufbar", nie nichts. Eigenes Paket, weil es mit der
Textgegenüberstellung nichts zu tun hat und sofort live gehen soll.

## 1. Seiten mit Farbe

`tirolTguPages` (`landTguTirol.ts`) liefert je Zeichen nur „farbig ja/nein"
(`coloured`). Vorarlberg braucht den Farbton: Grün markiert einen fremden
Entwurf.

- Je Zeichen die Füllfarbe als Klasse: schwarz/grau, oder ein Farbton
  (normalisiert), so dass ein Dokument „seine" zwei Farben und jede dritte
  erkennen kann. Kein fester Farbwert: Die Steiermark wechselt ihr Blau.
- Der Lader wird allgemein (ein Name ohne Tirol), Tirol liest weiter über
  ihn.
- **Beweis:** Tirols Messung (`pnpm harness:land-guard -- --land t`) bleibt
  Zahl für Zahl gleich, ebenso die Tests von `landTguTirol`.

## 2. Leser für Vorarlberg

Einspaltig wie Oberösterreich (`landTgu.ts`: der Fluss eines Paragraphen,
das Weglassen der unterstrichenen bzw. gestrichenen Zeichen), mit der Farbe
als zweitem Zeugen wie in Tirol: Ein markiertes Zeichen muss farbig sein, ein
farbiges markiert; wo nicht, ist die Zeile unsicher und ihr Paragraph wird
zurückgehalten.

Eigenheiten, je mit Test aus den gesicherten Dokumenten:

- **Grün:** Ein Paragraph mit Zeichen in einer dritten Farbe wird
  zurückgehalten, mit einem eigenen Grund (Betreiberpflichten, 34773103).
- **Fußnoten in Überschriften:** „§ 22*)" ist § 22, kein Text von § 21a.
- **Umnummerierung:** „§ 4950" mit 49 gestrichen und 50 unterstrichen über
  `TguParagraph.from`, wie Tirols „§ 72 74".
- **Die Form des Dokuments wird einmal bestimmt**, nicht je Zeichen: mit
  Unterstreichung (Vorarlberg, ältere Steiermark) oder ohne (neuere
  Steiermark). Nur in der zweiten Form ist ein farbiges Zeichen ohne Linie
  „neu". Der Leser kennt beide Formen schon jetzt und wird an den fünf
  steirischen Dokumenten getestet, auch wenn die Steiermark erst mit Paket 4
  eingeschaltet wird.
- **Steiermark, schon jetzt in den Tests:** das Inhaltsverzeichnis am Anfang
  wird übersprungen; „[§§ 6 bis 13 unverändert]" und „§§ 29 bis 30
  unverändert" sind Auslassungen; ein stillschweigend fehlender Paragraph
  wird nie „entfallen".

Einschalten: `READ_TGU.vbg` in `landTguService.ts`. Die Regeln aus
`docs/decisions/laender.md` (RIS am Tag des Dokuments, Prüfung gegen den
Entwurf, „entfallen" nur, wo der Entwurf es anordnet) gelten unverändert und
laufen über `compareTgu`.

## 3. Messen und zeigen: Vorarlberg

- `pnpm harness:land-guard -- --land vbg` über alle Vorarlberger
  Kunsttexte, die der Cache hält: die drei vom 24.11. und die laufenden.
  Die Harness behält jedes PDF; der Bestand wächst mit jedem Entwurf, auch
  nachdem das Land ihn von der Seite nimmt.
- Jedes gezeigte „neu" und „entfallen" von Hand gegen die Anweisungen des
  Entwurfs lesen, wie bei Tirol. Zurückgehaltene Paragraphen nach Grund
  zählen und Stichproben lesen.
- Mit wenigen Dokumenten ist die Zahl klein; `/genauigkeit` nennt sie mit
  der Zahl der Dokumente, nie als Quote allein.
- Dann sichtbar machen:
  - die Messung in den Datensatz von `/genauigkeit`. Der Satz „… liest der
    Monitor noch nicht" nennt Vorarlberg dann von selbst nicht mehr
    (`landsNotRead`);
  - `/datenlage`: die Zelle `tgu` Vorarlbergs in `shared/utils/datenlage.ts`
    (heute `R.formNotRead`);
  - die neuen Regeln (Farbe als Zeuge, dritte Farbe, Form des Dokuments)
    in `docs/decisions/laender.md`, Abschnitt „Reading a Land's PDFs".
- Die rechtlichen Seiten: `/quellen` sagt schon, dass der Monitor die
  Textgegenüberstellung der Länder liest, und nennt vorarlberg.at. Vor dem
  Commit trotzdem lesen.

## 4. Steiermark (nach der Schnittstelle)

1. Erledigt am 07.12.2026 (`5b08375e`): Der Steiermark-Leser holt Liste,
   Entwurfsseite und Beilagen über die ReST-Schnittstelle statt über die
   Weboberfläche. Die Schnittstelle nennt keine Bedingungen, `/quellen`
   blieb richtig (`docs/api-exploration.md`).
2. Erledigt am 23.12.2026: Die Schnittstelle liefert nur PDFs (83 von 83
   geholten Dateien). Es gibt kein Word-Original zu lesen.
3. Erledigt am 23.12.2026: 160 von 214 Entwürfen haben eine
   Textgegenüberstellung (die Erhebung sagte 159 von 212). Die Form: 57
   Dokumente geholt, alle 36 der laufenden XIX. Periode und jedes sechste
   der älteren. Seit 2025 drucken 29 von 36 zwei Spalten, „Geltende Fassung
   | Vorgeschlagene Fassung", wie der Bund; die übrigen 7 und alle 21
   älteren eine Spalte in Farbe. Die Erhebung vom 24.11.2026 hatte unter
   ihren fünf Dokumenten keines mit zwei Spalten. Dafür liest sie jetzt der
   Leser des Bundes (`landTguSteiermark.ts`).
4. Eingeschaltet am 23.12.2026 (`READ_TGU.stmk`), gemessen mit
   `harness:land-guard`; die Zahlen stehen in `docs/decisions/laender.md`,
   „Measured figures", die Regeln dort unter „Reading a Land's PDFs".
