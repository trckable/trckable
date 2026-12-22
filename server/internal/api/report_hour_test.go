package api

import (
	"fmt"
	"net/url"
	"testing"
	"time"

	"github.com/trckable/trckable/server/internal/event"
)

// hourSeed adds pageviews, one pageview id each, to a rig.
type hourSeed struct {
	t *testing.T
	g *rig
	n uint64
}

func (s *hourSeed) pv(at time.Time, visitor uint64, path string) {
	s.n++
	s.g.event(s.t, event.Event{Kind: event.KindPageview, EventID: s.n, TS: at.UnixMilli(), Visitor: visitor, Pageview: s.n, Path: path})
}

func hourOf(out map[string]any, key string) map[string]any { return out[key].(map[string]any) }

// The hour's people, sessions and views are the chart's point for that hour,
// for every hour of a day, and its pages add up to the same views: a visit
// belongs to the hour it began in, wherever its later pages fall.
func TestReportHourEqualsChartPoint(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	g.clock.Store(time.Date(2026, 9, 22, 12, 0, 0, 0, time.UTC).UnixMilli())
	s := &hourSeed{t: t, g: g}
	day := time.Date(2026, 9, 21, 0, 0, 0, 0, time.UTC)
	for h := 0; h < 24; h++ {
		for i := 0; i <= h%4; i++ {
			v := uint64(h*100 + i + 1)
			s.pv(day.Add(time.Duration(h)*time.Hour+5*time.Minute), v, "/a")
			s.pv(day.Add(time.Duration(h)*time.Hour+20*time.Minute), v, "/b")
		}
	}
	// A visit that began at 15:50 and read on past 16:00 counts at 15 only,
	// and one that began at 14:50 and read on into 15 counts at 14 only.
	s.pv(day.Add(15*time.Hour+50*time.Minute), 9001, "/late")
	s.pv(day.Add(16*time.Hour+10*time.Minute), 9001, "/late2")
	s.pv(day.Add(14*time.Hour+50*time.Minute), 9002, "/early")
	s.pv(day.Add(15*time.Hour+10*time.Minute), 9002, "/early2")
	// The day before, for the comparison.
	s.pv(day.Add(-24*time.Hour+15*time.Hour+5*time.Minute), 7001, "/a")
	s.pv(day.Add(-24*time.Hour+15*time.Hour+6*time.Minute), 7002, "/a")
	s.g.waitApplied(t, s.n)

	base := g.srv.URL + "/api/v1/sites/" + g.site + "/report?from=2026-09-21&to=2026-09-21"
	_, whole := do(t, c, "GET", base+"&bucket=hour", "")
	series := hourOf(whole, "current")["series"].([]any)
	if len(series) != 24 {
		t.Fatalf("the chart has %d points", len(series))
	}
	for h := 0; h < 24; h++ {
		code, out := do(t, c, "GET", fmt.Sprintf("%s&hour=%d", base, h), "")
		if code != 200 {
			t.Fatalf("hour %d: %d %v", h, code, out)
		}
		cur := hourOf(out, "current")
		pt := series[h].(map[string]any)
		kp := hourOf(cur, "kpis")
		if kp["visitors"] != pt["visitors"] || kp["pageviews"] != pt["pageviews"] {
			t.Errorf("hour %d: report %v people %v views, chart %v and %v", h, kp["visitors"], kp["pageviews"], pt["visitors"], pt["pageviews"])
		}
		views := 0.0
		if rows, ok := hourOf(cur, "dims")["page"].([]any); ok {
			for _, r := range rows {
				views += r.(map[string]any)["pageviews"].(float64)
			}
		}
		if views != pt["pageviews"].(float64) {
			t.Errorf("hour %d: the pages add up to %v views, the chart has %v", h, views, pt["pageviews"])
		}
		if n := len(cur["series"].([]any)); n != 1 {
			t.Errorf("hour %d: %d points in the hour's own series", h, n)
		}
		if out["from"] != "2026-09-21" || out["to"] != "2026-09-21" {
			t.Errorf("hour %d: the day it names is %v..%v", h, out["from"], out["to"])
		}
	}
	// The straddling visits, by name.
	_, out := do(t, c, "GET", base+"&hour=15", "")
	pages := map[string]float64{}
	for _, r := range hourOf(hourOf(out, "current"), "dims")["page"].([]any) {
		pages[r.(map[string]any)["value"].(string)] = r.(map[string]any)["pageviews"].(float64)
	}
	if pages["/late"] != 1 || pages["/late2"] != 1 || pages["/early"] != 0 || pages["/early2"] != 0 {
		t.Errorf("hour 15 pages: %v", pages)
	}

	// compare=previous reads the same hour of the day before.
	_, out = do(t, c, "GET", base+"&hour=15&compare=previous", "")
	pv := hourOf(out, "previous")
	if v := hourOf(pv, "kpis")["visitors"].(float64); v != 2 {
		t.Errorf("hour 15 the day before: %v people", v)
	}
	if out["previous_from"] != "2026-09-20" || out["previous_to"] != "2026-09-20" {
		t.Errorf("compared with %v..%v", out["previous_from"], out["previous_to"])
	}
	if n := len(pv["series"].([]any)); n != 1 {
		t.Errorf("previous series has %d points", n)
	}
	_, out = do(t, c, "GET", base+"&hour=14&compare=previous", "")
	if v := hourOf(hourOf(out, "previous"), "kpis")["visitors"].(float64); v != 0 {
		t.Errorf("hour 14 the day before: %v people", v)
	}
	// A year back and a chosen day read the same hour of their day too.
	if code, _ := do(t, c, "GET", base+"&hour=15&compare=year", ""); code != 200 {
		t.Errorf("compare=year: %d", code)
	}
	code, out := do(t, c, "GET", base+"&hour=15&compare=custom&cfrom=2026-09-20&cto=2026-09-20", "")
	if code != 200 || hourOf(hourOf(out, "previous"), "kpis")["visitors"].(float64) != 2 {
		t.Errorf("compare=custom one day: %d %v", code, out["previous"])
	}
	if code, _ := do(t, c, "GET", base+"&hour=15&compare=custom&cfrom=2026-09-19&cto=2026-09-20", ""); code != 400 {
		t.Errorf("compare=custom over two days with an hour: %d", code)
	}
}

// Bad values and a range answer 400, never a quiet whole-day report.
func TestReportHourRefusals(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	base := g.srv.URL + "/api/v1/sites/" + g.site + "/report"
	for name, qs := range map[string]string{
		"24":            "?from=2026-09-21&to=2026-09-21&hour=24",
		"negative":      "?from=2026-09-21&to=2026-09-21&hour=-1",
		"text":          "?from=2026-09-21&to=2026-09-21&hour=noon",
		"fraction":      "?from=2026-09-21&to=2026-09-21&hour=1.5",
		"two days":      "?from=2026-09-20&to=2026-09-21&hour=3",
		"no range":      "?hour=3",
		"only a to":     "?to=2026-09-21&hour=3",
		"reversed days": "?from=2026-09-21&to=2026-09-20&hour=3",
	} {
		if code, out := do(t, c, "GET", base+qs, ""); code != 400 {
			t.Errorf("%s: %d %v", name, code, out)
		}
	}
	if code, _ := do(t, c, "GET", base+"?from=2026-09-21&to=2026-09-21&hour=0", ""); code != 200 {
		t.Errorf("hour 0: %d", code)
	}
	if code, _ := do(t, c, "GET", base+"?from=2026-09-21&to=2026-09-21&hour=23", ""); code != 200 {
		t.Errorf("hour 23: %d", code)
	}
}

// On the days the clocks change, every hour the chart draws is still its point:
// the hour that repeats is two real hours, and the one skipped does not exist.
func TestReportHourClockChanges(t *testing.T) {
	for _, tc := range []struct {
		name, zone, day string
		start           time.Time // the first instant of the local day
		hours           int       // real hours in the day
		repeat, skipped int       // the wall hour that repeats, or is skipped; -1 for none
	}{
		{"Berlin clocks go back", "Europe/Berlin", "2026-10-25", time.Date(2026, 10, 24, 22, 0, 0, 0, time.UTC), 25, 2, -1},
		{"Berlin clocks go forward", "Europe/Berlin", "2026-03-29", time.Date(2026, 3, 28, 23, 0, 0, 0, time.UTC), 23, -1, 2},
		{"New York clocks go back", "America/New_York", "2026-11-01", time.Date(2026, 11, 1, 4, 0, 0, 0, time.UTC), 25, 1, -1},
		{"New York clocks go forward", "America/New_York", "2026-03-08", time.Date(2026, 3, 8, 5, 0, 0, 0, time.UTC), 23, -1, 2},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g := newRig(t)
			c := client()
			g.setup(t, c)
			g.clock.Store(tc.start.AddDate(0, 0, 5).UnixMilli())
			s := &hourSeed{t: t, g: g}
			for k := 0; k < tc.hours; k++ {
				// k+1 people in each real hour: the repeated wall hour shows both.
				for i := 0; i <= k%3; i++ {
					s.pv(tc.start.Add(time.Duration(k)*time.Hour+10*time.Minute), uint64(k*10+i+1), "/a")
				}
			}
			s.g.waitApplied(t, s.n)
			base := fmt.Sprintf("%s/api/v1/sites/%s/report?from=%s&to=%s&tz=%s", g.srv.URL, g.site, tc.day, tc.day, url.QueryEscape(tc.zone))
			_, whole := do(t, c, "GET", base+"&bucket=hour", "")
			series := hourOf(whole, "current")["series"].([]any)
			total, seen := 0.0, 0.0
			for h := 0; h < 24; h++ {
				code, out := do(t, c, "GET", fmt.Sprintf("%s&hour=%d", base, h), "")
				if h == tc.skipped {
					if code != 400 {
						t.Errorf("hour %d does not exist: %d", h, code)
					}
					if v := series[h].(map[string]any)["visitors"].(float64); v != 0 {
						t.Errorf("the chart has %v people in the hour that does not exist", v)
					}
					continue
				}
				if code != 200 {
					t.Fatalf("hour %d: %d %v", h, code, out)
				}
				got := hourOf(hourOf(out, "current"), "kpis")["visitors"].(float64)
				want := series[h].(map[string]any)["visitors"].(float64)
				if got != want {
					t.Errorf("hour %d: report %v people, chart %v", h, got, want)
				}
				total += got
				if h == tc.repeat && got < 2 {
					t.Errorf("hour %d repeats and should hold two real hours: %v", h, got)
				}
			}
			_, all := do(t, c, "GET", base, "")
			seen = hourOf(hourOf(all, "current"), "kpis")["visitors"].(float64)
			if total != seen {
				t.Errorf("the hours add up to %v people, the day has %v", total, seen)
			}
		})
	}
}

// A link reads its fixed period and no hour of it: hour on a link is refused,
// and the dates it can reach do not change.
func TestReportHourOnShareLink(t *testing.T) {
	g := newRig(t)
	c := client()
	g.setup(t, c)
	base := g.srv.URL + "/api/v1/sites/" + g.site
	_, made := do(t, c, "POST", base+"/shares", `{"name":"x"}`, csrf, "1")
	link, _ := made["url"].(string)
	anon := client()
	if code, _ := do(t, anon, "POST", g.srv.URL+"/api/v1/share/open", `{"token":"`+link[len(link)-26:]+`"}`); code != 200 {
		t.Fatalf("open: %d", code)
	}
	for _, qs := range []string{"?hour=3", "?from=2026-09-21&to=2026-09-21&hour=3", "?from=2026-09-21&to=2026-09-21&hour=3&compare=previous"} {
		if code, out := do(t, anon, "GET", g.srv.URL+"/api/v1/share/report"+qs, ""); code != 400 {
			t.Errorf("%s on a link: %d %v", qs, code, out)
		}
	}
	if code, _ := do(t, anon, "GET", g.srv.URL+"/api/v1/share/report", ""); code != 200 {
		t.Errorf("the link's own report: %d", code)
	}
}
