/**
 * A Land's motions joined to the laws they became (19.12.2026): the one
 * place the join is made, on the server, where each reader's
 * `idOfRoute` runs. Never by title (`docs/decisions/lists.md`, „One row
 * per item" of the Länder's motions).
 *
 * Three ties, in this order: the motion RIS's route of a law names
 * (`LandLawRoute`, read through the reader's `idOfRoute` with the law's
 * dates, for numbers that restart each period); the one motion that
 * carries a key the route names (`routeKeys`, `LandAntragRead.joinKeys`:
 * Burgenland's committee report, 19.12.2026), never where two carry it;
 * and the Landesgesetzblatt the register names for the motion
 * (`LandAntrag.lgbl`). Each join says which tied it (`LandAntragJoin.by`:
 * `route`, `key`, `register`), so a page can say whether the register or
 * the monitor made the tie.
 * One law per motion, the first; a law the route ties to one motion is not
 * tied to a second by the register's number. Only a law RIS holds (`laws`):
 * a motion tied to a Landesgesetzblatt RIS does not list yet would lead
 * its row and its page to a law page that answers 404.
 *
 * Pure: the service hands it the Land's laws and the register's joins of
 * drafts to laws (`landJoins`).
 */
import type { LandAntragJoin, LandLawRoute } from '#shared/types'
import type { LandAntragRead, LandAntragReader } from './common'

/** A law as the join needs it (`landLawOf`'s fields). */
export interface JoinLaw {
  year: number
  number: number
  route: LandLawRoute | null
  /** The Landtag's Beschluss, ISO; null where RIS has none. */
  decidedAt: string | null
  /** The Kundmachung, ISO. */
  date: string
}

const lawKey = (l: { year: number; number: number }) => `${l.number}/${l.year}`

/**
 * By motion id, the law each motion became and, where that law is a
 * draft's of the register (`draftOfLaw`, keyed „57/2026"), that draft.
 */
export function joinMotionsToLaws(
  reader: Pick<LandAntragReader, 'idOfRoute' | 'routeKeys'>,
  motions: readonly Pick<LandAntragRead, 'id' | 'lgbl' | 'joinKeys'>[],
  laws: readonly JoinLaw[],
  draftOfLaw: ReadonlyMap<string, string> | null,
): Record<string, LandAntragJoin> {
  const ids = new Set(motions.map((m) => m.id))
  const out: Record<string, LandAntragJoin> = {}
  const taken = new Set<string>()
  const tie = (id: string, law: { year: number; number: number }, by: LandAntragJoin['by']) => {
    const key = lawKey(law)
    if (out[id] || taken.has(key)) return
    taken.add(key)
    out[id] = { law: { year: law.year, number: law.number }, draftId: draftOfLaw?.get(key) ?? null, by }
  }
  /* Which motions carry each key: a key two motions carry ties neither. */
  const byKey = new Map<string, string[]>()
  for (const m of motions) for (const k of m.joinKeys ?? []) byKey.set(k, [...(byKey.get(k) ?? []), m.id])
  for (const law of laws) {
    if (law.route?.kind !== 'antrag') continue
    const dates = { decidedAt: law.decidedAt ?? '', date: law.date }
    const id = reader.idOfRoute(law.route, dates)
    if (id && ids.has(id)) {
      tie(id, law, 'route')
      continue
    }
    const keyed = new Set((reader.routeKeys?.(law.route, dates) ?? []).flatMap((k) => byKey.get(k) ?? []))
    if (keyed.size === 1) tie([...keyed][0]!, law, 'key')
  }
  const known = new Set(laws.map(lawKey))
  for (const m of motions) if (m.lgbl && known.has(lawKey(m.lgbl))) tie(m.id, m.lgbl, 'register')
  return out
}
