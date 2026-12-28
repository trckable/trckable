package server

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/trckable/trckable/server/internal/config"
)

func TestMemoryReleaseDecision(t *testing.T) {
	p := memoryPolicy{idle: 3 * time.Minute, floor: 96 << 20, growth: 32 << 20}
	cases := []struct {
		name      string
		since     time.Duration
		held      int64
		lastAfter int64
		want      bool
	}{
		{"a recent report", time.Minute, 300 << 20, 0, false},
		{"idle and above the floor", 4 * time.Minute, 300 << 20, 0, true},
		{"idle but under the floor", 4 * time.Minute, 90 << 20, 0, false},
		{"idle, no growth since the last release", 4 * time.Minute, 120 << 20, 100 << 20, false},
		{"idle, just under the growth", 4 * time.Minute, 131 << 20, 100 << 20, false},
		{"idle, grown since the last release", 4 * time.Minute, 140 << 20, 100 << 20, true},
		{"idle exactly long enough", 3 * time.Minute, 200 << 20, 60 << 20, true},
	}
	for _, c := range cases {
		if got := p.due(c.since, c.held, c.lastAfter); got != c.want {
			t.Errorf("%s: due = %v, want %v", c.name, got, c.want)
		}
	}
}

// A report asking for the store is what keeps the memory release away.
func TestAskingForTheStoreCountsAsAReport(t *testing.T) {
	s := newTestServer(t, config.Config{})
	if s.lastReport.Load() != 0 {
		t.Fatal("a report was recorded before any")
	}
	s.api.Query()
	if s.lastReport.Load() == 0 {
		t.Error("api.Query did not record a report")
	}
}

// A release that fails is not tried again at once: the next one waits for the
// store to grow.
func TestFailedMemoryReleaseIsNotRetriedAtOnce(t *testing.T) {
	p := defaultMemoryPolicy
	var lastAfter int64
	held := int64(300 << 20)
	calls := 0
	fail := func(context.Context) (int64, int64, bool, error) {
		calls++
		return 0, 0, false, errors.New("the squeeze was refused")
	}
	if !p.due(time.Hour, held, lastAfter) {
		t.Fatal("not due to begin with")
	}
	releaseNow(context.Background(), held, &lastAfter, fail)
	if calls != 1 {
		t.Fatalf("calls = %d", calls)
	}
	if p.due(time.Hour, held, lastAfter) {
		t.Error("due again at once after a failure")
	}
	if !p.due(time.Hour, held+releaseGrowth+1, lastAfter) {
		t.Error("not due again after the store grew")
	}

	// A skipped release (the store in use) is looked at again next minute.
	lastAfter = 0
	releaseNow(context.Background(), held, &lastAfter, func(context.Context) (int64, int64, bool, error) { return 0, 0, false, nil })
	if lastAfter != 0 {
		t.Errorf("lastAfter = %d after a skip", lastAfter)
	}
}
