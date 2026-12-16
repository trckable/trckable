package api

import (
	"context"
	"net/http"
	"testing"
	"time"

	"github.com/trckable/trckable/server/internal/event"
	"github.com/trckable/trckable/server/internal/store/sqlite"
)

// wrappedYearOf seeds a site's 2026 (the rig's now is September 22): from
// January 10, 3 people a day, 12 on March 3. Most come from Hacker News and
// are in Germany. Five came in 2025, and are not part of this year.
func (g *rig) wrappedYearOf(t *testing.T, from time.Time) uint64 {
	t.Helper()
	var id uint64
	person := uint64(0)
	add := func(at time.Time, host, channel, country string) {
		id++
		person++
		g.event(t, event.Event{Kind: event.KindPageview, EventID: id, TS: at.UnixMilli(), Visitor: 1000 + person, Pageview: id, Path: "/", RefHost: host, Channel: channel, Country: country})
	}
	for d := from; d.Before(time.Date(2026, 9, 22, 0, 0, 0, 0, time.UTC)); d = d.AddDate(0, 0, 1) {
		n := 3
		if d.Month() == time.March && d.Day() == 3 {
			n = 12
		}
		for k := 0; k < n; k++ {
			at := d.Add(time.Duration(9+k) * time.Hour)
			switch {
			case k == 0:
				add(at, "", "Direct", "US")
			default:
				add(at, "news.ycombinator.com", "Social", "DE")
			}
		}
	}
	return id
}

func wrappedOf(t *testing.T, g *rig, c *http.Client, query string) (int, map[string]any) {
	t.Helper()
	return do(t, c, "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/wrapped"+query, "")
}

func TestWrappedNumbersOfASeededYear(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	for k := 0; k < 5; k++ { // last year: not this one's
		g.event(t, event.Event{Kind: event.KindPageview, EventID: uint64(900000 + k), TS: time.Date(2025, 12, 30, 10+k, 0, 0, 0, time.UTC).UnixMilli(), Visitor: uint64(90 + k), Pageview: uint64(900000 + k), Path: "/", Country: "FR"})
	}
	id := g.wrappedYearOf(t, time.Date(2026, 1, 10, 0, 0, 0, 0, time.UTC))
	g.waitApplied(t, id+5)

	code, out := wrappedOf(t, g, c, "")
	if code != http.StatusOK {
		t.Fatalf("%d %v", code, out)
	}
	// January 10 to September 21: 255 days of 3 people, and March 3 had 12.
	people := 255*3 + 9
	if out["year"] != float64(2026) || out["available"] != true || out["start"] != "2026-01-10" || out["people"] != float64(people) {
		t.Fatalf("year: %v", out)
	}
	best, _ := out["best_day"].(map[string]any)
	if best["day"] != "2026-03-03" || best["people"] != float64(12) {
		t.Fatalf("best day: %v", best)
	}
	if out["source"] != "news.ycombinator.com" || out["country"] != "DE" || out["title"] != "steady_builder" {
		t.Fatalf("source, country, title: %v", out)
	}
	series, _ := out["series"].([]any)
	if len(series) != 265 || series[0] != float64(0) || series[9] != float64(3) { // January 1 to September 22 is 265 days
		t.Fatalf("series: %d %v", len(series), series[:11])
	}
	if out["hide_brand"] != false || out["growth"] != nil {
		t.Fatalf("brand, growth: %v", out)
	}
	if ms, _ := out["milestones"].([]any); ms == nil || len(ms) != 0 {
		t.Fatalf("no milestones kept: %v", out["milestones"])
	}
}

func TestWrappedNeedsTwoWeeks(t *testing.T) {
	for _, tc := range []struct {
		from time.Time
		want bool
	}{
		{time.Date(2026, 9, 10, 0, 0, 0, 0, time.UTC), false}, // 13 days with today, the 22nd
		{time.Date(2026, 9, 9, 0, 0, 0, 0, time.UTC), true},   // 14
	} {
		g := newRig(t)
		c := client()
		g.setup(t, c)
		g.waitApplied(t, g.wrappedYearOf(t, tc.from))
		_, out := wrappedOf(t, g, c, "")
		if out["available"] != tc.want || (!tc.want && (out["title"] != nil || out["start"] != nil)) {
			t.Fatalf("from %s: %v", tc.from.Format("2006-01-02"), out)
		}
	}
}

func TestWrappedYearBounds(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	if code, _ := wrappedOf(t, g, c, "?year=2026"); code != http.StatusOK {
		t.Fatalf("this year: %d", code)
	}
	if code, out := wrappedOf(t, g, c, "?year=2025"); code != http.StatusOK || out["year"] != float64(2025) {
		t.Fatalf("the year before: %d %v", code, out)
	}
	for _, q := range []string{"?year=2024", "?year=2027", "?year=soon"} {
		if code, _ := wrappedOf(t, g, c, q); code != http.StatusBadRequest {
			t.Fatalf("%s: %d", q, code)
		}
	}
	if code, _ := do(t, client(), "GET", g.srv.URL+"/api/v1/sites/"+g.site+"/wrapped", ""); code != http.StatusUnauthorized {
		t.Fatalf("nobody: %d", code)
	}
}

func TestWrappedMilestonesOfTheYear(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	id := g.wrappedYearOf(t, time.Date(2026, 1, 10, 0, 0, 0, 0, time.UTC))
	g.waitApplied(t, id)
	ctx := context.Background()
	if _, err := g.ctl.AddMilestones(ctx, g.site, []sqlite.Milestone{
		{Kind: "visitors", Step: "500", Value: 500, Day: "2026-05-02"},
		{Kind: "visitors", Step: "100", Value: 100, Day: "2026-02-11"},
		{Kind: "visitors", Step: "50", Value: 50, Day: "2025-12-01"},
		{Kind: "revenue", Step: "1000", Value: 1000, Currency: "USD", Day: "2026-06-01"},
	}); err != nil {
		t.Fatal(err)
	}
	// Off: nothing is told.
	if err := g.ctl.SetMilestonesOn(ctx, g.site, false); err != nil {
		t.Fatal(err)
	}
	if _, out := wrappedOf(t, g, c, ""); len(out["milestones"].([]any)) != 0 {
		t.Fatalf("switched off: %v", out["milestones"])
	}
	if err := g.ctl.SetMilestonesOn(ctx, g.site, true); err != nil {
		t.Fatal(err)
	}
	_, out := wrappedOf(t, g, c, "")
	list, _ := out["milestones"].([]any)
	// This year's, oldest first; money only with the revenue module on, and last year's never.
	var steps []string
	for _, m := range list {
		steps = append(steps, m.(map[string]any)["step"].(string))
	}
	if len(steps) != 2 || steps[0] != "100" || steps[1] != "500" {
		t.Fatalf("milestones: %v", list)
	}
}
