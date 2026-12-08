package sqlite

import (
	"context"
	"strings"
	"testing"
	"time"
)

// Who someone is, their sites and their accounts are read from a pool of their
// own: writers using every connection of the write pool (and one of them the
// write lock) do not hold them up, and the pool cannot write.
func TestReadPoolServesWhileAWriteHoldsTheLock(t *testing.T) {
	s := openT(t)
	ctx := context.Background()
	if _, err := s.CompleteSetup(ctx, "me@x.com", "correct horse battery"); err != nil {
		t.Fatal(err)
	}
	u, err := s.Login(ctx, "me@x.com", "correct horse battery")
	if err != nil {
		t.Fatal(err)
	}
	site, err := s.CreateSite(ctx, u.AccountID, "example.com", "")
	if err != nil {
		t.Fatal(err)
	}
	cookie, err := s.CreateSession(ctx, u.ID)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := s.SessionUser(ctx, cookie); err != nil { // the once-an-hour "last seen" is written here
		t.Fatal(err)
	}

	// Every connection of the write pool is taken, one of them by a
	// transaction holding the write lock: a read that used the write pool
	// would wait for the first of them to come back.
	for range 3 {
		c, err := s.DB.Conn(ctx)
		if err != nil {
			t.Fatal(err)
		}
		defer c.Close()
	}
	tx, err := s.DB.BeginTx(ctx, nil) // takes the write lock at once (_txlock=immediate)
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback()
	if _, err := tx.ExecContext(ctx, `UPDATE meta SET value = value WHERE key = 'x'`); err != nil {
		t.Fatal(err)
	}

	// A writer has to wait for both, which proves the pool is used up and the lock held.
	wctx, cancel := context.WithTimeout(ctx, 200*time.Millisecond)
	if _, err := s.DB.ExecContext(wctx, `INSERT INTO meta (key, value) VALUES ('y', 'y')`); err == nil {
		t.Fatal("the write pool is not used up")
	}
	cancel()

	// A read that has to wait for the write pool gives up here, and fails the test.
	rctx, stop := context.WithTimeout(ctx, 2*time.Second)
	defer stop()
	start := time.Now()
	got, err := s.SessionUser(rctx, cookie)
	if err != nil || got.Email != "me@x.com" || got.AccountID != u.AccountID {
		t.Fatalf("session while the write lock is held: %+v %v", got, err)
	}
	if _, err := s.Memberships(rctx, u.ID); err != nil {
		t.Fatalf("memberships: %v", err)
	}
	if _, err := s.UserKeymap(rctx, u.ID); err != nil {
		t.Fatalf("keymap: %v", err)
	}
	if s.MustChange(rctx, u.ID) {
		t.Fatal("must_change read as set")
	}
	rows, err := s.ListSites(rctx, u.AccountID)
	if err != nil || len(rows) != 1 || rows[0].ID != site {
		t.Fatalf("sites while the write lock is held: %v %v", rows, err)
	}
	if owner, err := s.SiteAccount(rctx, site); err != nil || owner != u.AccountID {
		t.Fatalf("site account: %q %v", owner, err)
	}
	if took := time.Since(start); took > time.Second {
		t.Fatalf("reads waited %v for the write lock", took)
	}

	// The pool only reads.
	if _, err := s.Read.ExecContext(ctx, `INSERT INTO meta (key, value) VALUES ('z', 'z')`); err == nil || !strings.Contains(err.Error(), "readonly") {
		t.Fatalf("the read pool wrote: %v", err)
	}
}
