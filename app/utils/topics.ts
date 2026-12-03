/**
 * The topics Parliament assigns a Ministerialentwurf, as the pages say them
 * (03.12.2026): the select „Thema" on `/entwuerfe`, its chip and its notes,
 * and the line on a draft's page. The German copy of all of them stands
 * here, so a second language replaces this module and no template; the
 * homepage's line keeps its words with the page's (`HOME_DE`).
 *
 * What a row's topics are and how they are counted and matched is
 * `shared/utils/topics.ts`; this module only words and links them.
 *
 * Pure: no Nuxt auto-imports, so vitest reads it as it is.
 */
import type { TopicOption } from '#shared/types'
import { formatNumberDe } from '#shared/utils/format'
import { gapDe } from '#shared/utils/gaps'
import { TOPIC_NONE } from '#shared/utils/topics'

export const TOPIC_DE = {
  /** The select's name, for the screen reader (its label is `sr-only`, as the others'). */
  select: 'Thema',
  all: 'Alle Themen',
  /** The select's last option and the chip for `?thema=ohne`. */
  none: 'Noch ohne Thema',
  /** The link after the sentence on the untagged drafts in view. */
  untaggedLink: 'Noch ohne Thema ansehen',
  /** A Land's chip while a topic is chosen (`SourceChips`), as the Ministerium's. */
  laenderReason: 'Länder-Entwürfe haben kein Thema des Parlaments',
  /** The select's reason under „Ohne Entwurf" (`coherentFilters` clears it there). */
  ohneReason: 'Gesetze und Vorlagen ohne Entwurf stehen unter keinem Thema',
  /** The select's reason without the Bund — the Ministerium's words. */
  bundOnly: 'Nur für Entwürfe des Bundes',
  /**
   * The map that carries the topics was not at hand: the rows stand
   * unfiltered — the EU note's grammar, the word that carries the gap set
   * apart as there (`GapNote` with the slot).
   */
  unavailable: {
    before: 'welchem Thema das Parlament die Ministerialentwürfe zuordnet; sie stehen ',
    strong: 'ungefiltert',
    after: ' in der Liste.',
  },
} as const

/** The closed panel's chip: „Thema: Bildung", or „Noch ohne Thema". */
export function topicChipDe(thema: string): string {
  return thema === TOPIC_NONE ? TOPIC_DE.none : `Thema: ${thema}`
}

/**
 * The drafts in view Parliament has not tagged yet, under a topic: the
 * sentence after the lead word „Nicht veröffentlicht" (`GapNote` sets the
 * lead, the link to them follows). Null for none.
 */
export function topicUntaggedDe(n: number): string | null {
  if (n < 1) return null
  return n === 1
    ? 'Für einen Entwurf hat das Parlament noch kein Thema vergeben.'
    : `Für ${formatNumberDe(n)} Entwürfe hat das Parlament noch kein Thema vergeben.`
}

/**
 * The rows of other kinds a topic leaves out: one sentence for all of
 * them, in the monitor's scope — the topic is Parliament's, and Parliament
 * assigns it to a Ministerialentwurf in this list, to nothing else in it.
 */
export const TOPIC_SCOPE_DE = gapDe(
  'outOfScope',
  'Ein Thema zeigt der Monitor nur bei Ministerialentwürfen, so wie es das Parlament vergibt. Verordnungsentwürfe, Entwürfe der Länder und Vorlagen ohne Entwurf stehen unter keinem Thema.',
)

/**
 * Drafts in view whose topics could not be read although the map was at
 * hand — a record that did not come, a carried-over row whose period's map
 * missed its budget. Under a topic they match nothing and are counted here,
 * never dropped in silence. Null for none.
 */
export function topicUnknownDe(n: number): string | null {
  if (n < 1) return null
  return gapDe(
    'unavailable',
    n === 1
      ? 'das Thema eines Entwurfs; er steht deshalb nicht in der Liste.'
      : `das Thema von ${formatNumberDe(n)} Entwürfen; sie stehen deshalb nicht in der Liste.`,
  )
}

/**
 * The select's options after „Alle Themen": the period's topics, then
 * „Noch ohne Thema" while a draft of the period is untagged. A chosen value
 * the menu does not hold stands as itself at the end — a link from another
 * period, or before the menu is there — never as a blank select (the
 * Ministerium's rule, `ministries` on `/entwuerfe`).
 */
export function topicSelectFor(options: readonly TopicOption[], untagged: number, chosen: string): { value: string; label: string }[] {
  const out = options.map((o) => ({ value: o.label, label: o.label }))
  if (untagged > 0 || chosen === TOPIC_NONE) out.push({ value: TOPIC_NONE, label: TOPIC_DE.none })
  if (chosen && !out.some((o) => o.value === chosen)) out.push({ value: chosen, label: chosen })
  return out
}

/**
 * Whether the view holds rows a topic leaves out — the RIS half's, a chosen
 * Land's, the Initiativanträge or the treaties — so the scope sentence
 * stands (`TOPIC_SCOPE_DE`). Decided by what the view asks for, not by
 * the rows that arrived: the sentence must not come and go while a late
 * half loads.
 */
export function topicScopeApplies(v: { topic: boolean; ris: boolean; laender: boolean; antraege: boolean; treaties: boolean; withoutDraft: boolean }): boolean {
  return v.topic && (v.ris || v.laender || v.antraege || v.treaties || v.withoutDraft)
}

/** „Thema laut Parlament: " / „Themen laut Parlament: " — the line on a draft's page. */
export function topicLeadDe(n: number): string {
  return n === 1 ? 'Thema laut Parlament: ' : 'Themen laut Parlament: '
}

/**
 * What stands between a draft's topics in a sentence: „, " as between any
 * links in running text — but „; " wherever one of its labels carries a
 * comma itself, since „Inneres und Recht, Klima, Umwelt und Energie" reads
 * as four topics where Parliament assigned two.
 */
export function topicSeparator(labels: readonly string[]): string {
  return labels.some((label) => label.includes(',')) ? '; ' : ', '
}

/** A topic as a link into the list (`thema`), with the parameter written as the list writes it. */
export function topicQuery(thema: string): string {
  return `thema=${encodeURIComponent(thema)}`
}

/**
 * A topic on a draft's page, linked into the period's list under that
 * topic — `ministryLinkFor`'s shape: the target and an accessible name
 * that contains the visible one (WCAG 2.5.3).
 */
export function topicLinkFor(label: string, gp: string): { label: string; to: string; title: string } {
  return {
    label,
    to: `/entwuerfe?${topicQuery(label)}&gp=${gp}`,
    title: `Alle Entwürfe zum Thema ${label} anzeigen`,
  }
}
