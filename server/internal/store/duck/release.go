package duck

import (
	"context"
	"database/sql"
	"database/sql/driver"
	"log/slog"
	"runtime/debug"
	"sync/atomic"
	"time"

	duckdb "github.com/duckdb/duckdb-go/v2"
)

// squeezeLimit is the memory cap DuckDB is held to for the moment Release
// asks it to drop what it has cached. It is far below any report's needs, so
// nothing else may run while it is set.
const squeezeLimit = "64MB"

// poolIdle is database/sql's own default for idle connections, put back after
// Release.
const poolIdle = 2

// gate is the connector the pool opens connections through. While it is shut
// a new connection waits, so nothing starts while Release holds the memory
// limit down. Shut or not, the connection it returns is the driver's own: the
// writer's appender needs the raw *duckdb.Conn.
type gate struct {
	*duckdb.Connector
	shut atomic.Pointer[chan struct{}] // nil while open; closed to open
}

// Connect waits, as long as ctx allows, while the gate is shut.
func (g *gate) Connect(ctx context.Context) (driver.Conn, error) {
	for {
		p := g.shut.Load()
		if p == nil {
			return g.Connector.Connect(ctx)
		}
		select {
		case <-*p:
		case <-ctx.Done():
			return nil, ctx.Err()
		}
	}
}

// close shuts the gate and returns the function that opens it again.
func (g *gate) close() (open func()) {
	ch := make(chan struct{})
	g.shut.Store(&ch)
	return func() {
		g.shut.Store(nil)
		close(ch)
	}
}

// Memory is what DuckDB holds now, in bytes, cached blocks included.
func (s *Store) Memory(ctx context.Context) (int64, error) {
	return memory(ctx, s.DB)
}

type queryer interface {
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

func memory(ctx context.Context, q queryer) (n int64, err error) {
	err = q.QueryRowContext(ctx, `SELECT coalesce(sum(memory_usage_bytes), 0)::BIGINT FROM duckdb_memory()`).Scan(&n)
	return n, err
}

// Release makes DuckDB drop the blocks it keeps cached and hand the memory
// back, for an install nobody is reading reports from. conn is the writer's
// connection, and this is called only between its commits.
//
// For its duration no connection can open, and if any other is in use (a
// report, a backup, or one waiting) nothing is changed and done is false: a
// running report must never meet the lower limit. A squeeze that fails is
// returned as an error; the configured limit is put back either way.
func (s *Store) Release(ctx context.Context, conn *sql.Conn) (before, after int64, done bool, err error) {
	s.releasing.Lock()
	defer s.releasing.Unlock()
	open := s.gate.close()
	s.DB.SetMaxIdleConns(0) // no pooled connection can slip past the gate
	defer func() {
		s.DB.SetMaxIdleConns(poolIdle)
		open()
		if done {
			debug.FreeOSMemory() // after the gate is open: queries do not wait for it
		}
	}()
	if s.DB.Stats().InUse > 1 {
		return 0, 0, false, nil
	}
	defer s.restoreLimit(ctx, conn)
	if before, err = memory(ctx, conn); err != nil {
		return 0, 0, false, err
	}
	if _, err = conn.ExecContext(ctx, "SET memory_limit='"+s.squeeze+"'"); err != nil {
		return 0, 0, false, err
	}
	done = true
	if s.squeezed != nil {
		s.squeezed()
	}
	after, err = memory(ctx, conn)
	return before, after, done, err
}

// restoreLimit sets the configured limit back, whatever happened to the
// squeeze and whether or not ctx has ended.
func (s *Store) restoreLimit(ctx context.Context, conn *sql.Conn) {
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), time.Minute)
	defer cancel()
	var err error
	for try := 0; try < 4; try++ {
		if try > 0 {
			time.Sleep(time.Duration(try) * 100 * time.Millisecond)
		}
		if _, err = conn.ExecContext(ctx, "SET memory_limit='"+s.limit+"'"); err == nil {
			return
		}
	}
	slog.Error("could not put DuckDB's memory limit back; reports may fail until a restart", "limit", s.limit, "err", err)
}
