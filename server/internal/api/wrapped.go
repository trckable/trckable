package api

import (
	"net/http"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/trckable/trckable/server/internal/query"
	"github.com/trckable/trckable/server/internal/store/sqlite"
	"github.com/trckable/trckable/server/internal/wrapped"
)

// Wrapped: a site's year in review (internal/wrapped), the numbers behind the
// story the dashboard plays in December and January.
//
//	GET /api/v1/sites/{site}/wrapped?year=2026   the running year, or the one before it (January); read only
//
// Everything is read from the year's report in one go, so the story and the
// pictures made from it say the same.

type wrappedMilestone struct {
	Kind     string  `json:"kind"`
	Step     string  `json:"step"`
	Value    float64 `json:"value"`
	Currency string  `json:"currency,omitempty"`
	Day      string  `json:"day"`
}

type wrappedAnswer struct {
	wrapped.Year
	Milestones []wrappedMilestone `json:"milestones"`
	// HideBrand: the site leaves trckable's name off its pictures.
	HideBrand bool `json:"hide_brand"`
}

func (a *API) wrappedYear(w http.ResponseWriter, r *http.Request) {
	site := r.PathValue("site")
	q := a.Query()
	if q == nil {
		w.Header().Set("Retry-After", "2")
		fail(w, http.StatusServiceUnavailable, "analytics store warming up")
		return
	}
	now := a.Now()
	loc, _ := time.LoadLocation(a.Ctl.SiteZone(r.Context(), site))
	if loc == nil {
		loc = time.UTC
	}
	year := now.In(loc).Year()
	if v := r.URL.Query().Get("year"); v != "" {
		n, err := strconv.Atoi(v)
		if err != nil {
			fail(w, http.StatusBadRequest, "year is not a number")
			return
		}
		year = n
	}
	from, to, ok := wrapped.Bounds(now, loc, year)
	if !ok {
		fail(w, http.StatusBadRequest, "there is a story for this year and the one before it only")
		return
	}
	w.Header().Set("Cache-Control", "private, no-store")
	p := query.Params{Site: site, From: from, To: to, TZ: loc.String(), Bucket: "day", Limit: 10}
	res, err := a.cachedReport(r, q, p)
	if err != nil {
		reportFail(w, err)
		return
	}
	in := wrapped.In{Year: year, Today: now.In(loc), People: res.KPIs.Visitors, Days: wrappedDays(res.Series)}
	for _, row := range res.Dims["country"] {
		if row.Value != "" && row.Visitors > 0 {
			in.Countries = append(in.Countries, wrapped.Name{Value: row.Value, People: row.Visitors})
		}
	}
	for _, row := range res.Dims["referrer"] {
		if row.Value != "" && row.Visitors > 0 {
			in.Sources = append(in.Sources, wrapped.Name{Value: row.Value, People: row.Visitors})
		}
	}
	for _, row := range res.Dims["channel"] {
		in.Channels = append(in.Channels, wrapped.Name{Value: row.Value, People: row.Visitors})
	}
	out := wrappedAnswer{Year: wrapped.Of(in), Milestones: []wrappedMilestone{}, HideBrand: a.HidesBrand(r.Context(), site)}
	if out.Available {
		out.Milestones = a.wrappedMilestones(r, site, year)
	}
	writeJSON(w, http.StatusOK, out)
}

func wrappedDays(series []query.Point) []wrapped.Day {
	days := make([]wrapped.Day, len(series))
	for i, pt := range series {
		days[i] = wrapped.Day{Day: pt.T[:min(len(pt.T), 10)], People: pt.Visitors}
	}
	return days
}

// wrappedMilestones are what the site reached in the year, as the milestones
// list shows them to this person (money only where the revenue module is on),
// oldest first. None when the site keeps no milestones.
func (a *API) wrappedMilestones(r *http.Request, site string, year int) []wrappedMilestone {
	out := []wrappedMilestone{}
	if on, err := a.Ctl.MilestonesOn(r.Context(), site); err != nil || !on {
		return out
	}
	list, _, err := a.visibleMilestones(r, site)
	if err != nil {
		return out
	}
	prefix := strconv.Itoa(year) + "-"
	slices.SortStableFunc(list, func(x, y sqlite.Milestone) int { return strings.Compare(x.Day, y.Day) })
	for _, m := range list {
		if strings.HasPrefix(m.Day, prefix) {
			out = append(out, wrappedMilestone{Kind: m.Kind, Step: m.Step, Value: m.Value, Currency: m.Currency, Day: m.Day})
		}
	}
	return out
}
