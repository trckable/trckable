package gsc

import (
	"regexp"
	"testing"
)

func TestBrandRegex(t *testing.T) {
	re := regexp.MustCompile(BrandRegex("kalendarfestash"))
	for _, q := range []string{"kalendarfestash", "kalendar festash", "Kalendar-Festash app", "kalendar.festash.com"} {
		if !re.MatchString(q) {
			t.Errorf("%q not matched", q)
		}
	}
	for _, q := range []string{"kalendar", "festash", "calendar festash"} {
		if re.MatchString(q) {
			t.Errorf("%q matched", q)
		}
	}
	if !regexp.MustCompile(BrandRegex("my site")).MatchString("mysite") {
		t.Error("a spaced name misses its joined form")
	}
	if !regexp.MustCompile(BrandRegex("a+b")).MatchString("a+b") {
		t.Error("special characters are not escaped")
	}
	two := regexp.MustCompile(BrandRegex("Festash App", "kalendarfestash", "kalendarfestash"))
	if !two.MatchString("festash app login") || !two.MatchString("kalendar festash") || two.MatchString("festash") {
		t.Error("two names: each must match on its own, and nothing else")
	}
}
