/**
 * The Stellungnahmen on one Anliegen an den Bund
 * (`/api/anliegen/XXVIII/buergerinitiative/5/stellungnahmen`) — list 142
 * with the item as parent, the same classifier and the same privacy rule as
 * on a Regierungsvorlage (`getStatementsForItem`; the Vorlage's route is
 * `server/api/verfahren/[gp]/[kind]/[inr]/stellungnahmen.get.ts`).
 *
 * The parent is the kind's item type (`anliegenItemType`): `PET`, `BI`, or
 * `I` for a Volksbegehren. The item is checked first through its page's own
 * record read (`requireAnliegenRecord`, cached): a Volksbegehren before GP
 * XXII and a Beilage that is no Volksbegehren answer its 404 with
 * Parliament's address, so no Regierungsvorlage's Stellungnahmen are served
 * under a Volksbegehren's address. Only the record: the page's counts and
 * its committees' reports (`getAnliegenDetail`) are not this answer's, and
 * would add list 143 and the reports' reads to its wait.
 *
 * Two fields of the shared response stay empty on purpose. `committeeConsultation`
 * is null: the page shows the committee's requests in its course already
 * (`AnliegenCommittee.statementRequests`), and reading them here would take
 * the whole record through the shared Gegenstand leaf, which the Anliegen
 * avoid because it names the Erstunterzeichner. `predatesFiling` follows
 * the Vorlagen' rule on a Volksbegehren, which § 23b Abs. 1 GOG-NR names
 * beside them (13.12.2026, `statementsPredateSecondRound`), and is false on
 * a Petition or Bürgerinitiative (Abs. 2, the committee's own window).
 */
import type { RvStatementsResponse } from '#shared/types'
import { anliegenCitation, anliegenIsBundesrat, anliegenItemType, anliegenParliamentUrl } from '#shared/utils/anliegen'
import { requirePlausibleGp, validateAnliegenParams } from '../../../../../utils/http/params'
import { requireAnliegenRecord } from '../../../../../utils/parliament/anliegenService'
import { statementsPredateSecondRound } from '../../../../../utils/parliament/detailJson'

export default defineEventHandler(async (event): Promise<RvStatementsResponse> => {
  const root = validateAnliegenParams(event)
  const currentGp = await getCurrentGp()
  // The Bundesrat has no period to check („BR").
  if (!anliegenIsBundesrat(root.kind)) requirePlausibleGp(root.gp, currentGp)
  // The item check only: neither list 143, the reports nor a Volksbegehren's Beilage are the list's.
  const record = await requireAnliegenRecord(root, currentGp)
  const { total, items, unlisted } = await getStatementsForItem(root.gp, anliegenItemType(root.kind), root.inr)
  return {
    rvCitation: anliegenCitation(root),
    rvUrl: anliegenParliamentUrl(root),
    total,
    summary: items ? buildStatementsSummary(items) : null,
    items,
    unlisted,
    cap: STATEMENTS_CAP,
    committeeConsultation: null,
    predatesFiling: root.kind === 'volksbegehren' && statementsPredateSecondRound(root.gp, record),
  }
})
