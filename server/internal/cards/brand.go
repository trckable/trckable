package cards

import (
	"fmt"
	"strings"
	"text/template"
)

// The brand searches picture: how many people search Google for the site's own name. A title under the domain, the
// big number (a multiplier against the baseline, or the count), what it is, the sentence under it, the weeks as bars
// (the last four in the accent, the earlier ones muted) with a dashed line at the baseline, and the foot. Words:
// Domain, Title, Big, Label, Detail (with Change in it, and Dir), Series, Base (the baseline, per week), Foot, Badge
// and Source. With no Series the picture is only its Big line (a site with too few searches yet).

// brandRecent is how many of the last weeks are drawn in the accent: the 28 days the number counts.
const brandRecent = 4

func init() {
	plain := template.Must(template.New("brand").Parse(`<rect width="{{.L.W}}" height="{{.L.H}}" fill="{{.BG}}"/>`))
	Templates["brand"] = Template{Shapes: plain, Runs: brandRuns, Data: brandData}
}

// brandPlan is where the picture's lines and its bars stand: fractions of the room between the domain's line and the foot.
type brandPlan struct {
	titleY, bigY, labelY, detailY int
	barTop, barBase               float64
}

func brandPlanOf(s Spec) brandPlan {
	l := s.layout()
	span := float64(l.FootY - l.DomainY)
	at := func(share float64) int { return l.DomainY + int(span*share) }
	return brandPlan{titleY: at(0.11), bigY: at(0.40), labelY: at(0.52), detailY: at(0.62), barTop: float64(at(0.69)), barBase: float64(at(0.90))}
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
	big := fitPx(s.Big, 130*l.K*l.Display, 24, room)
	runs = append(runs,
		Run{X: l.Left, Y: p.titleY, Px: l.px(28), Spans: []Span{{Text: fitWith(false, s.Title, room, l.px(28)), Ink: s.Theme.Muted}}},
		Run{X: l.Left - l.n(5), Y: p.bigY, Px: big, Spans: []Span{{Text: s.Big, Bold: true, Ink: s.ink()}}},
		Run{X: l.Left, Y: p.labelY, Px: l.px(34), Spans: []Span{{Text: fitWith(false, s.Label, room, l.px(34)), Ink: s.Theme.FG}}},
	)
	if s.Detail != "" {
		runs = append(runs, Run{X: l.Left, Y: p.detailY, Px: detailPx(s, room), Spans: detailSpans(s, room)})
	}
	return runs
}

// detailPx is the detail line's size: 26 at the link preview's scale, smaller until it fits (a longer language says more).
func detailPx(s Spec, room float64) float64 {
	l := s.layout()
	px := l.px(26)
	for px > l.px(16) && measure(false, s.Detail, px) > room {
		px -= 1
	}
	return px
}

// detailSpans is the detail sentence with the change in the colour of its sign, cut with an ellipsis when it still does not fit.
func detailSpans(s Spec, room float64) []Span {
	px := detailPx(s, room)
	text := fitWith(false, s.Detail, room, px)
	muted := Span{Text: text, Ink: s.Theme.Muted}
	if s.Change == "" || s.Dir == 0 || text != s.Detail {
		return []Span{muted}
	}
	before, after, ok := strings.Cut(s.Detail, s.Change)
	if !ok {
		return []Span{muted}
	}
	return []Span{{Text: before, Ink: s.Theme.Muted}, {Text: s.Change, Ink: pillInk(s)}, {Text: after, Ink: s.Theme.Muted}}
}

// brandData is the weeks as bars and the dashed baseline across them. Numbers only.
func brandData(s Spec, f Frame) string {
	n := len(s.Series)
	if n == 0 {
		return ""
	}
	l := f.L
	p := brandPlanOf(s)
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
	var b strings.Builder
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
		// The dashed line, one short rectangle at a time (the rasteriser has no dashes).
		y := p.barBase - s.Base/top*height
		dash, off, thick := float64(l.n(11)), float64(l.n(8)), float64(l.n(3))
		for x := float64(l.Left); x < float64(l.Right); x += dash + off {
			fmt.Fprintf(&b, `<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="%s" fill-opacity="0.85"/>`, x, y-thick/2, min(dash, float64(l.Right)-x), thick, s.Theme.Muted)
		}
	}
	return b.String()
}
