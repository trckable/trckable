package duck

import (
	"context"
	"database/sql"
	"errors"
	"path/filepath"
	"sync"
	"testing"
	"time"
)

func openRelease(t *testing.T, limit string) (*Store, *sql.Conn) {
	t.Helper()
	ctx := context.Background()
	s, err := Open(ctx, filepath.Join(t.TempDir(), "r.duckdb"), Options{Threads: 2, MemoryLimit: limit})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { s.DB.Close() })
	conn, err := s.DB.Conn(ctx)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { conn.Close() })
	return s, conn
}

// fill puts a table on disk and reads all of it, so the blocks sit in the cache.
func fill(t *testing.T, s *Store) {
	t.Helper()
	ctx := context.Background()
	if _, err := s.DB.ExecContext(ctx, `CREATE TABLE big AS SELECT range AS i, md5(range::VARCHAR) AS h FROM range(12000000)`); err != nil {
		t.Fatal(err)
	}
	if _, err := s.DB.ExecContext(ctx, `CHECKPOINT`); err != nil {
		t.Fatal(err)
	}
	var n int64
	if err := s.DB.QueryRowContext(ctx, `SELECT count(*) FROM big WHERE h LIKE '%abc%'`).Scan(&n); err != nil {
		t.Fatal(err)
	}
}

func limitOf(t *testing.T, q queryer) string {
	t.Helper()
	var l string
	if err := q.QueryRowContext(context.Background(), `SELECT current_setting('memory_limit')`).Scan(&l); err != nil {
		t.Fatal(err)
	}
	return l
}

// works checks that a new query is answered after a Release.
func works(t *testing.T, s *Store) {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()
	var n int64
	if err := s.DB.QueryRowContext(ctx, `SELECT 1`).Scan(&n); err != nil {
		t.Fatalf("a query after Release: %v", err)
	}
}

func TestReleaseDropsTheCacheAndRestoresTheLimit(t *testing.T) {
	s, conn := openRelease(t, "512MB")
	fill(t, s)
	want := limitOf(t, s.DB)

	before, after, done, err := s.Release(context.Background(), conn)
	if err != nil || !done {
		t.Fatalf("Release: done=%v err=%v", done, err)
	}
	t.Logf("before %d MB, after %d MB", before>>20, after>>20)
	if before < 32<<20 || after > before/2 {
		t.Errorf("memory did not drop: before %d, after %d", before, after)
	}
	if got := limitOf(t, conn); got != want {
		t.Errorf("memory_limit = %s, want %s", got, want)
	}
	if got := limitOf(t, s.DB); got != want {
		t.Errorf("memory_limit on the pool = %s, want %s", got, want)
	}
	works(t, s)
}

func TestReleaseRestoresTheLimitWhenTheSqueezeFails(t *testing.T) {
	s, conn := openRelease(t, "512MB")
	want := limitOf(t, s.DB)

	// The squeeze itself is refused.
	s.squeeze = "not a size"
	_, _, done, err := s.Release(context.Background(), conn)
	if err == nil || done {
		t.Fatalf("Release with a bad squeeze: done=%v err=%v", done, err)
	}
	if got := limitOf(t, conn); got != want {
		t.Errorf("memory_limit = %s, want %s", got, want)
	}
	works(t, s)

	// The caller's context ends while the squeeze is on.
	s.squeeze = squeezeLimit
	ctx, cancel := context.WithCancel(context.Background())
	s.squeezed = cancel
	_, _, done, err = s.Release(ctx, conn)
	if !done || !errors.Is(err, context.Canceled) {
		t.Fatalf("Release cancelled midway: done=%v err=%v", done, err)
	}
	if got := limitOf(t, conn); got != want {
		t.Errorf("memory_limit after a cancelled Release = %s, want %s", got, want)
	}
	works(t, s)

	// It ended before the call.
	s.squeezed = nil
	if _, _, done, err = s.Release(ctx, conn); err == nil || done {
		t.Fatalf("Release with an ended context: done=%v err=%v", done, err)
	}
	if got := limitOf(t, conn); got != want {
		t.Errorf("memory_limit = %s, want %s", got, want)
	}
	works(t, s)
}

func TestReleaseSkipsWhileAReportOrABackupRuns(t *testing.T) {
	s, conn := openRelease(t, "512MB")
	fill(t, s)
	ctx := context.Background()
	want := limitOf(t, s.DB)

	// A report with its rows still open.
	rows, err := s.DB.QueryContext(ctx, `SELECT i, h FROM big`)
	if err != nil {
		t.Fatal(err)
	}
	if !rows.Next() {
		t.Fatal("no rows")
	}
	_, _, done, err := s.Release(ctx, conn)
	if err != nil || done {
		t.Fatalf("Release during a report: done=%v err=%v", done, err)
	}
	n := 1
	for rows.Next() {
		n++
	}
	if err := rows.Err(); err != nil || n != 12000000 {
		t.Fatalf("the report read %d rows: %v", n, err)
	}
	rows.Close()

	// An export under way.
	out := t.TempDir()
	fin := make(chan error, 1)
	go func() {
		_, err := s.DB.ExecContext(ctx, `EXPORT DATABASE '`+out+`' (FORMAT PARQUET)`)
		fin <- err
	}()
	deadline := time.Now().Add(10 * time.Second)
	for s.DB.Stats().InUse < 2 {
		if time.Now().After(deadline) {
			t.Fatal("the export never started")
		}
		time.Sleep(50 * time.Microsecond)
	}
	_, _, done, err = s.Release(ctx, conn)
	if err != nil || done {
		t.Fatalf("Release during an export: done=%v err=%v", done, err)
	}
	if err := <-fin; err != nil {
		t.Fatalf("the export: %v", err)
	}
	if got := limitOf(t, conn); got != want {
		t.Errorf("memory_limit = %s, want %s", got, want)
	}
	works(t, s)
}

func TestQueriesWaitAtTheGateWhileReleaseHoldsIt(t *testing.T) {
	s, conn := openRelease(t, "512MB")
	entered, hold := make(chan struct{}), make(chan struct{})
	s.squeezed = func() {
		close(entered)
		<-hold
	}
	fin := make(chan error, 1)
	go func() {
		_, _, _, err := s.Release(context.Background(), conn)
		fin <- err
	}()
	<-entered

	// Three queries start while it is held; each must wait.
	var wg sync.WaitGroup
	errs := make(chan error, 3)
	for i := 0; i < 3; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			var n int64
			errs <- s.DB.QueryRowContext(context.Background(), `SELECT 1`).Scan(&n)
		}()
	}
	select {
	case err := <-errs:
		t.Fatalf("a query got through the gate: %v", err)
	case <-time.After(200 * time.Millisecond):
	}

	// One that gives up returns at once.
	cctx, cancel := context.WithTimeout(context.Background(), 50*time.Millisecond)
	defer cancel()
	start := time.Now()
	var n int64
	err := s.DB.QueryRowContext(cctx, `SELECT 1`).Scan(&n)
	if !errors.Is(err, context.DeadlineExceeded) || time.Since(start) > 2*time.Second {
		t.Fatalf("a query with a short context: err=%v after %v", err, time.Since(start))
	}

	close(hold)
	if err := <-fin; err != nil {
		t.Fatal(err)
	}
	wg.Wait()
	close(errs)
	for err := range errs {
		if err != nil {
			t.Errorf("a waiting query failed: %v", err)
		}
	}
	works(t, s)
}
