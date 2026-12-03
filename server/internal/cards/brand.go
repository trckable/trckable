package cards

import (
	"fmt"
	"strings"
	"text/template"
)

// The brand searches picture: how many people search Google for the site's own name. A title under the domain, then
// up to two columns: the multiplier (against the baseline, only when it is worth saying) and the count of the last 28
// days with its dates and the change as a pill; then the weeks as bars (the last four in the accent, the earlier ones
// muted) with a dashed baseline, a legend above them, and the foot. Words: see Spec. With no Series the picture is only
// its Big line (a site with too few searches yet).

// brandRecent is how many of the last weeks are drawn in the accent: the 28 days the number counts.
const brandRecent = 4

func init() {
	plain := template.Must(template.New("brand").Parse(`<rect width="{{.L.W}}" height="{{.L.H}}" fill="{{.BG}}"/>`))
	Templates["brand"] = Template{Shapes: plain, Runs: brandRuns, Data: brandData}
}

// brandPlan is where the picture's lines and its bars stand: fractions of the room between the domain's line and the foot.
type brandPlan struct {
	titleY, bigY, labelY, detailY, pillY, legendY int
	barTop, barBase                               float64
}

func brandPlanOf(s Spec) brandPlan {
	l := s.layout()
	span := float64(l.FootY - l.DomainY)
	at := func(share float64) int { return l.DomainY + int(span*share) }
	return brandPlan{titleY: at(0.11), bigY: at(0.37), labelY: at(0.475), detailY: at(0.55), pillY: at(0.585), legendY: at(0.76), barTop: float64(at(0.79)), barBase: float64(at(0.925))}
}

// brandCols are where the two columns start and how wide each is; with no multiplier the count has the whole width.
func brandCols(s Spec) (leftX, rightX int, w float64) {
	l := s.layout()
	room := float64(l.Right - l.Left)
	if s.Mult == "" {
		return l.Left, l.Left, room
	}
	gap := l.n(40)
	w = (room - float64(gap)) / 2
	return l.Left, l.Left + int(w) + gap, w
}

// bigPx is the size of the big numbers: one for both columns, so they read as a pair.
func bigPx(s Spec, w float64) float64 {
	l := s.layout()
	base := 130.0
	if s.Mult != "" {
		base = 104
	}
	px := fitPx(s.Big, base*l.K*l.Display, 24, w)
	if s.Mult != "" {
		px = min(px, fitPx(s.Mult, base*l.K*l.Display, 24, w))
	}
	return px
}

// fitLine is s at the size px, smaller (down to min) until it fits room, then cut with an ellipsis.
func fitLine(s string, bold bool, room, px, min float64) (string, float64) {
	for px > min && measure(bold, s, px) > room {
		px--
	}
	return fitWith(bold, s, room, px), px
}

// pillOf is the change's pill under the count: its box and the size of its words.
func pillOf(s Spec, x int, w float64) (box [4]int, text string, px float64) {
	l := s.layout()
	pad := float64(l.n(pillPad))
	text, px = fitLine(s.Change, true, w-2*pad, l.px(24), l.px(14))
	h := l.n(40)
	return [4]int{x, brandPlanOf(s).pillY, int(measure(true, text, px) + 2*pad), h}, text, px
}

// legendOf is where the legend's right side stands: the words end at the right margin and at the dashes' left, with the
// swatch and the dashes before each.
type legendGeom struct {
	oldX, nowX, dashX, swatchX float64 // the two words' right ends, the dashes' and the swatch's left
	dash, sq                   float64
	px                         float64
}

func legendOf(s Spec) legendGeom {
	l := s.layout()
	g := legendGeom{px: l.px(22), dash: float64(l.n(30)), sq: float64(l.n(14))}
	wOld, wNow := measure(false, s.LegendOld, g.px), measure(false, s.LegendNow, g.px)
	g.oldX = float64(l.Right)
	g.dashX = g.oldX - wOld - float64(l.n(10)) - g.dash
	g.nowX = g.dashX - float64(l.n(28))
	g.swatchX = g.nowX - wNow - float64(l.n(10)) - g.sq
	return g
}

func brandRuns(s Spec) []Run {
	l := s.layout()
	p := brandPlanOf(s)
	room := float64(l.Right - l.Left)
	runs := []Run{
		{X: l.Left, Y: l.DomainY, Px: l.px(28), Spans: []Span{{Text: fitWith(false, s.Domain, room, l.px(28)), Ink: s.Theme.Muted}}},
		{X: l.Left, Y: l.FootY, Px: l.px(26), Spans: []Span{{Text: fitWith(false, s.Foot, room-float64(l.n(260)), l.px(26)), Ink: s.Theme.Muted}}},
	}
	runs = append(runs, Marks(s)...)
	if len(s.Series) == 0 {
		big := fitPx(s.Big, 64*l.K*l.Display, 24, room)
		return append(runs, Run{X: l.Left, Y: p.bigY, Px: big, Spans: []Span{{Text: fitWith(true, s.Big, room, big), Bold: true, Ink: s.Theme.FG}}})
	}
	runs = append(runs, Run{X: l.Left, Y: p.titleY, Px: l.px(28), Spans: []Span{{Text: fitWith(false, s.Title, room, l.px(28)), Ink: s.Theme.Muted}}})
	leftX, rightX, w := brandCols(s)
	big := bigPx(s, w)
	column := func(x int, num, label, detail string, ink string) {
		lt, lpx := fitLine(label, false, w, l.px(30), l.px(18))
		runs = append(runs, Run{X: x - l.n(5), Y: p.bigY, Px: big, Spans: []Span{{Text: num, Bold: true, Ink: ink}}},
			Run{X: x, Y: p.labelY, Px: lpx, Spans: []Span{{Text: lt, Ink: s.Theme.FG}}})
		if detail != "" {
			dt, dpx := fitLine(detail, false, w, l.px(24), l.px(14))
			runs = append(runs, Run{X: x, Y: p.detailY, Px: dpx, Spans: []Span{{Text: dt, Ink: s.Theme.Muted}}})
		}
	}
	if s.Mult != "" {
		column(leftX, s.Mult, s.MultLabel, s.MultDetail, s.ink())
		column(rightX, s.Big, s.Label, s.Detail, s.Theme.FG)
	} else {
		column(rightX, s.Big, s.Label, s.Detail, s.ink())
	}
	if s.Change != "" && s.Dir != 0 {
		box, text, px := pillOf(s, rightX, w)
		runs = append(runs, Run{X: box[0] + l.n(pillPad), Y: box[1] + box[3]*7/10, Px: px, Spans: []Span{{Text: text, Bold: true, Ink: pillInk(s)}}})
	}
	if s.Legend != "" {
		g := legendOf(s)
		runs = append(runs,
			Run{X: l.Left, Y: p.legendY, Px: g.px, Spans: []Span{{Text: fitWith(false, s.Legend, g.swatchX-float64(l.Left)-float64(l.n(24)), g.px), Ink: s.Theme.Muted}}},
			Run{X: int(g.nowX), Y: p.legendY, Px: g.px, End: true, Spans: []Span{{Text: s.LegendNow, Ink: s.Theme.Muted}}},
			Run{X: int(g.oldX), Y: p.legendY, Px: g.px, End: true, Spans: []Span{{Text: s.LegendOld, Ink: s.Theme.Muted}}})
	}
	return runs
}

// dashes is a dashed line from x0 to x1 at y, one short rectangle at a time (the rasteriser has no dashes).
func dashes(b *strings.Builder, l Layout, x0, x1, y float64, fill string) {
	dash, off, thick := float64(l.n(11)), float64(l.n(8)), float64(l.n(3))
	for x := x0; x < x1; x += dash + off {
		fmt.Fprintf(b, `<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="%s" fill-opacity="0.85"/>`, x, y-thick/2, min(dash, x1-x), thick, fill)
	}
}

// brandData is the pill, the legend's keys, the weeks as bars and the dashed baseline across them. Numbers only.
func brandData(s Spec, f Frame) string {
	n := len(s.Series)
	if n == 0 {
		return ""
	}
	l := f.L
	p := brandPlanOf(s)
	var b strings.Builder
	if s.Change != "" && s.Dir != 0 {
		_, rightX, w := brandCols(s)
		box, _, _ := pillOf(s, rightX, w)
		fmt.Fprintf(&b, `<rect x="%d" y="%d" width="%d" height="%d" rx="%d" fill="%s" fill-opacity="0.18"/>`, box[0], box[1], box[2], box[3], box[3]/2, pillInk(s))
	}
	if s.Legend != "" {
		g := legendOf(s)
		mid := float64(p.legendY) - g.px*0.32
		fmt.Fprintf(&b, `<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="%.1f" fill="%s"/>`, g.swatchX, mid-g.sq/2, g.sq, g.sq, g.sq*0.25, f.Ink)
		dashes(&b, l, g.dashX, g.dashX+g.dash, mid, s.Theme.Muted)
	}
	top := s.Base
	for _, v := range s.Series {
		top = max(top, v)
	}
	if top <= 0 {
		top = 1
	}
	height := p.barBase - p.barTop
	gap := float64(l.n(5))
	w := (float64(l.Right-l.Left) - gap*float64(n-1)) / float64(n)
	for i, v := range s.Series {
		x := float64(l.Left) + float64(i)*(w+gap)
		h := max(max(v, 0)/top*height, float64(l.n(3)))
		fill, opacity := s.Theme.Muted, "0.32"
		if i >= n-brandRecent {
			fill, opacity = f.Ink, "1"
		}
		fmt.Fprintf(&b, `<path d="%s" fill="%s" fill-opacity="%s"/>`, bar(x, x+w, p.barBase-h, p.barBase, min(float64(l.n(3)), h/2), 0), fill, opacity)
	}
	if s.Base > 0 {
		dashes(&b, l, float64(l.Left), float64(l.Right), p.barBase-s.Base/top*height, s.Theme.Muted)
	}
	return b.String()
}
