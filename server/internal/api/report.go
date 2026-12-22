package api

import (
	"context"
	"fmt"
	"math"
	"net/http"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/trckable/trckable/server/internal/query"
	"github.com/trckable/trckable/server/internal/store/sqlite"
)

// Report serves GET /api/v1/sites/{site}/report
//
//	from, to   YYYY-MM-DD in the site's timezone, inclusive (default: last 30 days)
//	bucket     hour | day | week | month (default: picked from the range length)
//	compare    previous | year | custom (cfrom, cto) | none (default none)
//	f          filters, repeatable: f=channel:Search&f=country:DE (is). f=country!:US is "is not".
//	           The same dimension twice means any of: f=country:DE&f=country:AT
//	segment    a saved segment's id: its filters are added to the f ones
//	sofar      1 = with compare=previous, a period that includes now is compared
//	           with the same elapsed time of the period before, not all of it
//	sincehour  0-23 = count the first day of the period from that hour of the
//	           site's day on, so "people since 09:00" is a count of people, not
//	           a sum of hours
//	hour       0-23 = one hour of the day from..to (which must be one day): the
//	           report of the visits that began in that hour of the site's clock,
//	           so its people are the chart's point for that hour. compare then
//	           reads the same hour a day (or year, or cfrom day) before. 400 for
//	           anything else, and for an hour the clock skipped that day
//	daily      1 = include per-day data for the scrubber
//	deep       1 = also break down exit pages, regions, cities, languages, browser versions and screens (Full mode)
//	limit      rows per breakdown, 1-100 (default 10)
//	tz         override the site's timezone
func (a *API) report(w http.ResponseWriter, r *http.Request) {
	a.reportFor(w, r, r.PathValue("site"), true, nil, true)
}

// asked is one parsed report request: the query parameters turned into
// everything both the JSON report and the CSV export need. They share it so
// that an export can never quietly answer a different question than the page
// it was taken from.
type asked struct {
	Params query.Params
	Prev   *query.Params // the comparison period, if one was asked for
	// PrevFull is the whole period before, set when Prev was cut to the elapsed part
	// (sofar): its buckets are the line a chart draws beyond now.
	PrevFull *query.Params
	Loc      *time.Location
	From     time.Time // local midnight, inclusive
	To       time.Time // local midnight, exclusive
	TZ       string
	Bucket   string
	Live     bool // the range includes today
}

// parse reads the query parameters. On a bad request it writes the error and
// returns nil, so callers can simply return.
func (a *API) parse(w http.ResponseWriter, r *http.Request, siteID string, allowRevenue bool) *asked {
	si, err := a.Ctl.SiteInfo(r.Context(), siteID)
	if err != nil {
		fail(w, http.StatusNotFound, "site not found")
		return nil
	}
	v := r.URL.Query()
	tzName := si.Timezone
	if t := v.Get("tz"); t != "" {
		tzName = t
	}
	loc, err := time.LoadLocation(tzName)
	if err != nil {
		fail(w, http.StatusBadRequest, "unknown timezone")
		return nil
	}
	today := a.Now().In(loc)
	from, to, err := dateRange(v.Get("from"), v.Get("to"), today)
	if err != nil {
		fail(w, http.StatusBadRequest, err.Error())
		return nil
	}
	filters, err := a.filtersOf(r.Context(), siteID, v)
	if err != nil {
		fail(w, http.StatusBadRequest, err.Error())
		return nil
	}
	days := int(to.Sub(from).Hours()/24 + 0.5)
	bucket := v.Get("bucket")
	if bucket == "" {
		switch {
		case days <= 2:
			bucket = "hour"
		case days <= 120:
			bucket = "day"
		case days <= 730:
			bucket = "week"
		default:
			bucket = "month"
		}
	}
	params := query.Params{
		Site: siteID, From: startOfDay(from, loc).UTC(), To: startOfDay(to, loc).UTC(),
		TZ: tzName, Filters: filters, Bucket: bucket, Daily: v.Get("daily") == "1" && days <= 400,
		Deep:     v.Get("deep") == "1",
		Limit:    rowsAsked(v.Get("limit")),
		Currency: si.Currency, Test: v.Get("payments") == "test",
		// Money and goals are read only while their modules are on. Set before
		// the comparison period is derived, so both halves match.
		Revenue: allowRevenue && a.moduleOn(r, siteID, "revenue"),
		Goals:   a.moduleOn(r, siteID, "goals"),
		// Which visit gets the credit. Both halves of a comparison use the
		// same model, so the two periods are read the same way.
		Attribution: attribution(v.Get("attr")),
		Groups:      contentGroups(r.Context(), a, siteID),
		SundayWeeks: sundayWeeks(r.Context(), a, siteID),
		PageGoals:   pageGoals(r.Context(), a, siteID),
	}
	if params.Goals {
		params.SignupGoal = signupGoal(r.Context(), a, siteID, params.PageGoals)
	}

	// One hour of one day: the period becomes that hour, and a comparison the
	// same hour of its day.
	hour := -1
	if hs := v.Get("hour"); hs != "" {
		h, err := strconv.Atoi(hs)
		if err != nil || h < 0 || h > 23 {
			fail(w, http.StatusBadRequest, "hour must be 0 to 23")
			return nil
		}
		if !from.AddDate(0, 0, 1).Equal(to) {
			fail(w, http.StatusBadRequest, "hour needs from and to to be the same day")
			return nil
		}
		hf, ht, ok := hourWindow(from, h)
		if !ok {
			fail(w, http.StatusBadRequest, "that hour does not exist on that day")
			return nil
		}
		hour = h
		params.From, params.To = hf.UTC(), ht.UTC()
		params.Bucket, params.Daily, params.BySession = "hour", false, true
		bucket = "hour"
	}
	// sameHour moves a comparison period of one day onto the hour asked. False
	// for an hour that day did not have: there is nothing to compare with, so
	// no comparison is sent.
	sameHour := func(p *query.Params, day time.Time) bool {
		if hour < 0 {
			return true
		}
		hf, ht, ok := hourWindow(startOfDay(day, loc), hour)
		if !ok {
			return false
		}
		p.From, p.To = hf.UTC(), ht.UTC()
		return true
	}

	var prev, prevFull *query.Params
	switch v.Get("compare") {
	case "previous":
		p := params
		p.From, p.To = previousStart(from, to, loc).UTC(), params.From
		if !sameHour(&p, previousStart(from, to, loc)) {
			break
		}
		// A period still running is told against the same stretch of the one
		// before (today at 14:00 against yesterday up to 14:00), not all of it.
		if v.Get("sofar") == "1" {
			p, prevFull = a.soFar(params, p)
		}
		p.Daily = false
		prev = &p
	case "year":
		p := params
		p.From, p.To = startOfDay(from.AddDate(-1, 0, 0), loc).UTC(), startOfDay(to.AddDate(-1, 0, 0), loc).UTC()
		if !sameHour(&p, from.AddDate(-1, 0, 0)) {
			break
		}
		p.Daily = false
		prev = &p
	case "custom":
		cf, ct, err := dateRange(v.Get("cfrom"), v.Get("cto"), today)
		if err != nil {
			fail(w, http.StatusBadRequest, "compare range: "+err.Error())
			return nil
		}
		p := params
		p.From, p.To, p.Daily = startOfDay(cf, loc).UTC(), startOfDay(ct, loc).UTC(), false
		if hour >= 0 {
			if !cf.AddDate(0, 0, 1).Equal(ct) {
				fail(w, http.StatusBadRequest, "compare range: an hour compares with one day")
				return nil
			}
			if !sameHour(&p, cf) {
				break
			}
		}
		prev = &p
	}

	// The first day counted from an hour on (the comparison period, if any,
	// is already fixed above and keeps its whole days).
	if h, err := strconv.Atoi(v.Get("sincehour")); err == nil && h > 0 && h < 24 && hour < 0 {
		f := from.In(loc)
		params.From = time.Date(f.Year(), f.Month(), f.Day(), h, 0, 0, 0, loc).UTC()
	}

	return &asked{
		Params: params, Prev: prev, PrevFull: prevFull, Loc: loc, From: from, To: to,
		TZ: tzName, Bucket: bucket,
		Live: !to.Before(startOfDay(today, loc)),
	}
}

// rowsAsked reads ?limit=: how many rows each breakdown lists, up to the 100 a
// report can carry. Nothing, or something else, is the default (the engine's 10).
func rowsAsked(s string) int {
	n, err := strconv.Atoi(s)
	if err != nil || n < 1 || n > 100 {
		return 0
	}
	return n
}

// reportFor builds the report for one site. allowRevenue is how a public share
// hides money: not by leaving it out of the page, but by never asking for it,
// so the number is not in the answer at all. allowOnline does the same for the
// count of visitors now. share is the link the report is read through, nil for
// a signed-in reader: what the link does not show is left out the same way
// (sharescope.go).
func (a *API) reportFor(w http.ResponseWriter, r *http.Request, siteID string, allowRevenue bool, share *sqlite.Share, allowOnline bool) {
	q := a.Query()
	if q == nil {
		w.Header().Set("Retry-After", "2")
		fail(w, http.StatusServiceUnavailable, "analytics store warming up")
		return
	}
	ask := a.parse(w, r, siteID, allowRevenue)
	if ask == nil {
		return
	}
	if share != nil && !publicReport(w, ask, *share) {
		return
	}
	params, prev, loc, live := ask.Params, ask.Prev, ask.Loc, ask.Live && allowOnline
	from, to, tzName, bucket := ask.From, ask.To, ask.TZ, ask.Bucket

	// The period, the one it is compared with and who is online now are
	// independent reads: they run side by side, so the report takes as long
	// as its slowest part rather than the sum of all three.
	var (
		wg       sync.WaitGroup
		pr       *query.Result
		prErr    error
		online   int64
		onlineOK bool
	)
	if prev != nil {
		wg.Add(1)
		go func() {
			defer wg.Done()
			pr, prErr = a.cachedReport(r, q, *prev)
		}()
	}
	// The whole period before, for the chart's dashed line to run its full length while the
	// figures stay against the elapsed part. A finished day is cached after its first read.
	var full *query.Result
	if ask.PrevFull != nil {
		wg.Add(1)
		go func() {
			defer wg.Done()
			if f, err := a.cachedReport(r, q, *ask.PrevFull); err == nil {
				full = f
			}
		}()
	}
	if live {
		wg.Add(1)
		go func() {
			defer wg.Done()
			n, err := q.Online(r.Context(), siteID, a.Now())
			online, onlineOK = n, err == nil
		}()
	}
	cur, err := a.cachedReport(r, q, params)
	wg.Wait()
	if err != nil {
		reportFail(w, err)
		return
	}
	names := a.goalNames(r.Context(), siteID)
	cur = names.Report(cur, params.PageGoals)
	pr = names.Report(pr, params.PageGoals)
	if share != nil {
		cur, pr = scoped(*share, cur, params.PageGoals), scoped(*share, pr, params.PageGoals)
	}
	out := map[string]any{
		"site": siteID, "timezone": tzName, "bucket": bucket, "attribution": params.Attribution,
		"from": from.Format("2006-01-02"), "to": to.AddDate(0, 0, -1).Format("2006-01-02"),
		"current": cur,
	}
	if prev != nil {
		if prErr != nil {
			reportFail(w, prErr)
			return
		}
		out["previous"] = pr
		if full != nil {
			out["previous_series"] = full.Series
		}
		out["previous_from"] = prev.From.In(loc).Format("2006-01-02")
		// The last day the comparison reaches: the day before the end when it ends at midnight, the same day when it ends part way through one ("so far").
		out["previous_to"] = prev.To.Add(-time.Nanosecond).In(loc).Format("2006-01-02")
	}
	if onlineOK {
		out["online"] = online
	}
	// What was turned away is a count of the whole site: under a filter it
	// would say something else, so it is not offered. Read outside the report
	// cache, which a flush every minute would not invalidate.
	if len(params.Filters) == 0 {
		if b, err := q.Bots(r.Context(), params); err == nil {
			out["bots"] = b
		}
	}
	writeJSON(w, http.StatusOK, out)
}

// dateRange parses inclusive YYYY-MM-DD dates into [from, to+1d) at midnight
// in today's location. Defaults to the last 30 days including today.
func dateRange(fromS, toS string, today time.Time) (time.Time, time.Time, error) {
	loc := today.Location()
	day := func(t time.Time) time.Time { return time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, loc) }
	to := day(today)
	from := to.AddDate(0, 0, -29)
	var err error
	if toS != "" {
		if to, err = time.ParseInLocation("2006-01-02", toS, loc); err != nil {
			return from, to, fmt.Errorf("bad to date %q", toS)
		}
	}
	if fromS != "" {
		if from, err = time.ParseInLocation("2006-01-02", fromS, loc); err != nil {
			return from, to, fmt.Errorf("bad from date %q", fromS)
		}
	}
	if from.After(to) {
		return from, to, fmt.Errorf("from is after to")
	}
	if to.Sub(from) > 20*366*24*time.Hour {
		return from, to, fmt.Errorf("range longer than 20 years")
	}
	return from, to.AddDate(0, 0, 1), nil
}

// soFar cuts the period before (prev) of a period still running (cur) at the
// same elapsed point: today at 14:00 against yesterday up to 14:00. whole is
// the full period before, for a chart's dashed line, or nil when nothing was
// cut. The dashboard's comparison and the cards' are this one calculation.
func (a *API) soFar(cur, prev query.Params) (cut query.Params, whole *query.Params) {
	now := a.Now()
	if el := now.Sub(cur.From); el > 0 && now.Before(cur.To) && prev.From.Add(el).Before(prev.To) {
		full := prev
		full.Daily = false
		whole = &full
		prev.To = prev.From.Add(el)
	}
	return prev, whole
}

// previousStart is where the period just before from..to begins: the same
// number of calendar days back, counted in the site's time zone. Subtracting
// a duration would land an hour off across a clock change, in the middle of
// the night before the period instead of at its midnight.
func previousStart(from, to time.Time, loc *time.Location) time.Time {
	days := int(math.Round(to.Sub(from).Hours() / 24))
	f := from.In(loc)
	return time.Date(f.Year(), f.Month(), f.Day()-days, 0, 0, 0, 0, loc)
}

// hourWindow is the hour h of the local day starting at day, as the chart
// counts it: every moment whose wall clock reads h o'clock. Normally one real
// hour; on the day the clocks go back, the hour that repeats is two. ok is
// false when the clocks skipped that hour. The step is 15 minutes, so zones
// with a half or three-quarter hour offset are found too.
func hourWindow(day time.Time, h int) (from, to time.Time, ok bool) {
	const step = 15 * time.Minute
	t, end := day, day.AddDate(0, 0, 1)
	for ; t.Before(end); t = t.Add(step) {
		if t.In(day.Location()).Hour() == h {
			if !ok {
				from, ok = t, true
			}
			to = t.Add(step)
		} else if ok {
			break
		}
	}
	return from, to, ok
}

func startOfDay(t time.Time, loc *time.Location) time.Time {
	t = t.In(loc)
	return time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, loc)
}

// attribution reads the model a report asks for, defaulting to last touch —
// the visit that closed the sale, which is what most people mean by "where
// this customer came from".
func attribution(v string) string {
	if v == query.FirstTouch {
		return query.FirstTouch
	}
	return query.LastTouch
}

// contentGroups reads the site's sections. They are part of the report's
// cache key, so editing them shows the change at once.
func contentGroups(ctx context.Context, a *API, site string) []query.Group {
	c, err := a.Ctl.SiteConfig(ctx, site)
	if err != nil || len(c.Groups) == 0 {
		return nil
	}
	out := make([]query.Group, 0, len(c.Groups))
	for _, g := range c.Groups {
		out = append(out, query.Group{Name: g.Name, Path: g.Path})
	}
	return out
}

// sundayWeeks is the site's "Week starts on" setting: weekly buckets begin
// on Sunday when it says so.
func sundayWeeks(ctx context.Context, a *API, site string) bool {
	c, err := a.Ctl.SiteConfig(ctx, site)
	return err == nil && c.WeekStart == 0
}

// pageGoals are the site's "a page was seen" goals.
func pageGoals(ctx context.Context, a *API, site string) []query.Group {
	c, err := a.Ctl.SiteConfig(ctx, site)
	if err != nil || len(c.PageGoals) == 0 {
		return nil
	}
	out := make([]query.Group, 0, len(c.PageGoals))
	for _, g := range c.PageGoals {
		out = append(out, query.Group{Name: g.Name, Path: g.Path})
	}
	return out
}

// signupGoal is the goal this site counts as its signup: the one its owner
// picked, none when they said so, else the one that is called a signup.
func signupGoal(ctx context.Context, a *API, site string, pages []query.Group) string {
	c, err := a.Ctl.SiteConfig(ctx, site)
	if err != nil {
		return ""
	}
	switch c.SignupGoal {
	case sqlite.SignupNone:
		return ""
	case "":
		return query.AutoSignup(a.goalNames(ctx, site), pages)
	}
	return c.SignupGoal
}

func cacheKey(p query.Params) string {
	fs := make([]string, len(p.Filters))
	for i, f := range p.Filters {
		fs[i] = f.Dim + "|" + f.Op + "=" + f.Value
	}
	sort.Strings(fs)
	gs := make([]string, 0, len(p.Groups)+len(p.PageGoals))
	for _, g := range p.Groups {
		gs = append(gs, g.Name+"="+g.Path)
	}
	for _, g := range p.PageGoals {
		gs = append(gs, "goal:"+g.Name+"="+g.Path)
	}
	return fmt.Sprintf("%s|%d|%d|%s|%s|%v|%v|%v|%s|%s|%v|%v|%v|%s|%s|%v|%v|%d|%d|%d|%v|%s|%d|%v", p.Site, p.From.Unix(), p.To.Unix(), p.TZ, p.Bucket, p.SundayWeeks, p.Daily, p.Deep, strings.Join(fs, "&"), p.Currency, p.Test, p.Revenue, p.Goals, p.Attribution, strings.Join(gs, "&"), p.Sales, p.SalePages, p.Limit, p.Buyers, p.NewReferrers, p.LinkRevenue, p.SignupGoal, p.Converts, p.BySession)
}

// shareReportRate is how many reports one address may read through one link
// in a minute.
const shareReportRate = 30

// publicReport holds a report read through a share link to what a page
// needs: nothing deep, and nothing of a section the link leaves out. (The
// period is fixed before this, by fixSharePeriod or lockPeriod.) It answers the
// request itself and says false when it refused.
func publicReport(w http.ResponseWriter, ask *asked, sh sqlite.Share) bool {
	if !refuseHiddenFilters(w, sh, ask.Params.Filters, ask.Params.PageGoals) {
		return false
	}
	ask.Params.Deep = false
	if ask.Prev != nil {
		ask.Prev.Deep = false
	}
	return true
}
