package api

import (
	"context"
	"math"
	"net/http"
	"net/url"
	"sort"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"golang.org/x/sync/errgroup"

	"github.com/trckable/trckable/server/internal/moments"
	"github.com/trckable/trckable/server/internal/query"
	"github.com/trckable/trckable/server/internal/standsout"
	"github.com/trckable/trckable/server/internal/store/sqlite"
)

// The bell's list for the signed-in person: what happened on every site they
// may read in the last week, newest first, built here from the stores that
// already hold it, so the dashboard asks once and every row keeps its id and
// its true time from one read to the next. A share link or an API key gets none.

const (
	bellDays = 7
	bellMax  = 60
	// bellGoalMax is how many goal rows the list holds besides bellMax: a busy site's goals must not push a sale, a busy spell or a down site out.
	bellGoalMax = 8
	bellKeep    = 30 * time.Second
	// bellTimeout bounds one build of a list, whatever the client that asked does; bellSites is how many sites are read at once.
	bellTimeout = 20 * time.Second
	bellSites   = 4
)

// bellRow is one thing that happened. `At` is the event's own time (unix
// seconds); a daily achievement has a Day instead of a time of day.
type bellRow struct {
	ID    string `json:"id"`
	Kind  string `json:"kind"` // down | milestone | busy | mention | answer | signup | sale | goal | alert
	Site  string `json:"site"` // the site's id; empty for what belongs to the installation
	At    int64  `json:"at"`
	Day   string `json:"day,omitempty"` // YYYY-MM-DD, the site's time: set for what is kept by the day
	Count int64  `json:"count,omitempty"`
	// Down: Ended is when the site answered again (nil while it is down).
	Ended *int64 `json:"ended,omitempty"`
	// Sale: the net amount in minor units.
	Amount   int64   `json:"amount,omitempty"`
	Currency string  `json:"currency,omitempty"`
	Exponent int     `json:"exponent,omitempty"`
	What     string  `json:"what,omitempty"` // sale: new | upgrade | renewal | sale; busy: spike | surge; answer: seen | dropped | paused; alert: the alert's kind
	Visitors int64   `json:"visitors,omitempty"`
	Factor   float64 `json:"factor,omitempty"`
	Source   string  `json:"source,omitempty"` // busy: who sent them; mention: where it was posted (hn | ph | news)
	Host     string  `json:"host,omitempty"`   // mention: the host that can bring visits
	Text     string  `json:"text,omitempty"`   // mention: its title; answer: the question; goal: the goal's name
	Engine   string  `json:"engine,omitempty"`
	First    bool    `json:"first,omitempty"`
	// Goal and signup: the visitor who reached it last (base 36, as the journey takes it) and the second they did.
	Visitor string `json:"visitor,omitempty"`
	Seen    int64  `json:"seen,omitempty"`
	// Goal and signup: the goal's own key, the value Explore narrows by. For the goals row it is the one reached last.
	Goal string `json:"goal,omitempty"`
	// Goals: the day's goals with their counts, the one reached last first.
	Goals []bellGoal `json:"goals,omitempty"`
	// Mention: the post's own address.
	Link string `json:"link,omitempty"`
	// Milestone: the row as the milestone page tells it.
	Milestone *sqlite.Milestone `json:"milestone,omitempty"`
	// Found is when the bell first had the row, for what is told at the time it happened and found later (a mention).
	Found int64 `json:"-"`
}

// bellGoal is one goal's count in the day's goals row, and when it was last reached (unix seconds).
type bellGoal struct {
	Goal  string `json:"goal"`
	Name  string `json:"name,omitempty"`
	Count int64  `json:"count"`
	Last  int64  `json:"last"`
	// Out and Why say whether the goal stands out today and why (the one rule of the standsout package); Usual is a usual day.
	standsout.Verdict
	// Quiet: this person wants to hear of the goal only when it stands out.
	Quiet bool `json:"quiet,omitempty"`
	// Page: reached by seeing a page, not by an event the site sends.
	Page bool `json:"page,omitempty"`
}

// bellCache keeps each person's complete list for bellKeep, and shares one build among the requests that ask for it at once.
type bellCache struct {
	mu     sync.Mutex
	m      map[string]bellEntry
	flight map[string]*bellFlight
}

type bellEntry struct {
	at   time.Time
	rows []bellRow
}

type bellFlight struct {
	done    chan struct{}
	rows    []bellRow
	partial bool
}

// build answers from the cache, else from the build already running for this key, else runs `make` itself. A partial list
// (some source could not be read) is never kept.
func (c *bellCache) build(ctx context.Context, key string, now time.Time, produce func() ([]bellRow, bool)) ([]bellRow, bool, error) {
	c.mu.Lock()
	if e, ok := c.m[key]; ok && now.Sub(e.at) < bellKeep && !now.Before(e.at) {
		c.mu.Unlock()
		return e.rows, false, nil
	}
	if f, ok := c.flight[key]; ok {
		c.mu.Unlock()
		select {
		case <-f.done:
			return f.rows, f.partial, nil
		case <-ctx.Done():
			return nil, false, ctx.Err()
		}
	}
	f := &bellFlight{done: make(chan struct{})}
	if c.flight == nil {
		c.flight = map[string]*bellFlight{}
	}
	c.flight[key] = f
	c.mu.Unlock()
	f.rows, f.partial = produce()
	c.mu.Lock()
	delete(c.flight, key)
	if !f.partial {
		if c.m == nil {
			c.m = map[string]bellEntry{}
		}
		for k, e := range c.m {
			if now.Sub(e.at) >= bellKeep {
				delete(c.m, k)
			}
		}
		c.m[key] = bellEntry{at: now, rows: f.rows}
	}
	c.mu.Unlock()
	close(f.done)
	return f.rows, f.partial, nil
}

// bellList is the person's list for the bell: from the cache, else built. The third value is false when the request is gone.
func (a *API) bellList(r *http.Request, p principal) ([]bellRow, bool, bool) {
	all, err := a.Ctl.ListSites(r.Context(), p.account)
	if err != nil {
		return nil, false, false
	}
	sites := visible(p, all)
	ids := make([]string, len(sites))
	for i, s := range sites {
		ids[i] = s.ID
	}
	sort.Strings(ids)
	now := a.Now()
	key := p.account + "|" + p.user.ID + "|" + strings.Join(ids, ",")
	// Built apart from the request: a tab that goes away does not leave a half-read list behind, and the build is bounded.
	ctx, cancel := context.WithTimeout(context.WithoutCancel(r.Context()), bellTimeout)
	defer cancel()
	req := r.Clone(ctx)
	quiet, qerr := a.Ctl.GoalQuiet(r.Context(), p.user.ID)
	if qerr != nil {
		quiet = nil
	}
	rows, partial, err := a.bell.build(r.Context(), key, now, func() ([]bellRow, bool) { return a.bellRows(req, p.account, sites, now, quiet) })
	return rows, partial, err == nil
}

// bellItem is a row with whether this person has read it, from the same list the web bell keeps.
type bellItem struct {
	bellRow
	Read bool `json:"read"`
}

// bellFeed is GET /api/v1/me/notifications. `partial` says a source could not be read: the list is what could be, and the
// dashboard keeps the list it has rather than replace it with a shorter one. Each row says whether it was read (the one
// read list of /me/bell-read), so a phone and a browser show the same unread.
func (a *API) bellFeed(w http.ResponseWriter, r *http.Request) {
	p := principalOf(r)
	if p.user == nil {
		fail(w, http.StatusForbidden, "the bell belongs to a person, not an API key")
		return
	}
	rows, partial, ok := a.bellList(r, p)
	if !ok {
		if r.Context().Err() == nil {
			fail(w, http.StatusInternalServerError, "could not read the bell")
		}
		return
	}
	// The first list this person is given: they are told, once, so what is already behind them is not a burst of unread.
	// It is kept per team: a team the person joins later starts read too.
	seedKey := "bell_seeded:" + p.user.ID + ":" + p.account
	_, seeded, _ := a.Ctl.Meta(r.Context(), seedKey)
	first := !seeded && !partial
	if first {
		_ = a.Ctl.SetMeta(r.Context(), seedKey, "1")
	}
	done := map[string]bool{}
	if ids, err := a.Ctl.BellRead(r.Context(), p.user.ID); err == nil {
		for _, id := range ids {
			done[id] = true
		}
	}
	upto, _ := a.Ctl.BellReadUpto(r.Context(), p.user.ID, p.account)
	out := make([]bellItem, len(rows))
	for i, x := range rows {
		out[i] = bellItem{bellRow: x, Read: isRead(x, done, upto)}
	}
	w.Header().Set("Cache-Control", "private, no-store")
	writeJSON(w, http.StatusOK, map[string]any{"user": p.user.ID, "account": p.account, "notifications": out, "partial": partial, "first": first})
}

// settled is the time from which a row can be called read by the time alone: when nothing more can come to it. A row kept by the
// day, and one of an hour (a busy hour, a sale hour), is told at the start of its period but is still taking in until the end;
// a mention is told at its post's time, but the bell had it only when it was found; a site that is down, and a surge, are read
// by id only, since they can reach the bell after the time they began.
func (x bellRow) settled() int64 {
	switch {
	case x.Kind == "down" && x.Ended == nil, x.Kind == "busy" && x.What == "surge":
		// Still going, or told when it began and found later: read only by its id, never by the time.
		return math.MaxInt64
	case x.Day != "":
		return x.At + 86400
	case x.Kind == "sale", x.Kind == "busy" && x.What == "spike":
		return x.At + 3600
	case x.Ended != nil:
		return max(x.At, *x.Ended)
	}
	return max(x.At, x.Found)
}

// isRead: marked one by one, or settled by the time everything was marked read up to.
func isRead(x bellRow, marked map[string]bool, upto int64) bool {
	return marked[x.ID] || (upto > 0 && x.settled() <= upto)
}

// unsettled is the ids of the rows the time `upto` cannot vouch for yet.
func unsettled(rows []bellRow, upto int64) []string {
	var out []string
	for _, x := range rows {
		if x.settled() > upto {
			out = append(out, x.ID)
		}
	}
	return out
}

// bellRows puts the sites' week together: one list, in the one order (at, then id). The second value is true when a source could not be read.
func (a *API) bellRows(r *http.Request, account string, sites []sqlite.SiteRow, now time.Time, quiet map[string]bool) ([]bellRow, bool) {
	ctx := r.Context()
	from := now.Unix() - bellDays*86400
	var (
		mu      sync.Mutex
		rows    = []bellRow{}
		partial atomic.Bool
	)
	add := func(more []bellRow) {
		mu.Lock()
		rows = append(rows, more...)
		mu.Unlock()
	}
	byID := map[string]sqlite.SiteRow{}
	ids := make([]string, 0, len(sites))
	for _, s := range sites {
		byID[s.ID] = s
		ids = append(ids, s.ID)
	}
	if list, err := a.Ctl.AccountIncidents(ctx, account, from, incidentsPeriod); err != nil {
		partial.Store(true)
	} else {
		for _, x := range list {
			if _, mine := byID[x.Site]; !mine || x.Kind != "down" || (x.StartedAt < from && x.EndedAt != nil) {
				continue
			}
			add([]bellRow{{ID: "down:" + x.ID, Kind: "down", Site: x.Site, At: x.StartedAt, Ended: x.EndedAt}})
		}
	}
	if fires, err := a.Ctl.AlertFiresSince(ctx, ids, from); err != nil {
		partial.Store(true)
	} else {
		for _, f := range fires {
			// A stopped site is the down row, a spike the busy row and a customer the sale row: only what has no row of its own is told here.
			if f.Kind == "threshold" || f.Kind == "disk" {
				add([]bellRow{{ID: "alert:" + strconv.FormatInt(f.ID, 10), Kind: "alert", Site: f.Site, At: f.At, What: f.Kind}})
			}
		}
	}
	if days, err := a.Ctl.HostBusyDays(ctx, ids, bellHostMin, now); err != nil {
		partial.Store(true)
	} else {
		add(hostRows(days))
	}
	var g errgroup.Group
	g.SetLimit(bellSites)
	for _, s := range sites {
		g.Go(func() error {
			list, ok := a.bellSite(r, s, now, from, quiet)
			if !ok {
				partial.Store(true)
			}
			add(list)
			return nil
		})
	}
	_ = g.Wait()
	if a.AnswersOn() {
		if paused, ok, _ := a.Ctl.Meta(ctx, sqlite.AnswerPausedAtKey); ok && a.answersPaused(r) {
			if at, _ := strconv.ParseInt(paused, 10, 64); at >= from && at <= now.Unix() {
				add([]bellRow{{ID: "answer:paused:" + time.Unix(at, 0).UTC().Format("2006-01"), Kind: "answer", What: "paused", At: at}})
			}
		}
	}
	sort.SliceStable(rows, func(i, j int) bool {
		if rows[i].At != rows[j].At {
			return rows[i].At > rows[j].At
		}
		return rows[i].ID < rows[j].ID
	})
	// A site that is down stays in the list however much has happened since: only the rest is cut.
	out := make([]bellRow, 0, min(len(rows), bellMax))
	kept, goals := 0, 0
	for _, x := range rows {
		if x.Kind == "down" && x.Ended == nil {
			out = append(out, x)
		} else if x.Kind == "goal" {
			if goals < bellGoalMax {
				out = append(out, x)
				goals++
			}
		} else if kept < bellMax {
			out = append(out, x)
			kept++
		}
	}
	return out, partial.Load()
}

// bellHostMin is how many refused events from one hostname, in one day, make the bell say so.
const bellHostMin = 20

// hostRows tells, once per host and week, that a site is being sent visits from a hostname it refuses: the notice is the first
// such day of the week, so it keeps its id and its place as more come. `days` are oldest first.
func hostRows(days []sqlite.RejectedHost) []bellRow {
	seen := map[string]bool{}
	var out []bellRow
	for _, d := range days {
		at, err := time.Parse(time.DateOnly, d.Day)
		if err != nil {
			continue
		}
		year, week := at.ISOWeek()
		id := "host:" + d.Site + ":" + d.Host + ":" + strconv.Itoa(year) + "-W" + strconv.Itoa(week)
		if seen[id] {
			continue
		}
		seen[id] = true
		out = append(out, bellRow{ID: id, Kind: "alert", What: "host", Site: d.Site, At: at.Unix(), Day: d.Day, Host: d.Host, Count: int64(min(d.N, math.MaxInt64))})
	}
	return out
}

// nullWriter takes what parse would answer a client with: here it only matters that it failed.
type nullWriter struct{ h http.Header }

func (w *nullWriter) Header() http.Header         { return w.h }
func (w *nullWriter) Write(b []byte) (int, error) { return len(b), nil }
func (w *nullWriter) WriteHeader(int)             {}

// bellSite is what one site's stores say of the week.
func (a *API) bellSite(r *http.Request, s sqlite.SiteRow, now time.Time, from int64, quiet map[string]bool) ([]bellRow, bool) {
	ctx := r.Context()
	loc, err := time.LoadLocation(s.Timezone)
	if err != nil {
		loc = time.UTC
	}
	var out []bellRow
	ok := true
	hour := func(t string) (int64, bool) {
		at, err := time.ParseInLocation("2006-01-02T15:04", t, loc)
		return at.Unix(), err == nil && at.Unix() >= from-3600 && at.Unix() <= now.Unix()
	}
	surgeHours := map[int64]bool{}
	if list, err := a.Ctl.SurgesBetween(ctx, s.ID, from, now.Unix()+1); err != nil {
		ok = false
	} else {
		for _, x := range list {
			surgeHours[x.Started/3600] = true
			out = append(out, bellRow{ID: "busy:surge:" + x.ID, Kind: "busy", What: "surge", Site: s.ID, At: x.Started, Visitors: x.Online, Factor: moments.Round(x.Factor()), Source: x.Why.SourceValue})
		}
	}
	if a.MentionsOn {
		if list, err := a.Ctl.Mentions(ctx, s.ID, from, now.Unix()+1, 50); err != nil {
			ok = false
		} else {
			for _, m := range list {
				out = append(out, bellRow{ID: "mention:" + strconv.FormatInt(m.ID, 10), Kind: "mention", Site: s.ID, At: m.PostedAt, Found: m.FoundAt, Source: m.Source, Host: m.Host, Text: m.Title, Link: m.URL})
			}
		}
	}
	if a.AnswersOn() {
		if list, err := a.Ctl.AnswerChangesIn(ctx, s.ID, from, 50); err != nil {
			ok = false
		} else {
			for _, c := range list {
				out = append(out, bellRow{ID: "answer:" + c.Engine + ":" + strconv.FormatInt(c.QuestionID, 10) + ":" + strconv.FormatInt(c.At, 10), Kind: "answer", What: c.Kind, Site: s.ID, At: c.At, Engine: c.Engine, Text: c.Question, First: c.FirstEver})
			}
		}
	}
	if on, err := a.Ctl.MilestonesOn(ctx, s.ID); err != nil {
		ok = false
	} else if on {
		if list, _, err := a.visibleMilestones(r, s.ID); err != nil {
			ok = false
		} else {
			since := now.In(loc).AddDate(0, 0, -bellDays).Format("2006-01-02")
			for _, m := range list {
				day, err := time.ParseInLocation("2006-01-02", m.Day, loc)
				if m.Quiet || m.Day < since || err != nil {
					continue
				}
				m := m
				out = append(out, bellRow{ID: "mile:" + s.ID + ":" + m.Kind + ":" + m.Step, Kind: "milestone", Site: s.ID, At: day.Unix(), Day: m.Day, Milestone: &m})
			}
		}
	}
	q := a.Query()
	if q == nil {
		return out, false
	}
	// The period is the bell's own: nothing the client sent reaches the report or its cache.
	v := url.Values{}
	v.Set("from", now.In(loc).AddDate(0, 0, -bellDays).Format("2006-01-02"))
	v.Set("to", now.In(loc).Format("2006-01-02"))
	v.Set("bucket", "hour")
	req := r.Clone(ctx)
	req.URL.RawQuery = v.Encode()
	ask := a.parse(&nullWriter{h: http.Header{}}, req, s.ID, true)
	if ask == nil {
		return out, false
	}
	p := ask.Params
	p.Daily, p.Deep, p.Sales = false, false, p.Revenue
	for _, m := range a.spikesOf(req, q, p, loc, ask.Live) {
		if at, ok := hour(m.T); ok && !surgeHours[at/3600] {
			out = append(out, bellRow{ID: "busy:spike:" + s.ID + ":" + m.T, Kind: "busy", What: "spike", Site: s.ID, At: at, Visitors: m.Visitors, Factor: m.Factor, Source: m.Referrer})
		}
	}
	if res, err := a.cachedReport(req, q, p); err != nil {
		ok = false
	} else if res.Money != nil {
		for _, m := range salesOf(res) {
			if at, ok := hour(m.T); ok {
				out = append(out, bellRow{ID: "sale:" + s.ID + ":" + m.T, Kind: "sale", Site: s.ID, At: at, Count: m.Count, Amount: m.Amount, Currency: res.Money.Currency, Exponent: res.Money.Exponent, What: m.What})
			}
		}
	}
	if p.Goals {
		names := a.goalNames(ctx, s.ID)
		// A site that does not tell visitors apart (or whose setting cannot be read) names none.
		cfg, cfgErr := a.Ctl.SiteConfig(ctx, s.ID)
		named := cfgErr == nil && !cfg.ConsentFree
		pages := pageGoals(ctx, a, s.ID)
		hist, lasts, siteFirst, firsts, herr := a.goalHistory(ctx, q, s.ID, p.TZ, from, now, pages)
		if herr != nil {
			ok = false
		}
		if list, err := q.GoalHours(ctx, s.ID, p.TZ, time.Unix(from, 0).UTC(), now.UTC(), 2000); err != nil {
			ok = false
		} else {
			// One row per site per day for all its goals, at the time of the latest one; a signup keeps its own row. The id
			// carries how many goals have a count today, so it is unread again when a new goal first counts, not on every count.
			type day struct {
				goals  []bellGoal
				signup *bellRow
				last   int64
				seen   int64
				who    uint64
				key    string
			}
			days := map[string]*day{}
			var order []string
			for _, g := range list {
				if _, ok := hour(g.Hour); !ok {
					continue
				}
				d := g.Hour[:min(len(g.Hour), 10)]
				x := days[d]
				if x == nil {
					x = &day{}
					days[d] = x
					order = append(order, d)
				}
				if p.SignupGoal != "" && g.Goal == p.SignupGoal {
					if x.signup == nil {
						x.signup = &bellRow{ID: "signup:" + s.ID + ":" + d, Kind: "signup", Site: s.ID, Text: g.Goal, Goal: g.Goal}
					}
					x.signup.Count += g.Count
					if g.Last >= x.signup.Seen {
						x.signup.Seen, x.signup.At = g.Last, g.Last
						if named && g.Visitor != 0 {
							x.signup.Visitor = strconv.FormatUint(g.Visitor, 36)
						}
					}
					continue
				}
				name := g.Goal
				if n := names[g.Goal]; n != "" {
					name = n
				}
				found := false
				for i := range x.goals {
					if x.goals[i].Goal == g.Goal {
						x.goals[i].Count += g.Count
						x.goals[i].Last = max(x.goals[i].Last, g.Last)
						found = true
					}
				}
				if !found {
					x.goals = append(x.goals, bellGoal{Goal: g.Goal, Name: name, Count: g.Count, Last: g.Last})
				}
				if g.Last >= x.last {
					x.last, x.key = g.Last, g.Goal
					x.seen, x.who = g.Last, g.Visitor
				}
			}
			// A page goal counts like any other: the days it was reached, each at the time of the latest.
			isPage := map[string]bool{}
			for _, g := range pages {
				isPage[strings.TrimSpace(g.Name)] = true
			}
			if herr == nil {
				bellFrom := time.Unix(from, 0).In(loc).Format(time.DateOnly)
				for goal, byDay := range hist {
					if !isPage[goal] {
						continue
					}
					for d, n := range byDay {
						if n == 0 || d < bellFrom {
							continue
						}
						x := days[d]
						if x == nil {
							x = &day{}
							days[d] = x
							order = append(order, d)
						}
						last := lasts[goal][d]
						x.goals = append(x.goals, bellGoal{Goal: goal, Name: goal, Count: n, Last: last, Page: true})
						if last >= x.last {
							x.last, x.key, x.seen, x.who = last, goal, 0, 0
						}
					}
				}
				sort.Strings(order)
			}
			for _, d := range order {
				x := days[d]
				if x.signup != nil {
					out = append(out, *x.signup)
				}
				if len(x.goals) == 0 {
					continue
				}
				sort.SliceStable(x.goals, func(i, j int) bool { return x.goals[i].Last > x.goals[j].Last })
				// The id is of every goal the day has, so what a person keeps quiet never makes the row unread again.
				id := "goal:" + s.ID + ":" + d + ":" + strconv.Itoa(len(x.goals))
				day, derr := time.ParseInLocation(time.DateOnly, d, loc)
				kept := x.goals[:0:0]
				for _, g := range x.goals {
					if herr == nil && derr == nil {
						g.Verdict = standsout.Judge(standsout.In{Count: g.Count, Days: 1, History: standsout.History(hist[g.Goal], time.Date(day.Year(), day.Month(), day.Day(), 0, 0, 0, 0, time.UTC)), Seen: firsts[g.Goal] > 0 && firsts[g.Goal] < day.Unix(), Known: siteFirst > 0 && siteFirst < day.Unix()})
					}
					g.Quiet = quiet[sqlite.QuietKey(s.ID, g.Goal)]
					if g.Quiet && !g.Out {
						continue
					}
					kept = append(kept, g)
				}
				if len(kept) == 0 {
					continue
				}
				x.goals = kept
				row := bellRow{ID: id, Kind: "goal", Site: s.ID, At: x.last, Day: d, Goal: x.key, Goals: x.goals}
				if row.At == 0 && derr == nil {
					// A row has a time of its own whatever the store knew: the day's start.
					row.At = day.Unix()
				}
				for _, g := range x.goals {
					row.Count += g.Count
				}
				if named && x.who != 0 {
					row.Seen, row.Visitor = x.seen, strconv.FormatUint(x.who, 36)
				}
				out = append(out, row)
			}
		}
	}
	return out, ok
}

// goalHistory reads what the rule needs of a site's goals for the bell's week: each goal's count on each day (the week and the
// window before it), when each was first reached, and when the site's first event was.
func (a *API) goalHistory(ctx context.Context, q *query.Q, site, tz string, from int64, now time.Time, pages []query.Group) (map[string]map[string]int64, map[string]map[string]int64, int64, map[string]int64, error) {
	loc := locOf(tz)
	since := time.Unix(from, 0).In(loc).AddDate(0, 0, -standsout.Window-1)
	rows, err := q.GoalDays(ctx, query.Params{Site: site, TZ: tz, To: now.UTC()}, time.Date(since.Year(), since.Month(), since.Day(), 0, 0, 0, 0, loc).UTC(), pages)
	if err != nil {
		return nil, nil, 0, nil, err
	}
	days, lasts := map[string]map[string]int64{}, map[string]map[string]int64{}
	for _, d := range rows {
		if days[d.Goal] == nil {
			days[d.Goal], lasts[d.Goal] = map[string]int64{}, map[string]int64{}
		}
		days[d.Goal][d.Day] += d.Count
		lasts[d.Goal][d.Day] = max(lasts[d.Goal][d.Day], d.Last)
	}
	firsts, siteFirst, err := q.GoalFirsts(ctx, site, pages)
	return days, lasts, siteFirst, firsts, err
}
