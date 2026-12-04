package api

import (
	"strings"
	"testing"
	"time"

	"github.com/trckable/trckable/server/internal/cards"
	"github.com/trckable/trckable/server/internal/gsc"
)

func TestBrandDefaultIsTheDomainsFirstLabel(t *testing.T) {
	for domain, want := range map[string]string{
		"bazzly.com":                           "bazzly",
		"www.bazzly.com":                       "bazzly",
		"WWW.Bazzly.COM":                       "bazzly",
		"blog.bazzly.com":                      "blog",
		"localhost:8080":                       "localhost",
		"a-really-long-brand-name-example.com": "a-really-long-brand-name-example",
		"":                                     "",
	} {
		if got := brandDefault(domain); got != want {
			t.Errorf("brandDefault(%q) = %q, want %q", domain, got, want)
		}
	}
}

// brandRows is a row a day for 26 weeks ending at last: base a day in the first eight weeks, now a day in the last four.
func brandRows(last time.Time, base, mid, now float64) []gsc.Row {
	var rows []gsc.Row
	for back := 0; back < brandWeeks*7; back++ {
		v := mid
		switch week := brandWeeks - 1 - back/7; {
		case week < brandBase:
			v = base
		case back < 28:
			v = now
		}
		rows = append(rows, gsc.Row{Key: last.AddDate(0, 0, -back).Format(time.DateOnly), Impressions: v})
	}
	return rows
}

var brandLast = time.Date(2026, 11, 30, 0, 0, 0, 0, time.UTC)

func TestBrandReadingNumbers(t *testing.T) {
	r := brandOfRows(brandRows(brandLast, 1, 3, 5), brandLast)
	if r.current != 140 || r.previous != 84 || r.baseline != 28 || r.dataWeeks != 26 || len(r.weeks) != brandWeeks {
		t.Fatalf("reading = %+v", r)
	}
	if r.weeks[brandWeeks-1] != 35 || r.weeks[0] != 7 {
		t.Fatalf("weeks = %v", r.weeks)
	}
	m, ok := r.multiplier()
	if !ok || m != 5 || !offered(r) {
		t.Fatalf("multiplier %v %v offered %v", m, ok, offered(r))
	}
	// Days outside the 26 weeks, and rows that are not days, are left out.
	extra := append(brandRows(brandLast, 1, 3, 5), gsc.Row{Key: "2020-01-01", Impressions: 999}, gsc.Row{Key: "later", Impressions: 999}, gsc.Row{Key: "2026-12-05", Impressions: 999})
	if got := brandOfRows(extra, brandLast); got.current != 140 {
		t.Fatalf("stray rows counted: %+v", got)
	}
}

func TestBrandMultiplierRules(t *testing.T) {
	cases := []struct {
		name            string
		base, mid, now  float64
		multiplier, say bool
		offered         bool
	}{
		{"big rise", 1, 3, 5, true, true, true},
		{"baseline under 5 in 28 days", 0.1, 1, 5, false, false, true}, // 0.1 × 8 weeks × 7 days / 2 = 2.8
		{"under 2 times", 2, 2, 3, false, false, true},                 // baseline 56, now 84: 1.5 times
		{"too few now", 0.1, 0.1, 0.5, false, false, false},            // 14 in 28 days
	}
	for _, c := range cases {
		r := brandOfRows(brandRows(brandLast, c.base, c.mid, c.now), brandLast)
		_, ok := r.multiplier()
		if ok != c.multiplier || offered(r) != c.offered {
			t.Errorf("%s: multiplier %v offered %v, reading %+v", c.name, ok, offered(r), r)
		}
	}
	// Under eight weeks of data: not offered, however much there is.
	var rows []gsc.Row
	for back := 0; back < 7*7; back++ {
		rows = append(rows, gsc.Row{Key: brandLast.AddDate(0, 0, -back).Format(time.DateOnly), Impressions: 50})
	}
	if r := brandOfRows(rows, brandLast); r.dataWeeks != 7 || offered(r) {
		t.Errorf("seven weeks of data: %+v offered %v", r, offered(r))
	}
}

func TestBrandWords(t *testing.T) {
	l := cardEN
	weeks := make([]float64, brandWeeks)
	weeks[brandWeeks-1] = 1261
	last := time.Date(2026, 11, 28, 0, 0, 0, 0, time.UTC)
	b := brandWords(l, brandReading{weeks: weeks, current: 4396, previous: 1256, baseline: 64}, last)
	if b.mult != "69×" || b.multLabel != l.brandMore || b.multDetail != "64 → 4,396 per 28 days" || b.base != 16 {
		t.Fatalf("multiplier column: %+v", b)
	}
	if b.big != "4,396" || b.label != l.brandCount || b.dates != "1 Nov – 28 Nov" || b.change != "+250% vs previous 28 days" || b.dir != 1 || b.latest != "Latest week: 1,261 searches" {
		t.Fatalf("count column: %+v", b)
	}
	if got := l.brandTimes(9.96); got != "10×" {
		t.Fatalf("9.96: %q", got)
	}
	if got := l.brandTimes(2.46); got != "2.5×" {
		t.Errorf("small multiplier: %s", got)
	}
	// No multiplier (baseline under 5): the count column alone; no change when nothing came before.
	b = brandWords(l, brandReading{weeks: weeks, current: 4396, baseline: 3}, last)
	if b.big != "4,396" || b.mult != "" || b.multDetail != "" || b.change != "" || b.dir != 0 {
		t.Fatalf("without a multiplier: %+v", b)
	}
	// A fall is signed and flat is left out.
	if b = brandWords(l, brandReading{weeks: weeks, current: 50, previous: 100, baseline: 1}, last); b.change != "-50% vs previous 28 days" || b.dir != -1 {
		t.Fatalf("fall: %+v", b)
	}
	if b = brandWords(l, brandReading{weeks: weeks, current: 100, previous: 100, baseline: 1}, last); b.change != "" || b.dir != 0 {
		t.Fatalf("flat: %+v", b)
	}
}

func TestBrandPictureSpec(t *testing.T) {
	line := brandWords(cardEN, brandOfRows(brandRows(brandLast, 1, 3, 5), brandLast), brandLast)
	n := cardNumbers{w: cardEN, domain: "bazzly.com", gscSource: cards.SourceSearch, brand: &line, HasBrand: true}
	spec := cards.Spec{Template: "brand", Domain: n.domain, Foot: "7 Nov – 6 Dec"}
	n.pictureOf(&spec, "brand")
	n.vouchMoney(&spec, "brand")
	if spec.Template != "brand" || spec.Badge != cardEN.searchBadge || spec.Source != cards.SourceSearch || len(spec.Series) != brandWeeks || spec.Foot != line.latest || spec.Mult != "5×" || spec.Legend != cardEN.brandLegend || spec.Title != cardEN.brandTitle {
		t.Fatalf("spec: %+v", spec)
	}
	svg, err := spec.SVG()
	if err != nil || !strings.Contains(string(svg), "5×") || !strings.Contains(string(svg), cardEN.searchBadge) {
		t.Fatalf("svg: %v %s", err, svg)
	}
	// A site that cannot make it yet gets the one line, and no badge on it.
	none := cardNumbers{w: cardEN, domain: "bazzly.com", gscSource: cards.SourceSearch}
	spec = cards.Spec{Template: "brand", Domain: n.domain, Badge: "x", Source: "y"}
	none.pictureOf(&spec, "brand")
	none.vouchMoney(&spec, "brand")
	if spec.Big != cardEN.noBrand || spec.Series != nil || spec.Badge != "x" && spec.Badge != "" {
		t.Fatalf("empty spec: %+v", spec)
	}
	if !none.empty(&spec, "brand") {
		t.Fatal("a brand picture with no numbers is empty")
	}
	if specPost(cards.Spec{Template: "brand", Big: "5×", Label: "more people search for us", Change: "+10% vs previous 28 days", Mult: "5×", MultLabel: "more"}, "brand", n) == "" {
		t.Fatal("no post")
	}
}

func offered(r brandReading) bool { why, _ := r.why(); return why == "" }

func TestBrandWhy(t *testing.T) {
	if why, _ := brandOfRows(nil, brandLast).why(); why != brandWhyNone {
		t.Errorf("no searches: %q", why)
	}
	rows := []gsc.Row{}
	for d := 0; d < 7*7; d++ {
		rows = append(rows, gsc.Row{Key: brandLast.AddDate(0, 0, -d).Format(time.DateOnly), Impressions: 5})
	}
	if why, have := brandOfRows(rows, brandLast).why(); why != brandWhyYoung || have != 7 {
		t.Errorf("seven weeks: %q %d", why, have)
	}
	rows = rows[:0]
	for w := 0; w < 10; w++ {
		rows = append(rows, gsc.Row{Key: brandLast.AddDate(0, 0, -w*7).Format(time.DateOnly), Impressions: 3})
	}
	if why, have := brandOfRows(rows, brandLast).why(); why != brandWhyFew || have != 12 {
		t.Errorf("few searches: %q %d", why, have)
	}
}

func TestBrandName(t *testing.T) {
	for _, c := range []struct{ set, domain, want string }{
		{"", "kalendarfestash.com", "kalendarfestash"},
		{"kalendarfestash.com", "kalendarfestash.com", "kalendarfestash"},
		{" www.Shop.de ", "x.com", "shop"},
		{"Kalendar Festash", "kalendarfestash.com", "Kalendar Festash"},
	} {
		if got := brandName(c.set, c.domain); got != c.want {
			t.Errorf("brandName(%q, %q) = %q, want %q", c.set, c.domain, got, c.want)
		}
	}
}
