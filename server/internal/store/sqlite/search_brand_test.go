package sqlite

import (
	"context"
	"testing"
)

// The brand name is kept with the connection, empty until set, and survives a new key.
func TestSearchConsoleBrand(t *testing.T) {
	ctx := context.Background()
	s := openT(t)
	site, err := s.CreateSite(ctx, DefaultAccount, "bazzly.com", "")
	if err != nil {
		t.Fatal(err)
	}
	if err := s.SetSearchConsoleBrand(ctx, site, "x"); err == nil {
		t.Fatal("a brand was set on a site with no connection")
	}
	if err := s.SetSearchConsoleKey(ctx, site, "k", "a@b.c"); err != nil {
		t.Fatal(err)
	}
	if c, _ := s.SearchConsoleOf(ctx, site); c.Brand != "" {
		t.Fatalf("brand starts as %q", c.Brand)
	}
	if err := s.SetSearchConsoleBrand(ctx, site, "Bazzly App"); err != nil {
		t.Fatal(err)
	}
	if err := s.SetSearchConsoleKey(ctx, site, "k2", "a@b.c"); err != nil {
		t.Fatal(err)
	}
	c, err := s.SearchConsoleOf(ctx, site)
	if err != nil || c.Brand != "Bazzly App" {
		t.Fatalf("brand = %q, %v", c.Brand, err)
	}
	all, err := s.SearchConsolesOf(ctx, DefaultAccount)
	if err != nil || all[site].Brand != "Bazzly App" {
		t.Fatalf("by account: %v %v", all[site].Brand, err)
	}
}
