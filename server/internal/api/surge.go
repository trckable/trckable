package api

import (
	"context"
	"log/slog"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/trckable/trckable/server/internal/auth"
	"github.com/trckable/trckable/server/internal/busier"
	"github.com/trckable/trckable/server/internal/moments"
	"github.com/trckable/trckable/server/internal/query"
	"github.com/trckable/trckable/server/internal/surge"
)

// A site far busier than usual right now (internal/surge, judged by internal/busier): the dashboard asks
// about it every minute while it is open, and the server's alert loop asks
// for the sites nobody has open. Whoever sees one begin records it (as a
// moment on the chart) and tells OnSurge, once: the book of surges is shared.

// surgeAnswer is what GET /api/v1/sites/{site}/surge sends: the surge that is
// on now, or none.
type surgeAnswer struct {
	Surge *surgeOut `json:"surge"`
}

type surgeOut struct {
	surge.Surge
	Times float64 `json:"times"` // the peak against the usual, as the dashboard says it (2.6)
	// Story is how it went (the shape of the last hour, when it began, who is
	// there), worked out with the look and kept as long as it.
	Story *surge.Story `json:"story,omitempty"`
}

// A look at a site is worked out once a minute, in the background, by whoever
// asks first (a dashboard, or the alert loop): everyone else, and every
// dashboard polling meanwhile, is told what the last look found. The queries
// behind it scan the site's events, so a busy site must never make them run
// once per request.
const (
	surgeFresh       = time.Minute      // a look is reused this long
	surgeRetry       = 10 * time.Second // after a look that failed, not asked again sooner
	surgeStale       = 5 * time.Minute  // a look older than this is no longer shown
	surgeLookTimeout = 30 * time.Second // one look gives up after this
)

// surgeLook is what is known about one site's surge.
type surgeLook struct {
	at    time.Time     // when the last successful look began
	tried time.Time     // when the last look began, well or not
	surge *surge.Surge  // the surge it found, or nil
	story *surge.Story  // how it went, with the surge
	done  chan struct{} // open while a look is running
}

type surgeLooks struct {
	mu sync.Mutex
	by map[string]*surgeLook
}

// ask is what is known about site, and, when that is out of date, the channel
// that closes when the look renewing it ends; begin is true for the one caller
// who must run that look.
func (l *surgeLooks) ask(site string, now time.Time) (known surgeLook, wait chan struct{}, begin bool) {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.by == nil {
		l.by = map[string]*surgeLook{}
	}
	e := l.by[site]
	if e == nil {
		e = &surgeLook{}
		l.by[site] = e
	}
	known = *e
	if e.done != nil {
		return known, e.done, false
	}
	within := func(t time.Time, d time.Duration) bool { return !t.IsZero() && !now.Before(t) && now.Sub(t) < d }
	if within(e.at, surgeFresh) || within(e.tried, surgeRetry) {
		return known, nil, false
	}
	e.done = make(chan struct{})
	return known, e.done, true
}

func (l *surgeLooks) get(site string) surgeLook {
	l.mu.Lock()
	defer l.mu.Unlock()
	if e := l.by[site]; e != nil {
		return *e
	}
	return surgeLook{}
}

// finish keeps what a look found (nothing, when it failed: the last look stays) and lets its waiters go.
func (l *surgeLooks) finish(site string, began time.Time, s *surge.Surge, story *surge.Story, ok bool) {
	l.mu.Lock()
	defer l.mu.Unlock()
	e := l.by[site]
	e.tried = began
	if ok {
		e.at, e.surge, e.story = began, s, story
	}
	close(e.done)
	e.done = nil
}

// surgeNow answers from the last look: never a query of its own, so a
// dashboard polling it costs the store nothing. A site not looked at yet has
// no surge until its first look ends.
func (a *API) surgeNow(w http.ResponseWriter, r *http.Request) {
	site := r.PathValue("site")
	if a.Query() == nil {
		w.Header().Set("Retry-After", "2")
		fail(w, http.StatusServiceUnavailable, "analytics store warming up")
		return
	}
	a.init()
	now := a.Now()
	known, _, begin := a.looks.ask(site, now)
	if begin {
		go a.look(site)
	}
	out := surgeAnswer{}
	if s := known.surge; s != nil && s.ID != "" && !known.at.IsZero() && now.Sub(known.at) < surgeStale {
		out.Surge = &surgeOut{Surge: *s, Times: moments.Round(s.Factor()), Story: known.story}
	}
	w.Header().Set("Cache-Control", "private, no-store")
	writeJSON(w, http.StatusOK, out)
}

// CheckSurge looks at a site (a look in the last minute is reused, one under
// way is joined) and returns the surge that is on, or nil.
func (a *API) CheckSurge(ctx context.Context, site string) *surge.Surge {
	a.init()
	if a.Query() == nil {
		return nil
	}
	known, wait, begin := a.looks.ask(site, a.Now())
	if wait == nil {
		return known.surge
	}
	if begin {
		go a.look(site) //nolint:gosec // the look outlives this caller on purpose: others join it
	}
	select {
	case <-wait:
		return a.looks.get(site).surge
	case <-ctx.Done():
		return known.surge
	}
}

// look runs the look ask handed out, to its end.
func (a *API) look(site string) {
	began := a.Now()
	var s *surge.Surge
	var story *surge.Story
	ok := false
	defer func() {
		if p := recover(); p != nil {
			slog.Error("surge look failed", "site", site, "panic", p)
		}
		a.looks.finish(site, began, s, story, ok)
	}()
	ctx, cancel := context.WithTimeout(context.Background(), surgeLookTimeout)
	defer cancel()
	go func() {
		select {
		case <-a.stopping:
			cancel()
		case <-ctx.Done():
		}
	}()
	run := a.surgeCompute
	if run == nil {
		run = a.computeSurge
	}
	s, story, ok = run(ctx, site)
}

// computeSurge looks at a site now: who is online, what is usual, whether that
// is a surge beginning, going on or over, and for one that is on, how it went.
// ok is false when the store could not answer: the last look then stands.
func (a *API) computeSurge(ctx context.Context, site string) (cur *surge.Surge, story *surge.Story, ok bool) {
	q := a.Query()
	if q == nil {
		return nil, nil, false
	}
	now := a.Now()
	if !a.surges.Known(site) {
		latest, _ := a.Ctl.LatestSurge(ctx, site)
		a.surges.Seed(site, latest)
	}
	online, err := q.Online(ctx, site, now)
	if err != nil {
		return nil, nil, false
	}
	read := surge.Reading{Online: online}
	loc, _ := time.LoadLocation(a.Ctl.SiteZone(ctx, site))
	if loc == nil {
		loc = time.UTC
	}
	// Under Plus people nothing can be busier than usual, unless a surge is on
	// and may be ending: the usual is only worked out when it could matter.
	if online >= busier.Plus || a.surges.Active(site) {
		if read.Usual, read.Busy, err = a.busierUsual(ctx, q, site, now, loc, online); err != nil {
			return nil, nil, false
		}
	}
	act, s := a.surges.Step(site, now, read)
	switch act {
	case surge.Start:
		s = a.nameSurge(ctx, q, site, now, loc, s)
		if s == nil {
			return nil, nil, true
		}
		if a.OnSurge != nil {
			go a.OnSurge(*s)
		}
	case surge.Keep:
		if s.Online == online && s.ID != "" {
			_ = a.Ctl.SaveSurge(ctx, *s) // a new peak
		}
	case surge.End:
		_ = a.Ctl.SaveSurge(ctx, *s)
		return nil, nil, true
	}
	if s != nil && s.ID != "" {
		story = a.surgeStory(ctx, q, site, now, *s)
	}
	return s, story, true
}

// nameSurge asks who the people online are, gives the surge its reasons and
// keeps it. Without an answer it is still a surge, with no reasons.
func (a *API) nameSurge(ctx context.Context, q *query.Q, site string, now time.Time, loc *time.Location, s *surge.Surge) *surge.Surge {
	var why surge.Why
	var hosts []string
	if w, err := q.SurgeWho(ctx, site, now); err == nil {
		why, hosts = surge.Build(seenOf(w), int(query.SurgeAhead/time.Minute))
		if why.Source != "" {
			why.SourceUsual, _ = q.SurgeUsualFrom(ctx, site, now, loc, hosts)
		}
	}
	named := a.surges.Name(site, auth.Token("surge_", 8), why)
	if named == nil {
		return nil
	}
	_ = a.Ctl.SaveSurge(ctx, *named) // kept for the chart and the report; the surge is told either way
	return named
}

func seenOf(w *query.SurgeWho) surge.Seen {
	list := func(in []query.SurgeCount) []surge.Count {
		out := make([]surge.Count, len(in))
		for i, c := range in {
			out[i] = surge.Count{Value: c.Value, N: c.N}
		}
		return out
	}
	return surge.Seen{Online: w.Online, Before: w.Before, Hosts: list(w.Hosts), Channels: list(w.Channels),
		Pages: list(w.Pages), Countries: list(w.Countries), Campaigns: list(w.Campaigns), Devices: list(w.Devices)}
}

// surgeMoments are the surges that began in the period, as moments: the chart
// shows each where it happened, "Surge from Facebook".
func (a *API) surgeMoments(r *http.Request, site string, p query.Params, loc *time.Location) []moments.Moment {
	list, err := a.Ctl.SurgesBetween(r.Context(), site, p.From.Unix(), p.To.Unix())
	if err != nil {
		return nil
	}
	var out []moments.Moment
	for _, s := range list {
		at := time.Unix(s.Started, 0).In(loc)
		hour := time.Date(at.Year(), at.Month(), at.Day(), at.Hour(), 0, 0, 0, time.UTC).Format("2006-01-02T15:04")
		m := moments.Moment{T: bucketKey(hour, p.Bucket), Kind: "surge", Visitors: s.Online, Factor: moments.Round(s.Factor()), Text: s.Why.Source}
		switch s.Why.SourceDim {
		case "referrer":
			m.Referrer = s.Why.SourceValue
		case "channel":
			m.Channel = s.Why.SourceValue
		}
		out = append(out, m)
	}
	return out
}

// surgeStory tells how the surge went, from the last hour's counts; with no
// answer there is no story, and the card tells the rest without it.
func (a *API) surgeStory(ctx context.Context, q *query.Q, site string, now time.Time, s surge.Surge) *surge.Story {
	series, err := q.SurgeSeries(ctx, site, now)
	if err != nil {
		return nil
	}
	who, err := q.SurgeWho(ctx, site, now)
	if err != nil {
		return nil
	}
	story := surge.BuildStory(series, now, func(n int64) bool { return busier.Judge(n, s.Usual, s.Usual > 0) == busier.Busier }, seenOf(who))
	return &story
}

// surgeWindow is how much of the stored events a past busy moment shows on
// each side: ten minutes before it began and ten minutes after it ended.
const surgeWindow = 10 * time.Minute

// surgeSame is how far apart (seconds) two accounts of one busy moment may say it began.
const surgeSame = 15 * 60

// surgeNear is GET /api/v1/sites/{site}/surges/near?t=<unix>: the busy moment
// that began at t (a notice names it by when it began), over or not, with its
// chart drawn from the stored events around it.
func (a *API) surgeNear(w http.ResponseWriter, r *http.Request) {
	site := r.PathValue("site")
	q := a.Query()
	if q == nil {
		w.Header().Set("Retry-After", "2")
		fail(w, http.StatusServiceUnavailable, "analytics store warming up")
		return
	}
	at, err := strconv.ParseInt(r.URL.Query().Get("t"), 10, 64)
	if err != nil {
		fail(w, http.StatusBadRequest, "t must be unix seconds")
		return
	}
	s, err := a.Ctl.SurgeNear(r.Context(), site, at, surgeSame)
	if err != nil {
		fail(w, http.StatusInternalServerError, "could not read the busy moment")
		return
	}
	if s == nil {
		fail(w, http.StatusNotFound, "no such busy moment")
		return
	}
	out := surgeAnswer{Surge: &surgeOut{Surge: *s, Times: moments.Round(s.Factor())}}
	now := a.Now()
	from := time.Unix(s.Started, 0).Add(-surgeWindow)
	to := now
	if s.Ended > 0 {
		to = time.Unix(s.Ended, 0).Add(surgeWindow)
		if to.After(now) {
			to = now
		}
	}
	// Whole slices, ending on a slice edge from the start of the window.
	to = from.Add(to.Sub(from) / surgeBucket * surgeBucket)
	if series, err := q.SurgeSeriesBetween(r.Context(), site, from, to); err == nil && len(series) > 1 {
		st := surge.BuildPastStory(series, to, s.Started)
		out.Surge.Story = &st
	}
	w.Header().Set("Cache-Control", "private, no-store")
	writeJSON(w, http.StatusOK, out)
}

const surgeBucket = 5 * time.Minute
