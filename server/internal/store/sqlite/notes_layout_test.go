package sqlite

import (
	"context"
	"path/filepath"
	"testing"
)

// Migrations 34 and 35 on a server that already has notes and share links:
// old notes keep their words with no author, and every old link stops
// showing notes until its owner turns them on (off is the safe default).
func TestNotesAndLayoutMigrations(t *testing.T) {
	ctx := context.Background()
	st, err := Open(ctx, filepath.Join(t.TempDir(), "trckable.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer st.Close()
	// Back to the schema before these two, with a note and a link on it.
	if _, err := st.DB.ExecContext(ctx, `ALTER TABLE site_check DROP COLUMN down_since; ALTER TABLE sites DROP COLUMN alerts_muted_until; DROP TABLE surges; ALTER TABLE annotations DROP COLUMN planned; ALTER TABLE widgets DROP COLUMN texts; ALTER TABLE widgets DROP COLUMN lang; ALTER TABLE widgets DROP COLUMN name; DROP TABLE known_devices; DROP TABLE memberships; ALTER TABLE users DROP COLUMN last_account; DROP TABLE site_access; DROP TABLE site_layout; ALTER TABLE annotations DROP COLUMN author_id; ALTER TABLE site_shares DROP COLUMN notes; ALTER TABLE invitations DROP COLUMN sent_at; ALTER TABLE invitations DROP COLUMN sends; DROP TABLE milestone_shares; DROP TABLE milestone_seen; DROP TABLE milestones; ALTER TABLE sites DROP COLUMN milestones; ALTER TABLE sites DROP COLUMN milestones_day; ALTER TABLE users DROP COLUMN avatar_at; ALTER TABLE site_shares DROP COLUMN token_enc; DROP TABLE site_probe; DROP TABLE site_probe_log; DROP TABLE pay_notices; DROP TABLE bell_read; ALTER TABLE pay_hints DROP COLUMN from_plan; ALTER TABLE pay_hints DROP COLUMN to_plan; ALTER TABLE pay_hints DROP COLUMN country; ALTER TABLE pay_payments DROP COLUMN country; ALTER TABLE mentions DROP COLUMN state; ALTER TABLE mentions DROP COLUMN via; ALTER TABLE mentions DROP COLUMN link; DROP TABLE IF EXISTS rejected_hosts; ALTER TABLE sites DROP COLUMN setup_mail_at; ALTER TABLE alerts DROP COLUMN metric; ALTER TABLE alerts DROP COLUMN period; ALTER TABLE alerts DROP COLUMN fired_period; ALTER TABLE pay_payments DROP COLUMN charge_amount; ALTER TABLE pay_payments DROP COLUMN charge_currency; ALTER TABLE pay_payments DROP COLUMN product; ALTER TABLE pay_payments DROP COLUMN method; ALTER TABLE pay_hints DROP COLUMN product; ALTER TABLE pay_hints DROP COLUMN method; ALTER TABLE site_shares DROP COLUMN live; ALTER TABLE site_shares DROP COLUMN sections; ALTER TABLE site_shares DROP COLUMN period; ALTER TABLE site_shares DROP COLUMN preview; ALTER TABLE search_console DROP COLUMN brand; PRAGMA user_version = 33`); err != nil {
		t.Fatal(err)
	}
	site, err := st.CreateSite(ctx, DefaultAccount, "old.com", "Old")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := st.DB.ExecContext(ctx, `INSERT INTO annotations (id, site_id, day, text, created_at) VALUES ('note_old', ?, '2026-01-02', 'Old launch', 1)`, site); err != nil {
		t.Fatal(err)
	}
	if _, err := st.DB.ExecContext(ctx, `INSERT INTO site_shares (id, site_id, token_hash, created_at) VALUES ('shr_old', ?, 'h', 1)`, site); err != nil {
		t.Fatal(err)
	}
	// The owner's address list came later still: it goes last, because the sites are read with it.
	if _, err := st.DB.ExecContext(ctx, `DROP TABLE report_schedules; DROP TABLE sso_links; DROP TABLE site_share_look; ALTER TABLE auth_sessions DROP COLUMN via; ALTER TABLE site_settings DROP COLUMN exclude_ips`); err != nil {
		t.Fatal(err)
	}
	if err := st.MigrateTo(ctx, len(migrations)); err != nil {
		t.Fatal(err)
	}
	notes, err := st.Annotations(ctx, site, "2026-01-01", "2026-12-31")
	if err != nil || len(notes) != 1 || notes[0].Text != "Old launch" || notes[0].Author != "" {
		t.Fatalf("the old note: %v %v", notes, err)
	}
	shares, err := st.Shares(ctx, site)
	if err != nil || len(shares) != 1 || shares[0].Notes {
		t.Fatalf("the old link shows notes by default: %v %v", shares, err)
	}
	l, err := st.SiteLayoutOf(ctx, DefaultAccount)
	if err != nil || len(l.Order) != 0 {
		t.Fatalf("a fresh layout: %v %v", l, err)
	}
}
