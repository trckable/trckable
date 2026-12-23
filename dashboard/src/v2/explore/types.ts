import type { Main, QualityRow } from './data/quality'
import type { Filter } from '../../lib/api'

// What Explore draws. Each section reads one of these, made from the API's answers (data/).

/** Against the usual: above it, below it, or inside it. */
export type Tone = '' | 'up' | 'dn'

/** One row of a table of people: its filter value, its name, how many now, how many usually, and which way it went. */
export interface Row {
  val: string
  name: string
  /** The page's own title, on a table of pages that has one for the row: the path goes small under it. */
  title?: string
  /** The shorter name a filter chip says ("HN"). */
  short?: string
  /** Country code, where the row is a country (the flag comes from it). */
  code?: string
  v: number
  c: number
  st: Tone
  /** Customers and attributed revenue (minor units) from this row, where payments are connected. */
  cust?: number
  rev?: number
  /** People from this row who reached the signup goal, where the site has one. */
  su?: number
  /** Where the table is of entry or exit pages: the share of its visits that left after one page, 0 to 1. */
  br?: number
}

/** A number, the range it usually sits in, and where it is now. */
export interface Stat {
  v: number
  c: number
  lo: number
  hi: number
  st: Tone
  /** False when the period before was too thin to measure against: nothing is said to match it. */
  base?: false
}

/** A card with a line behind its number. */
export interface Kc {
  icon: string
  label: string
  val: string
  unit?: string
  note: { c: string; t: string }
  vals: number[]
  /** A quiet line under the number that filters when tapped: what it says and the filter it sets. */
  chip?: { text: string; dim: string; value: string }
  /** With no line to draw: the share of people this number is, 0 to 1. */
  share?: number
  lo?: number
  hi?: number
  col?: string
  st: Tone
}

/** A card without a line: a name, a tag, a number and the usual under it. */
export interface Xkc {
  icon: string
  label: string
  val: string
  unit?: string
  tag: string
  tone: Tone
  detail: string
  /** A country's flag shown before the number. */
  flag?: string
  /** Where the score sits from good to poor, 0 to 1: each grade takes a third. */
  at?: number
}

/** The chart over Overview is drawn from the report itself; the overview keeps only what it says when there is no comparison. */
export interface Shape {
  /** Why the comparison draws nothing when it was asked for and the period before has too little behind it. */
  why: string | null
}

export interface Down {
  from: string
  to: string
  min: number
}

export interface Overview {
  kcs: Kc[]
  /** What the shape counts: "hour", "6 hours" or "day". */
  per: string
  shape: Shape | null
  down: Down[]
  /** What the incidents cost the period, in seconds; null while the site is not watched (or too briefly to say). */
  lost: number | null
  /** How a visit went: engaged visits, pages per visit and time on site, each against the period before. */
  visits: Xkc[]
  /** The people of the period: the whole a row's share is a share of. */
  of: number
}

export interface Table {
  /** The one line over the table: the biggest move between the two periods. */
  say?: string | null
  rows: Row[]
  /** The people of the period: the whole a row's share is a share of. */
  of: number
  /** The filter a tapped row sets, where the rows are not the table's usual kind (a channel, not a source). */
  dim?: string
  /** Empty with no filter too: the filter is not why there is nothing here. */
  noneAtAll?: boolean
  /** Tech: the device, browser and system most people used. */
  tops?: Top[]
  /** Devices: how people open the site, once any came by an app (a way to open it that is not the browser). */
  how?: How[]
  /** Pages: how people read, five numbers against the period before. */
  engage?: Xkc[]
}

/** One way of opening the site: the group's key as the server names it ("iOS|app", "instagram"), its words and its people. */
export interface How {
  key: string
  name: string
  v: number
}

/** The one most people used, of a kind of thing: its share of the period's people (0 to 1). */
export interface Top {
  dim: 'device' | 'browser' | 'os'
  val: string
  share: number
}

export interface SearchRow {
  name: string
  clicks: number
  impr: number
  ctr: number
  pos: number
  fresh?: boolean
}

export interface Search {
  /** Search Console is connected. */
  on: boolean
  /** There is enough Google traffic to say anything. */
  enough: boolean
  kcs: Xkc[]
  queries: SearchRow[]
  pages: SearchRow[]
  /** Clicks and impressions, a day each, oldest first. */
  days: SearchDay[]
  /** What Google showed and what was clicked over the window: the numbers the tiles say, for the table of sources to say again. */
  seen: number
  clicked: number
  /** The days Google's numbers are for, in words. */
  window: string
}

export interface SearchDay {
  date: string
  clicks: number
  impr: number
}

export interface Sale {
  kind: 'new' | 'upgrade' | 'renewal' | 'refund'
  label: string
  from: string
  country: string
  device: string
  when: string
  /** Net, in minor units (a refund is negative). */
  amt: number
}

export interface Sales {
  /** What the section can say: no payments connected, nothing to sell here, or the list. */
  state: 'connect' | 'none' | 'ok'
  sales: Sale[]
  /** Payments, paying customers and money paid back in the period (minor units). */
  orders: number
  customers: number
  refunds: number
  /** The countries visits that paid came from, biggest revenue first. */
  countries: { code: string; amt: number }[]
}

export interface Step {
  name: string
  v: number
  c: number
}

export interface Goal extends Stat {
  name: string
}

export interface Funnel {
  steps: Step[]
  /** The pages and goals the funnel counts, in order (the payment step left out): what saving it keeps. */
  spec: { kind: 'page' | 'goal'; value: string }[]

  /** Where people leave more than usual: the step's index (-1 for none), the share who go on, and the usual share. */
  leak: { at: number; r: number; ur: number }
  goals: Goal[]
  /** The period's words for the goals' usual ("vs usual Friday"). */
  vs: string
  /** The last step (paid) cannot be told until payments are connected. */
  ghost: boolean
  /** Goals are set up. */
  goalsOn: boolean
  /** Pages that can be added as a step or a goal, with how many people saw each. */
  pages: (Stat & { name: string })[]
}

export type Grade = 'good' | 'mid' | 'poor'

export interface SlowPage {
  name: string
  v: number
  val: string
  grade: Grade
}

/** One speed band of the cost card. rate: the share of its visits that did what counts; null when there are too few to say. lost: in minor units for sales, else in visits. */
export interface SlowCostRow {
  band: 'slow' | 'mid' | 'fast'
  visits: number
  rate: number | null
  lost: number
  /** The band's pages, for the filter a tap sets. */
  pages: string[]
}

/** What slow pages cost a month, against the fast pages. verdict few: nothing to compare yet, and nothing is claimed. */
export interface SlowCostModel {
  kind: 'money' | 'goals' | 'engaged'
  verdict: 'loss' | 'few'
  lost: number
  /** Most of the loss is on the pages slower than 4 s. */
  mostSlow: boolean
  rows: SlowCostRow[]
}

export interface Speed {
  /** Absent when nothing was measured, and where the site's server does not have it. */
  cost?: SlowCostModel | null
  kcs: Xkc[]
  pages: SlowPage[]
  /** Loading time by kind of device, once there are enough views on it. */
  devices: SlowPage[]
  /** The share of the period the site answered, as a card of its own. */
  uptime: Xkc | null
  /** Each time it did not. */
  down: Down[]
}

export interface Mention {
  title: string
  src: string
  /** Hacker News points and comments; null where the place does not count them. */
  pts: number | null
  cm: number | null
  when: string
}

/** The values a filter can take, as menus list them. */
export interface Option {
  val: string
  name: string
  short?: string
}

export type FilterDim = 'referrer' | 'page' | 'country' | 'device' | 'device_app'

export interface Connected {
  rev: boolean
  search: boolean
  goals: boolean
}

/** Tables that bring their own numbers: the cards the old Full page had, each opened by its section as it was. */
export type HostedTab = 'goals' | 'highlights' | 'overtime' | 'hours' | 'revmap' | 'earners' | 'sells' | 'people' | 'payments' | 'customers' | 'retention' | 'vsale' | 'toconvert' | 'flow' | 'ai' | 'answers'

/** The breakdowns only the deep report has: where people left, regions and cities, the parts of a campaign, language, browser version, screen width, page groups. */
type DeepTab = 'channel' | 'paths' | 'entries' | 'exits' | 'groups' | 'regions' | 'cities' | 'utmsource' | 'medium' | 'bversion' | 'screens' | 'languages' | 'timezones'

/** `changed` is only the key of the daily email's numbers (MailPreview): no address opens it. */
export type Tab = HostedTab | 'reading' | DeepTab | 'changed' | 'overview' | 'pages' | 'sources' | 'quality' | 'utm' | 'search' | 'countries' | 'devices' | 'browsers' | 'funnels' | 'sales' | 'speed' | 'mentions' | 'outbound' | 'networks'

/** The seven sections Explore lists. */
export type Section = 'overview' | 'pages' | 'sources' | 'audience' | 'goals' | 'health' | 'web'

/** Every section's answer for one site, period and set of filters. */
/** What the daily email reads: the overview's numbers, the report behind them, and what Google says of the same days (nothing where Search Console is off). */
export type Briefing = Overview & { report: import('../../lib/api').Report }

export interface Tabs {
  changed: Briefing
  overview: Overview & { report: import('../../lib/api').Report }
  pages: Table
  /** Pages' reading numbers: read with the pages table, shown on their own. */
  reading: Table
  sources: Table
  channel: Table
  quality: Quality
  utm: Table
  browsers: Table
  countries: Table
  devices: Table
  outbound: Table
  paths: Paths
  entries: Table
  exits: Table
  groups: Table
  regions: Table
  cities: Table
  utmsource: Table
  medium: Table
  bversion: Table
  screens: Table
  languages: Table
  timezones: Table
  networks: Networks
  search: Search
  funnels: Funnel
  sales: Sales
  speed: Speed
  mentions: Mention[]
  goals: null
  highlights: null
  overtime: null
  hours: null
  revmap: null
  earners: null
  sells: null
  people: null
  payments: null
  customers: null
  retention: null
  vsale: null
  toconvert: null
  flow: null
  ai: null
  answers: null
}

/** The tabs whose answer is one table of rows: the only ones the plain table view (views/Tables.tsx) can draw. */
export type TableTab = { [K in Tab]: Tabs[K] extends Table ? K : never }[Tab]

export interface SavedView {
  id?: string
  name: string
  filters: Filter[]
}

/** How visitors move through the site: the routes of their first three pages, with the numbers above them. */
export interface Paths {
  visits: number
  /** Visits that saw one page. */
  single: number
  /** Pages per visit, on average. */
  pages: number
  first: { path: string; visits: number } | null
  last: { path: string; visits: number } | null
  routes: PathRoute[]
  /** Whether the site has goals, so a route can say how many of its visits reached one. */
  goals: boolean
}

/** One route: its pages in order (fewer than three when the visit ended there), and its visits. */
export interface PathRoute {
  steps: string[]
  visits: number
  converted: number
}

/** One internet provider: its visitors, how many of them converted (0 to 1, null while too few to say) and how fast the pages loaded for them (ms, null when too little was measured). */
export interface NetworkRow {
  value: string
  name: string
  people: number
  rate: number | null
  lcp: number | null
}

/** What the conversion column counts: sales when payments are connected, else the signup goal, else visits that stayed. */
export type NetworkBasis = 'sales' | 'goal' | 'engaged'

export interface Networks {
  say: string
  basis: NetworkBasis
  goal: string | null
  rows: NetworkRow[]
}

export interface Quality {
  say: string
  /** The rate the rows are ranked and drawn by. */
  main: Main
  goal: string | null
  /** Payments are connected: the share who paid has a column. */
  paid: boolean
  rows: QualityRow[]
}
