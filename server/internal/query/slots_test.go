package query

import (
	"context"
	"errors"
	"testing"
	"time"
)

func TestReadsQueueWhenAllSlotsAreTaken(t *testing.T) {
	for range concurrentReads {
		if err := acquireRead(context.Background()); err != nil {
			t.Fatal(err)
		}
	}
	defer func() {
		for range concurrentReads {
			releaseRead()
		}
	}()
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()
	if err := acquireRead(ctx); !errors.Is(err, context.DeadlineExceeded) || errors.Is(err, ErrBusy) {
		t.Fatalf("a third read should wait for a slot and give up at its own deadline, got %v", err)
	}
	releaseRead()
	if err := acquireRead(context.Background()); err != nil {
		t.Fatalf("a freed slot should be taken: %v", err)
	}
}

// A third read at once waits for a slot, and when none is freed in readWait it
// answers ErrBusy (a time out, so the endpoints answer it as one) instead of hanging.
func TestAThirdReadTimesOutBusyAndNeverRunsAQuery(t *testing.T) {
	old := readWait
	readWait = 30 * time.Millisecond
	defer func() { readWait = old }()
	for range concurrentReads {
		if err := acquireRead(context.Background()); err != nil {
			t.Fatal(err)
		}
	}
	defer func() {
		for range concurrentReads {
			releaseRead()
		}
	}()
	start := time.Now()
	// No store behind it: it must give up before it would touch one.
	_, err := Q{}.SurgeSeries(context.Background(), "s", time.Now())
	if !errors.Is(err, ErrBusy) || !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("a third surge read: %v", err)
	}
	if _, err := (Q{}).BusierFirst(context.Background(), "s"); !errors.Is(err, ErrBusy) {
		t.Fatalf("a third busier read: %v", err)
	}
	if took := time.Since(start); took < 30*time.Millisecond || took > 2*time.Second {
		t.Fatalf("it waited %v for a slot", took)
	}
}

func TestExportMayAskForMoreRowsThanTheDashboard(t *testing.T) {
	if maxRows(false) != 100 || maxRows(true) != ExportMaxRows || ExportMaxRows < 1000 {
		t.Fatalf("limits: %d %d", maxRows(false), maxRows(true))
	}
}
