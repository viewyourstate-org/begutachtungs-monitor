/**
 * The words for what an item of Parliament is (moved from
 * `app/utils/itemKind.ts`, 22.12.2026): the page of a Vorlage, an Antrag,
 * a committee's motion or a motion of the Bundesrat, a row of the lists and
 * the filtered feed's items name it from this one table.
 *
 * Pure module: no Nuxt auto-imports.
 */
import type { BundesratMotionVariant, ProcedureItemKind, TreatyKind } from '../types'

export interface ItemKindCopy {
  /** The kind as a noun: the identity line, the title, and on the rail the
   *  third station of a Vorlage or the first fact of a motion's „Parlament"
   *  (16.11.2026, `vorlageStations`). */
  word: string
  /** Accusative with article, for „… zitieren" (`CiteButton`). */
  subject: string
  /** „Stellungnahme zum …" — the door's heading. */
  zum: string
  /** Whose documents (`DocumentList`): „Die Begründung des …". */
  author: string
  /** The heading of the item's own section, where it is a station of its
   *  rail — a Vorlage's or a treaty's third station (16.11.2026). A motion
   *  has none: it stands under „Im Parlament" (`noRvReasonDe`). */
  section: string | null
}

export const ITEM_KIND_DE: Readonly<Record<ProcedureItemKind, ItemKindCopy>> = {
  regierungsvorlage: { word: 'Regierungsvorlage', subject: 'Die Regierungsvorlage', zum: 'zur Regierungsvorlage', author: 'des Ministeriums', section: 'Die Regierungsvorlage' },
  initiativantrag: { word: 'Initiativantrag', subject: 'Den Antrag', zum: 'zum Antrag', author: 'der Antragsteller:innen', section: null },
  ausschussantrag: { word: 'Ausschussantrag', subject: 'Den Ausschussantrag', zum: 'zum Ausschussantrag', author: 'des Ausschusses', section: null },
  // The Bundesrat's own motion (`GABR`); a third's (`GABR13`) reads
  // `BUNDESRAT_DRITTEL_DE` through `itemCopyDe`.
  bundesratsantrag: { word: 'Gesetzesantrag des Bundesrates', subject: 'Den Gesetzesantrag', zum: 'zum Gesetzesantrag', author: 'des Bundesrates', section: null },
  // A treaty's Vorlage (`RVS`, step 5 of 14.11.2026); an Art.-15a-
  // Vereinbarung reads `VEREINBARUNG_15A_DE` through `itemCopyDe`.
  staatsvertrag: { word: 'Staatsvertrag', subject: 'Den Staatsvertrag', zum: 'zum Staatsvertrag', author: 'des Ministeriums', section: 'Der Staatsvertrag' },
}

/**
 * An agreement between the Bund and the Länder (Art. 15a B-VG; `VHG`
 * „RVS15", `treatyKindOf`): Parliament files it as „Regierungsvorlage:
 * Staatsvertrag", but it is no treaty with another state, so never
 * „Staatsvertrag" on its page.
 */
const VEREINBARUNG_15A_DE: ItemKindCopy = {
  word: 'Vereinbarung nach Art. 15a B-VG',
  subject: 'Die Vereinbarung',
  zum: 'zur Vereinbarung',
  author: 'des Ministeriums',
  section: 'Die Vereinbarung nach Art. 15a B-VG',
}

/**
 * A motion of a third of the Bundesrat's members (`GABR13`, § 21 Abs. 6
 * GO-BR): not the Bundesrat's own, so never „des Bundesrates". Parliament's
 * type says „Gesetzesantrag von einem Drittel der Mitglieder des
 * Bundesrates"; the kind word is the shorter „von Mitgliedern", the byline
 * says the third. The members are never named.
 */
const BUNDESRAT_DRITTEL_DE: ItemKindCopy = {
  word: 'Gesetzesantrag von Mitgliedern des Bundesrates',
  subject: 'Den Gesetzesantrag',
  zum: 'zum Gesetzesantrag',
  author: 'der Antragsteller:innen',
  section: null,
}

/** The words for an item, its variant included — what a page and a row say. */
export function itemCopyDe(d: { itemKind: ProcedureItemKind; variant?: BundesratMotionVariant | null; treatyKind?: TreatyKind | null }): ItemKindCopy {
  if (d.itemKind === 'staatsvertrag' && d.treatyKind === 'vereinbarung-15a') return VEREINBARUNG_15A_DE
  return d.itemKind === 'bundesratsantrag' && d.variant === 'drittel' ? BUNDESRAT_DRITTEL_DE : ITEM_KIND_DE[d.itemKind]
}
