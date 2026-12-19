# Salzburg's Landtag motions (LPI)

Pages of the Salzburger Landtag's LPI („Landespolitisches Informationssystem")
as it answered on 2026-12-19, each fetched once through `scripts/lib/http.ts`
(`scripts/harness/landtag-antraege-sbg` in the User-Agent), for
`tests/landAntraegeSalzburg.test.ts`.

| File | Query (`https://service.salzburg.gv.at/lpi/searchExtern?…`) |
| --- | --- |
| `form.html` | the form alone, no query |
| `p{17,16}-titel.html` | `artId=10` (Antrag), `periode`, `titel=esetz` |
| `p{17,16}-text.html` | `artId=10`, `periode`, `text=Landtag hat beschlossen` |
| `p{17,16}-f{id}-{titel,text}.html` | the same with `fraktionId` (6 „Mehrere Abgeordnete", 2 ÖVP, 3 FPÖ, 1 SPÖ, 25 KPÖ PLUS, 4 Die Grünen, 22 NEOS, 7 „Keine Angaben") — the ones the reader asks for these two periods |
| `p17-capped.html` | `artId=10`, `periode=17`, no filter: the page that says it cut the result at 500, kept to its first three rows |

**Cut.** Each page is cut to what the reader reads: the heading
„Parlamentarische Materialien", the notice of a cut result where there is one,
the search form and the results table; blank lines are dropped.

**Names replaced.** A motion's title opens with the deputies who moved it
(„Antrag der Abg. … betreffend …"), and a report's title repeats them. Every
such run of names is replaced by „der Abg. Max Muster und Maria Muster", in the
hits and in the reports under them. Grepped on 2026-12-19: no other name of a
person, no e-mail address, no phone number.

**Licence.** None stated by the LPI; the Land's „Rechtliche Hinweise" claim
copyright on the website's contributions (`docs/research/landtagsregister.md`,
Salzburg). Titles, numbers and dates of Landtag documents, in the extent the
tests need.
