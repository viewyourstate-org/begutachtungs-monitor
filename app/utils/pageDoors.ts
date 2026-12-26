import type { StatementRound } from '~/utils/statementQuote'

/**
 * The doors of a detail page as data (05.12.2026): one entry per open
 * window, drawn by one component (`DoorCard`) in two places, the card under
 * the state card and the short card at the end of the section where the
 * decision to take part is made (`docs/decisions/ui.md`, „The door stands
 * twice").
 *
 * WHY DATA AND NOT MARKUP. Until then every page wrote both cards by hand,
 * and the second one was forgotten: a Land's draft never had it, a
 * Regierungsvorlage's waited for its list to load, and three page kinds
 * repeated a door as bare buttons while two used the short card. A page
 * now says which section a door belongs to; the skeleton (`DetailPage`,
 * `DetailSection`) places both cards, so a door that stands at the top
 * stands at its section's end as well.
 *
 * Only open windows are doors. A page never passes a closed one: an expired
 * window with a button is an invitation to waste an afternoon.
 */

/** One way through a door. Each lands as close to the form as the source allows („A door lands in the form"). */
export type DoorAction = (
  /** Parliament's two forms, „als Privatperson" and „für eine Organisation" (`StatementFormDoors`). */
  | { kind: 'forms'; itemUrl: string }
  /** One link, its label naming the whole action. */
  | { kind: 'link'; href: string; label: string }
  /** An address to copy, where filing is a mail (a Land's office): the mail link stands in the card's sentence. */
  | { kind: 'copy'; text: string; what: string; label: string }
) & {
  /** The section whose short card carries it, where it is not the door's own (an Anliegen's Unterstützen and its Stellungnahme). */
  section?: string
  /**
   * False where the button would be no action at its section's end: the RIS
   * record a Verordnung's card falls back to, without a Begleitschreiben,
   * is the header's own source link once more. Every use names its reason.
   */
  repeat?: false
  /** The group of the card it stands in (`PageDoor.groups`). */
  group?: string
}

/** A part of one card: one action's own quote and expectation directly above its buttons (the Anliegen's, 15.11.2026). */
export interface DoorGroup {
  key: string
  quote?: { text: string; source: string } | null
  /** What a reader can expect after filing (`StatementExpectation`), where the procedure was read. */
  expectation?: StatementRound | null
  /**
   * The short card's heading where it carries this group alone: at the end
   * of „Eingebracht" an Anliegen's card reads „Unterstützung möglich" over
   * „Unterstützen", not the full card's „Unterstützung und Stellungnahme
   * möglich" over a button that does only half of it.
   */
  heading?: string | null
}

export interface PageDoor {
  /** Unique on the page; also names the card's body slot (`door-<id>`). */
  id: string
  /**
   * The id of the section (`DetailSection`) at whose end the short card
   * stands; null where no section of the page holds the window (an EU
   * window whose station does not render), so the door stands at the top only.
   */
  section: string | null
  /** The window has a Frist: the card counts down to `deadline` and takes its tone. */
  frist: boolean
  deadline?: string | null
  /** The card's heading where it does not count down (a window without a Frist, an EU window without a last day). */
  heading?: string | null
  /** The window's name before the heading; shown only where a second card stands beside this one. */
  station?: string | null
  /** The calendar file of the door's date, offered on the full card; where the date is a Frist, only while it has a `deadline`. */
  icsHref?: string | null
  /** The calendar button's words where the date is no Frist (the workshop's). */
  icsLabel?: string
  /** One plain sentence under the heading. */
  note?: string | null
  /** A gap sentence under the heading (`GapNote`), where the source names no address to go to. */
  gap?: string | null
  /** The receiving institution's own words on what filing brings (`SourceQuote`), where they were read. */
  quote?: { text: string; source: string } | null
  /** What a reader can expect after filing (`StatementExpectation`). */
  expectation?: StatementRound | null
  /** Groups of actions, each under its own quote; without them the actions stand in one row. */
  groups?: DoorGroup[]
  actions: DoorAction[]
}

/** The actions of `door` that its short card in `section` carries. */
export function doorActionsIn(door: PageDoor, section: string): DoorAction[] {
  return door.actions.filter((a) => a.repeat !== false && (a.section ?? door.section) === section)
}

/** The short cards of one section, in the doors' order: only doors with an action there. */
export function doorsIn(doors: readonly PageDoor[], section: string): { door: PageDoor; actions: DoorAction[] }[] {
  return doors
    .map((door) => ({ door, actions: doorActionsIn(door, section) }))
    .filter((d) => d.actions.length > 0)
}

/** Every section a door's short card stands in, for the check that each one renders. */
export function doorSections(doors: readonly PageDoor[]): string[] {
  return [...new Set(doors.flatMap((d) => d.actions.filter((a) => a.repeat !== false).flatMap((a) => a.section ?? d.section ?? [])))]
}

/** Whether the cards name their window: only where a second card stands beside one (`DoorCard`, „ONE CARD PER WINDOW"). */
export function doorStationsShown(doors: readonly PageDoor[]): boolean {
  return doors.length > 1
}

/** The actions of one group, in order; without groups every action is the one group's. */
export function doorGroupActions(door: PageDoor, group: string): DoorAction[] {
  return door.actions.filter((a) => a.group === group)
}

/** The heading of a short card: its one group's own, where all its actions are of one group that has one; else the door's. */
export function compactHeadingOf(door: PageDoor, actions: readonly DoorAction[]): string | null {
  const keys = new Set(actions.map((a) => a.group))
  if (keys.size !== 1) return null
  const [key] = [...keys]
  return door.groups?.find((g) => g.key === key)?.heading ?? null
}
