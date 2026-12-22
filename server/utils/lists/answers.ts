/**
 * The nine answers behind a list of drafts, by the name of the request that
 * asks them in `listRequestsOf` (`shared/utils/draftList/requests.ts`)
 * (22.12.2026): what `/api/drafts`, `/api/ris-drafts`, `/api/laender`,
 * `/api/dashboard/zweite-runde`, `/api/bundesgesetze`,
 * `/api/laender/gesetze`, `/api/laender/antraege`, `/api/antraege` and
 * `/api/staatsvertraege` answer, each to a query as the request carries it.
 * Each handler is its function called on its query and nothing else, so
 * the filtered feed, which passes these to `listDataFor`, gets the answer
 * the page gets: the same validation (400, 404), the same cached reads, the
 * same shaping, and the same privacy filtering, which happens below these
 * calls, in the services.
 *
 * Imported by the feed only: a handler imports its own function, so a test
 * that runs one handler does not load the other eight.
 */
import { laenderAnswer } from '../laender/laenderAnswer'
import { draftsAnswer } from '../parliament/draftsAnswer'
import { vorlagenAnswer } from '../parliament/openVorlagen'
import { risDraftsAnswer } from '../ris/risDraftsAnswer'
import { landAntraegeAnswer, landLawsAnswer } from './landAnswers'
import type { ListAnswerFunctions } from './listData'
import { antraegeAnswer, bundLawsAnswer, treatiesAnswer } from './periodAnswers'

export const LIST_ANSWERS: ListAnswerFunctions = {
  drafts: draftsAnswer,
  ris: risDraftsAnswer,
  laender: laenderAnswer,
  vorlagen: () => vorlagenAnswer(),
  bundLaws: bundLawsAnswer,
  landLaws: landLawsAnswer,
  landAntraege: landAntraegeAnswer,
  antraege: antraegeAnswer,
  treaties: treatiesAnswer,
}
