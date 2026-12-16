// Package api is trckable's HTTP API (/api/v1): setup, login, sites, API
// keys, reports, recent events and the live stream. It is the single contract
// shared by the dashboard, the MCP server and anyone automating trckable.
//
// Auth: a session cookie (dashboard) or "Authorization: Bearer <key>" (API
// keys, TRCKABLE_API_TOKEN). Cookie-authenticated requests that change state
// must send "X-Trckable-Request: 1": browsers cannot add custom headers to
// cross-site requests, so this blocks CSRF (together with SameSite=Lax).
package api

import (
	"context"
	"encoding/json"
	"errors"
	"github.com/trckable/trckable/server/internal/permissions"
	"io"
	"log/slog"
	"net"
	"net/http"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"golang.org/x/sync/singleflight"

	"github.com/trckable/trckable/server/internal/alerts"
	"github.com/trckable/trckable/server/internal/auth"
	"github.com/trckable/trckable/server/internal/channels"
	"github.com/trckable/trckable/server/internal/ga"
	"github.com/trckable/trckable/server/internal/mentions"
	"github.com/trckable/trckable/server/internal/notice"
	"github.com/trckable/trckable/server/internal/query"
	"github.com/trckable/trckable/server/internal/realtime"
	"github.com/trckable/trckable/server/internal/revenue"
	"github.com/trckable/trckable/server/internal/secrets"
	"github.com/trckable/trckable/server/internal/sso"
	"github.com/trckable/trckable/server/internal/store/sqlite"
	"github.com/trckable/trckable/server/internal/surge"
)

const sessionCookie = "trckable_session"

// API serves /api/v1.
type API struct {
	widgetCache widgetCache        // each site's widget numbers, for a minute
	flights     singleflight.Group // reads in progress, so identical requests share one
	Ctl         *sqlite.Store
	Query       func() *query.Q // nil while the analytics store warms up
	Hub         *realtime.Hub
	Token       string // TRCKABLE_API_TOKEN (automation, optional)
	SetupEnv    string // TRCKABLE_SETUP_TOKEN (optional; otherwise generated)
	ClientIP    func(*http.Request) string
	Now         func() time.Time
	Revenue     *revenue.Service // nil = payments disabled
	// UpdateCheck lets owners' dashboards look for a newer release. Off with
	// TRCKABLE_UPDATE_CHECK=off.
	UpdateCheck bool
	// HealthOf answers "is this thing still fine?" for Settings → Health.
	HealthOf HealthSource
	// MentionSources are the places mentions are searched (hn, news, and ph
	// with a Product Hunt token), so the dashboard shows only those.
	MentionSources []string
	// MentionsOn says Mentions is switched on; off, its routes answer 404 and
	// no other answer carries a mention.
	MentionsOn bool
	// MentionGet fetches the news for the look-alike check on a name word; nil
	// leaves that check off (it then says it checked nothing).
	MentionGet mentions.Doer
	// IconGet fetches a site's own icon; nil uses the guarded client that
	// reaches public hosts only. Tests set a fake so none touches the network.
	IconGet *http.Client
	// AnswerEngines are the engines Answers has a key for (openai, perplexity,
	// anthropic); none, or AnswersEvery 0, and Answers does not exist: its
	// routes answer an empty set-up and nothing is asked. AnswersWake asks the
	// scheduler to look now. AnswerBudget is the monthly cap in USD (0 = none),
	// AnswerMax the questions a site may keep.
	AnswerEngines []string
	AnswersWake   func(site string)
	// ProbeNow looks at a site's homepage now, off the schedule; force skips
	// the least time between two such looks. Set by the server, which owns
	// the prober; nil does nothing (tests).
	ProbeNow func(site string, force bool)
	// Resolve says whether a name exists in DNS; nil leaves a new domain
	// unchecked (tests, offline).
	Resolve      func(ctx context.Context, host string) bool
	AnswerBudget int
	AnswerMax    int
	AnswerRuns   int // asks per question and engine in a round, to show progress
	lookAlike    lookAlikeGate
	// PurgeAnalytics removes a site's rows from the analytics store. It runs on
	// the writer's connection (the only one allowed to write DuckDB); nil while
	// the store is still warming up, and deleting a site then is refused.
	PurgeAnalytics func(ctx context.Context, site string) (events, sessions int64, err error)
	// ErasePerson removes one visitor's rows, for a data request. Same writer,
	// same reason; nil until the store is ready, and an erasure then is
	// refused rather than half-done.
	ErasePerson func(ctx context.Context, site string, visitor uint64) (events, sessions int64, err error)
	// SendWeekly sends a site's last weekly report to one address now (Settings →
	// Alerts). Set by the server, which owns the report's words.
	SendWeekly func(ctx context.Context, site, email string) error
	// SendReport sends a report schedule's last period to one address now;
	// ReportsReady says the server can send reports at all (a mail server and a
	// public address). Both are set by the server, which owns the report.
	// OnSurge is told once when a site's surge begins, to send the alerts. Set
	// by the server, which owns the words.
	OnSurge      func(s surge.Surge)
	SendReport   func(ctx context.Context, sc sqlite.ReportSchedule, email string) error
	ReportsReady func() bool
	BaseURL      string // public https address (TRCKABLE_BASE_URL), for webhook URLs
	Version      string // this build's version, shown in the dashboard's footer
	// Box seals the keys trckable stores for other services (Search Console).
	Box *secrets.Box
	// Notices tells people what happened (internal/notice); nil in a test that does not care.
	Notices *notice.Hub
	// SSO: the identity providers people may sign in with (sso.go); nil, none.
	// It works only with BaseURL (the address the provider sends people back
	// to) and Box (which seals the flow's cookie).
	SSO *sso.Registry
	// SSORequireTOTP asks for the authenticator code after the provider, for
	// accounts that have two-step. SSOSignup lets someone from a provider's
	// allowed domain create their own account (a viewer).
	SSORequireTOTP, SSOSignup bool
	// GA imports a site's history from Google Analytics (ga.go); nil, or
	// without an OAuth client, it is off.
	GA *ga.Manager
	// Channels reads the team's own YouTube, Instagram and Threads views
	// (channels.go); a platform without app keys shows a disabled Connect.
	Channels *channels.Manager
	// Managed is set by a build that runs the instance for its customers: there the
	// person using it cannot set app keys, so Channels offers nothing without them
	// instead of pointing at self-host setup docs.
	Managed bool
	// GSCHTTP replaces the HTTP client used to reach Google; tests only.
	GSCHTTP    *http.Client
	cache      *reportCache
	nowCache   nowCache     // Live mode's answers, two seconds each
	suggested  suggestCache // Answers' suggested questions, ten minutes each
	surges     surge.Book   // each site's busy spell, if it has one
	looks      surgeLooks   // what the last look at each site's surge found
	busier     busierCache  // each site's "busier than usual" answer, kept half a minute
	bell       bellCache    // each person's bell list, kept half a minute
	refIcons   *refIcons    // the icons of referring sites, fetched and kept here
	search     *searchState
	searchOnce sync.Once
	loginRate  *attempts
	favicons   faviconCache
	once       sync.Once
	stopping   chan struct{} // closed by Stop: live streams end so a restart need not wait for them
	patterns   []string      // every route Routes registered
	factsMu    sync.Mutex
	facts      map[string]factsEntry // the setup checklist's analytics counts, kept a minute
	stopOnce   sync.Once
	shareHosts atomic.Pointer[map[string]string] // verified share domain -> site, kept in memory
	shareTried atomic.Int64                      // when the list was last tried and failed (unix nanoseconds)
	// SiteChanged is told whenever a site's settings or modules change (empty:
	// all of them), so what is built from them can be rebuilt.
	SiteChanged func(site string)

	// surgeCompute replaces the look at a site's surge; tests only.
	surgeCompute func(ctx context.Context, site string) (*surge.Surge, *surge.Story, bool)

	// ReservedHosts are names that can never be a share domain, besides the
	// dashboard's own address (TRCKABLE_RESERVED_HOSTS).
	ReservedHosts []string
	// ShareDomainSkipVerify serves a share domain as soon as it is set, for an
	// instance whose one owner controls every name (TRCKABLE_SHARE_DOMAIN_SKIP_VERIFY).
	ShareDomainSkipVerify bool
	// ShareDomainAskOpen lets any caller, not only a proxy on this machine,
	// ask which domains are served (TRCKABLE_SHARE_DOMAIN_ASK_OPEN).
	ShareDomainAskOpen bool
	// PoweredBy says whether a site's shared pages carry the small "Powered by
	// trckable" link. Nil means never.
	PoweredBy func(ctx context.Context, site string) bool
	// LookupTXT reads a name's TXT records: the system's resolver, except in tests.
	LookupTXT func(ctx context.Context, name string) ([]string, error)

	// SendLoginMail sends the email with a sign-in code; nil sends it through
	// the instance's mail server (alerts.Mail). Tests replace it.
	// Locate names the approximate place of an address ("Berlin, Germany"); nil or
	// empty says nothing. It rides in the sign-in code email.
	Locate func(ip string) string

	SendLoginMail func(ctx context.Context, to string, r alerts.Report) error
}

// Stop ends every live stream. The server calls it when it starts shutting
// down; browsers reconnect to the next process on their own.
func (a *API) Stop() {
	a.init()
	a.stopOnce.Do(func() {
		close(a.stopping)
		if a.GA != nil {
			a.GA.Stop() // imports end and their tokens are forgotten
		}
	})
}

func (a *API) init() {
	a.once.Do(func() {
		a.cache = newReportCache(256)
		a.cache.onPurge = a.SiteChanged
		a.refIcons = newRefIcons()
		a.loginRate = &attempts{m: map[string][]time.Time{}}
		a.stopping = make(chan struct{})
		if a.Now == nil {
			a.Now = time.Now
		}
	})
}

// Routes registers every endpoint on mux.
func (a *API) Routes(mux *http.ServeMux) {
	a.init()
	// Every route is recorded, so the isolation test can try each one from
	// another account: a route added later is tested without being listed.
	handle := func(pattern string, h http.Handler) {
		a.patterns = append(a.patterns, pattern)
		if plainAnswers[pattern] { // what the list names carries secrets next to free text: not compressed
			mux.Handle(pattern, withTiming(h))
			return
		}
		mux.Handle(pattern, withGzip(withTiming(h)))
	}
	handleFunc := func(pattern string, f http.HandlerFunc) { handle(pattern, f) }
	handleFunc("GET /api/v1/setup", a.setupStatus)
	handleFunc("POST /api/v1/setup", a.setup)
	handle("POST /api/v1/payments/start-over", a.authed(a.startOverKeys))
	handleFunc("POST /api/v1/login", a.login)
	handleFunc("POST /api/v1/login/code", a.loginCode)
	handleFunc("POST /api/v1/login/code/verify", a.loginCodeVerify)
	handleFunc("GET /api/v1/oidc/{provider}/start", a.ssoStart)
	handleFunc("GET /api/v1/oidc/{provider}/callback", a.ssoCallback)
	handleFunc("POST /api/v1/oidc/code", a.ssoCode)
	handle("GET /api/v1/sites/{site}/ga", a.authed(a.gaStatus))
	handle("GET /api/v1/channels", a.authed(a.channelsList))
	handle("GET /api/v1/channels/{platform}/start", a.authed(a.channelsStart))
	handle("GET /api/v1/channels/{platform}/callback", a.authed(a.channelsCallback))
	handle("DELETE /api/v1/channels/accounts/{id}", a.authed(a.channelsDisconnect))
	handleFunc("POST /api/v1/channels/{platform}/deauth", a.channelsDeauth)
	handle("GET /api/v1/sites/{site}/ga/start", a.authed(a.gaStart))
	handle("GET /api/v1/ga/callback", a.authed(a.gaCallback))
	handle("GET /api/v1/sites/{site}/ga/properties", a.authed(a.gaProperties))
	handle("POST /api/v1/sites/{site}/ga/import", a.authed(a.gaImport))
	handle("DELETE /api/v1/sites/{site}/ga", a.authed(a.gaDisconnect))
	handleFunc("POST /api/v1/logout", a.logout)
	handle("GET /api/v1/me", a.authed(a.me))
	handle("PUT /api/v1/me/keys", a.authed(a.setKeys))
	handle("GET /api/v1/me/notifications", a.authed(a.bellFeed))
	handle("PUT /api/v1/me/goal-quiet", a.authed(a.setGoalQuiet))
	handle("GET /api/v1/me/bell-read", a.authed(a.bellRead))
	handle("POST /api/v1/me/bell-read", a.authed(a.markBellRead))
	handle("GET /api/v1/me/devices", a.authed(a.devices))
	handle("DELETE /api/v1/me/devices/{id}", a.authed(a.removeDevice))
	handle("GET /api/v1/sites", a.authed(a.sites))
	handle("GET /api/v1/sites/{site}/verified", a.authed(a.verified))
	handle("GET /api/v1/site-layout", a.authed(a.siteLayout))
	handle("PUT /api/v1/site-layout", a.authed(a.setSiteLayout))
	handle("GET /api/v1/overview", a.authed(a.overview))
	handle("GET /api/v1/team", a.authed(a.team))
	handle("POST /api/v1/sites", a.authed(a.createSite))
	handle("GET /api/v1/favicon", a.authed(a.previewFavicon))
	handle("GET /api/v1/sites/{site}", a.authed(a.site))
	handle("PATCH /api/v1/sites/{site}", a.authed(a.updateSite))
	handle("GET /api/v1/sites/{site}/icon", a.authed(a.siteIcon))
	handle("GET /api/v1/sites/{site}/domain", a.authed(a.siteDomain))
	handle("PUT /api/v1/sites/{site}/domain", a.authed(a.changeDomain))
	handle("DELETE /api/v1/sites/{site}/domain/former/{host}", a.authed(a.endFormerDomain))
	handle("GET /api/v1/sites/{site}/allowed-domains", a.authed(a.siteAllowed))
	handle("PUT /api/v1/sites/{site}/allowed-domains", a.authed(a.setAllowed))
	handle("PUT /api/v1/sites/{site}/icon", a.authed(a.setSiteIcon))
	handle("DELETE /api/v1/sites/{site}/icon", a.authed(a.clearSiteIcon))
	handle("POST /api/v1/sites/{site}/icon/favicon", a.authed(a.fetchFavicon))
	handle("PUT /api/v1/sites/{site}/color", a.authed(a.setSiteColor))
	handle("GET /api/v1/sites/{site}/widgets", a.authed(a.widgetsList))
	handle("POST /api/v1/sites/{site}/widgets", a.authed(a.createWidget))
	handle("GET /api/v1/sites/{site}/widgets/preview", a.authed(a.widgetPreview))
	handle("PUT /api/v1/sites/{site}/widgets/{id}", a.authed(a.updateWidget))
	handle("DELETE /api/v1/sites/{site}/widgets/{id}", a.authed(a.deleteWidget))
	handleFunc("GET /w/{id}", a.widgetPage)
	handle("POST /api/v1/sites/{site}/install/check", a.authed(a.checkInstall))
	handle("POST /api/v1/sites/{site}/install/stack", a.authed(a.installStack))
	handle("GET /api/v1/sites/{site}/setup", a.authed(a.checklist))
	handle("PUT /api/v1/sites/{site}/setup/skip/{item}", a.authed(a.setupSkip(true)))
	handle("DELETE /api/v1/sites/{site}/setup/skip/{item}", a.authed(a.setupSkip(false)))
	handle("PUT /api/v1/sites/{site}/setup/locale", a.authed(a.setupLocale))
	handle("PUT /api/v1/sites/{site}/setup/kind", a.authed(a.setupKind))
	handle("POST /api/v1/sites/{site}/setup/funnel", a.authed(a.setupFunnel))
	handle("DELETE /api/v1/sites/{site}", a.authed(a.deleteSite))
	handle("GET /api/v1/sites/{site}/delete-preview", a.authed(a.deletePreview))
	handle("GET /api/v1/sites/{site}/milestones", a.authed(a.milestones))
	handle("PUT /api/v1/sites/{site}/milestones", a.authed(a.setMilestonesOn))
	handle("POST /api/v1/sites/{site}/milestones/seen", a.authed(a.closeMilestones))
	handle("GET /api/v1/sites/{site}/milestones/{kind}/{step}/card", a.authed(a.milestoneCard))
	handle("POST /api/v1/sites/{site}/milestones/{kind}/{step}/share", a.authed(a.shareMilestone))
	handle("DELETE /api/v1/sites/{site}/milestones/{kind}/{step}/share", a.authed(a.revokeMilestoneShare))
	handleFunc("GET /m/{token}", a.milestoneLink)
	handleFunc("GET /u/{token}", a.stopShow)
	handleFunc("GET /r/{token}", a.reportStopShow)
	handleFunc("POST /r/{token}", a.reportStopDo)
	handleFunc("POST /u/{token}", a.stopDo)
	handle("GET /api/v1/sites/{site}/report-schedules", a.authed(a.reportSchedules))
	handle("POST /api/v1/sites/{site}/report-schedules", a.authed(a.createReportSchedule))
	handle("PUT /api/v1/sites/{site}/report-schedules/{id}", a.authed(a.updateReportSchedule))
	handle("DELETE /api/v1/sites/{site}/report-schedules/{id}", a.authed(a.deleteReportSchedule))
	handle("POST /api/v1/sites/{site}/report-schedules/{id}/test", a.authed(a.testReportSchedule))
	handle("GET /api/v1/sites/{site}/config", a.authed(a.siteConfig))
	handle("PUT /api/v1/sites/{site}/config", a.authed(a.setSiteConfig))
	handle("POST /api/v1/account/password", a.authed(a.changePassword))
	handle("GET /api/v1/account", a.authed(a.profile))
	handle("PATCH /api/v1/account", a.authed(a.setProfile))
	handle("GET /api/v1/account/avatar", a.authed(a.getAvatar))
	handle("PUT /api/v1/account/avatar", a.authed(a.putAvatar))
	handle("DELETE /api/v1/account/avatar", a.authed(a.deleteAvatar))
	handle("GET /api/v1/account/2fa", a.authed(a.twoStep))
	handle("POST /api/v1/account/2fa/start", a.authed(a.startTwoStep))
	handle("POST /api/v1/account/2fa/enable", a.authed(a.enableTwoStep))
	handle("POST /api/v1/account/2fa/disable", a.authed(a.disableTwoStep))
	handle("GET /api/v1/people", a.authed(a.people))
	handle("GET /api/v1/people/{id}/avatar", a.authed(a.getPersonAvatar))
	handle("POST /api/v1/people", a.authed(a.addPerson))
	handle("PATCH /api/v1/people/{id}", a.authed(a.setPersonRole))
	handle("DELETE /api/v1/people/{id}", a.authed(a.removePerson))
	handle("POST /api/v1/people/{id}/password", a.authed(a.resetPersonPassword))
	handle("POST /api/v1/people/{id}/two-step/off", a.authed(a.turnOffTwoStep))
	handle("POST /api/v1/feedback", a.authed(a.sendFeedback))
	handle("GET /api/v1/admin/feedback", a.authed(a.feedbackList))
	handle("GET /api/v1/site-access", a.authed(a.mySiteAccess))
	handle("PUT /api/v1/site-access/{subject}", a.authed(a.setMySiteAccess))
	handle("GET /api/v1/sites/{site}/privacy/person", a.authed(a.person))
	handle("GET /api/v1/sites/{site}/privacy/export", a.authed(a.exportPerson))
	handle("DELETE /api/v1/sites/{site}/privacy/person", a.authed(a.erasePerson))
	handle("GET /api/v1/sites/{site}/shares", a.authed(a.shares))
	handle("POST /api/v1/sites/{site}/shares", a.authed(a.createShare))
	handle("PUT /api/v1/sites/{site}/shares/preview", a.authed(a.previewShare))
	handle("PATCH /api/v1/sites/{site}/shares/{id}", a.authed(a.updateShare))
	handle("DELETE /api/v1/sites/{site}/shares/{id}", a.authed(a.deleteShare))
	handle("POST /api/v1/sites/{site}/shares/{id}/address", a.authed(a.newShareAddress))
	handle("GET /api/v1/sites/{site}/share-look", a.authed(a.shareLook))
	handle("PUT /api/v1/sites/{site}/share-look", a.authed(a.setShareLook))
	handle("POST /api/v1/sites/{site}/share-look/verify", a.authed(a.verifyShareDomain))
	handle("GET /api/v1/sites/{site}/share-logo", a.authed(a.shareLogoOwner))
	handle("PUT /api/v1/sites/{site}/share-logo", a.authed(a.setShareLogo))
	handle("DELETE /api/v1/sites/{site}/share-logo", a.authed(a.clearShareLogo))
	handleFunc("GET /api/v1/share-domain/ask", a.shareDomainAsk)
	// The public side: no session, no account, one site, read-only.
	handleFunc("POST /api/v1/share/open", a.openShare)
	handleFunc("GET /api/v1/share/me", a.shareMe)
	handleFunc("GET /api/v1/share/report", a.shareReport)
	handleFunc("GET /api/v1/share/annotations", a.shareAnnotations)
	handleFunc("GET /api/v1/share/online", a.shareOnline)
	handleFunc("GET /api/v1/share/icon", a.shareIcon)
	handleFunc("GET /api/v1/share/logo", a.shareLogo)
	handle("GET /api/v1/sites/{site}/report", a.authed(a.report))
	handle("GET /api/v1/sites/{site}/card", a.authed(a.shareCard))
	handle("GET /api/v1/sites/{site}/moments", a.authed(a.moments))
	handle("GET /api/v1/sites/{site}/insights", a.authed(a.insights))
	handle("GET /api/v1/sites/{site}/markers", a.authed(a.markers))
	handle("GET /api/v1/sites/{site}/sparks", a.authed(a.sparks))
	handle("GET /api/v1/referrer-icons", a.authed(a.referrerIcons))
	handle("GET /api/v1/referrer-icons/{host}", a.authed(a.referrerIcon))
	handle("GET /api/v1/sites/{site}/usual", a.authed(a.usual))
	handle("GET /api/v1/sites/{site}/buyers", a.authed(a.buyers))
	handle("GET /api/v1/sites/{site}/converts", a.authed(a.converts))
	handle("GET /api/v1/sites/{site}/refunds", a.authed(a.refunds))
	handle("GET /api/v1/sites/{site}/sales/payments", a.authed(a.payList(false)))
	handle("GET /api/v1/sites/{site}/sales/customers", a.authed(a.payList(true)))
	handle("GET /api/v1/sites/{site}/sales/customers/{id}", a.authed(a.customerDetail))
	handle("GET /api/v1/sites/{site}/export.csv", a.authed(a.export))
	handle("GET /api/v1/sites/{site}/events", a.authed(a.recent))
	handle("GET /api/v1/sites/{site}/live", a.authed(a.live))
	handle("GET /api/v1/sites/{site}/now", a.authed(a.liveNow))
	handle("GET /api/v1/sites/{site}/surge", a.authed(a.surgeNow))
	handle("GET /api/v1/sites/{site}/surges/near", a.authed(a.surgeNear))
	handle("GET /api/v1/sites/{site}/busier", a.authed(a.busierNow))
	handle("GET /api/v1/sites/{site}/wrapped", a.authed(a.wrappedYear))
	handle("GET /api/v1/sites/{site}/incidents", a.authed(a.incidents))
	handle("GET /api/v1/sites/{site}/probes", a.authed(a.probes))
	handle("GET /api/v1/sites/{site}/uptime", a.authed(a.uptime))
	handle("PUT /api/v1/sites/{site}/uptime", a.authed(a.setUptime))
	handle("POST /api/v1/sites/{site}/uptime/paths", a.authed(a.addUptimePath))
	handle("DELETE /api/v1/sites/{site}/uptime/paths", a.authed(a.removeUptimePath))
	handle("GET /api/v1/sites/{site}/funnels", a.authed(a.funnels))
	handle("POST /api/v1/sites/{site}/funnels", a.authed(a.createFunnel))
	handle("PATCH /api/v1/sites/{site}/funnels/{id}", a.authed(a.updateFunnel))
	handle("DELETE /api/v1/sites/{site}/funnels/{id}", a.authed(a.deleteFunnel))
	handle("GET /api/v1/sites/{site}/answers/setup", a.authed(a.answersSetup))
	handle("PUT /api/v1/sites/{site}/answers/questions", a.authed(a.setAnswerQuestions))
	handle("PUT /api/v1/sites/{site}/answers/competitors", a.authed(a.setAnswerCompetitors))
	handle("PUT /api/v1/sites/{site}/answers/country", a.authed(a.setAnswerCountry))
	handle("POST /api/v1/sites/{site}/answers/run", a.authed(a.askAnswersNow))
	handle("GET /api/v1/sites/{site}/answers/suggestions", a.authed(a.answerSuggestions))
	handle("GET /api/v1/sites/{site}/answers/questions/{id}", a.authed(a.answerQuestion))
	handle("GET /api/v1/sites/{site}/report/answers", a.authed(a.answersReport))
	handle("GET /api/v1/sites/{site}/mentions", a.authed(a.ifMentions(a.mentions)))
	handle("GET /api/v1/sites/{site}/mentions/keywords", a.authed(a.ifMentions(a.mentionKeywords)))
	handle("GET /api/v1/sites/{site}/mentions/curves", a.authed(a.ifMentions(a.mentionCurves)))
	handle("GET /api/v1/sites/{site}/mentions/{id}", a.authed(a.ifMentions(a.mentionDetail)))
	handle("PUT /api/v1/sites/{site}/mentions/keywords", a.authed(a.ifMentions(a.setMentionKeywords)))
	handle("GET /api/v1/sites/{site}/mentions/rules", a.authed(a.ifMentions(a.mentionRules)))
	handle("PUT /api/v1/sites/{site}/mentions/rules", a.authed(a.ifMentions(a.setMentionRules)))
	handle("GET /api/v1/sites/{site}/mentions/hidden", a.authed(a.ifMentions(a.hiddenMentions)))
	handle("GET /api/v1/sites/{site}/mentions/lookalike", a.authed(a.ifMentions(a.mentionLookAlike)))
	handle("POST /api/v1/sites/{site}/mentions/{id}/not-about-us", a.authed(a.ifMentions(a.notAboutUs)))
	handle("POST /api/v1/sites/{site}/mentions/{id}/restore", a.authed(a.ifMentions(a.restoreMention)))
	handle("PATCH /api/v1/sites/{site}/incidents/{id}", a.authed(a.incidentNote))
	handle("GET /api/v1/incidents", a.authed(a.accountIncidents))
	handle("GET /api/v1/health", a.authed(a.health))
	handle("GET /api/v1/keys", a.authed(a.keys))
	handle("POST /api/v1/keys", a.authed(a.createKey))
	handle("DELETE /api/v1/keys/{id}", a.authed(a.revokeKey))
	handle("GET /api/v1/sites/{site}/modules", a.authed(a.listModules))
	handle("PUT /api/v1/sites/{site}/modules/{module}", a.authed(a.setModule))
	handle("GET /api/v1/sites/{site}/report/heatmap", a.authed(a.heatmap))
	handle("GET /api/v1/sites/{site}/report/charts", a.authed(a.charts))
	handle("GET /api/v1/sites/{site}/report/pages-sell", a.authed(a.pagesSell))
	handle("GET /api/v1/sites/{site}/report/crawlers", a.authed(a.crawlers))
	handle("GET /api/v1/sites/{site}/report/links", a.authed(a.links))
	handle("GET /api/v1/sites/{site}/report/paths", a.authed(a.paths))
	handle("GET /api/v1/sites/{site}/report/ai-search", a.authed(a.aiSearch))
	handle("GET /api/v1/sites/{site}/report/ai-seen", a.authed(a.aiSeen))
	handle("GET /api/v1/sites/{site}/report/vitals", a.authed(a.vitals))
	handle("GET /api/v1/sites/{site}/report/slow-cost", a.authed(a.slowCost))
	handle("GET /api/v1/sites/{site}/report/bounce-guide", a.authed(a.bounceGuide))
	handle("GET /api/v1/sites/{site}/report/retention", a.authed(a.retention))
	handle("GET /api/v1/sites/{site}/report/scroll", a.authed(a.scroll))
	handle("GET /api/v1/sites/{site}/heat", a.authed(a.gated("GET /api/v1/sites/{site}/heat", a.heat)))
	handle("GET /api/v1/sites/{site}/heat-frame", a.authed(a.gated("GET /api/v1/sites/{site}/heat-frame", a.heatFrame)))
	handle("GET /api/v1/sites/{site}/heat/ask", a.authed(a.heatAsk))
	handle("GET /api/v1/sites/{site}/search-console", a.authed(a.searchConsole))
	handle("PUT /api/v1/sites/{site}/search-console", a.authed(a.setSearchConsole))
	handle("DELETE /api/v1/sites/{site}/search-console", a.authed(a.deleteSearchConsole))
	handle("GET /api/v1/sites/{site}/search-console/properties", a.authed(a.searchProperties))
	handle("GET /api/v1/sites/{site}/report/search", a.authed(a.searchReport))
	handle("GET /api/v1/sites/{site}/alerts", a.authed(a.alertList))
	handle("PUT /api/v1/sites/{site}/alerts", a.authed(a.saveAlert))
	handle("POST /api/v1/sites/{site}/alerts/test", a.authed(a.testAlert))
	handle("POST /api/v1/sites/{site}/alerts/weekly/send", a.authed(a.sendWeeklyNow))
	handle("POST /api/v1/sites/{site}/alerts/mute", a.authed(a.muteAlerts))
	handle("DELETE /api/v1/sites/{site}/alerts/mute", a.authed(a.unmuteAlerts))
	handle("DELETE /api/v1/sites/{site}/alerts/{id}", a.authed(a.deleteAlert))
	handle("GET /api/v1/sites/{site}/segments", a.authed(a.segments))
	handle("POST /api/v1/sites/{site}/segments", a.authed(a.saveSegment))
	handle("PATCH /api/v1/sites/{site}/segments/{id}", a.authed(a.renameSegment))
	handle("DELETE /api/v1/sites/{site}/segments/{id}", a.authed(a.deleteSegment))
	handle("GET /api/v1/sites/{site}/annotations", a.authed(a.annotations))
	handle("POST /api/v1/sites/{site}/annotations", a.authed(a.addAnnotation))
	handle("PATCH /api/v1/sites/{site}/annotations/{id}", a.authed(a.updateAnnotation))
	handle("DELETE /api/v1/sites/{site}/annotations/{id}", a.authed(a.deleteAnnotation))
	handle("GET /api/v1/sites/{site}/report/funnel", a.authed(a.funnel))
	handle("GET /api/v1/sites/{site}/report/goal-props", a.authed(a.goalProps))
	handle("GET /api/v1/sites/{site}/report/goals", a.authed(a.goalList))
	handle("GET /api/v1/sites/{site}/report/goal", a.authed(a.goalOne))
	handle("GET /api/v1/sites/{site}/journey/{visitor}", a.authed(a.journey))
	handle("GET /api/v1/sites/{site}/payments", a.authed(a.payConnections))
	handle("POST /api/v1/sites/{site}/payments", a.authed(a.payConnect))
	handle("DELETE /api/v1/sites/{site}/payments/{id}", a.authed(a.payDisconnect))
	handle("PATCH /api/v1/sites/{site}/payments/{id}", a.authed(a.gated("PATCH /api/v1/sites/{site}/payments/{id}", a.paySetSecret)))
	handle("POST /api/v1/sites/{site}/payments/{id}/sync", a.authed(a.gated("POST /api/v1/sites/{site}/payments/{id}/sync", a.paySync)))
	handle("GET /api/v1/sites/{site}/payments/{id}/secret", a.authed(a.paySecret))
	handle("POST /api/v1/sites/{site}/payments/reprocess", a.authed(a.gated("POST /api/v1/sites/{site}/payments/reprocess", a.payReprocess)))
}

// ---- helpers ----

type apiError struct {
	Error string `json:"error"`
	// Code is a short word the dashboard turns into its own line; empty for
	// most answers.
	Code string `json:"code,omitempty"`
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v) // the client may have gone; nothing to do then
}

// busy answers a password check that waited too long for a hashing slot
// (auth.ErrBusy): 503 and a moment to wait, never "wrong password".
func busy(w http.ResponseWriter, err error) bool {
	if !errors.Is(err, auth.ErrBusy) {
		return false
	}
	w.Header().Set("Retry-After", "5")
	fail(w, http.StatusServiceUnavailable, err.Error())
	return true
}

// fail answers with a message the person can act on. A 500 is not one: what
// the store or the runtime said is for the log, not for whoever asked.
func fail(w http.ResponseWriter, code int, msg string) {
	if code == http.StatusInternalServerError {
		slog.Error("request failed", "status", code, "err", msg)
		msg = internalError
	}
	writeJSON(w, code, apiError{Error: msg})
}

// failReport answers a report that could not be built. A report too big for
// the database's memory says so with a code, so the dashboard can tell what to
// try; anything else keeps its text.
func failReport(w http.ResponseWriter, err error) {
	if strings.Contains(err.Error(), "Out of Memory") {
		slog.Warn("report out of memory", "err", err)
		writeJSON(w, http.StatusBadRequest, apiError{Error: "report too big for the server's memory", Code: "report_memory"})
		return
	}
	fail(w, http.StatusBadRequest, err.Error())
}

// internalError is all a client is told about a 500; the detail is logged.
const internalError = "internal error: the details are in the server's log"

// serverError is fail(500) for the handlers that answer in plain text.
func serverError(w http.ResponseWriter, err error) {
	slog.Error("request failed", "status", http.StatusInternalServerError, "err", err)
	http.Error(w, internalError, http.StatusInternalServerError)
}

// jsonOnly refuses a request a plain HTML form on another site could send:
// login, setup and opening a share link must come as JSON or with the
// dashboard's own header (login CSRF signs a victim into someone else's
// account).
func jsonOnly(r *http.Request) bool {
	ct := r.Header.Get("Content-Type")
	return strings.HasPrefix(ct, "application/json") || r.Header.Get("X-Trckable-Request") == "1"
}

func decode(r *http.Request, v any) error {
	return json.NewDecoder(http.MaxBytesReader(nil, r.Body, 64<<10)).Decode(v)
}

type principal struct {
	user   *sqlite.User // nil for API keys
	cookie bool
	// device is the phone sign-in this request came with, when it came with
	// one (devices.go); empty for a browser session or a key.
	device string
	// sites, when not nil, is every site of the account this request may
	// see: a viewer limited to some (store/sqlite/siteaccess.go). Every other
	// site of the account does not exist for it, exactly like another
	// account's. nil: every site of the account.
	sites map[string]bool
	// account is whose data this request may touch: the signed-in person's
	// account, the API key's, or the installation's own for the automation
	// token. Every site, person and key outside it does not exist for this
	// request.
	account string
}

// operator says whether the request speaks for the installation itself: its
// own default account, which is the only one. It sees installation-wide
// things (health, disk).
func (p principal) operator() bool { return p.account == sqlite.DefaultAccount }

// sees says whether this request may see site, one of its account's.
func (p principal) sees(site string) bool { return p.sites == nil || p.sites[site] }

// visible keeps the sites of a list this request may see.
func visible(p principal, rows []sqlite.SiteRow) []sqlite.SiteRow {
	if p.sites == nil {
		return rows
	}
	out := make([]sqlite.SiteRow, 0, len(rows))
	for _, s := range rows {
		if p.sites[s.ID] {
			out = append(out, s)
		}
	}
	return out
}

type ctxKey struct{}

// principalOf is who this request is, as authed established it.
func principalOf(r *http.Request) principal {
	p, _ := r.Context().Value(ctxKey{}).(principal)
	return p
}

// authed requires a session cookie or an API key.
func (a *API) authed(h http.HandlerFunc) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var p principal
		if bearer := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer "); bearer != "" && bearer != r.Header.Get("Authorization") {
			switch {
			case a.Token != "" && auth.Equal(bearer, a.Token):
				// The automation token acts for the installation's own
				// account, never across accounts.
				p.account = sqlite.DefaultAccount
			case strings.HasPrefix(bearer, sqlite.DeviceTokenPrefix):
				// A phone's own sign-in: it acts as the person it was made
				// for, with their role. Two-step was passed when it was made.
				u, device, err := a.Ctl.DeviceUser(r.Context(), bearer)
				if err != nil {
					fail(w, http.StatusUnauthorized, "please sign in")
					return
				}
				var ok bool
				if p, ok = a.personGuards(w, r, u); !ok {
					return
				}
				p.device = device
			case strings.HasPrefix(bearer, "tkb_live_"):
				account, err := a.Ctl.APIKeyAccount(r.Context(), bearer)
				if err != nil {
					fail(w, http.StatusUnauthorized, "invalid API key")
					return
				}
				p.account = account
				// API keys go to scripts and AI assistants: read-only, so a
				// leaked or prompt-injected key can never change anything.
				if r.Method != http.MethodGet && r.Method != http.MethodHead {
					fail(w, http.StatusForbidden, "API keys are read-only")
					return
				}
			default:
				fail(w, http.StatusUnauthorized, "invalid API key")
				return
			}
		} else if c, err := r.Cookie(sessionCookie); err == nil {
			u, err := a.Ctl.SessionUser(r.Context(), c.Value)
			if err != nil {
				fail(w, http.StatusUnauthorized, "please sign in")
				return
			}
			if r.Method != http.MethodGet && r.Header.Get("X-Trckable-Request") != "1" {
				fail(w, http.StatusForbidden, "missing X-Trckable-Request header")
				return
			}
			var ok bool
			if p, ok = a.personGuards(w, r, u); !ok {
				return
			}
			p.cookie = true
		} else {
			w.Header().Set("WWW-Authenticate", `Bearer realm="trckable"`)
			fail(w, http.StatusUnauthorized, "please sign in")
			return
		}
		if p.account == "" {
			fail(w, http.StatusUnauthorized, "please sign in")
			return
		}
		// The one guard every site route passes: a site in another account
		// does not exist for this request. "Not found", not "forbidden", so a
		// guessed id says nothing about whether it is real.
		if site := r.PathValue("site"); site != "" {
			owner, err := a.Ctl.SiteAccount(r.Context(), site)
			if err != nil || owner != p.account || !p.sees(site) {
				fail(w, http.StatusNotFound, "site not found")
				return
			}
		}
		h.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), ctxKey{}, p)))
	})
}

// personGuards is what every signed-in person is held to, by session or by
// device: the sites a viewer is limited to, a viewer changing only their own
// account, and a password someone else chose opening only the way to choose
// their own (whoever saw the one-time password must not keep the account).
// It answers the request itself when one of them says no.
func (a *API) personGuards(w http.ResponseWriter, r *http.Request, u sqlite.User) (principal, bool) {
	p := principal{user: &u, account: u.AccountID}
	if !permissions.Can(u.Role, permissions.ActSitesAll) {
		sites, err := a.Ctl.ViewerSites(r.Context(), u.AccountID, u.ID)
		if err != nil {
			// Unreadable limits show nothing, never everything.
			fail(w, http.StatusServiceUnavailable, "please try again")
			return p, false
		}
		p.sites = sites
	}
	// A viewer reads the reports and nothing else — except their own
	// account, which is theirs to look after.
	if !permissions.Can(u.Role, permissions.ActChange) && r.Method != http.MethodGet && !ownAccount(r.URL.Path) {
		fail(w, http.StatusForbidden, "your account can read this instance, not change it")
		return p, false
	}
	if !mustChangeAllowed(r) && a.Ctl.MustChange(r.Context(), u.ID) {
		fail(w, http.StatusForbidden, "choose your own password first")
		return p, false
	}
	return p, true
}

// stillSees asks again whether a long request (the live stream) may still
// see site: the person still here, in the same account, the site still
// theirs and still within their limits.
func (a *API) stillSees(r *http.Request, site string) bool {
	p := principalOf(r)
	if owner, err := a.Ctl.SiteAccount(r.Context(), site); err != nil || owner != p.account {
		return false
	}
	if p.user == nil {
		return true
	}
	sites, err := a.Ctl.ViewerSites(r.Context(), p.account, p.user.ID)
	if err != nil {
		return false
	}
	return sites == nil || sites[site]
}

// mustChangeAllowed is what a person may do before choosing their own
// password: say who they are, choose it, or sign out.
func mustChangeAllowed(r *http.Request) bool {
	switch r.Method + " " + r.URL.Path {
	case "GET /api/v1/me", "POST /api/v1/account/password", "POST /api/v1/logout":
		return true
	}
	return false
}

// ownAccount is the part of the API that belongs to the signed-in person
// rather than to the instance: their password, name, picture, second step
// keyboard shortcuts and read notices.
func ownAccount(path string) bool {
	return strings.HasPrefix(path, "/api/v1/account/") || path == "/api/v1/account" || path == "/api/v1/logout" || path == "/api/v1/me/keys" || path == "/api/v1/me/bell-read" || path == "/api/v1/me/goal-quiet" || path == "/api/v1/feedback" || strings.HasPrefix(path, "/api/v1/me/devices") || closingMilestones(path)
}

// closingMilestones is a person closing a milestone's moment: their own
// view of it, so a viewer may too (the site guard still applies).
func closingMilestones(path string) bool {
	return strings.HasPrefix(path, "/api/v1/sites/") && strings.HasSuffix(path, "/milestones/seen") && strings.Count(path, "/") == 6
}

func (a *API) setCookie(w http.ResponseWriter, r *http.Request, value string, maxAge int) {
	//nolint:gosec // Secure whenever the request came over https; plain http is for localhost and private networks, where a Secure cookie would never be sent
	http.SetCookie(w, &http.Cookie{
		Name: sessionCookie, Value: value, Path: "/", MaxAge: maxAge, HttpOnly: true,
		Secure: r.TLS != nil || r.Header.Get("X-Forwarded-Proto") == "https", SameSite: http.SameSiteLaxMode,
	})
}

// full says whether key has max attempts inside the window, without adding
// one: for counting only failures (record), cleared by a success (clear).
func (l *attempts) full(key string, now time.Time, max int, window time.Duration) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	n := 0
	for _, t := range l.m[key] {
		if now.Sub(t) < window {
			n++
		}
	}
	return n >= max
}

func (l *attempts) record(key string, now time.Time) {
	l.mu.Lock()
	defer l.mu.Unlock()
	recent := l.m[key][:0]
	for _, t := range l.m[key] {
		if now.Sub(t) <= time.Hour { // the longest window in use
			recent = append(recent, t)
		}
	}
	l.m[key] = append(recent, now)
	if len(l.m) > 10_000 { // bound memory: keys can come from the request (an email), not only from people who exist
		for k, ts := range l.m {
			if len(ts) == 0 || now.Sub(ts[len(ts)-1]) > time.Hour { // the longest window in use
				delete(l.m, k)
			}
		}
	}
}

// limit is one counter a sign-in attempt is held against.
type limit struct {
	key    string
	max    int
	window time.Duration
}

// reserve takes a slot on every limit, or on none: an attempt that finds any
// of them full is refused. The slot is taken before the password is hashed,
// under the lock, so a burst of requests that arrive together cannot all
// pass a look-then-count check while the hashing queue drains. A slot stays
// taken (a wrong password) unless release gives it back.
func (l *attempts) reserve(now time.Time, lims ...limit) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	for _, lim := range lims {
		n := 0
		for _, t := range l.m[lim.key] {
			if now.Sub(t) < lim.window {
				n++
			}
		}
		if n >= lim.max {
			return false
		}
	}
	for _, lim := range lims {
		recent := l.m[lim.key][:0]
		for _, t := range l.m[lim.key] {
			if now.Sub(t) < lim.window {
				recent = append(recent, t)
			}
		}
		l.m[lim.key] = append(recent, now)
	}
	if len(l.m) > 10_000 { // bound memory: keys come from the request (an email, an address)
		for k, ts := range l.m {
			if len(ts) == 0 || now.Sub(ts[len(ts)-1]) > time.Hour { // the longest window in use
				delete(l.m, k)
			}
		}
	}
	return true
}

// release gives back the slot reserve took at now on each limit: the password
// was right, so it was not a guess.
func (l *attempts) release(now time.Time, lims ...limit) {
	l.mu.Lock()
	defer l.mu.Unlock()
	for _, lim := range lims {
		ts := l.m[lim.key]
		for i, t := range ts {
			if t.Equal(now) {
				l.m[lim.key] = append(ts[:i], ts[i+1:]...)
				break
			}
		}
	}
}

// clearPrefix forgets every counter whose key starts with prefix.
func (l *attempts) clearPrefix(prefix string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	for k := range l.m {
		if strings.HasPrefix(k, prefix) {
			delete(l.m, k)
		}
	}
}

func (l *attempts) clear(key string) {
	l.mu.Lock()
	defer l.mu.Unlock()
	delete(l.m, key)
}

// attempts is a small sliding-window limiter for login and setup.
type attempts struct {
	mu sync.Mutex
	m  map[string][]time.Time
}

func (l *attempts) allow(key string, now time.Time, max int, window time.Duration) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	recent := l.m[key][:0]
	for _, t := range l.m[key] {
		if now.Sub(t) < window {
			recent = append(recent, t)
		}
	}
	if len(recent) >= max {
		l.m[key] = recent
		return false
	}
	l.m[key] = append(recent, now)
	if len(l.m) > 10_000 { // bound memory
		for k, ts := range l.m {
			if len(ts) == 0 || now.Sub(ts[len(ts)-1]) > window {
				delete(l.m, k)
			}
		}
	}
	return true
}

// ip is the address the per-address limits count against. An IPv6 host is
// usually given a whole /64, so every address in one /64 counts as one:
// otherwise a single machine could take fresh addresses without end.
func (a *API) ip(r *http.Request) string {
	var h string
	if a.ClientIP != nil {
		h = a.ClientIP(r)
	} else {
		h, _, _ = net.SplitHostPort(r.RemoteAddr)
	}
	return limitKey(h)
}

// callerIP is the address a request came from, as the ingest would see it.
func (a *API) callerIP(r *http.Request) string {
	if a.ClientIP != nil {
		return a.ClientIP(r)
	}
	h, _, _ := net.SplitHostPort(r.RemoteAddr)
	return h
}

func limitKey(addr string) string {
	ip := net.ParseIP(addr)
	if ip == nil || ip.To4() != nil {
		return addr
	}
	return ip.Mask(net.CIDRMask(64, 128)).String() + "/64"
}

// ---- setup & login ----

func (a *API) setupStatus(w http.ResponseWriter, r *http.Request) {
	has, err := a.Ctl.HasUsers(r.Context())
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	// email_codes: this server can email a sign-in code, so the app may offer
	// it. Only whether, never to whom or from where.
	writeJSON(w, http.StatusOK, map[string]any{"needs_setup": !has, "sso": a.ssoChoices(has), "email_codes": a.emailCodesOn()})
}

func (a *API) setup(w http.ResponseWriter, r *http.Request) {
	if !jsonOnly(r) {
		fail(w, http.StatusUnsupportedMediaType, "send JSON")
		return
	}
	a.init()
	if !a.loginRate.allow("setup:"+a.ip(r), a.Now(), a.ipMax(r, 10), 10*time.Minute) {
		fail(w, http.StatusTooManyRequests, "too many attempts, try again in a few minutes")
		return
	}
	var in struct{ Token, Email, Password, Domain string }
	if err := decode(r, &in); err != nil {
		fail(w, http.StatusBadRequest, "bad request")
		return
	}
	want, err := a.Ctl.SetupToken(r.Context(), a.SetupEnv)
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	if has, _ := a.Ctl.HasUsers(r.Context()); has {
		fail(w, http.StatusConflict, auth.ErrSetupDone.Error())
		return
	}
	if !auth.Equal(in.Token, want) {
		fail(w, http.StatusForbidden, auth.ErrSetupToken.Error())
		return
	}
	u, err := a.Ctl.CompleteSetup(r.Context(), in.Email, in.Password)
	if busy(w, err) {
		return
	}
	switch {
	case errors.Is(err, auth.ErrSetupDone):
		fail(w, http.StatusConflict, err.Error())
		return
	case err != nil:
		fail(w, http.StatusBadRequest, err.Error())
		return
	}
	var site *sqlite.SiteInfo
	if strings.TrimSpace(in.Domain) != "" {
		if id, _, err := a.Ctl.EnsureSite(r.Context(), u.AccountID, in.Domain); err == nil {
			if si, err := a.Ctl.SiteInfo(r.Context(), id); err == nil {
				site = &si
			}
		}
	}
	// Sites the server was started with have waited for an owner to tell.
	a.defaultAlertsForAccount(r.Context(), u.AccountID)
	tok, err := a.Ctl.CreateSession(r.Context(), u.ID)
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	a.setCookie(w, r, tok, int(sqlite.SessionTTL.Seconds()))
	slog.Info("setup completed", "email", u.Email)
	writeJSON(w, http.StatusCreated, map[string]any{"user": map[string]string{"email": u.Email}, "site": site})
}

func (a *API) login(w http.ResponseWriter, r *http.Request) {
	if !jsonOnly(r) {
		fail(w, http.StatusUnsupportedMediaType, "send JSON")
		return
	}
	a.init()
	var in struct {
		Email, Password, Code string
		Device                *deviceIn
	}
	if err := decode(r, &in); err != nil {
		fail(w, http.StatusBadRequest, "bad request")
		return
	}
	// Every guess is held against the address, the account on that address,
	// and the account everywhere (see loginLimits); the slot is taken before
	// the password is checked.
	lims := a.loginLimits(r, in.Email)
	now := a.Now()
	if !a.loginRate.reserve(now, lims...) {
		fail(w, http.StatusTooManyRequests, "too many attempts, try again in a few minutes")
		return
	}
	u, err := a.Ctl.Login(r.Context(), in.Email, in.Password)
	if err != nil {
		if busy(w, err) {
			a.loginRate.release(now, lims...) // not a guess
			return
		}
		if !errors.Is(err, auth.ErrBadLogin) {
			a.loginRate.release(now, lims...)
		}
		fail(w, http.StatusUnauthorized, auth.ErrBadLogin.Error())
		return
	}
	// The password was right: it was no guess. If this account has two-step
	// sign-in, ask for the code — as a separate answer, so the dashboard can
	// show that step instead of repeating "wrong email or password".
	a.loginRate.release(now, lims...)
	// Wrong codes are counted per person too, not only per address (codeTries),
	// and a code is held against the same limits as a password.
	if in.Code != "" {
		if !a.codeTries(w, &u) {
			return
		}
		if !a.loginRate.reserve(now, lims...) {
			fail(w, http.StatusTooManyRequests, "too many attempts, try again in a few minutes")
			return
		}
	}
	err = a.Ctl.CheckSecondStep(r.Context(), u.ID, cleanCode(in.Code), a.unix)
	a.codeResult(&u, in.Code, err)
	if in.Code != "" && !errors.Is(err, auth.ErrBadLogin) {
		a.loginRate.release(now, lims...)
	}
	switch {
	case errors.Is(err, sqlite.ErrNeedsCode):
		writeJSON(w, http.StatusUnauthorized, map[string]any{
			"error":      "enter the six-digit code from your authenticator app",
			"needs_code": true,
		})
		return
	case errors.Is(err, auth.ErrBadLogin):
		writeJSON(w, http.StatusUnauthorized, map[string]any{
			"error":      "that code is not right — check your phone's clock, or use a recovery code",
			"needs_code": true,
		})
		return
	case err != nil:
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	a.signedIn(w, r, u, in.Device)
}

func (a *API) logout(w http.ResponseWriter, r *http.Request) {
	// A phone signing out ends its own device sign-in.
	if tok, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer "); ok && strings.HasPrefix(tok, sqlite.DeviceTokenPrefix) {
		if err := a.Ctl.RemoveDeviceByToken(r.Context(), tok); err != nil {
			slog.Warn("logout: could not remove the device", "err", err)
		}
	}
	if c, err := r.Cookie(sessionCookie); err == nil {
		if err := a.Ctl.DeleteSession(r.Context(), c.Value); err != nil {
			slog.Warn("logout: could not delete the session", "err", err)
		}
	}
	a.setCookie(w, r, "", -1)
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) me(w http.ResponseWriter, r *http.Request) {
	p := r.Context().Value(ctxKey{}).(principal)
	if p.user == nil {
		writeJSON(w, http.StatusOK, map[string]string{"kind": "api_key"})
		return
	}
	// The version is for the dashboard's footer; every response carries it in
	// X-Trckable-Version anyway.
	keys, _ := a.Ctl.UserKeymap(r.Context(), p.user.ID)
	writeJSON(w, http.StatusOK, map[string]any{"kind": "user", "email": p.user.Email, "account": p.account, "role": p.user.Role, "version": a.Version, "keys": keys, "must_change": a.Ctl.MustChange(r.Context(), p.user.ID), "mentions": a.MentionsOn, "answers": a.AnswersOn(),
		// Only owners upgrade, so only their dashboards look.
		"update_check": a.UpdateCheck && permissions.Can(p.user.Role, permissions.ActUpdateCheck),
		// The address this request came from: Filtering's "Add my current IP".
		"ip": a.callerIP(r),
		// The instance's own health (every event, the disk, backups) is for
		// the installation's own account.
		"operator": p.operator()})
}

// setKeys keeps the shortcuts a person changed, so they follow them to any
// browser. Anyone signed in may change their own; they touch nothing else.
func (a *API) setKeys(w http.ResponseWriter, r *http.Request) {
	p := r.Context().Value(ctxKey{}).(principal)
	if p.user == nil {
		fail(w, http.StatusForbidden, "shortcuts belong to a person, not an API key")
		return
	}
	var in struct {
		Keys sqlite.Keymap `json:"keys"`
	}
	if err := decode(r, &in); err != nil {
		fail(w, http.StatusBadRequest, "bad request")
		return
	}
	if err := a.Ctl.SetUserKeymap(r.Context(), p.user.ID, in.Keys); err != nil {
		fail(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"keys": in.Keys})
}

// bellRead tells what this person has read, so the bell shows the same unread count in any browser: the ids marked one by
// one, and `upto`, the time up to which they marked everything read (unix seconds, 0 when never).
func (a *API) bellRead(w http.ResponseWriter, r *http.Request) {
	p := r.Context().Value(ctxKey{}).(principal)
	if p.user == nil {
		fail(w, http.StatusForbidden, "the bell belongs to a person, not an API key")
		return
	}
	ids, err := a.Ctl.BellRead(r.Context(), p.user.ID)
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	upto, err := a.Ctl.BellReadUpto(r.Context(), p.user.ID, p.account)
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	w.Header().Set("Cache-Control", "private, no-store")
	writeJSON(w, http.StatusOK, map[string]any{"read": ids, "upto": upto})
}

// markBellRead adds notices to this person's read list: the ids given (one row, or a group's own id and its members), or
// `all` for everything the bell has until now, however many rows that is: the time is kept, not a list of ids.
func (a *API) markBellRead(w http.ResponseWriter, r *http.Request) {
	p := r.Context().Value(ctxKey{}).(principal)
	if p.user == nil {
		fail(w, http.StatusForbidden, "the bell belongs to a person, not an API key")
		return
	}
	var in struct {
		Read []string `json:"read"`
		All  bool     `json:"all"`
	}
	if err := decode(r, &in); err != nil {
		fail(w, http.StatusBadRequest, "bad request")
		return
	}
	now := a.Now().Unix()
	if in.All {
		// What the time cannot vouch for yet (a day's row, the hour still going) is kept by id; a list that cannot be built
		// leaves only the time, which still reads everything that has settled.
		var keep []string
		if rows, partial, ok := a.bellList(r, p); ok && !partial {
			keep = unsettled(rows, now)
		}
		if err := a.Ctl.MarkBellReadAll(r.Context(), p.user.ID, p.account, keep, now, now); err != nil {
			fail(w, http.StatusBadRequest, err.Error())
			return
		}
		// `read` as it always answered (the ids it marked), and the time everything was read up to.
		writeJSON(w, http.StatusOK, map[string]any{"read": keep, "upto": now})
		return
	}
	if err := a.Ctl.MarkBellRead(r.Context(), p.user.ID, in.Read, now); err != nil {
		fail(w, http.StatusBadRequest, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"read": in.Read})
}

// ---- sites ----

func (a *API) sites(w http.ResponseWriter, r *http.Request) {
	out, err := a.siteList(r)
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"sites": out})
}

// siteList is the sites a request may see, with what stands behind each.
func (a *API) siteList(r *http.Request) ([]siteListRow, error) {
	rows, err := a.Ctl.ListSites(r.Context(), principalOf(r).account)
	if err != nil {
		return nil, err
	}
	rows = visible(principalOf(r), rows)
	brands, _ := a.Ctl.Brands(r.Context(), principalOf(r).account)
	checks, _ := a.Ctl.Checks(r.Context(), principalOf(r).account)
	downs, _ := a.Ctl.DownProbes(r.Context(), principalOf(r).account)
	blocked, _ := a.Ctl.BlockedProbes(r.Context(), principalOf(r).account)
	paused, _ := a.Ctl.PausedUptime(r.Context())
	former, err := a.Ctl.FormerHostsByAccount(r.Context(), principalOf(r).account, a.Now())
	if err != nil {
		return nil, err
	}
	talked := map[string]bool{}
	if a.MentionsOn {
		talked, _ = a.Ctl.SitesWithMentions(r.Context())
	}
	flags, flagsErr := a.Ctl.ListSiteFlags(r.Context(), principalOf(r).account)
	ids := make([]string, len(rows))
	for i, s := range rows {
		ids[i] = s.ID
	}
	sources := a.verifiedFor(r.Context(), principalOf(r).account, ids)
	now := a.Now().Unix()
	out := []siteListRow{}
	for _, s := range rows {
		b := brands[s.ID]
		// A site whose settings cannot be read is told as cookieless: the careful side.
		week, cookieless := 1, true
		var muted int64
		if f, ok := flags[s.ID]; ok && flagsErr == nil {
			week, cookieless = f.WeekStart, f.ConsentFree
			if f.AlertsMutedUntil > now {
				muted = f.AlertsMutedUntil
			}
		}
		out = append(out, siteListRow{SiteInfo: sqlite.SiteInfo{ID: s.ID, Domain: s.Domain, Name: s.Name, Timezone: s.Timezone, Currency: s.Currency, ProxyKey: a.proxyKeyFor(r, s.ProxyKey), LastEventAt: s.LastEventAt, CreatedAt: s.CreatedAt, WatchedSince: s.WatchedSince,
			Color: b.Color, IconURL: iconURL(s.ID, b), WeekStart: week, Cookieless: cookieless, AlertsMutedUntil: muted}})
		last := &out[len(out)-1]
		if c, ok := checks[s.ID]; ok {
			last.Check = &c
		}
		// The sources behind the numbers ride with the list, so the header's
		// seal and the site switcher need no request of their own.
		last.Verified = sources[s.ID]
		p, probed := downs[s.ID]
		if !probed {
			p = a.probeIfStale(r.Context(), last.SiteInfo, last.Check)
		}
		if a.setDown(&out[len(out)-1].SiteInfo, p, last.Check) && probed {
			a.recheckIfContradicted(s.ID, out[len(out)-1].SiteInfo)
		}
		out[len(out)-1].ProbeBlockedSince = blocked[s.ID]
		out[len(out)-1].UptimePaused = paused[s.ID]
		out[len(out)-1].Mentions = talked[s.ID]
		out[len(out)-1].Answers = a.AnswersOn()
		out[len(out)-1].FormerHosts = former[s.ID]
	}
	return out, nil
}

// siteListRow is a site in the list, with what stands behind its numbers.
type siteListRow struct {
	sqlite.SiteInfo
	Verified verified `json:"verified"`
}

// proxyKeyFor hides a site's proxy key from anyone who only reads: it is a
// credential — it lets a server say where a visit came from — and reading the
// reports never needs it.
func (a *API) proxyKeyFor(r *http.Request, key string) string {
	u := r.Context().Value(ctxKey{}).(principal).user
	if !canUser(u, permissions.ActProxyKey) {
		return ""
	}
	return key
}

func (a *API) site(w http.ResponseWriter, r *http.Request) {
	si, err := a.Ctl.SiteInfo(r.Context(), r.PathValue("site"))
	if err != nil {
		fail(w, http.StatusNotFound, "site not found")
		return
	}
	si.ProxyKey = a.proxyKeyFor(r, si.ProxyKey)
	if u, err := a.Ctl.UptimeOf(r.Context(), si.ID); err == nil {
		si.UptimePaused = u.Paused
	}
	if p, err := a.Ctl.ProbeOf(r.Context(), si.ID); err == nil {
		si.ProbeBlockedSince = p.BlockedSince
		var check *sqlite.SiteCheck
		if c, err := a.Ctl.CheckOf(r.Context(), si.ID); err == nil && c.At > 0 {
			check = &c
		}
		if a.setDown(&si, p, check) && p.Down() {
			a.recheckIfContradicted(si.ID, si)
		}
	}
	writeJSON(w, http.StatusOK, si)
}

// probeIfStale is the site's last probe, read only when the daily look failed after visits went silent: the one case where a
// site that no probe finds down may still be down (it is not probed at all).
func (a *API) probeIfStale(ctx context.Context, si sqlite.SiteInfo, c *sqlite.SiteCheck) sqlite.SiteProbe {
	if c == nil || !sqlite.CheckFailed(si.LastEventAt, *c, a.Now().Unix()) {
		return sqlite.SiteProbe{}
	}
	p, _ := a.Ctl.ProbeOf(ctx, si.ID)
	return p
}

// setDown tells the site down by the one rule (sqlite.DownNow) the incident record and so the bell use too, and says whether it is.
func (a *API) setDown(si *sqlite.SiteInfo, p sqlite.SiteProbe, c *sqlite.SiteCheck) bool {
	var check sqlite.SiteCheck
	if c != nil {
		check = *c
	}
	since, cause, down := sqlite.DownNow(si.LastEventAt, check, p, a.Now().Unix())
	if down {
		si.SetDown(sqlite.SiteProbe{DownSince: since, Error: cause})
	}
	return down
}

func (a *API) createSite(w http.ResponseWriter, r *http.Request) {
	var in struct{ Domain string }
	if err := decode(r, &in); err != nil {
		fail(w, http.StatusBadRequest, "bad request")
		return
	}
	if host, ok := placeholderHost(in.Domain); ok {
		fail(w, http.StatusBadRequest, placeholderMessage(host))
		return
	}
	id, err := a.Ctl.CreateSite(r.Context(), principalOf(r).account, in.Domain, "")
	if errors.Is(err, sqlite.ErrExists) {
		fail(w, http.StatusConflict, "you already have that site")
		return
	}
	if err != nil {
		fail(w, http.StatusBadRequest, err.Error())
		return
	}
	a.defaultAlerts(r.Context(), principalOf(r).account, id)
	si, _ := a.Ctl.SiteInfo(r.Context(), id)
	a.startIcon(id, si.Domain)
	a.tellOwners(r, notice.SiteAdded, id, notice.Vars{"domain": si.Domain})
	writeJSON(w, http.StatusCreated, si)
}

func (a *API) updateSite(w http.ResponseWriter, r *http.Request) {
	var in struct{ Name, Timezone, Currency string }
	if err := decode(r, &in); err != nil {
		fail(w, http.StatusBadRequest, "bad request")
		return
	}
	if err := a.Ctl.UpdateSite(r.Context(), r.PathValue("site"), in.Name, in.Timezone, in.Currency); err != nil {
		code := http.StatusBadRequest
		if errors.Is(err, auth.ErrNotFound) {
			code = http.StatusNotFound
		}
		fail(w, code, err.Error())
		return
	}
	a.cache.purgeSite(r.PathValue("site"))
	si, _ := a.Ctl.SiteInfo(r.Context(), r.PathValue("site"))
	writeJSON(w, http.StatusOK, si)
}

// ---- API keys ----

func (a *API) keys(w http.ResponseWriter, r *http.Request) {
	// The list of keys is for whoever makes and revokes them: owners.
	if u := r.Context().Value(ctxKey{}).(principal).user; !canUser(u, permissions.ActKeyRead) {
		fail(w, http.StatusForbidden, "only an owner can see this instance's API keys")
		return
	}
	ks, err := a.Ctl.ListAPIKeys(r.Context(), principalOf(r).account)
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"keys": ks})
}

func (a *API) createKey(w http.ResponseWriter, r *http.Request) {
	var in struct{ Name string }
	// The name is optional, so an empty body is fine; broken JSON is not.
	if err := decode(r, &in); err != nil && !errors.Is(err, io.EOF) {
		fail(w, http.StatusBadRequest, "bad request")
		return
	}
	secret, k, err := a.Ctl.CreateAPIKey(r.Context(), principalOf(r).account, in.Name)
	if errors.Is(err, sqlite.ErrTooManyKeys) {
		fail(w, http.StatusConflict, err.Error())
		return
	}
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	a.tellAllOwners(r, notice.KeyCreated, notice.Vars{"name": keyName(k.Name)})
	writeJSON(w, http.StatusCreated, map[string]any{"key": k, "secret": secret})
}

func (a *API) revokeKey(w http.ResponseWriter, r *http.Request) {
	name := a.keyNamed(r)
	if err := a.Ctl.RevokeAPIKey(r.Context(), principalOf(r).account, r.PathValue("id")); err != nil {
		fail(w, http.StatusNotFound, "key not found")
		return
	}
	a.tellAllOwners(r, notice.KeyRevoked, notice.Vars{"name": name})
	w.WriteHeader(http.StatusNoContent)
}

// ---- recent events & live ----

func (a *API) recent(w http.ResponseWriter, r *http.Request) {
	q := a.Query()
	if q == nil {
		w.Header().Set("Retry-After", "2")
		fail(w, http.StatusServiceUnavailable, "analytics store warming up")
		return
	}
	Recent(q.DB)(w, r)
}

// liveHeartbeat is how often a live stream says it is alive, and asks again
// whether its reader may still see the site. A variable for the tests.
var liveHeartbeat = 10 * time.Second

func (a *API) live(w http.ResponseWriter, r *http.Request) {
	site := r.PathValue("site")
	if _, ok := a.Ctl.Site(site); !ok {
		fail(w, http.StatusNotFound, "site not found")
		return
	}
	rc := http.NewResponseController(w)
	// A stream outlives the server's write timeout. A writer that cannot lift
	// it ends the stream at the timeout, and the browser reconnects.
	_ = rc.SetWriteDeadline(time.Time{})
	w.Header().Set("Content-Type", "text/event-stream")
	// no-transform: a proxy (Cloudflare) must neither compress nor buffer the
	// stream; X-Accel-Buffering does the same for nginx-style proxies.
	w.Header().Set("Cache-Control", "no-store, no-transform")
	w.Header().Set("X-Accel-Buffering", "no")
	w.Header().Set("Content-Encoding", "identity")
	w.WriteHeader(http.StatusOK)
	// A reconnect hint, and 2 KB of comment so a proxy that holds the first
	// bytes of a response lets the stream through at once.
	if _, err := w.Write([]byte("retry: 3000\n:" + strings.Repeat(" ", 2048) + "\n\n")); err != nil || rc.Flush() != nil {
		return
	}

	ch, cancel := a.Hub.Subscribe(site)
	defer cancel()
	send := func(ev string, v any) bool {
		b, _ := json.Marshal(v)
		if _, err := w.Write([]byte("event: " + ev + "\ndata: " + string(b) + "\n\n")); err != nil {
			return false
		}
		return rc.Flush() == nil
	}
	online := func() bool {
		var n int64
		if q := a.Query(); q != nil {
			n, _ = q.Online(r.Context(), site, a.Now())
		}
		return send("online", map[string]int64{"online": n})
	}
	if !online() {
		return
	}
	moneyOn := a.moduleOn(r, site, "revenue")
	heartbeat := time.NewTicker(liveHeartbeat) // proxies see traffic; the dashboard's watchdog sees the stream alive
	onlineTick := time.NewTicker(15 * time.Second)
	defer heartbeat.Stop()
	defer onlineTick.Stop()
	// A visit is committed before it is published, so the count right after it
	// includes it. A burst of visits costs one count, a moment later.
	recount := time.NewTimer(time.Hour)
	recount.Stop()
	defer recount.Stop()
	counting := false
	a.init()
	for {
		select {
		case <-r.Context().Done():
			return
		case <-a.stopping:
			return
		case l := <-ch:
			if l.Kind == "sale" {
				// Money follows the revenue module, live as everywhere else.
				if !moneyOn {
					continue
				}
				if !send("sale", l) {
					return
				}
				continue
			}
			if !send("visit", l) {
				return
			}
			if !counting {
				counting = true
				recount.Reset(250 * time.Millisecond)
			}
		case <-recount.C:
			counting = false
			if !online() {
				return
			}
		case <-heartbeat.C:
			// Access can be taken away while a stream is open: the stream
			// ends within a heartbeat, and the reconnect meets the guard.
			if !a.stillSees(r, site) {
				return
			}
			// An event, not a comment: EventSource hides comments from the page,
			// and the dashboard's watchdog needs to hear the stream is alive.
			if _, err := w.Write([]byte("event: ping\ndata: {}\n\n")); err != nil || rc.Flush() != nil {
				return
			}
		case <-onlineTick.C:
			if !online() {
				return
			}
		}
	}
}
