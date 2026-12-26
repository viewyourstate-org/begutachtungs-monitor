# Routines

What a person has to run again from time to time so the site stays true:
mostly scripts that write a committed data file the site reads, which goes
stale as new drafts, Anträge and laws arrive. A copy of the tool run by
someone else needs the same list. The procedure of each lives in its skill
or script; this file only says what recurs, how often and how to tell it is
due.

**A new committed data file, or a script that writes one, adds its row here
in the same change** (as a reader that can break in silence adds its row to
`docs/decisions/watch.md`).

When each file last changed, from git rather than a date kept by hand:

```sh
for f in $(git ls-files shared/data data | grep '\.json$'); do
  echo "$(git log -1 --format=%ad --date=short -- "$f")  $f"; done | sort
```

## Monthly

| Routine | How | Writes | Due when |
|---|---|---|---|
| Feedback round | skill `feedback-round` | `shared/data/site-feedback-entries.json`, `site-feedback-groups.json`, and in `site-changes.json` only the concerns a change answered | End of each month; „Letzte Auswertung" on `/feedback` is older than last month (`docs/decisions/ui.md`) |

## Quarterly data round

At the end of March, June, September and December (decided 22.12.2026).

One sitting for the files that have no rhythm of their own, so there is one
date to remember instead of ten. Each shows its own „Stand" or says what it
did not count, so a late round is visible, never false.

| Routine | How | Writes | How staleness shows |
|---|---|---|---|
| Antrag text since it was moved | `pnpm corpus:antrag-fuellung -- --gp <GP> --write` | `shared/data/antrag-nach-einbringung.json` | Anträge decided after the file's day are counted live by the server (`lists.md`); the run keeps that share small. A new period needs a run before its rows have a line |
| Antrag wording check | `pnpm corpus:antrag-wording` | `shared/data/antrag-wording.json` | An Antrag newer than the run keeps its title-only doubt (`wordingClears` in `skippedLaws.ts`); silent otherwise |
| Law-text formulae | `pnpm corpus:me-antrag-table` | `shared/data/law-text-formulae.json` | Silent |
| Taken-up reading | `pnpm corpus:taken-up-unread`, then skill `taken-up-reading` for what it lists | `data/bedingungen-gp<n>-klassen.json` | Unread Vorlagen say „found by search" only; run before the record below |
| Figures on `/zahlen` | `pnpm corpus:bedingungen-record` (its inputs: `corpus:bedingungen`, `corpus:ohne-begutachtung`, `corpus:bedingungen-statements`, `corpus:bedingungen-ministerium`), `pnpm corpus:bedingungen-stationen`, `pnpm corpus:wege-nutzung` | `shared/data/bedingungen.json`, `bedingungen-gesetze.json`, `bedingungen-stationen.json`, `wege-nutzung.json` | „Stand" under each section of `/zahlen` |
| What the monitor reads of each source | `pnpm corpus:datenlage`, then `--todo` for the list of what it does not read | `shared/data/datenlage.json`, `shared/utils/datenlage.ts` where a state moved | Silent: no page shows it (the day stands in `datenlage.ts`, over the steps) |
| Vision: what the Bund and the Länder publish | read each answer of `app/utils/visionBestand.ts` and each box of its own in `app/utils/visionHaekchen.ts` (`VISION_EIGENES`) again at its source, with the evidence in `docs/research/vision-bestandsaufnahme.md`, except where programs are turned away (`shared/utils/closedSources.ts`): such a box stays struck through, nobody looks by hand; a tick that came since gets its month | the three files | „Stand" under the questions per station on `/vision/luecken` |

## On an event

| Routine | How | Due when |
|---|---|---|
| Accuracy figures | skill `harness-round`, mode A | A change to how documents are read or compared; „Gemessen am" on `/genauigkeit` |
| A new legislative period | the quarterly round's scripts with the new `--gp`; `AFTER_MOVING_PERIODS`; a new `data/bedingungen-gp<n>-klassen.json` | The Nationalrat's first sitting |
| Rechtslage | `RECHTSLAGE_READ_ON` in `app/pages/rechtslage.vue`, after reading the page's sources again | A change in the law the page reports |
| The former name goes from the header and the titles | `SITE_NAME_SHOWS_FORMER` to false in `shared/utils/siteName.ts` (`foundations.md`, „The site is called Gesetzgebungsmonitor") | End of March 2027, once |
| A source broke | skill `repair-source` | An issue labelled `land-quelle` or `eu-quelle` |

Not recurring: `data/ris-me-map-gp27.json` (`pnpm corpus:kurzinfo`) covers
a closed period.

## Automated, for reference

Nobody starts these; they are listed so this file is the whole picture.
What each watches: `docs/decisions/watch.md`, `deploy/infrastructure.md`.

| Job | Schedule |
|---|---|
| `uptime.yml` | every 30 minutes; the Länder's closed drafts daily 06:52 UTC |
| `ssr-smoke.yml` | daily 02:41 UTC |
| `annex-drift.yml`, `route-calibration.yml` | Mondays 05:23 and 05:47 UTC |
| `ci.yml` | on push and pull request |
| Server: prewarm (then prewarm-pages) | daily 04:30, server time |
| Server: list 81 snapshot, Länder archive | daily 05:10 and 05:40 UTC |
| Server: watchdog | every 5 minutes |
