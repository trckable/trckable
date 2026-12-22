// The top line's words: the one finding the page opens with, when a funnel step lost people. The server's insights are
// worded by features/extras (highlightRows), so a line here and the same line in Highlights never differ.
import { defineCopy } from '../../i18n'

export const copy = defineCopy('v2topline', {
  /** The one action beside the sentence: it opens the funnel, or filters the page by what the sentence names. */
  see: 'See',
  /** `step` is where people stood, `now` and `was` the share who went on from it. */
  funnelDrop: (step: string, now: string, was: string) => `Fewer people go on from ${step}: ${now}, it was ${was}`,
})
