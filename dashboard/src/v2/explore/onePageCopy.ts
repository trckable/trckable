// The one Explore page's own words: the four numbers, the cards and what a card says when it has nothing.
import { defineCopy } from '../../i18n'

export const copy = defineCopy('v2onepage', {
  numbers: 'Numbers',
  signups: 'Signed up',
  cards: { sources: 'Sources', pages: 'Pages', audience: 'Audience', goals: 'Goals' },
  tabs: { channel: 'Channel', sources: 'Referrer', utm: 'Campaign', keyword: 'Keyword', pages: 'Pages', entries: 'Entry', exits: 'Exit', countries: 'Country', cities: 'City', devices: 'Device', browsers: 'Browser', goals: 'Goals', funnels: 'Funnel', earners: 'Money', customers: 'Customers' },
  none: { utm: 'Tag a link with utm_campaign and it shows here.', goals: 'No goals yet.', funnels: 'Not enough steps for a funnel yet.', earners: 'No payments in this period.', customers: 'No customers in this period.', rows: 'Nothing here in this period.' },
  fromGoogle: 'Searches on Google',
  googleOff: 'Connect Google Search Console to see the searches that bring people.',
  googleThin: 'Not enough Google traffic yet.',
  setUpGoal: 'Set up a goal',
  connectPay: 'Connect payments',
  fewSteps: 'Add pages or goals to see where people leave.',
  chart: { show: 'Show on chart', revenue: 'Revenue', payments: 'Payments', usual: 'Usual range', notes: 'Notes and mentions' },
  mentions: 'Mentions',
  tryAgain: 'Try again',
})
