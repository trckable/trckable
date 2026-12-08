package query

import (
	"context"
	"errors"
	"path/filepath"
	"testing"
	"time"

	"github.com/trckable/trckable/server/internal/store/duck"
)

func TestReportsQueueWhenAllSlotsAreTaken(t *testing.T) {
	for range concurrentReports {
		if err := acquireReport(context.Background()); err != nil {
			t.Fatal(err)
		}
	}
	defer func() {
		for range concurrentReports {
			releaseReport()
		}
	}()
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()
	if err := acquireReport(ctx); !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("a fifth report should wait for a slot and give up at its deadline, got %v", err)
	}
	releaseReport()
	if err := acquireReport(context.Background()); err != nil {
		t.Fatalf("a freed slot should be taken: %v", err)
	}
}

// A third busier or surge read at once waits for a slot, and when none is freed
// in readWait it answers ErrBusy (a time out, so the endpoints answer it as one)
// instead of hanging. Reports are not held by these slots.
func TestAThirdBackgroundReadTimesOutBusyAndNeverRunsAQuery(t *testing.T) {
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
	if err := acquireReport(context.Background()); err != nil {
		t.Fatalf("a report waited behind the background reads: %v", err)
	}
	releaseReport()
}

// A report runs while both slots of the busier and surge reads are taken: it
// uses the reports' own slots, so it answers rows, never ErrBusy.
func TestAReportIsNotHeldByTheBackgroundReadSlots(t *testing.T) {
	old := readWait
	readWait = 20 * time.Millisecond
	defer func() { readWait = old }()
	ctx := context.Background()
	st, err := duck.Open(ctx, filepath.Join(t.TempDir(), "r.duckdb"), duck.Options{})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { st.Close() })
	if _, err := st.DB.ExecContext(ctx, `INSERT INTO sessions
		SELECT 's1', i, i, TIMESTAMP '2026-09-01 10:00:00' + to_seconds(i * 60), TIMESTAMP '2026-09-01 10:01:00' + to_seconds(i * 60),
		       TIMESTAMP '2026-01-01', 'Search', 'ref.example.com', '/p', '/x', 'c', 's', 'm', 'C', 'R', 'City',
		       'Desktop', 'B', 'OS', 'l', 3, 0, 1000, 60.0, 'v' || i, 300::USMALLINT, 'Zone', 'Net', NULL
		FROM range(5) t(i)`); err != nil {
		t.Fatal(err)
	}
	for range concurrentReads {
		if err := acquireRead(ctx); err != nil {
			t.Fatal(err)
		}
	}
	defer func() {
		for range concurrentReads {
			releaseRead()
		}
	}()
	from := time.Date(2026, 9, 1, 0, 0, 0, 0, time.UTC)
	res, err := Q{DB: st.DB}.Report(ctx, Params{Site: "s1", From: from, To: from.AddDate(0, 0, 1), TZ: "UTC", Bucket: "day", Limit: 10})
	if errors.Is(err, ErrBusy) || err != nil {
		t.Fatalf("a report while the background reads hold their slots: %v", err)
	}
	if len(res.Dims["referrer"]) == 0 {
		t.Fatalf("no rows: %+v", res.Dims)
	}
}

func TestExportMayAskForMoreRowsThanTheDashboard(t *testing.T) {
	if maxRows(false) != 100 || maxRows(true) != ExportMaxRows || ExportMaxRows < 1000 {
		t.Fatalf("limits: %d %d", maxRows(false), maxRows(true))
	}
}
