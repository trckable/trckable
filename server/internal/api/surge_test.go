package api

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/trckable/trckable/server/internal/event"
	"github.com/trckable/trckable/server/internal/query"
	"github.com/trckable/trckable/server/internal/surge"
)

// usualWeeks writes what a Tuesday noon usually looks like: per visitors in
// every five minutes of that hour, for the four weeks before the rig's now.
// It returns the last event id used.
func (g *rig) usualWeeks(t *testing.T, per int) uint64 {
	t.Helper()
	var id uint64
	hour := time.Date(2026, 9, 22, 12, 0, 0, 0, time.UTC)
	for w := 1; w <= 4; w++ {
		for b := 0; b < 12; b++ {
			for v := 0; v < per; v++ {
				id++
				at := hour.AddDate(0, 0, -7*w).Add(time.Duration(b)*5*time.Minute + time.Minute)
				g.event(t, event.Event{Kind: event.KindPageview, EventID: id, TS: at.UnixMilli(), Visitor: uint64(1000 + v), Pageview: id, Path: "/", Channel: "Direct"})
			}
		}
	}
	return id
}

// A crowd arrives: n people in the last five minutes, from one source, on one page.
func (g *rig) crowd(t *testing.T, id uint64, n, fromFacebook int, now time.Time) uint64 {
	t.Helper()
	for v := 0; v < n; v++ {
		id++
		e := event.Event{Kind: event.KindPageview, EventID: id, TS: now.Add(-time.Duration(30+v) * time.Second).UnixMilli(), Visitor: uint64(5000 + v), Pageview: id, Path: "/", Channel: "Direct", Country: "DE"}
		if v < fromFacebook {
			e.Path, e.Channel, e.RefHost, e.Country = "/blog/launch-post", "Social", "l.facebook.com", "US"
		}
		g.event(t, e)
	}
	return id
}

// surgeOf asks what the dashboard asks. The first ask of a minute starts the
// look in the background and is answered from the last one, so it waits for the
// look to end and asks again.
func surgeOf(t *testing.T, g *rig, c *http.Client) map[string]any {
	t.Helper()
	ask := func() map[string]any {
		code, out := do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/surge", "")
		if code != http.StatusOK {
			t.Fatalf("surge: %d %v", code, out)
		}
		s, _ := out["surge"].(map[string]any)
		return s
	}
	ask()
	g.waitLook(t, g.site)
	return ask()
}

// waitLook waits for the look at a site that is under way, if any.
func (g *rig) waitLook(t *testing.T, site string) {
	t.Helper()
	deadline := time.Now().Add(10 * time.Second)
	for g.api.looks.get(site).done != nil {
		if time.Now().After(deadline) {
			t.Fatal("the look at the site never ended")
		}
		time.Sleep(2 * time.Millisecond)
	}
}

// A crowd of 16 against a usual of 5: it is a surge, it says who sent most of
// them (Facebook, with how many that source usually has), the page and the
// jump, it is recorded as a moment, and it is told to the alert hook once.
func TestSurgeIsFoundAndExplained(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	told := &atomic.Int32{}
	g.api.OnSurge = func(surge.Surge) { told.Add(1) }
	id := g.usualWeeks(t, 5)
	now := g.advance(0)
	id = g.crowd(t, id, 16, 10, now)
	g.waitApplied(t, id)

	s := surgeOf(t, g, c)
	if s == nil {
		t.Fatal("no surge for 16 online against a usual of 5")
	}
	if s["online"] != float64(16) || s["usual"] != float64(5) || s["times"] != 3.2 {
		t.Fatalf("numbers: %v", s)
	}
	why, _ := s["why"].(map[string]any)
	if why["source"] != "Facebook" || why["source_n"] != float64(10) || why["source_dim"] != "referrer" || why["source_value"] != "l.facebook.com" {
		t.Fatalf("source: %v", why)
	}
	if why["page"] != "/blog/launch-post" || why["page_n"] != float64(10) {
		t.Fatalf("page: %v", why)
	}
	if why["country"] != nil && why["country"] != "US" {
		t.Fatalf("country: %v", why)
	}
	if why["before"] != float64(0) || why["minutes"] != float64(15) {
		t.Fatalf("the jump: %v", why)
	}
	// Facebook never sent anyone at this hour before.
	if why["source_usual"] != float64(0) {
		t.Fatalf("usual from Facebook: %v", why["source_usual"])
	}

	// How it went: twelve slices of the last hour, the crowd all in the last one.
	story, _ := s["story"].(map[string]any)
	series, _ := story["series"].([]any)
	if len(series) != 12 || story["now"] != float64(16) || story["peak"] != float64(16) {
		t.Fatalf("story: %v", story)
	}
	if want := float64(now.Add(-5 * time.Minute).Unix()); story["start"] != want {
		t.Fatalf("it began in the last slice: %v, want %v", story["start"], want)
	}

	// Asked again, the same surge, and told once.
	if again := surgeOf(t, g, c); again == nil || again["id"] != s["id"] {
		t.Fatalf("again: %v", again)
	}
	g.advance(time.Minute)
	if again := surgeOf(t, g, c); again == nil || again["id"] != s["id"] {
		t.Fatalf("a minute later: %v", again)
	}
	time.Sleep(50 * time.Millisecond)
	if told.Load() != 1 {
		t.Fatalf("told %d times", told.Load())
	}

	// A moment on the chart, "Surge from Facebook".
	day := "2026-09-22"
	code, _, body := get(t, c, g.srv.URL+"/api/v1/sites/"+g.site+"/moments?bucket=hour&from="+day+"&to="+day)
	if code != http.StatusOK || !strings.Contains(body, `"kind":"surge"`) || !strings.Contains(body, `"text":"Facebook"`) || !strings.Contains(body, `"referrer":"l.facebook.com"`) || !strings.Contains(body, `"t":"2026-09-22T12:00"`) {
		t.Fatalf("moments: %d %s", code, body)
	}
	if latest, _ := g.ctl.LatestSurge(context.Background(), g.site); latest == nil || latest.Online != 16 || latest.Why.Source != "Facebook" {
		t.Fatalf("kept: %+v", latest)
	}
}

// The small-site guard: 2 becoming 4, or 9 against one, is not a surge;
// and a site with no history has no usual to be above.
func TestSmallSitesAndNewSitesDoNotSurge(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	id := g.usualWeeks(t, 1)
	now := g.advance(0)
	id = g.crowd(t, id, 9, 9, now)
	g.waitApplied(t, id)
	if s := surgeOf(t, g, c); s != nil {
		t.Fatalf("nine people against one is not busier: %v", s)
	}

	h := newRig(t)
	d := client()
	h.setup(t, d)
	id = h.crowd(t, 0, 30, 20, h.advance(0))
	h.waitApplied(t, id)
	if s := surgeOf(t, h, d); s != nil {
		t.Fatalf("a site with no earlier weeks has no usual: %v", s)
	}
}

// It ends when it is no longer busier than usual, and a second
// crowd within three hours is not another surge.
func TestSurgeEndsAndDoesNotRepeatWithinThreeHours(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	id := g.usualWeeks(t, 5)
	id = g.crowd(t, id, 16, 10, g.advance(0))
	g.waitApplied(t, id)
	if surgeOf(t, g, c) == nil {
		t.Fatal("no surge")
	}
	// Ten minutes on, nobody is left online (their events are older than five minutes).
	g.advance(10 * time.Minute)
	if s := surgeOf(t, g, c); s != nil {
		t.Fatalf("still on with nobody online: %v", s)
	}
	if latest, _ := g.ctl.LatestSurge(context.Background(), g.site); latest == nil || latest.Ended == 0 {
		t.Fatalf("the end is kept: %+v", latest)
	}
	// The moment is still there once it is over, with its own window drawn from the stored events.
	latest, _ := g.ctl.LatestSurge(context.Background(), g.site)
	code, out := do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/surges/near?t="+strconv.FormatInt(latest.Started+60, 10), "")
	one, _ := out["surge"].(map[string]any)
	story, _ := one["story"].(map[string]any)
	series, _ := story["series"].([]any)
	if code != http.StatusOK || one["id"] != latest.ID || one["ended"] == float64(0) || len(series) < 4 || story["peak"] != float64(16) || story["start"] != float64(latest.Started) {
		t.Fatalf("an ended moment: %d %v", code, out)
	}
	if code, _ := do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/surges/near?t=5", ""); code != http.StatusNotFound {
		t.Fatalf("an unknown moment: %d", code)
	}
	// Another crowd, 20 minutes after the first began: inside the cooldown.
	now := g.advance(0)
	for v := 0; v < 16; v++ {
		id++
		g.event(t, event.Event{Kind: event.KindPageview, EventID: id, TS: now.Add(-time.Duration(20+v) * time.Second).UnixMilli(), Visitor: uint64(9000 + v), Pageview: id, Path: "/", Channel: "Direct"})
	}
	g.waitApplied(t, id)
	g.advance(time.Minute)
	if s := surgeOf(t, g, c); s != nil {
		t.Fatalf("a second surge inside three hours: %v", s)
	}
}

// Fifty dashboards polling one site's surge at once start one look between
// them, and none of them waits for it: they are answered from the last look
// (nothing yet) while it is blocked, and from its result once it is done.
func TestFiftyPollsShareOneLookAndNeverWaitForIt(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	var runs atomic.Int32
	release := make(chan struct{})
	g.api.surgeCompute = func(ctx context.Context, site string) (*surge.Surge, *surge.Story, bool) {
		runs.Add(1)
		<-release
		return &surge.Surge{ID: "sg_1", Site: site, Started: g.advance(0).Unix(), Online: 40, Usual: 10}, nil, true
	}
	url := g.srv.URL + "/api/v1/sites/" + g.site + "/surge"
	var wg sync.WaitGroup
	slowest := make(chan time.Duration, 50)
	for i := 0; i < 50; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			start := time.Now()
			code, out := do(t, c, "GET", url, "")
			slowest <- time.Since(start)
			if code != http.StatusOK || out["surge"] != nil {
				t.Errorf("a poll during the look: %d %v", code, out)
			}
		}()
	}
	wg.Wait()
	close(slowest)
	for d := range slowest {
		// 50ms is the brief; the polls of a loaded test machine get a little more room.
		if d > 500*time.Millisecond {
			t.Fatalf("a poll waited %v for a look that was blocked", d)
		}
	}
	// One more, alone and well inside the 50ms the dashboard is promised.
	start := time.Now()
	do(t, c, "GET", url, "")
	if d := time.Since(start); d > 50*time.Millisecond {
		t.Fatalf("a poll while the look is blocked took %v", d)
	}
	close(release)
	g.waitLook(t, g.site)
	if n := runs.Load(); n != 1 {
		t.Fatalf("the look ran %d times for 51 polls", n)
	}
	_, out := do(t, c, "GET", url, "")
	if s, _ := out["surge"].(map[string]any); s == nil || s["id"] != "sg_1" {
		t.Fatalf("after the look: %v", out)
	}
	if n := runs.Load(); n != 1 {
		t.Fatalf("a poll within the minute looked again: %d", n)
	}
	// A minute on, the next poll renews it once more, and the alert loop's own
	// ask joins that look instead of starting another.
	g.advance(surgeFresh)
	blocked := make(chan struct{})
	g.api.surgeCompute = func(ctx context.Context, site string) (*surge.Surge, *surge.Story, bool) {
		runs.Add(1)
		<-blocked
		return nil, nil, true
	}
	do(t, c, "GET", url, "")
	got := make(chan *surge.Surge, 1)
	go func() { got <- g.api.CheckSurge(context.Background(), g.site) }()
	time.Sleep(20 * time.Millisecond)
	close(blocked)
	if s := <-got; s != nil {
		t.Fatalf("the alert loop after the surge ended: %v", s)
	}
	if n := runs.Load(); n != 2 {
		t.Fatalf("the poll and the alert loop looked %d times between them", n-1)
	}
}

// A look that could not be made keeps the last one, and is not asked again in
// a hurry; one that is long past is no longer shown.
func TestAFailedLookKeepsTheLastAndAnOldOneIsNotShown(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	url := g.srv.URL + "/api/v1/sites/" + g.site + "/surge"
	var runs atomic.Int32
	ok := true
	g.api.surgeCompute = func(ctx context.Context, site string) (*surge.Surge, *surge.Story, bool) {
		runs.Add(1)
		if !ok {
			return nil, nil, false
		}
		return &surge.Surge{ID: "sg_1", Site: site, Started: g.advance(0).Unix(), Online: 40, Usual: 10}, nil, true
	}
	shown := func() bool {
		do(t, c, "GET", url, "")
		g.waitLook(t, g.site)
		_, out := do(t, c, "GET", url, "")
		return out["surge"] != nil
	}
	if !shown() {
		t.Fatal("no surge from a good look")
	}
	ok = false
	g.advance(surgeFresh)
	if !shown() || runs.Load() != 2 {
		t.Fatalf("a failed look should keep the last (looks: %d)", runs.Load())
	}
	do(t, c, "GET", url, "")
	g.waitLook(t, g.site)
	if runs.Load() != 2 {
		t.Fatalf("a failed look was asked again at once: %d", runs.Load())
	}
	g.advance(surgeStale)
	if shown() {
		t.Fatal("a look five minutes old is still shown")
	}
}

// An answer that has to wait for the analytics store for too long is the busy
// shape (a moment to wait), never a 500.
func TestABusyStoreAnswersWithAMomentToWait(t *testing.T) {
	w := httptest.NewRecorder()
	if !readBusy(w, fmt.Errorf("busier: %w", query.ErrBusy)) {
		t.Fatal("ErrBusy is not answered as busy")
	}
	if w.Code != http.StatusGatewayTimeout || w.Header().Get("Retry-After") == "" {
		t.Fatalf("busy answer: %d %v", w.Code, w.Header())
	}
	if readBusy(httptest.NewRecorder(), errors.New("broken")) || readBusy(httptest.NewRecorder(), nil) {
		t.Fatal("something that is not busy was answered as busy")
	}
	w = httptest.NewRecorder()
	reportFail(w, query.ErrBusy)
	if w.Code != http.StatusGatewayTimeout || w.Header().Get("Retry-After") == "" {
		t.Fatalf("a report that found the store busy: %d %v", w.Code, w.Header())
	}
}

// A page load asks who is signed in while writers have used up the write pool
// and one holds the write lock: it is answered from the read pool, at once.
func TestMeIsAnsweredWhileWritersHoldThePool(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	ctx := context.Background()
	if code, _ := do(t, c, "GET", g.srv.URL+"/api/v1/me", ""); code != http.StatusOK { // the hourly "last seen" is written here
		t.Fatalf("me: %d", code)
	}
	for range 3 {
		conn, err := g.ctl.DB.Conn(ctx)
		if err != nil {
			t.Fatal(err)
		}
		defer conn.Close()
	}
	tx, err := g.ctl.DB.BeginTx(ctx, nil)
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback()
	if _, err := tx.ExecContext(ctx, `UPDATE meta SET value = value WHERE key = 'x'`); err != nil {
		t.Fatal(err)
	}
	start := time.Now()
	code, out := do(t, c, "GET", g.srv.URL+"/api/v1/me", "")
	if code != http.StatusOK || out["email"] != "me@site.com" {
		t.Fatalf("me while the write pool is used up: %d %v", code, out)
	}
	if took := time.Since(start); took > time.Second {
		t.Fatalf("me waited %v for the writers", took)
	}
}
