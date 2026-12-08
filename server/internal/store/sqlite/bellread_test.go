package sqlite

import (
	"context"
	"fmt"
	"path/filepath"
	"testing"
)

func TestBellRead(t *testing.T) {
	ctx := context.Background()
	s, err := Open(ctx, filepath.Join(t.TempDir(), "trckable.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	u, err := s.CompleteSetup(ctx, "a@example.com", "correct horse battery staple")
	if err != nil {
		t.Fatal(err)
	}
	if got, err := s.BellRead(ctx, u.ID); err != nil || len(got) != 0 {
		t.Fatalf("a new person has read nothing: %v %v", got, err)
	}
	if err := s.MarkBellRead(ctx, u.ID, []string{"down:1", "mile:visits:100"}, 10); err != nil {
		t.Fatal(err)
	}
	if err := s.MarkBellRead(ctx, u.ID, []string{"down:1", "up:1"}, 20); err != nil {
		t.Fatal(err)
	}
	got, _ := s.BellRead(ctx, u.ID)
	if len(got) != 3 || got[0] != "up:1" {
		t.Fatalf("read list: %v", got)
	}
	if err := s.MarkBellRead(ctx, u.ID, []string{""}, 1); err != ErrBellRead {
		t.Fatalf("an empty id: %v", err)
	}
	many := make([]string, 0, bellPerPut)
	for round := 0; round < 4; round++ {
		many = many[:0]
		for i := 0; i < bellPerPut; i++ {
			many = append(many, fmt.Sprintf("n:%d:%d", round, i))
		}
		if err := s.MarkBellRead(ctx, u.ID, many, int64(100+round)); err != nil {
			t.Fatal(err)
		}
	}
	got, _ = s.BellRead(ctx, u.ID)
	if len(got) != bellKeep {
		t.Fatalf("kept %d, want %d", len(got), bellKeep)
	}
	for _, id := range got {
		if id == "down:1" {
			t.Fatal("the oldest marks should have gone")
		}
	}
}

// Marking all read keeps a time, not a list: it never goes back, a list of ids may ride along (at most what is kept), and a
// person who never marked all has 0.
func TestBellReadUpto(t *testing.T) {
	ctx := context.Background()
	s, err := Open(ctx, filepath.Join(t.TempDir(), "trckable.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer s.Close()
	u, err := s.CompleteSetup(ctx, "a@example.com", "correct horse battery staple")
	if err != nil {
		t.Fatal(err)
	}
	if got, err := s.BellReadUpto(ctx, u.ID); err != nil || got != 0 {
		t.Fatalf("a new person has marked nothing: %d %v", got, err)
	}
	if err := s.MarkBellReadAll(ctx, u.ID, []string{"goal:s:2026-12-01:2"}, 500, 500); err != nil {
		t.Fatal(err)
	}
	if err := s.MarkBellReadAll(ctx, u.ID, nil, 400, 600); err != nil {
		t.Fatal(err)
	}
	if got, _ := s.BellReadUpto(ctx, u.ID); got != 500 {
		t.Fatalf("the time never goes back: %d", got)
	}
	if ids, _ := s.BellRead(ctx, u.ID); len(ids) != 1 || ids[0] != "goal:s:2026-12-01:2" {
		t.Fatalf("the ids that rode along: %v", ids)
	}
	many := make([]string, bellKeep+50)
	for i := range many {
		many[i] = fmt.Sprintf("n:%d", i)
	}
	if err := s.MarkBellReadAll(ctx, u.ID, many, 700, 700); err != nil {
		t.Fatalf("more ids than are kept are cut, not refused: %v", err)
	}
	if ids, _ := s.BellRead(ctx, u.ID); len(ids) > bellKeep {
		t.Fatalf("kept %d", len(ids))
	}
	if err := s.MarkBellReadAll(ctx, u.ID, []string{""}, 800, 800); err != ErrBellRead {
		t.Fatalf("an empty id: %v", err)
	}
	if got, _ := s.BellReadUpto(ctx, u.ID); got != 700 {
		t.Fatalf("a refused mark leaves the time: %d", got)
	}
}
