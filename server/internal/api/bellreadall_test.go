package api

import (
	"context"
	"sort"
	"strconv"
	"testing"
	"time"

	"github.com/trckable/trckable/server/internal/store/sqlite"
	"github.com/trckable/trckable/server/internal/surge"
)

func unreadOf(rows []feedRow) []string {
	var ids []string
	for _, r := range rows {
		if r["read"] == false {
			ids = append(ids, r["id"].(string))
		}
	}
	return ids
}

// "Mark all read" reads everything the bell holds, however long the list, with no list of ids sent; what comes after it, or is
// still taking in (today's milestone, a mention found later though posted earlier), is unread.
func TestBellMarkAllReadsEverythingAtAnySize(t *testing.T) {
	g := newRig(t)
	ctx := context.Background()
	owner := client()
	g.setup(t, owner)
	now := g.now
	// 150 stops in the week, all over: the bell holds the newest of them.
	for i := 0; i < 150; i++ {
		at := now.Add(-time.Duration(150-i) * 40 * time.Minute).Unix()
		if _, err := g.ctl.StartIncident(ctx, g.site, "down", at, "timeout"); err != nil {
			t.Fatal(err)
		}
		open, _ := g.ctl.OpenIncident(ctx, g.site)
		if err := g.ctl.EndIncident(ctx, open.ID, at+60, nil); err != nil {
			t.Fatal(err)
		}
	}
	// A milestone of today and a mention posted yesterday, found now.
	today := now.Format(time.DateOnly)
	if _, err := g.ctl.AddMilestones(ctx, g.site, []sqlite.Milestone{{Kind: "visitors", Step: "100", Value: 100, Day: today}}); err != nil {
		t.Fatal(err)
	}
	g.mention(t, sqlite.Mention{Source: "hn", URL: "https://news.ycombinator.com/item?id=1", Title: "one", Host: "news.ycombinator.com", PostedAt: now.Add(-20 * time.Hour).Unix()}, 0, 0)
	g.api.bell = bellCache{}
	before := feedOf(t, g, owner)
	if len(before) < 60 || len(unreadOf(before)) != len(before) {
		t.Fatalf("a long list, all unread: %d rows, %d unread", len(before), len(unreadOf(before)))
	}
	url := g.srv.URL + "/api/v1/me/bell-read"
	code, out := do(t, owner, "POST", url, `{"all":true}`, csrf, "1")
	if _, answers := out["read"]; code != 200 || !answers || int64(out["upto"].(float64)) != now.Unix() {
		t.Fatalf("mark all answers the ids it kept and the time: %d %v", code, out)
	}
	if left := unreadOf(feedOf(t, g, owner)); len(left) != 0 {
		t.Fatalf("after marking all, unread: %v", left)
	}
	if code, out := do(t, owner, "GET", url, ""); code != 200 || int64(out["upto"].(float64)) != now.Unix() {
		t.Fatalf("the read state tells the time: %d %v", code, out)
	}

	// Later: a stop that starts after the mark is unread, everything marked stays read, also a day later when the day's row is settled.
	g.advance(2 * time.Hour)
	if _, err := g.ctl.StartIncident(ctx, g.site, "down", g.advance(0).Unix()-30, "timeout"); err != nil {
		t.Fatal(err)
	}
	g.api.bell = bellCache{}
	later := feedOf(t, g, owner)
	open, _ := g.ctl.OpenIncident(ctx, g.site)
	if left := unreadOf(later); len(left) != 1 || left[0] != "down:"+open.ID {
		t.Fatalf("only what came after is unread: %v", left)
	}

	// A mention found after the mark, posted before it, is not read by the time alone.
	if _, err := g.ctl.SaveMention(ctx, sqlite.Mention{Site: g.site, Source: "hn", URL: "https://news.ycombinator.com/item?id=2", Title: "two", Host: "news.ycombinator.com", PostedAt: now.Add(-time.Hour).Unix()}, g.advance(0).Unix()); err != nil {
		t.Fatal(err)
	}
	g.api.bell = bellCache{}
	var found string
	for _, r := range feedOf(t, g, owner) {
		if r["kind"] == "mention" && r["text"] == "two" {
			found = r["id"].(string)
			if r["read"] != false {
				t.Fatalf("a mention found after the mark is unread: %v", r)
			}
		}
	}
	if found == "" {
		t.Fatal("the new mention is not in the list")
	}
}

// What is still taking in when everything is marked read is read by its id, so it stays read as it takes in more and a later
// row of the same day is its own.
func TestBellMarkAllKeepsTodaysRowsRead(t *testing.T) {
	g := newRig(t)
	ctx := context.Background()
	owner := client()
	g.setup(t, owner)
	today := g.now.Format(time.DateOnly)
	if _, err := g.ctl.AddMilestones(ctx, g.site, []sqlite.Milestone{{Kind: "visitors", Step: "100", Value: 100, Day: today}}); err != nil {
		t.Fatal(err)
	}
	url := g.srv.URL + "/api/v1/me/bell-read"
	if code, _ := do(t, owner, "POST", url, `{"all":true}`, csrf, "1"); code != 200 {
		t.Fatalf("mark all: %d", code)
	}
	if left := unreadOf(feedOf(t, g, owner)); len(left) != 0 {
		t.Fatalf("today's milestone is read: %v", left)
	}
	g.advance(time.Hour)
	if _, err := g.ctl.AddMilestones(ctx, g.site, []sqlite.Milestone{{Kind: "visitors", Step: "500", Value: 500, Day: today}}); err != nil {
		t.Fatal(err)
	}
	g.api.bell = bellCache{}
	if left := unreadOf(feedOf(t, g, owner)); len(left) != 1 || left[0] != "mile:"+g.site+":visitors:500" {
		t.Fatalf("a milestone of today, reached after the mark, is unread: %v", left)
	}
}

// Whether a row is read: marked by id, or settled at or before the time everything was marked read up to.
func TestBellRowReadByTheTime(t *testing.T) {
	marked := map[string]bool{"a": true}
	ended, later := int64(60), int64(150)
	cases := []struct {
		name string
		row  bellRow
		upto int64
		want bool
	}{
		{"never marked all", bellRow{ID: "x", At: 0}, 0, false},
		{"older than the time", bellRow{ID: "x", At: 90}, 100, true},
		{"at the time", bellRow{ID: "x", At: 100}, 100, true},
		{"newer than the time", bellRow{ID: "x", At: 101}, 100, false},
		{"marked by id, newer", bellRow{ID: "a", At: 500}, 100, true},
		{"a site still down, begun before the time", bellRow{ID: "x", Kind: "down", At: 50}, 100, false},
		{"a site that was down and is up again", bellRow{ID: "x", Kind: "down", At: 50, Ended: &ended}, 100, true},
		{"back up after the time", bellRow{ID: "x", Kind: "down", At: 50, Ended: &later}, 100, false},
		{"a surge, begun before the time", bellRow{ID: "x", Kind: "busy", What: "surge", At: 50}, 100, false},
		{"a sale hour still going", bellRow{ID: "x", Kind: "sale", At: 100}, 3000, false},
		{"a sale hour that is over", bellRow{ID: "x", Kind: "sale", At: 100}, 3700, true},
		{"a day still going", bellRow{ID: "x", Kind: "milestone", Day: "2026-09-22", At: 100}, 5000, false},
		{"a day that is over", bellRow{ID: "x", Kind: "milestone", Day: "2026-09-22", At: 100}, 86500, true},
		{"found after it was posted", bellRow{ID: "x", Kind: "mention", At: 50, Found: 200}, 100, false},
	}
	for _, c := range cases {
		if got := isRead(c.row, marked, c.upto); got != c.want {
			t.Errorf("%s: read %v, want %v", c.name, got, c.want)
		}
	}
	rows := make([]bellRow, 150)
	for i := range rows {
		rows[i] = bellRow{ID: "n:" + strconv.Itoa(i), At: int64(1000 + i)}
	}
	for _, x := range rows {
		if !isRead(x, nil, 2000) {
			t.Fatalf("150 rows older than the time are all read: %v", x.ID)
		}
		if isRead(x, nil, 1000) && x.At > 1000 {
			t.Fatalf("a row newer than the time is unread: %v", x.ID)
		}
	}
}

// A site that is down is read by its id only: one that reaches the bell after the time everything was read up to, though it
// began before it, is unread; one that was open when everything was read stays read.
func TestBellMarkAllNeverReadsAnOpenDownByTime(t *testing.T) {
	g := newRig(t)
	ctx := context.Background()
	owner := client()
	g.setup(t, owner)
	url := g.srv.URL + "/api/v1/me/bell-read"
	if code, _ := do(t, owner, "POST", url, `{"all":true}`, csrf, "1"); code != 200 {
		t.Fatalf("mark all: %d", code)
	}
	g.advance(30 * time.Minute)
	if _, err := g.ctl.StartIncident(ctx, g.site, "down", g.now.Add(-time.Hour).Unix(), "timeout"); err != nil {
		t.Fatal(err)
	}
	open, _ := g.ctl.OpenIncident(ctx, g.site)
	g.api.bell = bellCache{}
	if left := unreadOf(feedOf(t, g, owner)); len(left) != 1 || left[0] != "down:"+open.ID {
		t.Fatalf("a down row older than the time, reaching the bell after it, is unread: %v", left)
	}
	// Marked read by its id, it stays read when the site comes back up.
	if code, _ := do(t, owner, "POST", url, `{"read":["down:`+open.ID+`"]}`, csrf, "1"); code != 200 {
		t.Fatalf("mark one: %d", code)
	}
	if err := g.ctl.EndIncident(ctx, open.ID, g.advance(0).Unix(), nil); err != nil {
		t.Fatal(err)
	}
	g.api.bell = bellCache{}
	if left := unreadOf(feedOf(t, g, owner)); len(left) != 0 {
		t.Fatalf("read by its id, up again: %v", left)
	}
}

// A row keeps its id from one build to the next, whatever the time of the build: nothing in an id is the build's own clock.
func TestBellFeedIdsDoNotDependOnNow(t *testing.T) {
	g := newRig(t)
	ctx := context.Background()
	owner := client()
	g.setup(t, owner)
	now := g.now
	if _, err := g.ctl.StartIncident(ctx, g.site, "down", now.Add(-3*time.Hour).Unix(), "timeout"); err != nil {
		t.Fatal(err)
	}
	open, _ := g.ctl.OpenIncident(ctx, g.site)
	if err := g.ctl.EndIncident(ctx, open.ID, now.Add(-2*time.Hour).Unix(), nil); err != nil {
		t.Fatal(err)
	}
	if _, err := g.ctl.AddMilestones(ctx, g.site, []sqlite.Milestone{{Kind: "visitors", Step: "100", Value: 100, Day: now.Format(time.DateOnly)}}); err != nil {
		t.Fatal(err)
	}
	al, _ := g.ctl.SaveAlert(ctx, sqlite.Alert{SiteID: g.site, Kind: "disk", Enabled: true, Target: "me@site.com"})
	if err := g.ctl.MarkFired(ctx, al.ID, now.Add(-90*time.Minute).Unix()); err != nil {
		t.Fatal(err)
	}
	if err := g.ctl.SaveSurge(ctx, surge.Surge{ID: "s1", Site: g.site, Started: now.Add(-5 * time.Hour).Unix(), Online: 40, Usual: 4}); err != nil {
		t.Fatal(err)
	}
	g.mention(t, sqlite.Mention{Source: "hn", URL: "https://news.ycombinator.com/item?id=9", Title: "t", Host: "news.ycombinator.com", PostedAt: now.Add(-4 * time.Hour).Unix()}, 0, 0)
	ids := func() []string {
		g.api.bell = bellCache{}
		var out []string
		for _, r := range feedOf(t, g, owner) {
			out = append(out, r["id"].(string))
		}
		sort.Strings(out)
		return out
	}
	first := ids()
	if len(first) < 5 {
		t.Fatalf("the list is short: %v", first)
	}
	g.advance(25 * time.Minute)
	second := ids()
	if len(first) != len(second) {
		t.Fatalf("ids %v, then %v", first, second)
	}
	for i := range first {
		if first[i] != second[i] {
			t.Fatalf("ids %v, then %v", first, second)
		}
	}
}
