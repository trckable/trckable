package sqlite

import (
	"context"
	"testing"
	"time"
)

// Migration 56: a site that existed is watched from the moment the migration
// ran, one added later from the day it was added.
func TestWatchedSinceMigration(t *testing.T) {
	ctx := context.Background()
	st := openT(t)
	old, _ := st.CreateSite(ctx, DefaultAccount, "old.com", "")
	fresh, _ := st.CreateSite(ctx, DefaultAccount, "fresh.com", "")
	before := time.Now().Unix()
	if _, err := st.DB.ExecContext(ctx, `UPDATE sites SET created_at = ? WHERE id = ?`, 1700000000, old); err != nil {
		t.Fatal(err)
	}
	if _, err := st.DB.ExecContext(ctx, `UPDATE sites SET created_at = ? WHERE id = ?`, before+86400, fresh); err != nil {
		t.Fatal(err)
	}
	if _, err := st.DB.ExecContext(ctx, `DROP TABLE site_watch; DROP TABLE site_probe; DROP TABLE site_probe_log; DROP TABLE pay_notices; DROP TABLE bell_read; ALTER TABLE pay_hints DROP COLUMN from_plan; ALTER TABLE pay_hints DROP COLUMN to_plan; ALTER TABLE pay_hints DROP COLUMN country; ALTER TABLE pay_payments DROP COLUMN country; ALTER TABLE mentions DROP COLUMN state; ALTER TABLE mentions DROP COLUMN via; ALTER TABLE mentions DROP COLUMN link; DROP TABLE IF EXISTS rejected_hosts; ALTER TABLE sites DROP COLUMN setup_mail_at; ALTER TABLE alerts DROP COLUMN metric; ALTER TABLE alerts DROP COLUMN period; ALTER TABLE alerts DROP COLUMN fired_period; ALTER TABLE milestones DROP COLUMN detail; ALTER TABLE pay_payments DROP COLUMN charge_amount; ALTER TABLE pay_payments DROP COLUMN charge_currency; ALTER TABLE pay_payments DROP COLUMN product; ALTER TABLE pay_payments DROP COLUMN method; ALTER TABLE pay_hints DROP COLUMN product; ALTER TABLE pay_hints DROP COLUMN method; ALTER TABLE site_shares DROP COLUMN live; ALTER TABLE site_shares DROP COLUMN sections; ALTER TABLE site_shares DROP COLUMN period; ALTER TABLE site_shares DROP COLUMN preview; ALTER TABLE search_console DROP COLUMN brand; PRAGMA user_version = 55`); err != nil {
		t.Fatal(err)
	}
	if err := st.MigrateTo(ctx, len(migrations)); err != nil {
		t.Fatal(err)
	}
	if got, _ := st.SiteInfo(ctx, old); got.WatchedSince < before || got.WatchedSince > time.Now().Unix() {
		t.Fatalf("old site watched since %d", got.WatchedSince)
	}
	if got, _ := st.SiteInfo(ctx, fresh); got.WatchedSince != before+86400 {
		t.Fatalf("new site watched since %d", got.WatchedSince)
	}
	// A site added afterwards is watched from the moment it exists.
	next, _ := st.CreateSite(ctx, DefaultAccount, "next.com", "")
	if got, _ := st.SiteInfo(ctx, next); got.WatchedSince == 0 || got.WatchedSince != got.CreatedAt {
		t.Fatalf("created %d watched %d", got.CreatedAt, got.WatchedSince)
	}
}
