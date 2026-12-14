package event

import (
	"testing"
	"time"
)

func TestFirstToday(t *testing.T) {
	berlin, _ := time.LoadLocation("Europe/Berlin")
	now := time.Date(2026, 12, 14, 23, 30, 0, 0, time.UTC) // 00:30 on the 15th in Berlin
	at := func(h int, d int) int64 { return time.Date(2026, 12, d, h, 0, 0, 0, time.UTC).UnixMilli() }
	cases := []struct {
		name string
		fs   int64
		loc  *time.Location
		want bool
	}{
		{"first seen earlier today", at(1, 14), time.UTC, true},
		{"first seen yesterday", at(23, 13), time.UTC, false},
		{"unknown", 0, time.UTC, false},
		{"unknown zone", at(1, 14), nil, false},
		{"the site's day, not UTC's", at(23, 14), berlin, true},
		{"a UTC today that is yesterday there", at(10, 14), berlin, false},
	}
	for _, c := range cases {
		if got := FirstToday(c.fs, now, c.loc); got != c.want {
			t.Errorf("%s: %v, want %v", c.name, got, c.want)
		}
	}
}
