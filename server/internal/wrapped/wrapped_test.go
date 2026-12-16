package wrapped

import (
	"testing"
	"time"
)

var utc = time.UTC

// days builds the range from January 1 to today, one number per day from per.
func days(year int, today time.Time, per func(d time.Time) int64) []Day {
	var out []Day
	for d := time.Date(year, 1, 1, 0, 0, 0, 0, utc); !d.After(today); d = d.AddDate(0, 0, 1) {
		out = append(out, Day{Day: d.Format("2006-01-02"), People: per(d)})
	}
	return out
}

func flat(n int64) func(time.Time) int64 { return func(time.Time) int64 { return n } }

func TestStartBestDayAndPeople(t *testing.T) {
	today := time.Date(2026, 12, 10, 0, 0, 0, 0, utc)
	in := In{Year: 2026, Today: today, People: 900, Sources: []Name{{"news.ycombinator.com", 40}}, Countries: []Name{{"DE", 30}},
		Days: days(2026, today, func(d time.Time) int64 {
			switch d.Format("2006-01-02") {
			case "2026-01-01", "2026-01-02", "2026-01-03":
				return 0 // the site had no one yet
			case "2026-06-01":
				return 80
			}
			return 5
		})}
	y := Of(in)
	if !y.Available || y.Start != "2026-01-04" || y.People != 900 || y.Source != "news.ycombinator.com" || y.Country != "DE" {
		t.Fatalf("%+v", y)
	}
	if y.Best == nil || y.Best.Day != "2026-06-01" || y.Best.People != 80 {
		t.Fatalf("best day: %+v", y.Best)
	}
	if len(y.Series) != len(in.Days) {
		t.Fatalf("one number a day: %d of %d", len(y.Series), len(in.Days))
	}
}

func TestUnderTwoWeeksIsNoWrapped(t *testing.T) {
	today := time.Date(2026, 12, 10, 0, 0, 0, 0, utc)
	start := today.AddDate(0, 0, -(MinDays - 2)) // 13 days with today
	in := In{Year: 2026, Today: today, People: 50, Days: days(2026, today, func(d time.Time) int64 {
		if d.Before(start) {
			return 0
		}
		return 4
	})}
	if y := Of(in); y.Available || y.Title != "" || len(y.Series) != 0 {
		t.Fatalf("13 days: %+v", y)
	}
	in.Days = days(2026, today, func(d time.Time) int64 {
		if d.Before(start.AddDate(0, 0, -1)) {
			return 0
		}
		return 4
	})
	if y := Of(in); !y.Available {
		t.Fatalf("14 days: %+v", y)
	}
	if y := Of(In{Year: 2026, Today: today, Days: days(2026, today, flat(0))}); y.Available {
		t.Fatalf("no one at all: %+v", y)
	}
}

// People double every month: the site grew, and says by how much.
func TestFastGrower(t *testing.T) {
	today := time.Date(2026, 12, 10, 0, 0, 0, 0, utc)
	in := In{Year: 2026, Today: today, People: 5000, Countries: []Name{{"US", 1}}, Days: days(2026, today, func(d time.Time) int64 {
		return int64(2 + int(d.Month())*2)
	})}
	y := Of(in)
	if y.Title != FastGrower || y.Growth == nil || y.Growth.Since != "2026-01" {
		t.Fatalf("%+v %+v", y, y.Growth)
	}
	// 4 a day over 31 days of January, 24 a day over 30 of November: 5.8 times.
	if y.Growth.Factor != 5.8 {
		t.Fatalf("factor %v", y.Growth.Factor)
	}
}

func TestGrowthWaitsForTwoFullMonths(t *testing.T) {
	today := time.Date(2026, 2, 20, 0, 0, 0, 0, utc)
	in := In{Year: 2026, Today: today, People: 100, Days: days(2026, today, func(d time.Time) int64 { return int64(d.Month()) * 10 })}
	if y := Of(in); y.Growth != nil || y.Title != SteadyBuilder {
		t.Fatalf("only January is over: %+v", y)
	}
}

func TestSmallGrowthIsNotTold(t *testing.T) {
	today := time.Date(2026, 12, 10, 0, 0, 0, 0, utc)
	in := In{Year: 2026, Today: today, People: 100, Days: days(2026, today, func(d time.Time) int64 {
		if d.Month() == time.November {
			return 6
		}
		return 5
	})}
	if y := Of(in); y.Growth != nil || y.Title != SteadyBuilder {
		t.Fatalf("1.2 times is not told: %+v", y)
	}
}

func TestGlobalReach(t *testing.T) {
	today := time.Date(2026, 12, 10, 0, 0, 0, 0, utc)
	var countries []Name
	for _, c := range []string{"US", "DE", "FR", "GB", "NL", "ES", "IT", "PL", "SE", "CA"} {
		countries = append(countries, Name{c, 3})
	}
	in := In{Year: 2026, Today: today, People: 100, Countries: countries, Days: days(2026, today, flat(5))}
	if y := Of(in); y.Title != GlobalReach {
		t.Fatalf("ten countries: %s", y.Title)
	}
	in.Countries = countries[:9]
	if y := Of(in); y.Title != SteadyBuilder {
		t.Fatalf("nine countries: %s", y.Title)
	}
}

func TestSearchFavorite(t *testing.T) {
	today := time.Date(2026, 12, 10, 0, 0, 0, 0, utc)
	in := In{Year: 2026, Today: today, People: 100, Channels: []Name{{"Search", 40}, {"Direct", 60}}, Days: days(2026, today, flat(5))}
	if y := Of(in); y.Title != SearchFavorite {
		t.Fatalf("40 of 100: %s", y.Title)
	}
	in.Channels = []Name{{"Search", 39}, {"Direct", 61}}
	if y := Of(in); y.Title != SteadyBuilder {
		t.Fatalf("39 of 100: %s", y.Title)
	}
}

// A growing site that also reaches ten countries is a grower: the order is fixed.
func TestTheFirstRuleWins(t *testing.T) {
	today := time.Date(2026, 12, 10, 0, 0, 0, 0, utc)
	var countries []Name
	for i := 0; i < 10; i++ {
		countries = append(countries, Name{string(rune('A' + i)), 1})
	}
	in := In{Year: 2026, Today: today, People: 100, Countries: countries, Channels: []Name{{"Search", 90}}, Days: days(2026, today, func(d time.Time) int64 { return int64(d.Month()) * 3 })}
	if y := Of(in); y.Title != FastGrower {
		t.Fatalf("%s", y.Title)
	}
	in.Days = days(2026, today, flat(5))
	if y := Of(in); y.Title != GlobalReach {
		t.Fatalf("%s", y.Title)
	}
}

func TestBoundsAreTheYearInTheSitesZone(t *testing.T) {
	ny, _ := time.LoadLocation("America/New_York")
	now := time.Date(2026, 12, 16, 3, 0, 0, 0, utc) // still the 15th in New York
	from, to, ok := Bounds(now, ny, 2026)
	if !ok || !from.Equal(time.Date(2026, 1, 1, 5, 0, 0, 0, utc)) || !to.Equal(time.Date(2026, 12, 16, 5, 0, 0, 0, utc)) {
		t.Fatalf("running year: %v %v %v", from, to, ok)
	}
	// In January the year before is a whole year.
	now = time.Date(2027, 1, 5, 12, 0, 0, 0, utc)
	from, to, ok = Bounds(now, utc, 2026)
	if !ok || !from.Equal(time.Date(2026, 1, 1, 0, 0, 0, 0, utc)) || !to.Equal(time.Date(2027, 1, 1, 0, 0, 0, 0, utc)) {
		t.Fatalf("last year: %v %v %v", from, to, ok)
	}
	for _, y := range []int{2024, 2028} {
		if _, _, ok := Bounds(now, utc, y); ok {
			t.Fatalf("%d has no story", y)
		}
	}
}
