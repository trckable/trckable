package query

import (
	"context"
	"strconv"
	"time"

	"github.com/trckable/trckable/server/internal/event"
)

// Live mode's numbers: the last 30 minutes, read straight from the events
// (every event is committed there the moment it is written, so nothing
// waits for a session to close). Filters never apply: Live is always the
// whole site, right now.

// NowMinutes is how many one-minute buckets the Live chart shows.
const NowMinutes = 30

// NowWindow is the stretch "visitors" and "sources" count over; Previous is
// the same length just before it.
const NowWindow = 30 * time.Minute

// NowIdle is how long a visitor stays "on the site" after their last event:
// the same five minutes Online counts.
const NowIdle = 5 * time.Minute

// NowRows caps the list of who is on the site.
const NowRows = 50

// NowLookback is how far back the list looks for an online visitor's latest
// page or goal: today's visit, however long they have stayed. Someone with
// neither in that time is still listed, on a placeholder row.
const NowLookback = 24 * time.Hour

// Now is Live mode's picture of a site at one moment.
type Now struct {
	At int64 `json:"at"` // unix ms the numbers were taken at
	// Start is where Minutes[0] begins (unix ms, on a whole minute); the last
	// bucket is the minute running now, so the chart moves once a minute.
	Start   int64   `json:"start"`
	Minutes []int64 `json:"minutes"` // pageviews per minute, oldest first
	Online  int64   `json:"online"`
	// OnlineMinutes is Online for each of the same minutes, oldest first: the
	// last slot is Online itself.
	OnlineMinutes []int64 `json:"online_minutes"`
	// Visitors viewed a page in the last 30 minutes; Previous in the 30
	// before that.
	Visitors int64       `json:"visitors"`
	Previous int64       `json:"previous"`
	Sources  []NowSource `json:"sources"`
	Recent   []NowVisit  `json:"recent"`
	// More is how many of the Online visitors the list left out because it
	// holds at most NowRows; 0 when it lists everyone.
	More int64 `json:"more,omitempty"`
}

// NowSource is one channel's visitors in the last 30 minutes: each visitor counts once, under the channel of their first page in it, so the sources add up to Visitors.
type NowSource struct {
	Channel  string `json:"channel"`
	Visitors int64  `json:"visitors"`
}

// NowVisit is one visitor on the site now: their latest page (or goal) and
// when they were last seen doing anything. Its fields are named as the live
// stream's visits are, so the dashboard reads both the same way.
type NowVisit struct {
	Kind    string `json:"kind"` // pageview | goal | active (no page or goal in the look-back)
	TS      int64  `json:"ts"`   // unix ms of that page or goal (for active: the last event)
	Last    int64  `json:"last"` // unix ms of their latest event of any kind
	Path    string `json:"path,omitempty"`
	Goal    string `json:"goal,omitempty"`
	Label   string `json:"label,omitempty"` // the goal's name as written
	Channel string `json:"channel,omitempty"`
	Ref     string `json:"referrer,omitempty"`
	Country string `json:"country,omitempty"`
	City    string `json:"city,omitempty"`
	Device  string `json:"device,omitempty"`
	Browser string `json:"browser,omitempty"`
	OS      string `json:"os,omitempty"`
	App     string `json:"app,omitempty"`
	Visitor string `json:"visitor,omitempty"` // the pseudonymous id the live stream sends, so a row opens the same journey
	// New is true only when the visitor's first visit is known and falls on today in the site's time zone. Unknown (no
	// first-seen time, as in cookieless mode) is never guessed: it stays false and is left out.
	New bool `json:"new,omitempty"`
}

// LiveNow reads the last 30 minutes of a site. loc is the site's time zone, which says who is new today; nil marks nobody new.
func (q Q) LiveNow(ctx context.Context, site string, now time.Time, loc *time.Location) (*Now, error) {
	now = now.UTC()
	start := now.Truncate(time.Minute).Add(-(NowMinutes - 1) * time.Minute)
	out := &Now{At: now.UnixMilli(), Start: start.UnixMilli(), Minutes: make([]int64, NowMinutes), Sources: []NowSource{}, Recent: []NowVisit{}}

	rows, err := q.DB.QueryContext(ctx, `
		SELECT (epoch_ms(ts) - ?) // 60000 AS m, count(*)
		FROM events
		WHERE site_id = ? AND kind = 1 AND ts >= ? AND ts <= ?
		GROUP BY m`,
		start.UnixMilli(), site, start, now)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var m, n int64
		if err := rows.Scan(&m, &n); err != nil {
			rows.Close()
			return nil, err
		}
		if m >= 0 && m < NowMinutes {
			out.Minutes[m] = n
		}
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}

	// Online counts anyone with any event in five minutes (a goal, a page left open), so the half hour counts them too: Online can never be more than the half hour's visitors.
	from, before := now.Add(-NowWindow), now.Add(-2*NowWindow)
	err = q.DB.QueryRowContext(ctx, `
		SELECT count(DISTINCT visitor_id) FILTER (WHERE ts >= ?),
		       count(DISTINCT visitor_id) FILTER (WHERE ts < ?)
		FROM events
		WHERE site_id = ? AND (kind = 1 OR ts >= ?) AND ts >= ? AND ts <= ?`,
		from, from, site, now.Add(-5*time.Minute), before, now).Scan(&out.Visitors, &out.Previous)
	if err != nil {
		return nil, err
	}

	// Each visitor of the half hour counts once, under the channel of their first page in it, so the sources add up to Visitors.
	// Someone online with no page view in it (a goal, a page left open) has no channel of their own and counts as Direct.
	rows, err = q.DB.QueryContext(ctx, `
		SELECT c, count(*) AS n FROM (
			SELECT coalesce(nullif(arg_min(coalesce(channel, ''), ts) FILTER (WHERE kind = 1), ''), 'Direct') AS c
			FROM events
			WHERE site_id = ? AND (kind = 1 OR ts >= ?) AND ts >= ? AND ts <= ?
			GROUP BY visitor_id)
		GROUP BY c ORDER BY n DESC, c`,
		site, now.Add(-5*time.Minute), from, now)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var s NowSource
		if err := rows.Scan(&s.Channel, &s.Visitors); err != nil {
			rows.Close()
			return nil, err
		}
		out.Sources = append(out.Sources, s)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if out.Online, err = q.Online(ctx, site, now); err != nil {
		return nil, err
	}
	if out.OnlineMinutes, err = q.OnlineSeries(ctx, site, now); err != nil {
		return nil, err
	}
	if out.Recent, err = q.onSite(ctx, site, now, loc); err != nil {
		return nil, err
	}
	if more := out.Online - int64(len(out.Recent)); more > 0 {
		out.More = more
	}
	return out, nil
}

// onSite is everyone Online counts (any event in the last five minutes): one
// row each, most recently active first. A row shows the visitor's latest page
// or goal from the last day; someone with none in that time still gets a row
// (kind "active"), so the list and the count are the same people.
func (q Q) onSite(ctx context.Context, site string, now time.Time, loc *time.Location) ([]NowVisit, error) {
	rows, err := q.DB.QueryContext(ctx, `
		WITH act AS (
			SELECT visitor_id, max(ts) AS last, min(first_seen) AS fs
			FROM events WHERE site_id = ? AND ts >= ?
			GROUP BY visitor_id
		), pv AS (
			SELECT visitor_id, ts, kind, coalesce(path, '') AS path, coalesce(goal, '') AS goal,
			       coalesce(channel, '') AS channel, coalesce(referrer_host, '') AS ref,
			       coalesce(country, '') AS country, coalesce(city, '') AS city,
			       coalesce(device, '') AS device, coalesce(browser, '') AS browser, coalesce(os, '') AS os, coalesce(app, '') AS app,
			       row_number() OVER (PARTITION BY visitor_id ORDER BY ts DESC, seq DESC) AS rn
			FROM events
			WHERE site_id = ? AND kind IN (1, 2) AND ts >= ? AND ts <= ?
			  AND visitor_id IN (SELECT visitor_id FROM act)
		)
		SELECT act.visitor_id, coalesce(epoch_ms(pv.ts), epoch_ms(act.last)), epoch_ms(act.last), coalesce(pv.kind, 0),
		       coalesce(pv.path, ''), coalesce(pv.goal, ''), coalesce(pv.channel, ''), coalesce(pv.ref, ''),
		       coalesce(pv.country, ''), coalesce(pv.city, ''), coalesce(pv.device, ''), coalesce(pv.browser, ''), coalesce(pv.os, ''), coalesce(pv.app, ''), coalesce(epoch_ms(act.fs), 0)
		FROM act LEFT JOIN pv ON pv.visitor_id = act.visitor_id AND pv.rn = 1
		ORDER BY act.last DESC, pv.ts DESC NULLS LAST, act.visitor_id
		LIMIT ?`,
		site, now.Add(-NowIdle), site, now.Add(-NowLookback), now, NowRows)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []NowVisit{}
	for rows.Next() {
		var v NowVisit
		var kind uint8
		var visitor uint64
		var first int64
		if err := rows.Scan(&visitor, &v.TS, &v.Last, &kind, &v.Path, &v.Goal, &v.Channel, &v.Ref, &v.Country, &v.City, &v.Device, &v.Browser, &v.OS, &v.App, &first); err != nil {
			return nil, err
		}
		switch kind {
		case 1:
			v.Kind = "pageview"
		case 2:
			v.Kind = "goal"
		default:
			v.Kind = "active"
		}
		v.Visitor = strconv.FormatUint(visitor, 36)
		v.New = event.FirstToday(first, now, loc)
		out = append(out, v)
	}
	return out, rows.Err()
}
