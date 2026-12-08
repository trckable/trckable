// The calls only lazy screens make (sign-in aside: account, people, keys, sharing,
// privacy, payments, a site's settings and the full-mode reports): kept apart
// from lib/api.ts so the first load does not carry them. Same shapes, same error
// handling (api.ts's call).
import type { Feed } from '../v2/bell/feed'
import { lang } from '../i18n/lang'
import { act, call, raw, rangeQS } from './api'

/** The extra hostnames a site accepts, and the ones refused this week that it does not list. */
export interface AllowedDomains {
  allowed: string[]
  refused: { host: string; n: number }[]
  max: number
}

/** A site's domain, the earlier ones still accepted and the Search Console match; `preview` is a change asked about. */
export interface DomainState {
  domain: string
  former: { host: string; until: number; changed_at: number }[]
  search?: { property: string; matches: boolean }
  preview?: { domain: string; search?: { property: string; matches: boolean } }
  grace_days: number
}

// Lazy screens import everything API-shaped from here: the names of lib/api, and `more`.
/** One site's day for the team overview. A number the server does not have is absent: no usual before two weeks of history, no revenue without a payment today, no source without a visit. */
export interface TeamRow {
  id: string
  /** Visitors since the site's day began; the last of `series`. */
  today: number
  /** What the same stretch of the day brings on this weekday, the mean of the weeks before. */
  usual?: number
  /** Visitors per day for the last seven days, oldest first. */
  series: number[]
  online: number
  top_source?: string
  /** Today's net revenue, minor units. */
  revenue?: number
  currency: string
  exponent: number
  error?: string
}

/** One look at a homepage by the uptime probe: when, what answered and how fast, or why not. */
export interface ProbeLook {
  at: number
  status?: number
  ms?: number
  error?: string
  blocked?: boolean
}

/** What a site's people steer in the uptime check: a pause, and up to `max` more paths of the same domain. */
export interface Uptime {
  paused: boolean
  paths: string[]
  max: number
}

/** A funnel a site keeps by name: the steps, not the numbers. */
export interface SavedFunnel {
  id: string
  name: string
  steps: { kind: 'page' | 'goal'; value: string }[]
  created_at: number
  updated_at: number
}

/** One goal over a period as the server tells it: its count, a usual day, and whether it stands out (the server's one rule). */
export interface GoalRow {
  goal: string
  name: string
  /** Reached by seeing a page, not by an event the site sends. */
  page?: boolean
  count: number
  out: boolean
  why?: 'first' | 'times'
  factor?: number
  usual: number
  spark: number[]
}

export interface GoalList {
  goals: GoalRow[]
  reached: number
  out: number
  days: number
  /** The host or channel that sent most of the goals, and its share of them (0 to 1). */
  source: string
  source_share: number
}

/** One time a goal was reached. */
export interface GoalWho {
  at: number
  path?: string
  source?: string
  country?: string
  device?: string
  os?: string
}

export interface GoalPage {
  goal: GoalRow
  events: GoalWho[]
  sources: { source: string; count: number }[]
  /** The pages it was reached on, most first. */
  paths: { source: string; count: number }[]
  days: number
  /** This person hears of the goal in the bell only when it stands out. */
  quiet?: boolean
}

export * from './api'
export { siteState, type SiteState } from '../features/sitestatus/status'
import type { APIKey, Added, Alert, Annotation, Brand, Cohorts, CrawlerReport, FunnelResult, FunnelStep, Health, Heatmap, InstallCheck, JourneyResult, ModuleInfo, PaidStep, PayConnection, Person, PersonFound, PersonPayment, Profile, Provider, ReportQuery, ReportSchedule, ReportSchedules, ScriptInfo, ScrollReport, SearchConnection, SearchProperty, SearchReport, Segment, Share, ShareLook, Site, SiteAccessList, SiteConfig, SiteRow, SlowCostReport, TwoStep, Verified, WebVitals, Widget, WidgetLook } from './api'

/** A phone signed in to the account with its own token (never shown). */
export interface Device {
  id: string
  name: string
  platform: 'ios' | 'android' | 'other'
  created_at: number
  last_used_at: number
  current: boolean
}

/** One row that explains why more visitors leave after one page. */
export interface BounceCause {
  kind: 'page' | 'source_device' | 'speed'
  /** The page path, or "Search · Mobile". */
  label: string
  source?: string
  device?: string
  rate: number
  share_of_visits: number
  /** Its own rate over the usual weeks; null when it had too few visits then. */
  was: number | null
  /** speed: the page's 75th percentile LCP, ms. */
  lcp_ms?: number
}

/** One day's share of visits that left after one page, and how many visits it rests on. */
export interface BounceDay {
  day: string
  rate: number
  sessions: number
}

/** Whether visitors leave after one page more (or less) than usual, and what explains it. */
export interface BounceGuide {
  direction: 'high' | 'low' | 'normal' | 'few'
  rate: number
  /** The site's usual rate; null when the period or the usual weeks had too few visits. */
  usual: number | null
  /** How many weeks "usual" looks back, and the visits a period and those weeks each need. */
  weeks: number
  min_sessions: number
  sessions: number
  /** First day (site zone) the daily rate left the usual. */
  since?: string
  /** The daily rate over the usual weeks and the period, oldest first; empty when nothing is judged. */
  days: BounceDay[]
  causes: BounceCause[]
}

/** One route visitors took: its first pages in order (fewer than three when the visit ended there) and how many took it. */
export interface PathsRoute {
  steps: string[]
  visits: number
  converted: number
}

/** How visitors move through the site over a period. */
export interface PathsReport {
  visits: number
  single: number
  pages: number
  first?: { path: string; visits: number }
  last?: { path: string; visits: number }
  routes: PathsRoute[]
  goals: boolean
}

/** A robot on one errand, and how often it came. */
export interface AiBot {
  name: string
  /** answer, train or index. */
  kind: string
  hits: number
  /** Visits the site's server or CDN turned away (401, 403, 429). */
  blocked?: number
  /** Visits that hit broken pages (404, 5xx and the rest). */
  errors?: number
}

/** One page's two numbers: how often AI read it, and how many visitors AI sent to it. */
export interface AiPage {
  path: string
  read: number
  sent: number
  /** Who read it, most first. */
  bots?: AiBot[]
  /** AI robots' requests for it that hit a broken page. */
  errors?: number
  /** Google's clicks, when Search Console is connected. */
  clicks?: number
  /** uncredited: read, nobody sent. unread: Google ranks it, no AI robot read it. */
  flag?: 'uncredited' | 'unread'
}

/** One assistant: the people it sent, and what its company's robots read (absent without robot data, or for an assistant with no robot of its own). */
export interface AiAssistant {
  name: string
  visitors: number
  referrer?: string
  company?: string
  fetches?: number
}

/** The AI & Search tab, less Google's terms. */
export interface AiSearchReport {
  /** The assistants' visitors added up: the sum of `assistants`. */
  visitors: number
  /** Only assistants we know, busiest first; `referrer` is the host that sent most of them (none for an app that sends none). */
  assistants: AiAssistant[]
  referrers: { value: string; visitors: number }[]
  crawled: number
  /** Distinct visitors in the period, whoever sent them. */
  humans: number
  /** AI robot requests for each visitor; 0 when either side is empty. */
  per_visitor: number
  /** AI robots added up by company, busiest first. */
  companies: { name: string; hits: number }[]
  bots: AiBot[]
  pages: AiPage[]
  /** Search Console answered: pages carry its clicks. */
  google: boolean
}

/** One step of the setup ring's checklist (GET /sites/{id}/setup). */
export interface SetupItem {
  id: string
  /** core always counts, optional counts until skipped, more never counts (a skipped step waits there). */
  group: 'core' | 'optional' | 'more'
  done: boolean
  counted: boolean
  skipped: boolean
  skippable: boolean
  detail?: Record<string, unknown>
}

export type SiteKind = 'shop' | 'saas' | 'content' | 'other'

export interface SetupState {
  kind: { value: SiteKind | ''; chosen: boolean; provider?: string }
  goal_suggestion: string
  done: number
  counted: number
  all_set: boolean
  items: SetupItem[]
}

// What the account has read: the ids marked one by one, and the time (unix seconds) up to which it marked everything read.
export interface BellReadState {
  read: string[]
  /** Absent from a server that predates it. */
  upto?: number
}

// The bell and the setup ring both ask at the first load: one read answers both, for a short while after it. A mark ends the
// sharing at once and again when it is done, so a read that starts after a mark never gets a list from before it, and one that
// was on its way when the mark began is not handed to anyone who asks later.
let heldBell: Promise<BellReadState> | null = null
function sharedBellRead(): Promise<BellReadState> {
  if (!heldBell) {
    const p = call<BellReadState>('GET', '/me/bell-read')
    heldBell = p
    const drop = () => heldBell === p && (heldBell = null)
    p.catch(drop)
    setTimeout(drop, 30_000)
  }
  return heldBell
}

/** How many ids the server takes in one request. */
const IDS_PER_POST = 100

// A mark in flight is not shared: the next read asks again.
const marking = <T>(p: Promise<T>): Promise<T> => {
  heldBell = null
  return p.finally(() => {
    heldBell = null
  })
}

export const more = {
  me: () => call<{ kind: string; email?: string; account?: string; ip?: string; role?: string; version?: string; keys?: Record<string, string>; update_check?: boolean; must_change?: boolean; mentions?: boolean }>('GET', '/me'),
  setKeys: (keys: Record<string, string>) => call<{ keys: Record<string, string> }>('PUT', '/me/keys', { keys }),
  notifications: () => call<Feed>('GET', '/me/notifications'),
  bellRead: sharedBellRead,
  markBellRead: (read: string[]) => {
    const parts: string[][] = []
    for (let i = 0; i < read.length; i += IDS_PER_POST) parts.push(read.slice(i, i + IDS_PER_POST))
    return marking(Promise.all(parts.map((ids) => call<{ read: string[] }>('POST', '/me/bell-read', { read: ids })))).then(() => ({ read }))
  },
  /** Everything the bell has until now, however many rows: the server keeps the time, and answers it. */
  markAllBellRead: () => marking(call<{ upto: number }>('POST', '/me/bell-read', { all: true })),
  setup: (site: string) => call<SetupState>('GET', `/sites/${site}/setup`, undefined, undefined, true),
  setupSkip: (site: string, item: string, skipped: boolean) => call<SetupState>(skipped ? 'PUT' : 'DELETE', `/sites/${site}/setup/skip/${item}`),
  setupLocale: (site: string) => call<SetupState>('PUT', `/sites/${site}/setup/locale`),
  setupKind: (site: string, kind: SiteKind) => call<SetupState>('PUT', `/sites/${site}/setup/kind`, { kind }),
  setupFunnel: (site: string) => call<SetupState>('POST', `/sites/${site}/setup/funnel`, undefined, undefined, true),
  createSite: (domain: string) => call<Site>('POST', '/sites', { domain }),
  updateSite: (id: string, patch: { name?: string; timezone?: string; currency?: string }) => call<Site>('PATCH', `/sites/${id}`, patch),
  siteDomain: (id: string, to?: string) => call<DomainState>('GET', `/sites/${id}/domain${to ? `?to=${encodeURIComponent(to)}` : ''}`),
  allowedDomains: (id: string) => call<AllowedDomains>('GET', `/sites/${id}/allowed-domains`),
  setAllowedDomains: (id: string, allowed: string[]) => call<AllowedDomains>('PUT', `/sites/${id}/allowed-domains`, { allowed }),
  changeDomain: (id: string, domain: string) => call<DomainState>('PUT', `/sites/${id}/domain`, { domain }),
  endFormerDomain: (id: string, host: string) => call<DomainState>('DELETE', `/sites/${id}/domain/former/${encodeURIComponent(host)}`),
  deleteSite: (id: string, domain: string) => call<{ events: number; sessions: number; payments: number; connections: number }>('DELETE', `/sites/${id}`, { domain }),
  findPerson: (site: string, by: 'visitor' | 'email', value: string) =>
    call<{ found: PersonFound; payments: PersonPayment[] }>('GET', `/sites/${site}/privacy/person?${by}=${encodeURIComponent(value)}`),
  exportPersonURL: (site: string, by: 'visitor' | 'email', value: string) => `/api/v1/sites/${site}/privacy/export?${by}=${encodeURIComponent(value)}`,
  erasePerson: (site: string, by: 'visitor' | 'email', value: string) =>
    call<{ visitor: string; events: number; sessions: number; payments: number; kept?: string }>(
      'DELETE',
      `/sites/${site}/privacy/person?${by}=${encodeURIComponent(value)}`,
    ),
  turnOffTwoStepFor: (id: string, password: string, code?: string) => act('POST', `/people/${id}/two-step/off`, { password, code }),
  startOverKeys: (password: string) => call<{ connections: number }>('POST', '/payments/start-over', { password }),
  deletePreview: (site: string) => call<Record<string, number>>('GET', `/sites/${encodeURIComponent(site)}/delete-preview`),
  widgets: (site: string) => call<{ widgets: Widget[]; base: string }>('GET', `/sites/${site}/widgets`),
  createWidget: (site: string, w: WidgetLook) => call<Widget>('POST', `/sites/${site}/widgets`, w),
  updateWidget: (site: string, id: string, w: WidgetLook & { on: boolean }) => call<Widget>('PUT', `/sites/${site}/widgets/${id}`, w),
  deleteWidget: (site: string, id: string) => act('DELETE', `/sites/${site}/widgets/${id}`),
  shares: (site: string) => call<{ shares: Share[]; base: string }>('GET', `/sites/${site}/shares?lang=${lang}`),
  /** Changes only what is in the body: the name, the notes, the days to the end (0: none), the password ("" removes it) and the embed sites. */
  updateShare: (site: string, id: string, body: { name?: string; notes?: boolean; live?: boolean; days?: number; password?: string; embed_origins?: string[]; sections?: string[]; period?: string }) => call<{ share: Share; notes: boolean; live: boolean }>('PATCH', `/sites/${site}/shares/${id}`, body),
  /** Opens the page a link with these options would, as a link of its own for an hour: the address (a path of this server) to draw. */
  previewShare: (site: string, body: { name: string; revenue: boolean; notes: boolean; live: boolean; sections: string[]; period: string; lock: boolean }) => call<{ path: string }>('PUT', `/sites/${site}/shares/preview`, body),
  createShare: (site: string, body: { name: string; password?: string; revenue: boolean; notes?: boolean; live?: boolean; days: number; embed_origins?: string[]; sections?: string[]; period?: string }) =>
    call<{ share: Share; url: string }>('POST', `/sites/${site}/shares`, body),
  deleteShare: (site: string, id: string) => act('DELETE', `/sites/${site}/shares/${id}`),
  /** A new address for a link; the old one stops working. */
  newShareAddress: (site: string, id: string) => call<{ url: string }>('POST', `/sites/${site}/shares/${id}/address`, {}),
  shareLook: (site: string) => call<ShareLook>('GET', `/sites/${site}/share-look`),
  setShareLook: (site: string, look: Pick<ShareLook, 'color' | 'hide_brand' | 'domain'>) => call<ShareLook>('PUT', `/sites/${site}/share-look`, look),
  verifyShareDomain: (site: string) => call<ShareLook>('POST', `/sites/${site}/share-look/verify`, {}),
  setShareLogo: (site: string, logo: Blob) => raw('PUT', `/sites/${site}/share-logo`, logo),
  clearShareLogo: (site: string) => call<ShareLook>('DELETE', `/sites/${site}/share-logo`),
  reportSchedules: (site: string) => call<ReportSchedules>('GET', `/sites/${site}/report-schedules`),
  saveReportSchedule: (site: string, s: Omit<ReportSchedule, 'id' | 'site_id' | 'last_sent'> & { id?: string }) =>
    call<ReportSchedule>(s.id ? 'PUT' : 'POST', `/sites/${site}/report-schedules${s.id ? '/' + s.id : ''}`, s),
  deleteReportSchedule: (site: string, id: string) => act('DELETE', `/sites/${site}/report-schedules/${id}`),
  testReportSchedule: (site: string, id: string) => call<{ sent_to: string }>('POST', `/sites/${site}/report-schedules/${id}/test`, {}),
  people: () => call<{ people: Person[] }>('GET', '/people'),
  addPerson: (email: string, role: string) => call<Added>('POST', '/people', { email, role }),
  setPersonRole: (id: string, role: string) => call<{ people: Person[] }>('PATCH', `/people/${id}`, { role }),
  removePerson: (id: string) => act('DELETE', `/people/${id}`),
  siteAccess: () => call<SiteAccessList>('GET', '/site-access'),
  setSiteAccess: (id: string, sites: string[] | null) => call<SiteAccessList>('PUT', `/site-access/${id}`, { sites }),
  setSiteIcon: (site: string, picture: Blob) => raw('PUT', `/sites/${site}/icon`, picture),
  clearSiteIcon: (site: string) => call<Brand>('DELETE', `/sites/${site}/icon`),
  fetchSiteFavicon: (site: string) => call<Brand>('POST', `/sites/${site}/icon/favicon`),
  setSiteColor: (site: string, color: string) => call<Brand>('PUT', `/sites/${site}/color`, { color }),
  resetPersonPassword: (id: string, password: string, code?: string) => call<{ email: string; password: string }>('POST', `/people/${id}/password`, { password, code }),
  changePassword: (current: string, password: string) => act('POST', '/account/password', { current, password }),
  twoStep: () => call<TwoStep>('GET', '/account/2fa'),
  startTwoStep: (password: string, code?: string) => call<{ secret: string; uri: string }>('POST', '/account/2fa/start', { password, code }),
  enableTwoStep: (password: string, code: string) => call<{ recovery: string[] }>('POST', '/account/2fa/enable', { password, code }),
  // While two-step is on, changing it needs a code from the app (or a recovery code) as well.
  disableTwoStep: (password: string, code: string) => act('POST', '/account/2fa/disable', { password, code }),
  health: () => call<Health>('GET', '/health'),
  /** A note for this instance's owners, with where in the dashboard it was written. */
  sendFeedback: (message: string, site: string | undefined, path: string) => act('POST', '/feedback', { message, site, path }),
  setName: (name: string) => call<Profile>('PATCH', '/account', { name }),
  setAvatar: (file: Blob) => raw('PUT', '/account/avatar', file),
  clearAvatar: () => act('DELETE', '/account/avatar'),
  /** This server reads the site's homepage and looks for the snippet. */
  checkInstall: (site: string) => call<InstallCheck>('POST', `/sites/${encodeURIComponent(site)}/install/check`),
  /** What the site is built with, read from its homepage: an install method's id, or empty when it is not clear. */
  installStack: (site: string) => call<{ stack: string }>('POST', `/sites/${encodeURIComponent(site)}/install/stack`),
  /** What stands behind the site's numbers, read now. */
  verified: (site: string) => call<Verified>('GET', `/sites/${encodeURIComponent(site)}/verified`),
  /** The uptime probe's last few looks at the site's homepage, newest first. */
  probes: (site: string) => call<{ probes: ProbeLook[] }>('GET', `/sites/${encodeURIComponent(site)}/probes`),
  uptime: (site: string) => call<Uptime>('GET', `/sites/${encodeURIComponent(site)}/uptime`),
  setUptimePaused: (site: string, paused: boolean) => call<Uptime>('PUT', `/sites/${encodeURIComponent(site)}/uptime`, { paused }),
  addUptimePath: (site: string, path: string) => call<Uptime>('POST', `/sites/${encodeURIComponent(site)}/uptime/paths`, { path }),
  removeUptimePath: (site: string, path: string) => call<Uptime>('DELETE', `/sites/${encodeURIComponent(site)}/uptime/paths?path=${encodeURIComponent(path)}`),
  funnels: (site: string) => call<{ funnels: SavedFunnel[]; max: number }>('GET', `/sites/${encodeURIComponent(site)}/funnels`),
  saveFunnel: (site: string, name: string, steps: SavedFunnel['steps']) => call<SavedFunnel>('POST', `/sites/${encodeURIComponent(site)}/funnels`, { name, steps }),
  updateFunnel: (site: string, id: string, change: { name?: string; steps?: SavedFunnel['steps'] }) => call<SavedFunnel>('PATCH', `/sites/${encodeURIComponent(site)}/funnels/${encodeURIComponent(id)}`, change),
  deleteFunnel: (site: string, id: string) => act('DELETE', `/sites/${encodeURIComponent(site)}/funnels/${encodeURIComponent(id)}`),
  keys: () => call<{ keys: APIKey[] }>('GET', '/keys'),
  heatmap: (site: string, q: ReportQuery) => call<Heatmap>('GET', `/sites/${site}/report/heatmap` + rangeQS(q)),
  funnel: (site: string, q: ReportQuery, steps: (FunnelStep | PaidStep)[]) => call<{ steps: FunnelResult[] }>('GET', `/sites/${site}/report/funnel` + rangeQS(q) + '&steps=' + encodeURIComponent(JSON.stringify(steps))),
  journey: (site: string, visitor: string, q: ReportQuery) => call<JourneyResult>('GET', `/sites/${site}/journey/${visitor}` + rangeQS(q)),
  siteConfig: (site: string) => call<SiteConfig>('GET', `/sites/${site}/config`),
  setSiteConfig: (site: string, c: SiteConfig) => call<SiteConfig>('PUT', `/sites/${site}/config`, c),
  alerts: (site: string) => call<{ alerts: Alert[]; kinds: string[]; mail?: boolean }>('GET', `/sites/${site}/alerts`),
  saveAlert: (site: string, a: Partial<Alert>) => call<Alert>('PUT', `/sites/${site}/alerts`, a),
  muteAlerts: (site: string, hours?: number) => call<{ alerts_muted_until: number }>('POST', `/sites/${site}/alerts/mute`, hours === undefined ? undefined : { hours }),
  unmuteAlerts: (site: string) => act('DELETE', `/sites/${site}/alerts/mute`),
  testAlert: (site: string, target: string) => act('POST', `/sites/${site}/alerts/test`, { target }),
  saveSegment: (site: string, name: string, query: string) => call<Segment>('POST', `/sites/${site}/segments`, { name, query }),
  addAnnotation: (site: string, day: string, text: string) => call<Annotation>('POST', `/sites/${site}/annotations`, { day, text }),
  addPlan: (site: string, day: string, text: string) => call<Annotation>('POST', `/sites/${site}/annotations`, { day, text, planned: true }),
  updateAnnotation: (site: string, id: string, day: string, text: string) => call<Annotation>('PATCH', `/sites/${site}/annotations/${id}`, { day, text }),
  deleteAnnotation: (site: string, id: string) => act('DELETE', `/sites/${site}/annotations/${id}`),
  searchConsole: (site: string) => call<{ connected: boolean; connection?: SearchConnection }>('GET', `/sites/${site}/search-console`),
  setSearchConsole: (site: string, body: { key?: string; property?: string; brand?: string }) =>
    call<{ connected: boolean; connection: SearchConnection; properties?: SearchProperty[] }>('PUT', `/sites/${site}/search-console`, body),
  deleteSearchConsole: (site: string) => act('DELETE', `/sites/${site}/search-console`),
  searchProperties: (site: string) => call<{ properties: SearchProperty[] }>('GET', `/sites/${site}/search-console/properties`),
  searchReport: (site: string, q: ReportQuery, dim: 'query' | 'page' | 'date', signal?: AbortSignal) =>
    call<SearchReport>('GET', `/sites/${site}/report/search` + rangeQS(q) + '&dim=' + dim, undefined, signal),
  team: (signal?: AbortSignal) => call<{ sites: TeamRow[] }>('GET', '/team', undefined, signal),
  overview: (days: number, signal?: AbortSignal) => call<{ days: number; sites: SiteRow[] }>('GET', `/overview?days=${days}`, undefined, signal),
  scroll: (site: string, q: ReportQuery, signal?: AbortSignal) => call<ScrollReport>('GET', `/sites/${site}/report/scroll` + rangeQS(q) + '&limit=10', undefined, signal),
  paths: (site: string, q: ReportQuery, signal?: AbortSignal) => call<PathsReport>('GET', `/sites/${site}/report/paths` + rangeQS(q), undefined, signal),
  aiSearch: (site: string, q: ReportQuery, limit: number, signal?: AbortSignal) =>
    call<AiSearchReport>('GET', `/sites/${site}/report/ai-search` + rangeQS(q) + `&limit=${limit}`, undefined, signal),
  aiSeen: (site: string) => call<{ visitor: boolean; crawler: boolean }>('GET', `/sites/${site}/report/ai-seen`),
  crawlers: (site: string, q: ReportQuery) => call<CrawlerReport>('GET', `/sites/${site}/report/crawlers` + rangeQS(q)),
  vitals: (site: string, q: ReportQuery) => call<WebVitals>('GET', `/sites/${site}/report/vitals` + rangeQS(q)),
  slowCost: (site: string, q: ReportQuery) => call<SlowCostReport>('GET', `/sites/${site}/report/slow-cost` + rangeQS(q)),
  goalList: (site: string, q: { from: string; to: string }, signal?: AbortSignal) => call<GoalList>('GET', `/sites/${site}/report/goals` + rangeQS(q), undefined, signal),
  goalPage: (site: string, goal: string, q: { from: string; to: string }, signal?: AbortSignal) => call<GoalPage>('GET', `/sites/${site}/report/goal` + rangeQS(q) + `&goal=${encodeURIComponent(goal)}`, undefined, signal),
  setGoalQuiet: (site: string, goal: string, quiet: boolean) => act('PUT', '/me/goal-quiet', { site, goal, quiet }),
  retention: (site: string, q: ReportQuery) => call<Cohorts>('GET', `/sites/${site}/report/retention` + rangeQS(q)),
  setModule: (site: string, id: string, enabled: boolean) =>
    call<{ modules: ModuleInfo[]; script: ScriptInfo }>('PUT', `/sites/${site}/modules/${id}`, { enabled }),
  payments: (site: string) =>
    call<{ connections: PayConnection[]; providers: Provider[]; webhook_base: string; key_error?: string }>('GET', `/sites/${site}/payments`),
  connectPayments: (site: string, body: { provider: string; mode?: string; api_key?: string; secret?: string }) =>
    call<PayConnection>('POST', `/sites/${site}/payments`, body),
  disconnectPayments: (site: string, id: string) => act('DELETE', `/sites/${site}/payments/${id}`),
  syncPayments: (site: string, id: string) => call<{ added: number }>('POST', `/sites/${site}/payments/${id}/sync`),
  reprocessPayments: (site: string) => call<{ events: number }>('POST', `/sites/${site}/payments/reprocess`),
  setPaymentSecret: (site: string, id: string, secret: string) => act('PATCH', `/sites/${site}/payments/${id}`, { secret }),
  paymentSecret: (site: string, id: string) => call<{ secret: string }>('GET', `/sites/${site}/payments/${id}/secret`),
  createKey: (name: string) => call<{ key: APIKey; secret: string }>('POST', '/keys', { name }),
  revokeKey: (id: string) => act('DELETE', `/keys/${id}`),
  devices: () => call<{ devices: Device[] }>('GET', '/me/devices'),
  removeDevice: (id: string) => act('DELETE', `/me/devices/${id}`),
}
