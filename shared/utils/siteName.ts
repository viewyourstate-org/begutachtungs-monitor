/**
 * The site's name, and the one it had until the move of December 2026.
 * Labels and titles read it from here; running text writes the name out,
 * since German inflects it.
 *
 * Whoever knew the monitor under its former name looks for it under that
 * name, so for about three months the header, the homepage's title and the
 * feeds' titles say both. `SITE_NAME_SHOWS_FORMER` ends that in one place
 * (planned for the end of March 2027), and the motto takes the note's line
 * in the header again. What stays for good is the line on
 * `/ueber` and the alternate name in the homepage's `WebSite` markup.
 */
export const SITE_NAME = 'Gesetzgebungsmonitor'

export const SITE_NAME_FORMER = 'Begutachtungs-Monitor'

/** Read by search engines only: the former name, and as people type it. */
export const SITE_NAME_ALTERNATES: readonly string[] = [SITE_NAME_FORMER, 'Begutachtungsmonitor']

export const SITE_NAME_SHOWS_FORMER: boolean = true

/** „vormals …", or null once the former name is no longer shown. */
export const SITE_NAME_FORMER_NOTE_DE: string | null = SITE_NAME_SHOWS_FORMER ? `vormals ${SITE_NAME_FORMER}` : null

/** The name where it stands alone and has to be recognised: the homepage's title, a subscribed feed. */
export const SITE_NAME_INTRODUCED_DE = SITE_NAME_FORMER_NOTE_DE ? `${SITE_NAME} (${SITE_NAME_FORMER_NOTE_DE})` : SITE_NAME
