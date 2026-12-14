package realtime

import (
	"testing"
	"time"

	"github.com/trckable/trckable/server/internal/event"
)

func TestLiveMarksNewOnlyWhenKnown(t *testing.T) {
	h := New()
	h.Zone = func(string) *time.Location { return time.UTC }
	ch := make(chan Live, 4)
	h.mu.Lock()
	h.subs["s"] = map[chan Live]struct{}{ch: {}}
	h.mu.Unlock()
	ts := time.Date(2026, 12, 14, 12, 0, 0, 0, time.UTC)
	h.Publish([]event.Event{
		{Site: "s", Kind: event.KindPageview, TS: ts.UnixMilli(), Visitor: 1, FirstSeen: ts.Add(-time.Hour).UnixMilli()},
		{Site: "s", Kind: event.KindPageview, TS: ts.UnixMilli(), Visitor: 2, FirstSeen: ts.Add(-48 * time.Hour).UnixMilli()},
		{Site: "s", Kind: event.KindPageview, TS: ts.UnixMilli(), Visitor: 3},
	})
	got := []bool{(<-ch).New, (<-ch).New, (<-ch).New}
	if got[0] != true || got[1] || got[2] {
		t.Fatalf("new flags %v, want [true false false]", got)
	}
}
