package writer

import (
	"context"
	"database/sql"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

// Releasing DuckDB's memory between commits, over and over, while reports
// read and events keep coming, loses no event and fails no commit.
func TestReleaseWhileIngestingAndReading(t *testing.T) {
	e := newEnv(t, t.TempDir())
	defer e.close()
	w := New(e.log, e.store, Options{FlushEvery: 10 * time.Millisecond})
	ctx, cancel := context.WithCancel(context.Background())
	done := make(chan error, 1)
	go func() { done <- w.Run(ctx) }()

	const total = 3000
	base := time.Now().Add(-time.Hour).UnixMilli()
	stop := make(chan struct{})
	var wg sync.WaitGroup
	var released, skipped atomic.Int64
	errc := make(chan error, 8)

	wg.Add(1)
	go func() { // the writer's releases
		defer wg.Done()
		for {
			select {
			case <-stop:
				return
			default:
			}
			err := w.Do(context.Background(), func(ctx context.Context, conn *sql.Conn) error {
				_, _, ok, err := e.store.Release(ctx, conn)
				if ok {
					released.Add(1)
				} else {
					skipped.Add(1)
				}
				return err
			})
			if err != nil {
				errc <- err
				return
			}
			time.Sleep(5 * time.Millisecond)
		}
	}()
	for r := 0; r < 3; r++ {
		wg.Add(1)
		go func() { // reports
			defer wg.Done()
			for {
				select {
				case <-stop:
					return
				default:
				}
				var n int64
				if err := e.store.DB.QueryRowContext(context.Background(), `SELECT count(*) FROM events`).Scan(&n); err != nil {
					errc <- err
					return
				}
				time.Sleep(3 * time.Millisecond) // a report, then a pause
			}
		}()
	}

	for i := uint64(1); i <= total; i++ {
		e.append(t, pv("s1", i%50+1, i, base+int64(i)))
		if i%100 == 0 {
			time.Sleep(10 * time.Millisecond)
		}
	}
	deadline := time.Now().Add(30 * time.Second)
	for w.Applied() < total {
		if time.Now().After(deadline) {
			t.Fatalf("writer stuck at %d, want %d (failing: %v)", w.Applied(), total, w.Failing())
		}
		select {
		case err := <-errc:
			t.Fatal(err)
		case <-time.After(5 * time.Millisecond):
		}
	}
	close(stop)
	wg.Wait()
	select {
	case err := <-errc:
		t.Fatal(err)
	default:
	}
	if err := w.Failing(); err != nil {
		t.Fatalf("a commit failed: %v", err)
	}
	cancel()
	if err := <-done; err != nil {
		t.Fatal(err)
	}
	if released.Load() == 0 {
		t.Error("no release ran")
	}
	t.Logf("%d releases, %d skipped", released.Load(), skipped.Load())
	if n := e.count(t, `SELECT count(*) FROM events`); n != total {
		t.Errorf("rows = %d, want %d", n, total)
	}
	if n := e.count(t, `SELECT count(DISTINCT event_id) FROM events`); n != total {
		t.Errorf("distinct event ids = %d, want %d", n, total)
	}
}
