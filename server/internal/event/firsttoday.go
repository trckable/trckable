package event

import "time"

// FirstToday says whether a first-seen time (unix ms, 0 when unknown) falls on the same day as now in the site's time zone. An unknown time or zone is never "today".
func FirstToday(firstSeen int64, now time.Time, loc *time.Location) bool {
	if firstSeen <= 0 || loc == nil {
		return false
	}
	a, b := time.UnixMilli(firstSeen).In(loc), now.In(loc)
	return a.Year() == b.Year() && a.YearDay() == b.YearDay()
}
