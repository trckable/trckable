package server

import (
	"context"
	"database/sql"
	"log/slog"
	"runtime"
	"time"

	"github.com/trckable/trckable/server/internal/api"
)

// DuckDB keeps the blocks it has read cached, and a server nobody is reading
// reports from would keep them for as long as it runs. Once there has been no
// report for a while and the cache is large, the store is asked to hand that
// memory back (store/duck Release), through the writer so it happens between
// commits.
const (
	releaseCheckEvery = time.Minute
	releaseIdle       = 3 * time.Minute
	releaseFloor      = 96 << 20 // under this, there is nothing worth giving back
	releaseGrowth     = 32 << 20 // a quiet install is not squeezed again until it grew this much
)

// memoryPolicy decides when memory is released.
type memoryPolicy struct {
	idle   time.Duration
	floor  int64
	growth int64
}

var defaultMemoryPolicy = memoryPolicy{idle: releaseIdle, floor: releaseFloor, growth: releaseGrowth}

// due says whether to release now: no report for idle, DuckDB holding more
// than floor, and more than growth above what the last release left.
func (p memoryPolicy) due(sinceReport time.Duration, held, lastAfter int64) bool {
	return sinceReport >= p.idle && held > p.floor && held > lastAfter+p.growth
}

// noteReport records that a report asked for the analytics store.
func (s *Server) noteReport() { s.lastReport.Store(time.Now().UnixNano()) }

// runReleaseMemory looks once a minute whether the analytics store holds
// memory nobody is using.
func (s *Server) runReleaseMemory(ctx context.Context) {
	t := time.NewTicker(releaseCheckEvery)
	defer t.Stop()
	var lastAfter int64
	for {
		select {
		case <-ctx.Done():
			return
		case <-t.C:
			s.releaseMemory(ctx, defaultMemoryPolicy, &lastAfter)
		}
	}
}

// releaseMemory is one look of that loop.
func (s *Server) releaseMemory(ctx context.Context, p memoryPolicy, lastAfter *int64) {
	st, w := s.duck.Load(), s.writer.Load()
	if st == nil || w == nil || !w.Ready() {
		return
	}
	// Asked of the store directly, not through api.Query: this is no report.
	held, err := st.Memory(ctx)
	if err != nil {
		slog.Debug("memory release: could not read the store's memory", "err", err)
		return
	}
	since := time.Duration(1<<62 - 1)
	if at := s.lastReport.Load(); at != 0 {
		since = time.Since(time.Unix(0, at))
	}
	if !p.due(since, held, *lastAfter) {
		slog.Debug("memory release: not due", "held_mb", held>>20, "since_report", since.Round(time.Second))
		return
	}
	releaseNow(ctx, held, lastAfter, func(ctx context.Context) (before, after int64, done bool, err error) {
		var b, a int64
		var ok bool
		err = w.Do(ctx, func(ctx context.Context, conn *sql.Conn) (err error) {
			b, a, ok, err = st.Release(ctx, conn)
			return err
		})
		if err != nil {
			return 0, 0, false, err // Do may return while the job still runs: read nothing it sets
		}
		return b, a, ok, nil
	})
}

// releaseNow runs one release and records and logs how it went. held is what
// the store held when it was decided on.
func releaseNow(ctx context.Context, held int64, lastAfter *int64, run func(ctx context.Context) (before, after int64, done bool, err error)) {
	start := time.Now()
	procBefore := processFigures()
	before, after, done, err := run(ctx)
	if err != nil {
		// Not tried again until the store has grown by another step: a squeeze
		// that cannot work would otherwise fail every minute.
		*lastAfter = held
		if ctx.Err() == nil {
			slog.Warn("memory release failed", "err", err)
		}
		return
	}
	if !done {
		slog.Debug("memory release: skipped, the store is in use")
		return
	}
	*lastAfter = after
	attrs := []any{"before_mb", before >> 20, "after_mb", after >> 20, "took", time.Since(start).Round(time.Millisecond)}
	slog.Info("released memory", append(attrs, append(procBefore.attrs("before"), processFigures().attrs("after")...)...)...)
}

// figures is where the process's memory is: what the system counts (not on
// every system), and what Go's own runtime holds.
type figures struct {
	rssAnon, rssFile uint64
	haveRSS          bool
	goHeapInUse      uint64
	goHeld           uint64
}

func processFigures() figures {
	f := figures{}
	f.rssAnon, f.rssFile, f.haveRSS = api.ProcessMemory()
	var m runtime.MemStats
	runtime.ReadMemStats(&m)
	f.goHeapInUse, f.goHeld = m.HeapInuse, m.Sys-m.HeapReleased
	return f
}

// attrs are the log fields of f, in MB, named with when they were taken.
func (f figures) attrs(when string) []any {
	var a []any
	if f.haveRSS {
		a = append(a, "rss_anon_mb_"+when, f.rssAnon>>20, "rss_file_mb_"+when, f.rssFile>>20)
	}
	return append(a, "go_heap_mb_"+when, f.goHeapInUse>>20, "go_held_mb_"+when, f.goHeld>>20)
}
