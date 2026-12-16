// Package wrapped works out a site's year in review: the numbers behind the
// story the dashboard plays in December and January. It is pure: the caller
// reads the year's report and hands it in, so every number and the site's
// title come from one place and are the same for the same data.
package wrapped

import (
	"math"
	"time"
)

// MinDays is how many days a site needs behind it, counted from its first day
// with people in the year, before there is a year to look back on.
const MinDays = 14

// The titles a year can be given, in the order they are tried.
const (
	FastGrower     = "fast_grower"
	GlobalReach    = "global_reach"
	SearchFavorite = "search_favorite"
	SteadyBuilder  = "steady_builder"
)

const (
	growerFactor   = 2.0 // people grew at least this many times, first full month to last
	reachCountries = 10  // countries that sent people
	searchShare    = 0.4 // the share of people search brought
	showFactor     = 1.5 // growth is told only when it is this much (or more)
)

// Day is one day's people.
type Day struct {
	Day    string // YYYY-MM-DD, the site's time
	People int64
}

// Name is a value with the people it brought.
type Name struct {
	Value  string
	People int64
}

// In is what the year's report says.
type In struct {
	Year      int
	Today     time.Time // the site's today (its own zone)
	Days      []Day     // every day of the range, oldest first, gap-filled
	People    int64     // different people over the whole range
	Countries []Name    // the report's top countries (blank values dropped by the caller)
	Sources   []Name    // the report's top referrers
	Channels  []Name    // the report's channels
}

// Growth is how many times more people came in the last full month than in the
// first one.
type Growth struct {
	Factor float64 `json:"factor"`
	Since  string  `json:"since"` // YYYY-MM, the first full month
}

// Best is the busiest day.
type Best struct {
	Day    string `json:"day"`
	People int64  `json:"people"`
}

// Year is the answer.
type Year struct {
	Year      int     `json:"year"`
	Available bool    `json:"available"`
	Start     string  `json:"start,omitempty"`
	People    int64   `json:"people"`
	Growth    *Growth `json:"growth,omitempty"`
	Best      *Best   `json:"best_day,omitempty"`
	Series    []int64 `json:"series"`
	Source    string  `json:"source,omitempty"`
	Country   string  `json:"country,omitempty"`
	Title     string  `json:"title,omitempty"`
}

// Bounds is the range a year covers in the site's zone, as UTC instants:
// January 1 up to now's end of day for the running year, the whole year for
// one that is over. Only the running year and the one before it have a story.
func Bounds(now time.Time, loc *time.Location, year int) (from, to time.Time, ok bool) {
	here := now.In(loc)
	if year != here.Year() && year != here.Year()-1 {
		return time.Time{}, time.Time{}, false
	}
	from = time.Date(year, 1, 1, 0, 0, 0, 0, loc)
	to = time.Date(year+1, 1, 1, 0, 0, 0, 0, loc)
	if year == here.Year() {
		to = time.Date(here.Year(), here.Month(), here.Day()+1, 0, 0, 0, 0, loc)
	}
	return from.UTC(), to.UTC(), true
}

// Of tells the year. Without MinDays behind the site it says so and nothing else.
func Of(in In) Year {
	out := Year{Year: in.Year, People: in.People, Series: make([]int64, len(in.Days))}
	first := -1
	for i, d := range in.Days {
		out.Series[i] = d.People
		if first < 0 && d.People > 0 {
			first = i
		}
	}
	if first < 0 || len(in.Days)-first < MinDays {
		out.Series = []int64{}
		return out
	}
	out.Available = true
	out.Start = in.Days[first].Day
	best := in.Days[first]
	for _, d := range in.Days[first:] {
		if d.People > best.People {
			best = d
		}
	}
	out.Best = &Best{Day: best.Day, People: best.People}
	growth, factor := growthOf(in, out.Start)
	if growth != nil && growth.Factor >= showFactor {
		out.Growth = growth
	}
	if len(in.Sources) > 0 {
		out.Source = in.Sources[0].Value
	}
	if len(in.Countries) > 0 {
		out.Country = in.Countries[0].Value
	}
	out.Title = titleOf(in, factor)
	return out
}

// growthOf compares the last full month with the first one: months wholly
// inside the year that begin on or after the site's first day. Under two
// such months there is nothing to compare, and the factor is 0.
func growthOf(in In, start string) (*Growth, float64) {
	sums := map[string]int64{}
	var months []string
	for _, d := range in.Days {
		m := d.Day[:7]
		if _, ok := sums[m]; !ok {
			months = append(months, m)
		}
		sums[m] += d.People
	}
	thisMonth := in.Today.Format("2006-01")
	var full []string
	for _, m := range months {
		over := in.Today.Year() != in.Year || m < thisMonth // the month has ended
		if m+"-01" >= start && over {
			full = append(full, m)
		}
	}
	if len(full) < 2 || sums[full[0]] <= 0 {
		return nil, 0
	}
	f := float64(sums[full[len(full)-1]]) / float64(sums[full[0]])
	return &Growth{Factor: math.Round(f*10) / 10, Since: full[0]}, f
}

// titleOf gives the year its one title: the first of the rules that holds.
func titleOf(in In, factor float64) string {
	switch {
	case factor >= growerFactor:
		return FastGrower
	case len(in.Countries) >= reachCountries:
		return GlobalReach
	case in.People > 0 && searchOf(in.Channels, in.People):
		return SearchFavorite
	}
	return SteadyBuilder
}

func searchOf(channels []Name, people int64) bool {
	for _, c := range channels {
		if c.Value == "Search" {
			return float64(c.People)/float64(people) >= searchShare
		}
	}
	return false
}
