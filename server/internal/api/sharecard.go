package api

import (
	"context"
	"fmt"
	"image"
	"log/slog"
	"math"
	"net/http"
	"net/url"
	"time"

	"github.com/trckable/trckable/server/internal/cards"
	"github.com/trckable/trckable/server/internal/headcount"
	"github.com/trckable/trckable/server/internal/query"
)

// A share card of one site's numbers, drawn here: the dashboard's Share
// dialog shows it and downloads it, so preview and file are one picture.
//
//	GET /api/v1/sites/{site}/card
//	t        overview | numbers | grid | leaderboard (the top pages) | sources | places | browsers | devices (top five with bars) | toppage | topsource | topplace (one hero) | changed | search | ai | goals | sales (a title, number cards and lines) | milestone (the biggest of the period) | bestday (the day with the most people) | brand (how many people search Google for the site's name, from Search Console) (default overview). numbers is the overview without its chart, grid is four numbers, two by two
//	period   24h | 7d | 30d | all | custom (default 7d); custom takes from and to (YYYY-MM-DD). A period ends today (or this hour), as the dashboard's does; all time begins at the site's first data
//	compare  1: the change against the period just before, in a pill (off by default; not for all time)
//	metric   visitors | pageviews | engaged | revenue (default visitors)
//	stats    up to three small numbers under the chart, comma-separated (see cardStatIDs); default engaged,avgtime,country
//	shape    link | square | story | wide | post | portrait: the picture's size (cards.Formats; default link, 1200 × 630)
//	ms       milestone, with t=milestone: kind~step of the one to draw, whenever it was reached (default: the biggest of the period)
//	theme    dark | light
//	bg       gradient (default) | solid | grid | sunset | ocean
//	date     0: no period on the picture
//	name     0: no site name (and no tile) on the picture
//	accent   #rrggbb
//	thumb    1: a small picture (360 px wide) for the dialog's strip; the shape is the link preview's
//	lang     en (default) | de | es | fr | it | nl: the words, numbers and dates of the picture and its post
//	format   png (default) | json: the numbers in words and a post's text
//
// Only totals, top pages, a chart and the top country, page or source: never a visitor. Revenue is in a card
// only where the report would show it to this reader (the module on, a
// payment provider connected); asked for anywhere else it is visitors.

// cardThumbW is a thumbnail's width in pixels: twice what the strip shows, for sharp screens.
const cardThumbW = 360

// cardRenders caps the pictures drawn at once, so a burst of previews
// cannot take the server's CPU.
var cardRenders = make(chan struct{}, 2)

// thumbRenders is the thumbnails' own small pool, so the strip of pictures a dialog asks for at once
// never queues ahead of the picture a person is saving.
var thumbRenders = make(chan struct{}, 1)

// takeRender waits for a free place in pool; false when the request went away first.
func takeRender(ctx context.Context, pool chan struct{}) bool {
	select {
	case pool <- struct{}{}:
		return true
	case <-ctx.Done():
		return false
	}
}

// cardNumbers is what the cards and the post say.
type cardNumbers struct {
	Metric  string `json:"metric"`
	Big     string `json:"big"`
	Label   string `json:"label"`
	Foot    string `json:"foot"`
	Revenue bool   `json:"revenue"` // revenue may be picked
	HasData bool   `json:"has_data"`
	Post    string `json:"post"`
	// Facts are the numbers the card says, in its words, for a post to be written from: nothing is recalculated from them.
	Facts *cardFacts `json:"facts,omitempty"`
	// First is the day of the site's first data, where the card is read as words: the earliest a period can start.
	First string `json:"first_day,omitempty"`
	// What the other topics have to show, so the dialog can disable a picture with nothing behind it.
	HasSources bool `json:"has_sources"`
	HasPlaces  bool `json:"has_places"`
	HasTech    bool `json:"has_tech"`
	// And the report pictures: a period before to compare with, Search Console connected, AI visits or mentions, a goal reached, a milestone.
	HasChanged   bool              `json:"has_changed"`
	HasSearch    bool              `json:"has_search"`
	HasAI        bool              `json:"has_ai"`
	HasGoals     bool              `json:"has_goals"`
	HasMilestone bool              `json:"has_milestone"`
	HasBestDay   bool              `json:"has_bestday"`
	HasBrand     bool              `json:"has_brand"`
	BrandWhy     string            `json:"brand_why,omitempty"`  // why the brand picture cannot be made yet: search, error, none, young, few
	BrandName    string            `json:"brand_name,omitempty"` // with none, the name searched for, so the person can see it is not theirs
	BrandHave    int               `json:"brand_have,omitempty"` // with young the weeks of data, with few the searches in 28 days
	brand        *brandLine        // the brand searches picture's words, when the site can make it
	bestDay      *cards.Spec       // the best day's words, when the period has one
	digests      map[string]digest // the digest pictures, by t
	milestone    *milestoneLine
	rows         []cards.Item
	lists        map[string][]cards.Item // the top five of each list picture, by its t
	grid         []cards.Stat            // the grid's four numbers
	series       []float64
	change       string // the pick against the period before: "+12% vs previous 30 days", "" when there is none
	pct          string // the same as the percentage alone: "+12%"
	vs           string // what it is against ("previous 30 days"), said after the change
	dir          int
	stats        []cards.Stat
	domain       string
	visitors     int64
	pageviews    int64
	engaged      int64
	money        string
	w            *cardLang // the language of the words
	said         string    // the period as a post says it ("the last 7 days")
	// moneySource is the id of the provider that vouches for ALL the report's money ("" when none does); moneyStat and
	// moneyGrid say whether the overview's small numbers, or the grid's, include it.
	moneySource string
	// gscSource is "gsc" when the site's Search Console connection works right now, and stands behind every picture of it.
	gscSource            string
	moneyStat, moneyGrid bool
}

func (a *API) shareCard(w http.ResponseWriter, r *http.Request) {
	q := a.Query()
	if q == nil {
		w.Header().Set("Retry-After", "2")
		fail(w, http.StatusServiceUnavailable, "analytics store warming up")
		return
	}
	v := r.URL.Query()
	tpl := cardTemplateOf(v.Get("t"))
	kind := tpl
	if v.Get("format") == "json" {
		kind = ""
	}
	n, ok := a.cardRead(w, r, q, r.PathValue("site"), v, kind)
	if !ok {
		return
	}
	w.Header().Set("Cache-Control", "private, max-age=30")
	if v.Get("format") == "json" {
		// The text of a post says what the picture says, in its words.
		if tpl != "overview" && tpl != "numbers" {
			spec := cards.Spec{Template: tpl, Foot: n.Foot}
			if tpl == "grid" {
				spec.Label, spec.Stats = n.l().gridTitle[periodKey(v.Get("period"))], n.grid
			}
			n.pictureOf(&spec, tpl)
			n.Post = specPost(spec, tpl, n)
			n.Facts = n.factsOf(spec, tpl)
		} else {
			n.Facts = n.overviewFacts()
		}
		writeJSON(w, http.StatusOK, n)
		return
	}
	_, theme := cards.ThemeOf(v.Get("theme"))
	spec := cards.Spec{
		Template: tpl, Format: cards.FormatOf(v.Get("shape")).ID, Theme: theme, Accent: v.Get("accent"),
		Lang: n.l().code, Domain: n.domain, Big: n.Big, Label: n.Label, Foot: n.Foot, Series: n.series,
		Change: n.change, Dir: n.dir, Stats: n.stats,
		NoBrand: a.HidesBrand(r.Context(), r.PathValue("site")), Bg: v.Get("bg"),
	}
	if tpl == "grid" {
		spec.Label, spec.Stats, spec.Change, spec.Dir, spec.Series = n.l().gridTitle[periodKey(v.Get("period"))], n.grid, "", 0, nil
	}
	if tpl == "overview" || tpl == "numbers" {
		spec.Icon = a.cardIcon(r.Context(), r.PathValue("site"), n.domain)
	}
	n.pictureOf(&spec, tpl)
	n.vouchMoney(&spec, tpl)
	if v.Get("date") == "0" {
		spec.Foot = ""
	}
	if v.Get("name") == "0" {
		spec.Domain, spec.Icon = "", nil
	}
	var png []byte
	var err error
	if v.Get("thumb") == "1" {
		// A strip of small pictures to choose from: drawn once, kept; a kept one needs no slot.
		png, err = pngCache.get(spec.Key()+"|thumb", func() ([]byte, error) {
			if !takeRender(r.Context(), thumbRenders) {
				return nil, r.Context().Err()
			}
			defer func() { <-thumbRenders }()
			return spec.Thumb(cardThumbW)
		})
	} else {
		if !takeRender(r.Context(), cardRenders) {
			return
		}
		png, err = spec.PNG()
		<-cardRenders
	}
	if r.Context().Err() != nil {
		return
	}
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	w.Header().Set("Content-Type", "image/png")
	_, _ = w.Write(png) //nolint:gosec // a PNG the server drew, not markup
}

// cardRead reads the period's report the way the dashboard does, and turns
// it into the card's words; with overview, also the small numbers and the
// change against the period before.
func (a *API) cardRead(w http.ResponseWriter, r *http.Request, q *query.Q, site string, v url.Values, kind string) (cardNumbers, bool) {
	// The json's words read the overview too, when that is the card asked for: its change against the period before.
	t := cardTemplateOf(v.Get("t"))
	overview := kind == "overview" || kind == "numbers" || (kind == "" && (t == "overview" || t == "numbers"))
	si, err := a.Ctl.SiteInfo(r.Context(), site)
	if err != nil {
		fail(w, http.StatusNotFound, "site not found")
		return cardNumbers{}, false
	}
	loc, err := time.LoadLocation(si.Timezone)
	if err != nil {
		loc = time.UTC
	}
	now := a.Now().In(loc)
	l := cardLangOf(v.Get("lang"))
	var first time.Time
	if v.Get("period") == "all" || kind == "" {
		// All time begins at the site's first data, imported history included, never at its creation.
		day, err := a.firstDayOf(r.Context(), q, site, si.Timezone)
		if err != nil {
			slog.Error("share card: first day", "site", site, "err", err)
			if kind != "" || v.Get("period") == "all" {
				fail(w, http.StatusServiceUnavailable, "the site's first day could not be read")
				return cardNumbers{}, false
			}
			day = "" // the words still answer, without the first day
		}
		if day != "" {
			first, _ = time.ParseInLocation(time.DateOnly, day, loc)
		}
	}
	p := resolvePeriod(l, v.Get("period"), v.Get("from"), v.Get("to"), now, first, v.Get("compare") == "1")
	reading := cardReading{r: r, q: q, loc: loc, site: site, domain: si.Domain}
	ask := r.Clone(r.Context())
	if p.hours > 0 {
		ask.URL.RawQuery = "from=" + now.AddDate(0, 0, -1).Format("2006-01-02") + "&to=" + now.Format("2006-01-02")
	} else {
		ask.URL.RawQuery = "from=" + p.from.Format("2006-01-02") + "&to=" + p.to.Format("2006-01-02")
	}
	parsed := a.parse(w, ask, site, true)
	if parsed == nil {
		return cardNumbers{}, false
	}
	params := parsed.Params
	if p.hours > 0 {
		// The last 24 hours up to now: the hour still running counts, as on the dashboard.
		from, to := last24Hours(now)
		params.From, params.To, params.Bucket = from.UTC(), to.UTC(), "hour"
	}
	res, err := a.cachedReport(ask, q, params)
	if err != nil {
		reportFail(w, err)
		return cardNumbers{}, false
	}
	n := cardWordsOf(l, res, si.Domain, p, v.Get("metric"))
	if kind == "" && !first.IsZero() {
		n.First = first.Format(time.DateOnly)
	}
	if c, err := a.Ctl.SiteConfig(r.Context(), site); err == nil && n.Metric == "visitors" && headcount.OncePerDay(c.ConsentFree, cardDays(p)) {
		n.Label += " · " + l.oncePerDay
	}
	reading.ask, reading.res, reading.params = ask, res, params
	if overview {
		var prev *query.Result
		if p.vs != "" {
			// Only the totals of the period just before it, the same length.
			prev = a.previousReport(reading, p.hours > 0, true)
		}
		n.vs = p.vs
		n.overview(res, prev, v.Get("stats"), a.refIconOf)
	}
	if kind == "grid" || kind == "" {
		n.gridOf(res, a.refIconOf)
	}
	ver := a.verifiedOf(r.Context(), si)
	n.gscSource = verifiedSourceOf(ver, "gsc", nil)
	if res.Money != nil {
		n.moneySource = verifiedSourceOf(ver, "payments", res.Money)
	}
	a.pictures(reading, &n, p.hours > 0, kind)
	return n, true
}

// cardDays is how many days the picture's people span: the last 24 hours is one day, whatever midnight it crosses.
func cardDays(p cardPeriod) int {
	if p.hours > 0 {
		return 1
	}
	return p.days
}

// overview sets what only the overview card draws: the change of the people
// against the period before (nothing when that had none), and the small
// numbers the reader picked (stats: see cardStatsOf).
func (n *cardNumbers) overview(res, prev *query.Result, stats string, icon func(host string) image.Image) {
	if before, now := compared(n.Metric, prev, n); prev != nil && before > 0 {
		d := float64(now-before) / float64(before) * 100
		n.dir = 1
		switch {
		case math.Round(d) < 0:
			n.dir = -1
		case math.Round(d) == 0:
			n.dir = 0
		}
		if n.dir != 0 {
			n.pct = fmt.Sprintf("%+.0f%%", d)
			n.change = n.pct
			if n.vs != "" {
				n.change += " " + n.l().vs + " " + n.vs
			}
		}
	}
	// A number with nothing behind it (no engaged visit, no time on the site) is left off.
	for _, id := range cardStatsOf(stats, n.Metric) {
		if st, ok := n.stat(id, res, icon); ok {
			n.stats = append(n.stats, st)
			n.moneyStat = n.moneyStat || id == "revenue"
		}
	}
}

// compared is the picked number before and now, for the metrics that have one before (revenue is not read for it).
func compared(metric string, prev *query.Result, n *cardNumbers) (before, now int64) {
	if prev == nil {
		return 0, 0
	}
	switch metric {
	case "visitors":
		return prev.KPIs.Visitors, n.visitors
	case "pageviews":
		return prev.KPIs.Pageviews, n.pageviews
	case "engaged":
		return engagedOf(prev.KPIs), n.engaged
	}
	return 0, 0
}

// cardIcon is the picture for the card's tile: the icon the owner set for
// the site, else the site's own favicon from the cache the referrer icons
// use (fetched there, never here: the card does not wait for it, so the first
// card after a cold start has the initial and the next one the icon). nil is
// the initial in the tile.
func (a *API) cardIcon(ctx context.Context, site, domain string) image.Image {
	if _, data, err := a.Ctl.BrandIcon(ctx, site); err == nil {
		if img := cards.DecodeIcon(data); img != nil {
			return img
		}
	}
	host, ok := refHost(domain)
	if !ok {
		return nil
	}
	return a.refIconOf(host)
}

// refIconOf is a site's favicon from the referrer-icon cache, nil when there
// is none (yet: an unknown host is fetched in the background, never waited for).
func (a *API) refIconOf(site string) image.Image {
	host, ok := refHost(site)
	if !ok {
		return nil
	}
	e, known := a.refIcons.get(host, a.Now())
	if !known {
		a.lookup(host)
		return nil
	}
	if e.typ == "" {
		return nil
	}
	return cards.DecodeIcon(e.data)
}

// duration is a session's length the way the dashboard writes it: 45s, 3m 12s.
func duration(s float64) string {
	sec := int64(math.Round(s))
	switch {
	case sec < 60:
		return fmt.Sprintf("%ds", sec)
	case sec < 3600:
		return fmt.Sprintf("%dm %02ds", sec/60, sec%60)
	}
	return fmt.Sprintf("%dh %02dm", sec/3600, sec%3600/60)
}

func cardWordsOf(l *cardLang, res *query.Result, domain string, p cardPeriod, metric string) cardNumbers {
	n := cardNumbers{
		w: l, domain: domain, visitors: res.KPIs.Visitors, pageviews: res.KPIs.Pageviews, engaged: engagedOf(res.KPIs),
		Revenue: res.Money != nil, HasData: res.KPIs.Visitors > 0, Foot: p.label, said: p.post,
	}
	if res.Money != nil {
		n.money = l.money(res.Money.Revenue, res.Money.Currency, res.Money.Exponent)
	}
	// Anything not allowed or not known is visitors: revenue never slips in.
	n.Metric = "visitors"
	if metric == "pageviews" || metric == "engaged" || (metric == "revenue" && n.Revenue) {
		n.Metric = metric
	}
	for _, pt := range res.Series {
		n.series = append(n.series, pointOf(pt, n.Metric))
	}
	switch n.Metric {
	case "revenue":
		n.Big, n.Label = n.money, l.revenue
	case "pageviews":
		n.Big, n.Label = l.number(n.pageviews), l.pageviews
	case "engaged":
		n.Big, n.Label = l.number(n.engaged), l.engagedVisits
	default:
		n.Big, n.Label = l.number(n.visitors), l.visitors
	}
	n.listsOf(res)
	n.rows = n.lists["leaderboard"]
	n.HasSources, n.HasPlaces = len(n.lists["sources"]) > 0, len(n.lists["places"]) > 0
	n.HasTech = len(n.lists["devices"]) > 0 || len(n.lists["browsers"]) > 0
	n.Post = cardPost(n, p)
	return n
}

// l is the language of the picture's words: English for a card made without one.
func (n cardNumbers) l() *cardLang {
	if n.w == nil {
		return cardWords
	}
	return n.w
}

// pointOf is one chart bucket's number for the metric. Engaged visits are
// not counted per bucket: the bucket's visitors less its bounce rate, which
// draws the same shape.
func pointOf(pt query.Point, metric string) float64 {
	switch metric {
	case "revenue":
		return float64(pt.Revenue)
	case "pageviews":
		return float64(pt.Pageviews)
	case "engaged":
		return float64(pt.Visitors) * (1 - pt.Bounce)
	}
	return float64(pt.Visitors)
}

// engagedOf is the visits that did more than bounce.
func engagedOf(k query.KPIs) int64 {
	return int64(math.Round(float64(k.Sessions) * (1 - k.BounceRate)))
}
