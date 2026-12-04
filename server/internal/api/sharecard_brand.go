package api

import (
	"fmt"
	"math"
	"regexp"
	"strings"
	"time"

	"github.com/trckable/trckable/server/internal/cards"
	"github.com/trckable/trckable/server/internal/gsc"
)

// The brand searches picture: how many people search Google for the site's own name, from Search Console. The weeks
// are 26 blocks of seven days ending at the last day Google has settled; the last four are the 28 days the number
// counts, the four before them what it is told against, and the first eight the baseline (their mean, per week, is the
// dashed line; times four it is a 28-day figure). Read from Google when the picture is asked for, kept as a search is.

const (
	brandWeeks   = 26
	brandBase    = 8  // weeks the baseline is read from, the first of the 26
	brandMinData = 8  // weeks of data a site needs before the picture is offered
	brandMinNow  = 20 // searches in 28 days a site needs before it is offered
	brandMinBase = 5  // a baseline under this (28 days) is noise: no multiplier
	brandMinMult = 2  // a multiplier under this is not worth saying
	brandLagDays = 3  // Google revises its last days; the picture ends before them
	maxBrandName = 60
)

// brandDefault is the name people search the site by when none is set: the domain's first label, without www.
func brandDefault(domain string) string {
	d := strings.ToLower(strings.TrimSpace(domain))
	d = strings.TrimPrefix(d, "www.")
	if i := strings.IndexAny(d, ".:/"); i > 0 {
		d = d[:i]
	}
	return d
}

// domainLike is a name written as an address ("kalendarfestash.com", "www.shop.de"): no spaces, a dot, and an ending of letters.
var domainLike = regexp.MustCompile(`^(?i)[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$`)

// brandName is the name the picture counts searches for: the one set, else the domain's. A name set as an address counts
// as its first label, since people search "kalendarfestash", not "kalendarfestash.com".
func brandName(set, domain string) string {
	b := strings.TrimSpace(set)
	if b == "" || domainLike.MatchString(b) {
		if b == "" {
			b = domain
		}
		return brandDefault(b)
	}
	return b
}

// brandReading is what the weeks add up to.
type brandReading struct {
	weeks                       []float64 // brandWeeks of them, the oldest first
	current, previous, baseline float64   // 28 days each (the baseline is the first weeks' mean times four)
	dataWeeks                   int       // weeks from the first one with a search to the last
}

// brandOfRows adds a row a day (key YYYY-MM-DD, impressions) into weeks counted back from last.
func brandOfRows(rows []gsc.Row, last time.Time) brandReading {
	last = time.Date(last.Year(), last.Month(), last.Day(), 0, 0, 0, 0, time.UTC)
	r := brandReading{weeks: make([]float64, brandWeeks)}
	for _, row := range rows {
		day, err := time.Parse(time.DateOnly, row.Key)
		if err != nil {
			continue
		}
		back := int(last.Sub(day).Hours() / 24)
		if back < 0 || back >= brandWeeks*7 {
			continue
		}
		r.weeks[brandWeeks-1-back/7] += row.Impressions
		switch {
		case back < 28:
			r.current += row.Impressions
		case back < 56:
			r.previous += row.Impressions
		}
	}
	first := 0
	for first < brandWeeks && r.weeks[first] == 0 {
		first++
	}
	r.dataWeeks = brandWeeks - first
	for _, v := range r.weeks[:brandBase] {
		r.baseline += v
	}
	r.baseline /= brandBase / 4
	return r
}

// why says what the site still lacks to make the picture ("" when it has enough) and how much of it it has.
func (r brandReading) why() (string, int) {
	switch {
	case r.dataWeeks == 0:
		return brandWhyNone, 0
	case r.dataWeeks < brandMinData:
		return brandWhyYoung, r.dataWeeks
	case r.current < brandMinNow:
		return brandWhyFew, int(r.current)
	}
	return "", 0
}

// multiplier is the 28 days against the baseline, and whether it is worth saying.
func (r brandReading) multiplier() (float64, bool) {
	if r.baseline < brandMinBase {
		return 0, false
	}
	m := r.current / r.baseline
	return m, m >= brandMinMult
}

// brandTimes is a multiplier as the picture says it: a decimal under ten, whole from ten.
func (l *cardLang) brandTimes(m float64) string {
	if m >= 9.95 { // 9.96 reads "10×", never "10.0×"
		return l.float(math.Round(m), 0) + "×"
	}
	return l.float(math.Round(m*10)/10, -1) + "×"
}

// brandLine is the picture's words, ready for the spec: the count's column (big, label, the dates it covers and the
// change as a pill), the multiplier's (empty when it is not worth saying), the latest week and the weeks themselves.
type brandLine struct {
	big, label, dates, change   string
	dir                         int
	mult, multLabel, multDetail string
	latest                      string
	weeks                       []float64
	base                        float64 // the baseline, per week
}

// brandWords says a reading in the language of the picture; last is the last day it counts.
func brandWords(l *cardLang, r brandReading, last time.Time) brandLine {
	b := brandLine{weeks: r.weeks, base: r.baseline / 4}
	b.big, b.label = l.number(int64(r.current)), l.brandCount
	b.dates = l.shortDay(last.AddDate(0, 0, -27), false) + " – " + l.shortDay(last, false)
	b.latest = fmt.Sprintf(l.brandLatest, l.number(int64(r.weeks[brandWeeks-1])))
	if m, ok := r.multiplier(); ok {
		b.mult, b.multLabel = l.brandTimes(m), l.brandMore
		b.multDetail = fmt.Sprintf(l.brandPerDays, l.number(int64(math.Round(r.baseline))), l.number(int64(r.current)))
	}
	if r.previous > 0 {
		d := (r.current - r.previous) / r.previous * 100
		if math.Round(d) != 0 {
			b.dir = 1
			if d < 0 {
				b.dir = -1
			}
			b.change = fmt.Sprintf("%+.0f%% %s", d, l.brandVs)
		}
	}
	return b
}

// Why a site cannot make the brand searches picture yet, as the dialog says it on the greyed-out card.
const (
	brandWhySearch = "search" // Search Console is off or not connected to a property
	brandWhyError  = "error"  // Google did not answer
	brandWhyNone   = "none"   // not one search for the brand name: most likely the name is not what people type
	brandWhyYoung  = "young"  // fewer than brandMinData weeks of data
	brandWhyFew    = "few"    // fewer than brandMinNow searches in the 28 days
)

// brandPicture reads the weeks from Search Console and says whether the site can make the picture, and if not, why.
func (a *API) brandPicture(c cardReading, n *cardNumbers) {
	n.BrandWhy = brandWhySearch
	if !a.moduleOn(c.r, c.site, "search") {
		return
	}
	conn, err := a.Ctl.SearchConsoleOf(c.r.Context(), c.site)
	if err != nil || conn.Property == "" {
		return
	}
	brand := brandName(conn.Brand, c.domain)
	if brand == "" {
		return
	}
	last := startOfDay(a.Now().In(c.loc), c.loc).AddDate(0, 0, -brandLagDays)
	from := last.AddDate(0, 0, -(brandWeeks*7 - 1))
	body, _, err := a.searchBody(c.r.Context(), c.site, conn, c.loc, gsc.Query{From: from, To: last, Dimension: "date", Matches: gsc.BrandRegex(brand, brandDefault(c.domain)), Limit: 1000}, from, last)
	if err != nil {
		n.BrandWhy = brandWhyError
		return
	}
	rows, _ := body["rows"].([]gsc.Row)
	reading := brandOfRows(rows, last)
	n.BrandWhy, n.BrandHave = reading.why()
	if n.BrandWhy == brandWhyNone {
		n.BrandName = brand
	}
	if n.BrandWhy != "" {
		return
	}
	line := brandWords(n.l(), reading, last)
	n.HasBrand, n.brand = true, &line
}

// brandOf makes the spec the brand searches picture: its numbers and the Search Console badge that stands behind them,
// or, for a site that cannot make it yet, the one line that says so.
func (n *cardNumbers) brandOf(spec *cards.Spec) {
	l := n.l()
	spec.Template, spec.Rows, spec.Stats = "brand", nil, nil
	if n.brand == nil {
		spec.Big, spec.Label, spec.Series, spec.Change, spec.Dir, spec.Mult = l.noBrand, "", nil, "", 0, ""
		return
	}
	b := n.brand
	spec.Title, spec.Big, spec.Label, spec.Detail, spec.Change, spec.Dir = l.brandTitle, b.big, b.label, b.dates, b.change, b.dir
	spec.Mult, spec.MultLabel, spec.MultDetail = b.mult, b.multLabel, b.multDetail
	spec.Legend, spec.LegendNow, spec.LegendOld = l.brandLegend, l.brandNow, l.brandOld
	spec.Series, spec.Base, spec.Foot = b.weeks, b.base, b.latest
	if n.gscSource != "" {
		spec.Badge, spec.Source = l.searchBadge, n.gscSource
	}
}
