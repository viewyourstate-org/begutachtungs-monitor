/**
 * Shared contract between server routes and the app.
 * Server routes map upstream Parliament API data into these shapes;
 * pages/components consume ONLY these types — never raw upstream rows.
 *
 * GDPR invariant: names of private individuals never leave the server.
 * `StatementMeta.submitterName` is non-null only for organisations.
 */

export * from './common'
export * from './drafts'
export * from './statements'
export * from './dashboard'
export * from './ris'
export * from './lawDiff'
export * from './annex'
export * from './explanations'
export * from './search'
export * from './bgbl'
export * from './laender'
export * from './zugriffe'
export * from './eu'
export * from './bundLand'
export * from './procedure'
export * from './antraege'
export * from './staatsvertraege'
export * from './anliegen'
export * from './genauigkeit'
export * from './wfa'
export * from './datenlage'
export * from './debate'
export * from './landAntraege'
