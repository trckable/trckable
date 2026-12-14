package api

import (
	"math/rand"
	"net/http"
	"sort"
	"strconv"
	"testing"
	"time"

	"github.com/trckable/trckable/server/internal/event"
	"github.com/trckable/trckable/server/internal/query"
)

// Live mode's numbers are the events' own, counted again here by hand from
// the very events the test wrote: per-minute pageviews, visitors now and
// the 30 minutes before, channels, who is on the site and what they last saw.
func TestLiveNowIsExact(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	now := g.advance(25*time.Second + 400*time.Millisecond) // not on a whole minute
	rnd := rand.New(rand.NewSource(7))                      //nolint:gosec // seeded so the test data is repeatable, not security
	channels := []string{"Search", "Social", "", "AI", "Referral"}
	paths := []string{"/", "/pricing", "/docs", "/blog/x"}
	var evs []event.Event
	for i := 1; i <= 400; i++ {
		kind := event.KindPageview
		switch r := rnd.Intn(10); {
		case r == 0:
			kind = event.KindGoal
		case r < 3:
			kind = event.KindEngagement
		}
		// 70 minutes back to now, a few from before the window's edges.
		at := now.Add(-time.Duration(rnd.Int63n(int64(70 * time.Minute))))
		e := event.Event{Kind: kind, EventID: uint64(i), TS: at.UnixMilli(), Visitor: uint64(1 + rnd.Intn(60)), Pageview: uint64(i), //nolint:gosec // Intn never returns a negative number
			Path: paths[rnd.Intn(len(paths))], Channel: channels[rnd.Intn(len(channels))], Country: "DE"}
		if kind == event.KindGoal {
			e.Goal = "signup"
		}
		evs = append(evs, e)
		g.event(t, e)
	}
	// One right on now: the window includes its end.
	evs = append(evs, event.Event{Kind: event.KindPageview, EventID: 401, TS: now.UnixMilli(), Visitor: 99, Pageview: 401, Path: "/now", Channel: "Email"})
	g.event(t, evs[len(evs)-1])
	g.waitApplied(t, 401)

	code, out := do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/now", "")
	if code != 200 {
		t.Fatalf("now: %d %v", code, out)
	}

	// By hand.
	ms := now.UnixMilli()
	start := now.Truncate(time.Minute).Add(-29 * time.Minute).UnixMilli()
	minutes := make([]float64, 30)
	cur, prev, online := map[uint64]bool{}, map[uint64]bool{}, map[uint64]bool{}
	type firstView struct {
		ts      int64
		channel string
	}
	first := map[uint64]firstView{} // each visitor counts once, under the channel of their first page in the half hour
	type row struct {
		ts, last int64
		path     string
		visitor  uint64
		seq      int
	}
	latest := map[uint64]*row{}
	for i, e := range evs {
		if e.TS > ms {
			continue
		}
		if e.TS >= ms-5*60_000 {
			online[e.Visitor] = true
		}
		if e.Kind != event.KindPageview && e.Kind != event.KindGoal {
			continue
		}
		// The list looks back a day, so every page or goal here counts.
		if r := latest[e.Visitor]; r == nil || e.TS > r.ts || e.TS == r.ts && i > r.seq {
			latest[e.Visitor] = &row{ts: e.TS, path: e.Path, visitor: e.Visitor, seq: i}
		}
		if e.Kind != event.KindPageview {
			continue
		}
		if e.TS >= start {
			minutes[(e.TS-start)/60_000]++
		}
		switch {
		case e.TS >= ms-30*60_000:
			cur[e.Visitor] = true
			if f, ok := first[e.Visitor]; !ok || e.TS < f.ts {
				first[e.Visitor] = firstView{ts: e.TS, channel: e.Channel}
			}
		case e.TS >= ms-60*60_000:
			prev[e.Visitor] = true
		}
	}
	var rows []*row
	for v := range online {
		r := latest[v]
		if r == nil { // only other events: a placeholder row at their last event
			r = &row{ts: 0, visitor: v, path: ""}
			latest[v] = r
			for _, e := range evs {
				if e.Visitor == v && e.TS <= ms && e.TS > r.ts {
					r.ts = e.TS
				}
			}
		}
		for _, e := range evs {
			if e.Visitor == v && e.TS <= ms && e.TS > r.last {
				r.last = e.TS
			}
		}
		rows = append(rows, r)
	}
	sort.Slice(rows, func(i, j int) bool {
		if rows[i].last != rows[j].last {
			return rows[i].last > rows[j].last
		}
		if rows[i].ts != rows[j].ts {
			return rows[i].ts > rows[j].ts
		}
		return rows[i].visitor < rows[j].visitor
	})

	if out["at"] != float64(ms) || out["start"] != float64(start) {
		t.Fatalf("at %v start %v, want %d %d", out["at"], out["start"], ms, start)
	}
	got := out["minutes"].([]any)
	if len(got) != 30 {
		t.Fatalf("%d minutes", len(got))
	}
	for i := range minutes {
		if got[i] != minutes[i] {
			t.Fatalf("minute %d: %v, want %v (all %v vs %v)", i, got[i], minutes[i], got, minutes)
		}
	}
	for v := range online {
		cur[v] = true // whoever is online is in the half hour, whatever their event was
	}
	byChannel := map[string]int{}
	for v := range cur {
		ch := first[v].channel
		if ch == "" {
			ch = "Direct"
		}
		byChannel[ch]++
	}
	total := 0
	if out["visitors"] != float64(len(cur)) || out["previous"] != float64(len(prev)) || out["online"] != float64(len(online)) {
		t.Fatalf("visitors %v previous %v online %v, want %d %d %d", out["visitors"], out["previous"], out["online"], len(cur), len(prev), len(online))
	}
	sources := out["sources"].([]any)
	if len(sources) != len(byChannel) {
		t.Fatalf("sources %v, want %d channels", sources, len(byChannel))
	}
	last := 1 << 30
	for _, s := range sources {
		m := s.(map[string]any)
		n := int(m["visitors"].(float64))
		if n != byChannel[m["channel"].(string)] || n > last {
			t.Fatalf("sources %v, want %v", sources, byChannel)
		}
		last = n
		total += n
	}
	if float64(total) != out["visitors"] {
		t.Fatalf("the sources add up to %d, the half hour has %v visitors", total, out["visitors"])
	}
	recent := out["recent"].([]any)
	if len(recent) != len(rows) {
		t.Fatalf("%d on the site, want %d", len(recent), len(rows))
	}
	for i, r := range rows {
		m := recent[i].(map[string]any)
		if m["ts"] != float64(r.ts) || m["last"] != float64(r.last) || m["path"] != r.path || m["visitor"] != strconv.FormatUint(r.visitor, 36) {
			t.Fatalf("row %d: %v, want %+v", i, m, *r)
		}
	}
}

// Journeys have no switch, so every row carries the visitor id even when an
// old client asks to turn them off; with revenue off there is no money. A
// share link has no Live.
func TestLiveNowFollowsModulesAndAccess(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	base := g.srv.URL + "/api/v1/sites/" + g.site
	g.event(t, event.Event{Kind: event.KindPageview, EventID: 1, TS: g.now.UnixMilli(), Visitor: 5, Path: "/"})
	g.waitApplied(t, 1)

	visitorOf := func() any {
		t.Helper()
		code, out := do(t, c, "GET", base+"/now", "")
		if code != 200 {
			t.Fatalf("now: %d %v", code, out)
		}
		if _, ok := out["revenue"]; ok {
			t.Fatalf("revenue with no payments: %v", out)
		}
		return out["recent"].([]any)[0].(map[string]any)["visitor"]
	}
	if v := visitorOf(); v != "5" {
		t.Fatalf("journeys: visitor %v", v)
	}
	if code, _ := do(t, c, "PUT", base+"/modules/journeys", `{"enabled":false}`, csrf, "1"); code != 200 {
		t.Fatal("journeys off")
	}
	if v := visitorOf(); v != "5" {
		t.Fatalf("journeys asked off: visitor %v, want 5 (no switch)", v)
	}

	// A share session is no way in.
	_, sh := do(t, c, "POST", base+"/shares", `{"name":"x","revenue":true}`, csrf, "1")
	url := sh["url"].(string)
	anon := client()
	if code, _ := do(t, anon, "POST", g.srv.URL+"/api/v1/share/open", `{"token":"`+url[len(url)-26:]+`"}`); code != 200 {
		t.Fatal("open share")
	}
	if code, _ := do(t, anon, "GET", base+"/now", ""); code != http.StatusUnauthorized {
		t.Fatalf("a share link read Live: %d", code)
	}
}

// Answers are reused for two seconds, but never past a new visit.
func TestLiveNowCacheFollowsCommits(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	url := g.srv.URL + "/api/v1/sites/" + g.site + "/now"
	visitors := func() float64 {
		t.Helper()
		code, out := do(t, c, "GET", url, "")
		if code != 200 {
			t.Fatalf("now: %d %v", code, out)
		}
		return out["visitors"].(float64)
	}
	if n := visitors(); n != 0 {
		t.Fatalf("visitors %v", n)
	}
	g.event(t, event.Event{Kind: event.KindPageview, EventID: 1, TS: g.now.UnixMilli(), Visitor: 1, Path: "/"})
	g.waitApplied(t, 1)
	if n := visitors(); n != 1 {
		t.Fatalf("visitors %v after a visit: the cache held the old answer", n)
	}
	// Two seconds on, the minute window moves even with nothing new.
	g.advance(31 * time.Minute)
	if n := visitors(); n != 0 {
		t.Fatalf("visitors %v half an hour later", n)
	}
}

// The list holds everyone Online counts: a visitor whose page was opened long
// ago and who is still active is listed with that page, one with no page in
// the day at all gets a placeholder, an idle one is neither listed nor counted.
func TestLiveNowListsEveryoneOnline(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	now := g.advance(time.Second)
	ms := now.UnixMilli()
	min := int64(60_000)
	evs := []event.Event{
		// 1: page 2 hours ago, engaged a minute ago.
		{Kind: event.KindPageview, EventID: 1, TS: ms - 120*min, Visitor: 1, Pageview: 1, Path: "/old"},
		{Kind: event.KindEngagement, EventID: 2, TS: ms - min, Visitor: 1, Pageview: 1, Path: "/old"},
		// 2: only an engagement event, no page or goal at all.
		{Kind: event.KindEngagement, EventID: 3, TS: ms - 2*min, Visitor: 2, Pageview: 3, Path: "/x"},
		// 3: a page 20 minutes ago, idle since.
		{Kind: event.KindPageview, EventID: 4, TS: ms - 20*min, Visitor: 3, Pageview: 4, Path: "/idle"},
		// 4: a fresh page.
		{Kind: event.KindPageview, EventID: 5, TS: ms - 10_000, Visitor: 4, Pageview: 5, Path: "/new"},
	}
	for _, e := range evs {
		g.event(t, e)
	}
	g.waitApplied(t, 5)
	code, out := do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/now", "")
	if code != 200 {
		t.Fatalf("now: %d %v", code, out)
	}
	recent := out["recent"].([]any)
	if out["online"] != float64(3) || len(recent) != 3 {
		t.Fatalf("online %v, %d rows: %v", out["online"], len(recent), recent)
	}
	if _, more := out["more"]; more {
		t.Fatalf("more with room to spare: %v", out)
	}
	series := out["online_minutes"].([]any)
	if len(series) != len(out["minutes"].([]any)) || series[len(series)-1] != out["online"] {
		t.Fatalf("online_minutes %v does not end on online %v", series, out["online"])
	}
	want := []struct{ visitor, kind, path string }{{"4", "pageview", "/new"}, {"1", "pageview", "/old"}, {"2", "active", ""}}
	for i, w := range want {
		m := recent[i].(map[string]any)
		path, _ := m["path"].(string)
		if m["visitor"] != strconv.FormatUint(func() uint64 { n, _ := strconv.ParseUint(w.visitor, 10, 64); return n }(), 36) || m["kind"] != w.kind || path != w.path {
			t.Fatalf("row %d: %v, want %+v", i, m, w)
		}
	}
}

// A page left open sends an engagement report each minute (the tracker's
// "still here"): the visitor stays online, and it adds no page view, no
// visit and no second visitor.
func TestLiveNowStillHereKeepsOnlineWithoutViews(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	now := g.advance(time.Second)
	ms := now.UnixMilli()
	min := int64(60_000)
	g.event(t, event.Event{Kind: event.KindPageview, EventID: 1, TS: ms - 20*min, Visitor: 1, Pageview: 1, Path: "/open"})
	g.waitApplied(t, 1)
	_, out := do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/now", "")
	if out["online"] != float64(0) {
		t.Fatalf("online %v before any ping", out["online"])
	}
	for i := int64(0); i < 3; i++ {
		g.event(t, event.Event{Kind: event.KindEngagement, EventID: uint64(2 + i), TS: ms - (2-i)*min, Visitor: 1, Pageview: 1, Path: "/open", EngagedMs: uint32(18+i) * 60_000})
	}
	g.waitApplied(t, 4)
	code, out := do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/now", "")
	if code != 200 {
		t.Fatalf("now: %d %v", code, out)
	}
	if out["online"] != float64(1) || out["visitors"] != float64(1) {
		t.Fatalf("online %v, visitors %v", out["online"], out["visitors"])
	}
	var views float64
	for _, m := range out["minutes"].([]any) {
		views += m.(float64)
	}
	if views != 1 {
		t.Fatalf("page views %v after the pings, want 1", views)
	}
}

// Someone whose page was opened before the half hour and who is still pinging is online, so the half hour counts them
// too: Online is never more than the half hour's visitors.
func TestLiveNowOnlineIsNeverMoreThanTheHalfHour(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	now := g.advance(time.Second)
	ms := now.UnixMilli()
	min := int64(60_000)
	g.event(t, event.Event{Kind: event.KindPageview, EventID: 1, TS: ms - 40*min, Visitor: 1, Pageview: 1, Path: "/open"})
	g.event(t, event.Event{Kind: event.KindEngagement, EventID: 2, TS: ms - min, Visitor: 1, Pageview: 1, Path: "/open", EngagedMs: 39 * 60_000})
	g.waitApplied(t, 2)
	_, out := do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/now", "")
	if out["online"] != float64(1) || out["visitors"].(float64) < out["online"].(float64) {
		t.Fatalf("online %v, visitors %v", out["online"], out["visitors"])
	}
}

// Past NowRows the list stops and says how many it left out, so the count on
// the tile is always the list plus more.
func TestLiveNowCapSaysHowManyMore(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	now := g.advance(time.Second)
	total := query.NowRows + 7
	for i := 1; i <= total; i++ {
		g.event(t, event.Event{Kind: event.KindPageview, EventID: uint64(i), TS: now.UnixMilli() - int64(i)*1000, Visitor: uint64(i), Pageview: uint64(i), Path: "/"}) //nolint:gosec // small positive counter
	}
	g.waitApplied(t, uint64(total)) //nolint:gosec // small positive counter
	code, out := do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/now", "")
	if code != 200 {
		t.Fatalf("now: %d %v", code, out)
	}
	rows := len(out["recent"].([]any))
	if out["online"] != float64(total) || rows != query.NowRows || out["more"] != float64(7) {
		t.Fatalf("online %v rows %d more %v", out["online"], rows, out["more"])
	}
}

// Today so far counts the site's day from midnight, and sets it against the
// same weekday a week ago up to the same time of day.
func TestLiveNowTodaySoFar(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	now := g.advance(time.Minute)
	day := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	week := 7 * 24 * time.Hour
	early := day.Add(30 * time.Second).UnixMilli()
	nowMs := now.UnixMilli()
	evs := []event.Event{
		// Today: visitor 1 twice (one visitor), visitor 2 just now.
		{Kind: event.KindPageview, EventID: 1, TS: early, Visitor: 1, Pageview: 1, Path: "/"},
		{Kind: event.KindPageview, EventID: 2, TS: nowMs - 5_000, Visitor: 1, Pageview: 2, Path: "/a"},
		{Kind: event.KindPageview, EventID: 3, TS: nowMs - 1_000, Visitor: 2, Pageview: 3, Path: "/a"},
		// Last week: 3 visitors by the same time, 1 more after it.
		{Kind: event.KindPageview, EventID: 4, TS: early - week.Milliseconds(), Visitor: 11, Pageview: 4, Path: "/"},
		{Kind: event.KindPageview, EventID: 5, TS: early - week.Milliseconds() + 1_000, Visitor: 12, Pageview: 5, Path: "/"},
		{Kind: event.KindPageview, EventID: 6, TS: nowMs - week.Milliseconds() - 1_000, Visitor: 13, Pageview: 6, Path: "/"},
		{Kind: event.KindPageview, EventID: 7, TS: day.Add(-week).Add(23*time.Hour + 59*time.Minute).UnixMilli(), Visitor: 14, Pageview: 7, Path: "/"},
	}
	for _, e := range evs {
		g.event(t, e)
	}
	g.waitApplied(t, 7)
	code, out := do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/now", "")
	if code != 200 {
		t.Fatalf("now: %d %v", code, out)
	}
	today, _ := out["today"].(map[string]any)
	if today == nil {
		t.Fatalf("no today: %v", out)
	}
	if today["visitors"] != float64(2) || today["before"] != float64(3) || today["compare"] != true {
		t.Fatalf("today: %v", today)
	}
	hours, last := today["hours"].([]any), today["last"].([]any)
	if len(hours) != now.Hour()+1 || hours[len(hours)-1] != float64(2) || len(last) != 24 || last[23] != float64(4) {
		t.Fatalf("hours %v, last %v", hours, last)
	}
}

// A visitor first seen today (in the site's zone) is marked new, one first seen on an earlier day is not, and one whose
// first visit is unknown (no first-seen time) is never guessed to be new.
func TestLiveNowMarksVisitorsNewOnlyWhenKnown(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	now := g.advance(time.Minute)
	ms := now.UnixMilli()
	day := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	evs := []event.Event{
		{Kind: event.KindPageview, EventID: 1, TS: ms - 3_000, Visitor: 1, Pageview: 1, Path: "/a", FirstSeen: day.Add(time.Second).UnixMilli()},
		{Kind: event.KindPageview, EventID: 2, TS: ms - 2_000, Visitor: 2, Pageview: 2, Path: "/b", FirstSeen: day.Add(-36 * time.Hour).UnixMilli()},
		{Kind: event.KindPageview, EventID: 3, TS: ms - 1_000, Visitor: 3, Pageview: 3, Path: "/c"},
	}
	for _, e := range evs {
		g.event(t, e)
	}
	g.waitApplied(t, 3)
	code, out := do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/now", "")
	if code != 200 {
		t.Fatalf("now: %d %v", code, out)
	}
	got := map[string]any{}
	for _, r := range out["recent"].([]any) {
		m := r.(map[string]any)
		got[m["path"].(string)] = m["new"]
	}
	if got["/a"] != true || got["/b"] != nil || got["/c"] != nil {
		t.Fatalf("new flags by page: %v, want only /a", got)
	}
}
