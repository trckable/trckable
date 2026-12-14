// Package sqlite is trckable's control plane: accounts, sites, settings and
// (from M3) the webhook inbox and payment ledger — the source of truth for
// money. It opens in milliseconds, so the HTTP listener can come up before
// the analytics store (boot order).
package sqlite

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/base32"
	"errors"
	"fmt"
	"strings"
	"sync"
	"time"

	_ "modernc.org/sqlite"

	"github.com/trckable/trckable/server/internal/auth"
	"github.com/trckable/trckable/server/internal/ingest"
	"github.com/trckable/trckable/server/internal/ipfilter"
)

// Store wraps the control-plane database and an in-memory site cache.
type Store struct {
	DB *sql.DB
	// Read is a second pool on the same file that can only read (query_only,
	// WAL readers): who someone is, their sites and accounts are answered from
	// it, so a writer holding the write lock never holds up a page load. Use
	// reader(), which falls back to DB for a Store built without it.
	Read *sql.DB
	// Sealer encrypts what the store keeps for people's second step and the
	// tokens of share links, with the instance key. Nil (tests, commands that
	// never check a code) keeps new secrets as they are, refuses sealed ones,
	// and keeps no share token to copy again.
	Sealer Sealer
	// RecoveryUsed, when set, is told that a person signed in with one of their
	// recovery codes (twostep.go), so they can be told it was used.
	RecoveryUsed func(ctx context.Context, user string)

	mu         sync.RWMutex
	sites      map[string]ingest.Site
	reloadMu   sync.Mutex
	lastReload time.Time

	// goalLabels is what was last written per site and goal key, so ingest
	// only writes when a name changes (goallabels.go).
	goalLabels sync.Map
	// zones is each site's time zone for the live stream (sitezone.go).
	zones sync.Map
}

// siteReloadEvery bounds how often a cache miss may hit the database, so
// traffic with bogus site ids cannot hammer SQLite.
const siteReloadEvery = 2 * time.Second

// DefaultAccount owns every site.
const DefaultAccount = "acc_default"

// Open opens the database with durable settings and runs migrations.
func Open(ctx context.Context, path string) (*Store, error) {
	s, err := OpenUnmigrated(path)
	if err != nil {
		return nil, err
	}
	if err := s.Migrate(ctx); err != nil {
		s.Close()
		return nil, err
	}
	return s, nil
}

// OpenUnmigrated opens the database with the same settings and runs nothing,
// so an upgrade can look at the schema, and copy it, before changing it.
// Migrate finishes what Open does.
func OpenUnmigrated(path string) (*Store, error) {
	dsn := "file:" + path + "?_pragma=journal_mode(WAL)&_pragma=synchronous(FULL)" +
		"&_pragma=busy_timeout(5000)&_pragma=foreign_keys(ON)&_txlock=immediate"
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(4)
	// No _txlock here: a read never takes the write lock, not even in a transaction.
	read, err := sql.Open("sqlite", "file:"+path+"?_pragma=busy_timeout(5000)&_pragma=foreign_keys(ON)&_pragma=query_only(1)")
	if err != nil {
		db.Close()
		return nil, err
	}
	read.SetMaxOpenConns(4)
	return &Store{DB: db, Read: read, sites: map[string]ingest.Site{}}, nil
}

// reader is the pool for reads that must not wait for a writer.
func (s *Store) reader() *sql.DB {
	if s.Read != nil {
		return s.Read
	}
	return s.DB
}

// Migrate applies the pending migrations and loads the sites.
func (s *Store) Migrate(ctx context.Context) error {
	if err := s.migrate(ctx); err != nil {
		return err
	}
	return s.reloadSites(ctx)
}

// Schema is the migration the database is at, and the one this binary
// brings it to. have is 0 for a database nothing has been written to.
func (s *Store) Schema(ctx context.Context) (have, want int, err error) {
	err = s.DB.QueryRowContext(ctx, `PRAGMA user_version`).Scan(&have)
	return have, len(migrations), err
}

// Migrations are positional (PRAGMA user_version is the count applied) and
// never edited once released. Slots 85 and 86 are reserved: a downstream build
// that carries core's list as a prefix uses them for its own, so they stay
// no-ops here. A new core migration appends after the highest reserved slot,
// never into a gap.
var migrations = []string{
	// 1: accounts, sites, key/value meta, daily salts
	`CREATE TABLE accounts (
		id         TEXT PRIMARY KEY,
		created_at INTEGER NOT NULL
	);
	CREATE TABLE sites (
		id         TEXT PRIMARY KEY,
		account_id TEXT NOT NULL REFERENCES accounts(id),
		domain     TEXT NOT NULL,
		name       TEXT NOT NULL,
		timezone   TEXT NOT NULL DEFAULT 'UTC',
		currency   TEXT NOT NULL DEFAULT 'USD',
		allowed    TEXT NOT NULL DEFAULT '',
		hash_mode  INTEGER NOT NULL DEFAULT 0,
		created_at INTEGER NOT NULL
	);
	CREATE UNIQUE INDEX sites_account_domain ON sites(account_id, domain);
	CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
	CREATE TABLE daily_salts (day TEXT PRIMARY KEY, salt BLOB NOT NULL);`,
	// 2: per-site proxy key (same-origin proxies prove themselves with it)
	`ALTER TABLE sites ADD COLUMN proxy_key TEXT NOT NULL DEFAULT '';
	UPDATE sites SET proxy_key = 'tkb_px_' || lower(hex(randomblob(16))) WHERE proxy_key = '';`,
	// 3: accounts — users, login sessions and API keys (secrets stored hashed)
	`CREATE TABLE users (
		id            TEXT PRIMARY KEY,
		account_id    TEXT NOT NULL REFERENCES accounts(id),
		email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
		password_hash TEXT NOT NULL,
		role          TEXT NOT NULL DEFAULT 'owner',
		created_at    INTEGER NOT NULL
	);
	CREATE TABLE auth_sessions (
		token_hash BLOB PRIMARY KEY,
		user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		created_at INTEGER NOT NULL,
		expires_at INTEGER NOT NULL
	);
	CREATE TABLE api_keys (
		id           TEXT PRIMARY KEY,
		account_id   TEXT NOT NULL REFERENCES accounts(id),
		name         TEXT NOT NULL,
		prefix       TEXT NOT NULL,
		key_hash     BLOB NOT NULL UNIQUE,
		created_at   INTEGER NOT NULL,
		last_used_at INTEGER,
		revoked_at   INTEGER
	);`,
	// 4: payments — provider connections, the raw webhook inbox (the ledger
	// can always be rebuilt from it), the ledger itself and FX rates.
	`CREATE TABLE pay_connections (
		id              TEXT PRIMARY KEY,
		site_id         TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		provider        TEXT NOT NULL,
		mode            TEXT NOT NULL DEFAULT 'live',      -- live | test (sandbox APIs)
		label           TEXT NOT NULL DEFAULT '',
		api_key_enc     TEXT NOT NULL DEFAULT '',
		secret_enc      TEXT NOT NULL DEFAULT '',          -- webhook signing secret
		remote_id       TEXT NOT NULL DEFAULT '',          -- webhook endpoint id at the provider
		account_ref     TEXT NOT NULL DEFAULT '',          -- store / organization id when the API needs it
		created_at      INTEGER NOT NULL,
		last_event_at   INTEGER,
		last_test_at    INTEGER,
		last_sync_at    INTEGER,
		last_error      TEXT NOT NULL DEFAULT '',
		disabled_at     INTEGER                             -- disconnected: history stays, webhooks stop
	);
	CREATE INDEX pay_connections_site ON pay_connections(site_id);
	CREATE TABLE pay_inbox (
		id            INTEGER PRIMARY KEY,
		connection_id TEXT NOT NULL REFERENCES pay_connections(id),
		event_key     TEXT NOT NULL,
		received_at   INTEGER NOT NULL,
		source        TEXT NOT NULL DEFAULT 'webhook',      -- webhook | sync
		body          BLOB NOT NULL,
		processed_at  INTEGER,
		error         TEXT NOT NULL DEFAULT '',
		UNIQUE (connection_id, event_key)
	);
	CREATE INDEX pay_inbox_pending ON pay_inbox(processed_at) WHERE processed_at IS NULL;
	CREATE TABLE pay_payments (
		site_id         TEXT NOT NULL,
		provider        TEXT NOT NULL,
		id              TEXT NOT NULL,
		connection_id   TEXT NOT NULL,
		test            INTEGER NOT NULL DEFAULT 0,
		paid_at         INTEGER NOT NULL,
		currency        TEXT NOT NULL,
		gross           INTEGER NOT NULL,
		tax             INTEGER,
		customer_id     TEXT NOT NULL DEFAULT '',
		subscription_id TEXT NOT NULL DEFAULT '',
		email_hash      TEXT NOT NULL DEFAULT '',
		visitor_id      INTEGER NOT NULL DEFAULT 0,
		kind            TEXT NOT NULL DEFAULT 'one_time',
		version         INTEGER NOT NULL,
		PRIMARY KEY (site_id, provider, id)
	);
	CREATE INDEX pay_payments_time ON pay_payments(site_id, paid_at);
	CREATE INDEX pay_payments_sub ON pay_payments(site_id, subscription_id) WHERE subscription_id <> '';
	CREATE TABLE pay_hints (
		site_id         TEXT NOT NULL,
		provider        TEXT NOT NULL,
		payment_id      TEXT NOT NULL,
		source          TEXT NOT NULL,
		tax             INTEGER,
		visitor_id      INTEGER NOT NULL DEFAULT 0,
		customer_id     TEXT NOT NULL DEFAULT '',
		subscription_id TEXT NOT NULL DEFAULT '',
		kind            TEXT NOT NULL DEFAULT '',
		version         INTEGER NOT NULL,
		PRIMARY KEY (site_id, provider, payment_id, source)
	);
	CREATE INDEX pay_hints_payment ON pay_hints(site_id, payment_id);
	CREATE INDEX pay_hints_sub ON pay_hints(site_id, subscription_id) WHERE subscription_id <> '';
	-- another id for the same payment (Stripe: invoice -> PaymentIntent), so
	-- hints keyed by either id reach it
	CREATE TABLE pay_aliases (
		site_id    TEXT NOT NULL,
		provider   TEXT NOT NULL,
		alias      TEXT NOT NULL,
		payment_id TEXT NOT NULL,
		PRIMARY KEY (site_id, provider, alias)
	);
	CREATE INDEX pay_aliases_payment ON pay_aliases(site_id, payment_id);
	CREATE TABLE pay_refunds (
		site_id    TEXT NOT NULL,
		provider   TEXT NOT NULL,
		id         TEXT NOT NULL,
		payment_id TEXT NOT NULL,
		amount     INTEGER NOT NULL,
		currency   TEXT NOT NULL,
		status     TEXT NOT NULL,
		cumulative INTEGER NOT NULL DEFAULT 0,
		at         INTEGER NOT NULL,
		version    INTEGER NOT NULL,
		PRIMARY KEY (site_id, provider, id)
	);
	CREATE INDEX pay_refunds_payment ON pay_refunds(site_id, payment_id);
	CREATE TABLE pay_disputes (
		site_id    TEXT NOT NULL,
		provider   TEXT NOT NULL,
		id         TEXT NOT NULL,
		payment_id TEXT NOT NULL,
		amount     INTEGER NOT NULL,
		currency   TEXT NOT NULL,
		status     TEXT NOT NULL,
		at         INTEGER NOT NULL,
		version    INTEGER NOT NULL,
		PRIMARY KEY (site_id, provider, id)
	);
	CREATE INDEX pay_disputes_payment ON pay_disputes(site_id, payment_id);
	CREATE TABLE pay_links (
		site_id    TEXT NOT NULL,
		provider   TEXT NOT NULL,
		kind       TEXT NOT NULL,     -- cus | sub
		key        TEXT NOT NULL,
		visitor_id INTEGER NOT NULL,
		version    INTEGER NOT NULL,  -- first link wins: the visitor who started it
		PRIMARY KEY (site_id, provider, kind, key)
	);
	CREATE INDEX pay_links_key ON pay_links(site_id, key);
	CREATE TABLE fx_rates (
		day      TEXT NOT NULL,       -- YYYY-MM-DD
		currency TEXT NOT NULL,
		per_eur  REAL NOT NULL,       -- units of currency per 1 EUR (ECB reference rate)
		PRIMARY KEY (day, currency)
	);`,
	// 5: which modules each site has on (absent means the module's default)
	`CREATE TABLE site_modules (
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		module_id  TEXT NOT NULL,
		enabled    INTEGER NOT NULL,
		updated_at INTEGER NOT NULL,
		PRIMARY KEY (site_id, module_id)
	);
	CREATE INDEX site_modules_module ON site_modules(module_id, enabled);`,
	// 6: per-site configuration: what to skip, what to record, how long to keep
	`CREATE TABLE site_settings (
		site_id        TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		exclude_paths  TEXT NOT NULL DEFAULT '',    -- one glob per line, e.g. /admin/*
		honor_dnt      INTEGER NOT NULL DEFAULT 0,  -- drop visits from DNT / GPC browsers
		record_city    INTEGER NOT NULL DEFAULT 1,  -- country is always recorded, city is a choice
		retention_days INTEGER NOT NULL DEFAULT 0,  -- 0 keeps everything
		week_start     INTEGER NOT NULL DEFAULT 1,  -- 1 Monday, 0 Sunday
		bot_strict     INTEGER NOT NULL DEFAULT 0,  -- also drop headless and unknown clients
		updated_at     INTEGER NOT NULL
	);`,
	// 7: when each site last sent an event, so the dashboard can say which
	// sites are live without scanning the analytics store
	`ALTER TABLE sites ADD COLUMN last_event_at INTEGER NOT NULL DEFAULT 0;`,
	// 8: who you are — a display name and a small picture, kept here so no
	// avatar service ever sees an email address
	`ALTER TABLE users ADD COLUMN name TEXT NOT NULL DEFAULT '';
	ALTER TABLE users ADD COLUMN avatar BLOB;
	ALTER TABLE users ADD COLUMN avatar_type TEXT NOT NULL DEFAULT '';`,
	// 9: consent-free mode — analytics a European site can run without a
	// cookie banner, enforced by the server rather than promised by the docs
	`ALTER TABLE site_settings ADD COLUMN consent_free INTEGER NOT NULL DEFAULT 0;`,
	// 10: notes on the chart — "we shipped this", "this went out", so a spike
	// keeps its reason long after everyone has forgotten it
	`CREATE TABLE annotations (
		id         TEXT PRIMARY KEY,
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		day        TEXT NOT NULL,          -- YYYY-MM-DD in the site's timezone
		text       TEXT NOT NULL,
		created_at INTEGER NOT NULL
	);
	CREATE INDEX annotations_site_day ON annotations(site_id, day);`,
	// 11: segments — a filtered view worth keeping, by name
	`CREATE TABLE segments (
		id         TEXT PRIMARY KEY,
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		name       TEXT NOT NULL,
		query      TEXT NOT NULL,          -- the dashboard's own URL query
		created_at INTEGER NOT NULL
	);
	CREATE INDEX segments_site ON segments(site_id);`,
	// 12: alerts — the four things worth waking up for, delivered to a webhook
	`CREATE TABLE alerts (
		id         TEXT PRIMARY KEY,
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		kind       TEXT NOT NULL,          -- stopped | spike | customer | disk
		enabled    INTEGER NOT NULL DEFAULT 1,
		target     TEXT NOT NULL,          -- https webhook URL
		threshold  REAL NOT NULL DEFAULT 0,
		last_fired INTEGER NOT NULL DEFAULT 0,
		created_at INTEGER NOT NULL
	);
	CREATE INDEX alerts_site ON alerts(site_id);`,
	// 13: two-step sign-in (TOTP), and the codes that get you back in
	`ALTER TABLE users ADD COLUMN totp_secret TEXT NOT NULL DEFAULT '';
	ALTER TABLE users ADD COLUMN totp_enabled INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE users ADD COLUMN recovery TEXT NOT NULL DEFAULT '';`,
	// 14: a read-only link to one site's numbers, for people with no account.
	// Only the token's hash is kept, like every other secret here.
	`CREATE TABLE site_shares (
		id          TEXT PRIMARY KEY,
		site_id     TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		name        TEXT NOT NULL DEFAULT '',
		token_hash  TEXT NOT NULL UNIQUE,
		pass_hash   TEXT NOT NULL DEFAULT '',
		revenue     INTEGER NOT NULL DEFAULT 0,
		expires_at  INTEGER,
		created_at  INTEGER NOT NULL,
		viewed_at   INTEGER,
		views       INTEGER NOT NULL DEFAULT 0
	);
	CREATE INDEX site_shares_site ON site_shares(site_id);
	-- Opening a protected link once trades the password for one of these, so
	-- the password is checked once rather than on every report.
	CREATE TABLE share_sessions (
		token_hash TEXT PRIMARY KEY,
		share_id   TEXT NOT NULL REFERENCES site_shares(id) ON DELETE CASCADE,
		expires_at INTEGER NOT NULL
	);`,
	// 15: content groups — "Blog", "Docs", "Pricing" — so a site is read by
	// section and not by four hundred URLs. One "Name = /glob" per line.
	`ALTER TABLE site_settings ADD COLUMN groups TEXT NOT NULL DEFAULT '';`,
	// 16: the wording of trckable's own cookie bar, so a German site asks in
	// German. Empty means the built-in English.
	`ALTER TABLE site_settings ADD COLUMN banner TEXT NOT NULL DEFAULT '';`,
	// 17: Google Search Console — which searches showed the site. A service
	// account key, encrypted like the payment keys, and the property it reads.
	`CREATE TABLE search_console (
		site_id      TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		key_enc      TEXT NOT NULL,              -- the service account's JSON key, sealed
		client_email TEXT NOT NULL,              -- shown so you know which account to add in Google
		property     TEXT NOT NULL DEFAULT '',   -- https://example.com/ or sc-domain:example.com
		created_at   INTEGER NOT NULL,
		last_ok_at   INTEGER,
		last_error   TEXT NOT NULL DEFAULT ''
	);`,
	// 18: goals that are pages — "Saw pricing = /pricing" — counted from the
	// pageviews already recorded, so a new one reads history too.
	`ALTER TABLE site_settings ADD COLUMN page_goals TEXT NOT NULL DEFAULT '';`,
	// 19: the sites a share link may be embedded on (one origin per line).
	// Empty means nowhere: the page refuses to be framed, as before.
	`ALTER TABLE site_shares ADD COLUMN embed_origins TEXT NOT NULL DEFAULT '';`,
	// 20: when each person last used the dashboard — signed in, not an API
	// key or a share link. Hourly at most, so it costs nothing.
	`ALTER TABLE users ADD COLUMN last_seen_at INTEGER NOT NULL DEFAULT 0;`,
	// 21: one-time sign-in links, kept hashed. No longer used; the table
	// stays so every database upgrades the same way.
	`CREATE TABLE signin_links (
		token_hash BLOB PRIMARY KEY,
		user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		expires_at INTEGER NOT NULL
	);`,
	// 22: a member limit and a state per account. No longer used; the columns
	// stay so every database upgrades the same way.
	`ALTER TABLE accounts ADD COLUMN max_members INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE accounts ADD COLUMN state TEXT NOT NULL DEFAULT 'active';`,
	// 23: the shortcuts a person changed, as JSON {action: key}. Empty is the
	// defaults; the dashboard owns the list of actions.
	`ALTER TABLE users ADD COLUMN keymap TEXT NOT NULL DEFAULT '';`,
	// 24: people erased through a data request, so nothing links them back:
	// kind 'email' holds the keyed email hash (never the address), kind
	// 'payment' holds provider:id. A webhook, a reconciliation or a reprocess
	// that meets one drops its payload and leaves the payment unlinked.
	`CREATE TABLE pay_erased (
		site_id   TEXT NOT NULL,
		kind      TEXT NOT NULL,
		value     TEXT NOT NULL,
		erased_at INTEGER NOT NULL,
		PRIMARY KEY (site_id, kind, value)
	);`,
	// 25: a password someone else chose (a new person's, or one an owner
	// reset) must be replaced at the next sign-in.
	`ALTER TABLE users ADD COLUMN must_change INTEGER NOT NULL DEFAULT 0;`,
	// 26: a site's own look in the dashboard: an accent colour and a small
	// icon (its favicon, or one the owner uploads).
	`CREATE TABLE site_brand (
		site_id    TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		color      TEXT NOT NULL DEFAULT '',
		icon       BLOB,
		icon_type  TEXT NOT NULL DEFAULT '',
		updated_at INTEGER NOT NULL
	);`,
	// 27: the last time this server looked for a site's snippet from the
	// outside, and what it found, so the dashboard can say when a working
	// install stopped working.
	`CREATE TABLE site_check (
		site_id    TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		checked_at INTEGER NOT NULL,
		found      TEXT NOT NULL DEFAULT '',
		via        TEXT NOT NULL DEFAULT '',
		error      TEXT NOT NULL DEFAULT ''
	);`,
	// 28: public widgets a site shows on its own pages: a small card with a
	// few numbers the owner chose to make public, under a random id.
	`CREATE TABLE widgets (
		id         TEXT PRIMARY KEY,
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		kind       TEXT NOT NULL,
		theme      TEXT NOT NULL DEFAULT 'auto',
		accent     TEXT NOT NULL DEFAULT '',
		radius     INTEGER NOT NULL DEFAULT 16,
		brand      INTEGER NOT NULL DEFAULT 1,
		on_        INTEGER NOT NULL DEFAULT 1,
		created_at INTEGER NOT NULL
	);
	CREATE INDEX widgets_site ON widgets(site_id);`,
	// 29: which parts a widget shows (bars, countries, pages, channels, ai).
	// Its own migration: 28 had already run on existing databases.
	`ALTER TABLE widgets ADD COLUMN shows TEXT NOT NULL DEFAULT '';`,
	// 30: the last authenticator step accepted, so a code signs in once.
	`ALTER TABLE users ADD COLUMN totp_last_step INTEGER NOT NULL DEFAULT 0;`,
	// 31: a new phone's secret waits here until a code from it is proven, so
	// starting a setup never turns off the one that works.
	`ALTER TABLE users ADD COLUMN totp_pending TEXT NOT NULL DEFAULT '';`,
	// 32: when that pending secret was made: an unproven one expires.
	`ALTER TABLE users ADD COLUMN totp_pending_at INTEGER NOT NULL DEFAULT 0;`,
	// 33: invitations and their daily log. No longer used; the tables stay so
	// every database upgrades the same way.
	`CREATE TABLE invitations (
		id         TEXT PRIMARY KEY,
		account_id TEXT NOT NULL REFERENCES accounts(id),
		email      TEXT NOT NULL COLLATE NOCASE,
		role       TEXT NOT NULL,
		invited_by TEXT NOT NULL DEFAULT '',
		token_hash BLOB,
		created_at INTEGER NOT NULL,
		expires_at INTEGER NOT NULL,
		UNIQUE (account_id, email)
	);
	CREATE INDEX invitations_email ON invitations(email);
	CREATE UNIQUE INDEX invitations_token ON invitations(token_hash) WHERE token_hash IS NOT NULL;
	CREATE TABLE invitation_log (
		account_id TEXT NOT NULL,
		at         INTEGER NOT NULL
	);
	CREATE INDEX invitation_log_account ON invitation_log(account_id, at);`,
	// 34: who left a note (a user id; empty for notes from before, or from
	// the automation token), and whether a share link shows the notes at all:
	// off unless the owner turns it on, since a note can say more than the
	// numbers do.
	`ALTER TABLE annotations ADD COLUMN author_id TEXT NOT NULL DEFAULT '';
	ALTER TABLE site_shares ADD COLUMN notes INTEGER NOT NULL DEFAULT 0;`,
	// 35: the site switcher's order, pins and groups, one per account, so the
	// whole team sees the same list (sitelayout.go). JSON, checked on save.
	`CREATE TABLE site_layout (
		account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
		layout     TEXT NOT NULL,
		updated_at INTEGER NOT NULL
	);`,
	// 36: which of its account's sites a viewer may see (siteaccess.go). The
	// subject is a user id. No row: every site of the account; a row: only
	// the sites in its JSON list.
	`CREATE TABLE site_access (
		subject    TEXT PRIMARY KEY,
		account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
		sites      TEXT NOT NULL,
		updated_at INTEGER NOT NULL
	);
	CREATE INDEX site_access_account ON site_access(account_id);`,
	// 37: delivery counters on invitations. No longer used.
	`ALTER TABLE invitations ADD COLUMN sent_at INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE invitations ADD COLUMN sends INTEGER NOT NULL DEFAULT 0;`,
	// 38: milestones (milestones.go): what a site reached and on which day,
	// one row per (site, kind, step), written by the nightly check. seen = 1
	// marks a row that never gets a moment (found by the first look back);
	// who closed a moment is per person, in milestone_seen. A share link is a
	// hashed token per milestone. sites.milestones is the site's switch;
	// milestones_day the last finished day checked ('' = look back again).
	`CREATE TABLE milestones (
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		kind       TEXT NOT NULL,
		step       TEXT NOT NULL,
		value      REAL NOT NULL,
		currency   TEXT NOT NULL DEFAULT '',
		reached_on TEXT NOT NULL,
		seen       INTEGER NOT NULL DEFAULT 0,
		created_at INTEGER NOT NULL,
		PRIMARY KEY (site_id, kind, step)
	);
	CREATE TABLE milestone_seen (
		site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		kind    TEXT NOT NULL,
		step    TEXT NOT NULL,
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		at      INTEGER NOT NULL,
		PRIMARY KEY (site_id, kind, step, user_id)
	);
	CREATE TABLE milestone_shares (
		token_hash TEXT PRIMARY KEY,
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		kind       TEXT NOT NULL,
		step       TEXT NOT NULL,
		amount     INTEGER NOT NULL DEFAULT 0,
		created_at INTEGER NOT NULL,
		UNIQUE (site_id, kind, step)
	);
	ALTER TABLE sites ADD COLUMN milestones INTEGER NOT NULL DEFAULT 1;
	ALTER TABLE sites ADD COLUMN milestones_day TEXT NOT NULL DEFAULT '';`,
	// 39: when a picture was last set or removed (unix milliseconds), so the
	// people list can say which version of each picture is current
	`ALTER TABLE users ADD COLUMN avatar_at INTEGER NOT NULL DEFAULT 0;`,
	// 40: a share link's token, sealed with the instance key (shares.go), so
	// its owner can copy the address again. Empty for a link made before this:
	// its token was never kept, only its hash.
	`ALTER TABLE site_shares ADD COLUMN token_enc TEXT NOT NULL DEFAULT '';`,
	// 41: one person can belong to several accounts (memberships.go). The role
	// of a person in an account is the membership's; users.account_id and
	// users.role stay, as a mirror of the person's oldest membership. Every
	// person starts with the one membership they had. last_account is the
	// account they used last, a preference only.
	`CREATE TABLE memberships (
		user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
		role       TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		PRIMARY KEY (user_id, account_id)
	);
	CREATE INDEX memberships_account ON memberships(account_id);
	INSERT INTO memberships (user_id, account_id, role, created_at)
		SELECT id, account_id, role, created_at FROM users ORDER BY created_at, rowid;
	ALTER TABLE users ADD COLUMN last_account TEXT NOT NULL DEFAULT '';`,
	// 42: a viewer's site limits are per account: the key is the person and
	// the account. Nothing else points at this table.
	`CREATE TABLE site_access_new (
		subject    TEXT NOT NULL,
		account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
		sites      TEXT NOT NULL,
		updated_at INTEGER NOT NULL,
		PRIMARY KEY (subject, account_id)
	);
	INSERT INTO site_access_new (subject, account_id, sites, updated_at)
		SELECT subject, account_id, sites, updated_at FROM site_access;
	DROP TABLE site_access;
	ALTER TABLE site_access_new RENAME TO site_access;
	CREATE INDEX site_access_account ON site_access(account_id);`,
	// 43: browsers that signed in before. A random id in a cookie, kept hashed:
	// while an account's sign-in is being hammered from many addresses, a
	// correct password from one of these still gets in. Gone when the
	// password is changed or reset.
	`CREATE TABLE known_devices (
		token_hash BLOB PRIMARY KEY,
		user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		created_at INTEGER NOT NULL
	);
	CREATE INDEX known_devices_user ON known_devices(user_id);`,
	// 44: the owner's own addresses and ranges, one per line, left out of the
	// counts before anything is hashed. Only this list is kept.
	`ALTER TABLE site_settings ADD COLUMN exclude_ips TEXT NOT NULL DEFAULT '';`,
	// 45: which identity provider a session was signed in with (empty: a
	// password), so the account can say so; and who a person is to a provider
	// (its issuer and the person's id there), kept the first time they sign in
	// with it, so a later sign-in with the same email but another id is refused.
	`ALTER TABLE auth_sessions ADD COLUMN via TEXT NOT NULL DEFAULT '';
	CREATE TABLE sso_links (
		user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		iss        TEXT NOT NULL,
		sub        TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		PRIMARY KEY (user_id, iss)
	);
	CREATE UNIQUE INDEX sso_links_who ON sso_links(iss, sub);`,
	// 46: how a site's share links look to the people who open them: the
	// owner's own logo, a colour, "hide trckable branding", and the address
	// (a domain pointed at this server) the links are opened on. One row per
	// site; a domain belongs to one site.
	`CREATE TABLE site_share_look (
		site_id    TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		color      TEXT NOT NULL DEFAULT '',
		hide_brand INTEGER NOT NULL DEFAULT 0,
		domain     TEXT NOT NULL DEFAULT '',
		domain_ok  INTEGER NOT NULL DEFAULT 0,
		domain_token TEXT NOT NULL DEFAULT '',
		logo       BLOB,
		logo_type  TEXT NOT NULL DEFAULT '',
		logo_at    INTEGER NOT NULL DEFAULT 0,
		updated_at INTEGER NOT NULL
	);
	CREATE UNIQUE INDEX site_share_look_domain ON site_share_look(domain) WHERE domain <> '' AND domain_ok = 1;`,
	// 47: scheduled reports for a site's clients: weekly or monthly, by email
	// and optionally with a PDF, to up to ten addresses, in the client's own
	// language. last_sent is when the last one went (unix seconds), so a
	// period is sent once. A person leaves a list by their own link, which
	// removes just their address.
	`CREATE TABLE report_schedules (
		id         TEXT PRIMARY KEY,
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		name       TEXT NOT NULL DEFAULT '',
		cadence    TEXT NOT NULL,
		lang       TEXT NOT NULL DEFAULT 'en',
		pdf        INTEGER NOT NULL DEFAULT 1,
		recipients TEXT NOT NULL DEFAULT '',
		enabled    INTEGER NOT NULL DEFAULT 1,
		last_sent  INTEGER NOT NULL DEFAULT 0,
		created_at INTEGER NOT NULL
	);
	CREATE INDEX report_schedules_site ON report_schedules(site_id);`,
	// 48: a widget's name, so several can be told apart. Blank is the
	// design's own name.
	`ALTER TABLE widgets ADD COLUMN name TEXT NOT NULL DEFAULT '';`,
	// 49: a widget's language (auto follows the visitor) and the labels its
	// owner reworded, as JSON. Blank is the translated defaults.
	`ALTER TABLE widgets ADD COLUMN lang TEXT NOT NULL DEFAULT 'auto';
	ALTER TABLE widgets ADD COLUMN texts TEXT NOT NULL DEFAULT '';`,
	// 50: a plan is a note for a day to come (the calendar shows it dashed,
	// then scores it against the usual once the day is past).
	`ALTER TABLE annotations ADD COLUMN planned INTEGER NOT NULL DEFAULT 0;`,
	// 51: a site's busy spells (surges.go): when one began and ended, the most
	// online at once, the usual for that hour, and who they were as JSON
	// (a source, a page, a country). Counts only, never a visitor.
	`CREATE TABLE surges (
		id         TEXT PRIMARY KEY,
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		started_at INTEGER NOT NULL,
		ended_at   INTEGER NOT NULL DEFAULT 0,
		peak       INTEGER NOT NULL,
		usual      REAL NOT NULL,
		why        TEXT NOT NULL DEFAULT ''
	);
	CREATE INDEX surges_site ON surges(site_id, started_at);`,
	// 52: the traffic surge alert for sites that already have alerts on: one
	// per site, to where its newest enabled alert goes. A site whose alerts are
	// all off, or that has no destination, gets none, and one that already has
	// a surge alert (even switched off, or stopped by its unsubscribe link) is
	// left as it is.
	`INSERT INTO alerts (id, site_id, kind, enabled, target, threshold, last_fired, created_at)
	SELECT 'alert_' || lower(hex(randomblob(8))), site_id, 'surge', 1, target, 0, 0, CAST(strftime('%s', 'now') AS INTEGER)
	FROM (
		SELECT site_id, target, row_number() OVER (PARTITION BY site_id ORDER BY created_at DESC, rowid DESC) AS rn
		FROM alerts WHERE enabled = 1 AND target != ''
	)
	WHERE rn = 1 AND site_id NOT IN (SELECT site_id FROM alerts WHERE kind = 'surge');`,
	// 53: when a site's answer first failed (check.go: kept while it keeps
	// failing, cleared by the next good look), and a site's alerts snoozed
	// until a time (unix seconds; 0 or past: not snoozed).
	`ALTER TABLE site_check ADD COLUMN down_since INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE sites ADD COLUMN alerts_muted_until INTEGER NOT NULL DEFAULT 0;`,
	// 54: a goal's name as it was written ("Start free"), next to the key it
	// is counted under ("start-free"). The key stays the identity.
	`CREATE TABLE IF NOT EXISTS goal_labels (
		site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		goal    TEXT NOT NULL,
		label   TEXT NOT NULL,
		PRIMARY KEY (site_id, goal)
	) WITHOUT ROWID;`,
	// 55: every stretch a site was down or quiet (incidents.go). Open while
	// ended_at is NULL, and a site has at most one open at a time; a site's
	// start times are unique, so a repeated look can never record one twice.
	// expected_visits is NULL when there was too little history to estimate.
	`CREATE TABLE IF NOT EXISTS incidents (
		id              TEXT PRIMARY KEY,
		site_id         TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		kind            TEXT NOT NULL CHECK (kind IN ('down', 'quiet')),
		started_at      INTEGER NOT NULL,
		ended_at        INTEGER,
		cause           TEXT NOT NULL DEFAULT '',
		expected_visits INTEGER,
		note            TEXT NOT NULL DEFAULT ''
	);
	CREATE UNIQUE INDEX IF NOT EXISTS incidents_site_started ON incidents(site_id, started_at);
	CREATE UNIQUE INDEX IF NOT EXISTS incidents_one_open ON incidents(site_id) WHERE ended_at IS NULL;`,
	// 56: signing in with a code sent by email (devices.go): one live code per
	// person, kept hashed, with the wrong tries it has taken; and the sign-ins
	// of the phone app, one per device: a random token kept hashed, revoked by
	// deleting its row.
	`CREATE TABLE IF NOT EXISTS login_codes (
		user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
		code_hash  BLOB NOT NULL,
		expires_at INTEGER NOT NULL,
		tries      INTEGER NOT NULL DEFAULT 0
	);
	CREATE TABLE IF NOT EXISTS devices (
		id           TEXT PRIMARY KEY,
		user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		token_hash   BLOB NOT NULL UNIQUE,
		name         TEXT NOT NULL,
		platform     TEXT NOT NULL,
		created_at   INTEGER NOT NULL,
		last_used_at INTEGER NOT NULL
	);
	CREATE INDEX IF NOT EXISTS devices_user ON devices(user_id);`,
	// 57: when a site's incidents began to be watched (unix seconds). Days
	// before it are not "no incident", they are unknown. A site with no row
	// here is watched from the day it was added; sites that existed when this
	// migration ran are watched from that moment (the first time we can prove
	// it), or from being added if that came later.
	`CREATE TABLE IF NOT EXISTS site_watch (
		site_id TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		since   INTEGER NOT NULL
	) WITHOUT ROWID;
	INSERT OR IGNORE INTO site_watch (site_id, since) SELECT id, max(created_at, CAST(strftime('%s', 'now') AS INTEGER)) FROM sites;`,
	// 58: what people write in the dashboard's Feedback box, for the owners
	// of the instance to read. The site is kept as text: a note outlives it.
	`CREATE TABLE IF NOT EXISTS feedback (
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		user_id    TEXT NOT NULL,
		site_id    TEXT NOT NULL DEFAULT '',
		path       TEXT NOT NULL DEFAULT '',
		version    TEXT NOT NULL DEFAULT '',
		message    TEXT NOT NULL,
		created_at INTEGER NOT NULL
	);
	CREATE INDEX IF NOT EXISTS feedback_time ON feedback(created_at);`,
	// 59: the light uptime probe (server/uptime.go): the last look at each
	// site's homepage, how many failed in a row, and when the first of them
	// was. A site is called down after two in a row.
	`CREATE TABLE IF NOT EXISTS site_probe (
		site_id    TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		probed_at  INTEGER NOT NULL,
		status     INTEGER NOT NULL DEFAULT 0,
		error      TEXT NOT NULL DEFAULT '',
		failures   INTEGER NOT NULL DEFAULT 0,
		down_since INTEGER NOT NULL DEFAULT 0
	) WITHOUT ROWID;`,
	// 60: the last few probes of each site, for the status panel's list of
	// what was checked (server/uptime.go keeps about twenty per site).
	`CREATE TABLE IF NOT EXISTS site_probe_log (
		site_id   TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		probed_at INTEGER NOT NULL,
		status    INTEGER NOT NULL DEFAULT 0,
		ms        INTEGER NOT NULL DEFAULT 0,
		error     TEXT NOT NULL DEFAULT '',
		PRIMARY KEY (site_id, probed_at)
	) WITHOUT ROWID;`,
	// 61: a note is personal data, so it goes with the person who wrote it and
	// with the site it was written on. The table has no foreign keys (the site
	// is plain text), so triggers do what a cascade would, on every delete
	// path. Notes already left behind by people or sites that are gone are
	// removed once here.
	`CREATE TRIGGER IF NOT EXISTS feedback_user_gone AFTER DELETE ON users BEGIN
		DELETE FROM feedback WHERE user_id = OLD.id;
	END;
	CREATE TRIGGER IF NOT EXISTS feedback_site_gone AFTER DELETE ON sites BEGIN
		DELETE FROM feedback WHERE site_id = OLD.id;
	END;
	DELETE FROM feedback WHERE user_id NOT IN (SELECT id FROM users);
	DELETE FROM feedback WHERE site_id <> '' AND site_id NOT IN (SELECT id FROM sites);`,
	// 62: a look the site's firewall answered with a block or a challenge is
	// neither up nor down: the probe keeps since when the last looks were
	// blocked, and marks those looks in the panel's list.
	`ALTER TABLE site_probe ADD COLUMN blocked_since INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE site_probe_log ADD COLUMN blocked INTEGER NOT NULL DEFAULT 0;`,
	// 63: where a site is talked about
	// (mentions.go, server/mentions.go): its extra search words, the
	// mentions found (public facts only: a link, a short title, the author's
	// handle, when) with the visitors they brought, and where each source was
	// last looked at. All three go with the site.
	`CREATE TABLE IF NOT EXISTS mention_keywords (
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		keyword    TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		PRIMARY KEY (site_id, keyword)
	) WITHOUT ROWID;
	CREATE TABLE IF NOT EXISTS mentions (
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		source     TEXT NOT NULL,
		url        TEXT NOT NULL,
		kind       TEXT NOT NULL DEFAULT '',
		title      TEXT NOT NULL DEFAULT '',
		author     TEXT NOT NULL DEFAULT '',
		host       TEXT NOT NULL DEFAULT '',
		points     INTEGER NOT NULL DEFAULT 0,
		comments   INTEGER NOT NULL DEFAULT 0,
		snippet    TEXT NOT NULL DEFAULT '',
		front      INTEGER NOT NULL DEFAULT 0,
		posted_at  INTEGER NOT NULL,
		found_at   INTEGER NOT NULL,
		visitors   INTEGER NOT NULL DEFAULT 0,
		peak_hour  INTEGER NOT NULL DEFAULT 0,
		scored_at  INTEGER NOT NULL DEFAULT 0,
		alerted    INTEGER NOT NULL DEFAULT 0,
		UNIQUE (site_id, url)
	);
	CREATE INDEX IF NOT EXISTS mentions_site_time ON mentions(site_id, posted_at);
	CREATE INDEX IF NOT EXISTS mentions_url ON mentions(url); -- MarkFront asks by address alone
	CREATE TABLE IF NOT EXISTS mention_cursor (
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		source     TEXT NOT NULL,
		cursor     INTEGER NOT NULL DEFAULT 0,
		etag       TEXT NOT NULL DEFAULT '',
		checked_at INTEGER NOT NULL DEFAULT 0,
		PRIMARY KEY (site_id, source)
	) WITHOUT ROWID;`,
	// 64: telling the owner when money comes in (revenue/notice.go). The plans
	// an upgrade left and took, when the payload named them; one row per
	// payment (or refunded payment) already announced, so a retried webhook or
	// a reconciliation never announces it twice (amount: how much of a refund
	// was told); and the money alert, on for the sites that already have alerts
	// on, to where their newest enabled alert goes. A site that has one already,
	// even switched off, keeps its choice.
	`ALTER TABLE pay_hints ADD COLUMN from_plan TEXT NOT NULL DEFAULT '';
	ALTER TABLE pay_hints ADD COLUMN to_plan TEXT NOT NULL DEFAULT '';
	CREATE TABLE pay_notices (
		site_id  TEXT NOT NULL,
		provider TEXT NOT NULL,
		id       TEXT NOT NULL,
		kind     TEXT NOT NULL,
		amount   INTEGER NOT NULL DEFAULT 0,
		at       INTEGER NOT NULL,
		PRIMARY KEY (site_id, provider, id)
	) WITHOUT ROWID;
	INSERT OR IGNORE INTO pay_notices (site_id, provider, id, kind, amount, at)
	SELECT p.site_id, p.provider, 'refund:' || p.id, 'refund', min(p.gross, max(s.sm, s.cm)), CAST(strftime('%s', 'now') AS INTEGER) * 1000
	FROM pay_payments p JOIN (
		SELECT p2.site_id, p2.provider, p2.id AS pid,
		       coalesce(sum(CASE WHEN r.cumulative = 0 THEN r.amount END), 0) AS sm, coalesce(max(CASE WHEN r.cumulative = 1 THEN r.amount END), 0) AS cm
		FROM pay_payments p2 JOIN pay_refunds r ON r.site_id = p2.site_id AND r.provider = p2.provider AND r.status = 'succeeded'
			AND (r.payment_id = p2.id OR r.payment_id IN (SELECT a.alias FROM pay_aliases a WHERE a.site_id = p2.site_id AND a.provider = p2.provider AND a.payment_id = p2.id))
		GROUP BY p2.site_id, p2.provider, p2.id
	) s ON s.site_id = p.site_id AND s.provider = p.provider AND s.pid = p.id;
	INSERT INTO alerts (id, site_id, kind, enabled, target, threshold, last_fired, created_at)
	SELECT 'alert_' || lower(hex(randomblob(8))), site_id, 'customer', 1, target, 0, 0, CAST(strftime('%s', 'now') AS INTEGER)
	FROM (
		SELECT site_id, target, row_number() OVER (PARTITION BY site_id ORDER BY created_at DESC, rowid DESC) AS rn
		FROM alerts WHERE enabled = 1 AND target != ''
	)
	WHERE rn = 1 AND site_id NOT IN (SELECT site_id FROM alerts WHERE kind = 'customer');`,
	// The billing country a payment names, when its provider sends one (an
	// ISO 3166 code), kept on the payment and on the hints that describe it.
	`ALTER TABLE pay_payments ADD COLUMN country TEXT NOT NULL DEFAULT '';
	ALTER TABLE pay_hints ADD COLUMN country TEXT NOT NULL DEFAULT '';`,
	// Which of the bell's notices a person has read, kept with the person so
	// it follows them to any browser.
	`CREATE TABLE bell_read (
		user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		notice_id TEXT NOT NULL,
		at        INTEGER NOT NULL,
		PRIMARY KEY (user_id, notice_id)
	) WITHOUT ROWID;`,
	// The setup checklist's own marks, one row per site: what kind of site it
	// is (a guess from the homepage, or the owner's choice), whether the owner
	// confirmed the time zone and currency, when an event last came through
	// the owner's own-domain proxy, when a funnel was built, and the most distinct pageview paths seen once it
	// reached 3 (it never goes back, so the count is not repeated). And one row
	// per site and item for the steps the owner skipped (state skipped) or
	// brought back (state kept, so a default does not skip it again). Plain
	// IF NOT EXISTS tables, so a database stepped back and forward is safe.
	`CREATE TABLE IF NOT EXISTS site_setup (
		site_id             TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		kind                TEXT NOT NULL DEFAULT '',
		kind_chosen         INTEGER NOT NULL DEFAULT 0,
		provider            TEXT NOT NULL DEFAULT '',
		locale_confirmed_at INTEGER NOT NULL DEFAULT 0,
		proxy_seen_at       INTEGER NOT NULL DEFAULT 0,
		funnel_built_at     INTEGER NOT NULL DEFAULT 0,
		paths_seen          INTEGER NOT NULL DEFAULT 0
	) WITHOUT ROWID;
	CREATE TABLE IF NOT EXISTS setup_skips (
		site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		item    TEXT NOT NULL,
		state   TEXT NOT NULL,
		at      INTEGER NOT NULL,
		PRIMARY KEY (site_id, item)
	) WITHOUT ROWID;`,
	// Core Web Vitals is on for new sites. A site that had not chosen keeps
	// what it had (off), so nothing starts being recorded that was not before.
	`INSERT OR IGNORE INTO site_modules (site_id, module_id, enabled, updated_at)
	SELECT id, 'vitals', 0, CAST(strftime('%s', 'now') AS INTEGER) FROM sites;`,
	// Revenue and Search Console are on once connected. A site that connected
	// before this, and has an old "off" row, would otherwise be connected and
	// refused: its payments routes answered 404.
	`INSERT INTO site_modules (site_id, module_id, enabled, updated_at)
	SELECT DISTINCT site_id, 'revenue', 1, CAST(strftime('%s', 'now') AS INTEGER) FROM pay_connections WHERE disabled_at IS NULL
	ON CONFLICT (site_id, module_id) DO UPDATE SET enabled = 1, updated_at = excluded.updated_at;
	INSERT INTO site_modules (site_id, module_id, enabled, updated_at)
	SELECT site_id, 'search', 1, CAST(strftime('%s', 'now') AS INTEGER) FROM search_console WHERE true
	ON CONFLICT (site_id, module_id) DO UPDATE SET enabled = 1, updated_at = excluded.updated_at;`,
	// Mentions you can trust: a mention keeps how it matched (via: the site's
	// address, a name with a co-word, or a page the visits came from), what it
	// points at, and whether it shows (state: shown; hidden by the owner as
	// "Not about us"; rejected by a judge; pending a judge's answer). The
	// owner's rules per site: topic words (a name word needs one beside it),
	// required and excluded words, and blocked sites.
	`ALTER TABLE mentions ADD COLUMN state TEXT NOT NULL DEFAULT 'shown';
	ALTER TABLE mentions ADD COLUMN via TEXT NOT NULL DEFAULT '';
	ALTER TABLE mentions ADD COLUMN link TEXT NOT NULL DEFAULT '';
	CREATE TABLE IF NOT EXISTS mention_rules (
		site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		kind    TEXT NOT NULL,
		value   TEXT NOT NULL,
		PRIMARY KEY (site_id, kind, value)
	) WITHOUT ROWID;`,
	// 71: Answers. Questions an owner asks AI assistants, the sites to compare
	// with, the questions a running round froze at its start and the budget it holds, one row per answer (ok = 0 for a failed ask, with our own short
	// message), the other sites each answer named or linked, the changes a
	// finished round made (seen, dropped) for moments, the bell and alerts, and
	// the estimated spend per month for the server-wide budget.
	`CREATE TABLE IF NOT EXISTS answer_sites (
		site_id    TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		country    TEXT NOT NULL DEFAULT '',
		next_at    INTEGER NOT NULL DEFAULT 0,
		round      INTEGER NOT NULL DEFAULT 0,
		asked_at   INTEGER NOT NULL DEFAULT 0,
		frozen     TEXT NOT NULL DEFAULT '',
		reserved   INTEGER NOT NULL DEFAULT 0,
		updated_at INTEGER NOT NULL
	) WITHOUT ROWID;
	CREATE TABLE IF NOT EXISTS answer_questions (
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		text       TEXT NOT NULL COLLATE NOCASE,
		active     INTEGER NOT NULL DEFAULT 1,
		created_at INTEGER NOT NULL,
		UNIQUE(site_id, text)
	);
	CREATE TABLE IF NOT EXISTS answer_competitors (
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		name       TEXT NOT NULL,
		domain     TEXT NOT NULL DEFAULT '',
		created_at INTEGER NOT NULL,
		PRIMARY KEY (site_id, name)
	) WITHOUT ROWID;
	CREATE TABLE IF NOT EXISTS answer_runs (
		id          INTEGER PRIMARY KEY AUTOINCREMENT,
		site_id     TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		question_id INTEGER NOT NULL REFERENCES answer_questions(id) ON DELETE CASCADE,
		round       INTEGER NOT NULL,
		engine      TEXT NOT NULL,
		model       TEXT NOT NULL,
		run         INTEGER NOT NULL,
		asked_at    INTEGER NOT NULL,
		ok          INTEGER NOT NULL,
		error       TEXT NOT NULL DEFAULT '',
		text        TEXT NOT NULL DEFAULT '',
		citations   TEXT NOT NULL DEFAULT '[]',
		sources     TEXT NOT NULL DEFAULT '[]',
		named       INTEGER NOT NULL DEFAULT 0,
		cited       INTEGER NOT NULL DEFAULT 0,
		position    INTEGER NOT NULL DEFAULT 0,
		cited_paths TEXT NOT NULL DEFAULT '[]',
		cost_micros INTEGER NOT NULL DEFAULT 0,
		UNIQUE(question_id, round, engine, run)
	);
	CREATE INDEX IF NOT EXISTS answer_runs_site_round ON answer_runs(site_id, round);
	CREATE TABLE IF NOT EXISTS answer_rivals (
		run_id   INTEGER NOT NULL REFERENCES answer_runs(id) ON DELETE CASCADE,
		name     TEXT NOT NULL,
		named    INTEGER NOT NULL,
		cited    INTEGER NOT NULL,
		position INTEGER NOT NULL,
		PRIMARY KEY (run_id, name)
	) WITHOUT ROWID;
	CREATE TABLE IF NOT EXISTS answer_changes (
		site_id     TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		question_id INTEGER NOT NULL REFERENCES answer_questions(id) ON DELETE CASCADE,
		engine      TEXT NOT NULL,
		round       INTEGER NOT NULL,
		kind        TEXT NOT NULL,
		first_ever  INTEGER NOT NULL DEFAULT 0,
		alerted     INTEGER NOT NULL DEFAULT 0,
		PRIMARY KEY (site_id, question_id, engine, round)
	) WITHOUT ROWID;
	CREATE TABLE IF NOT EXISTS answer_spend (
		month       TEXT PRIMARY KEY,
		cost_micros INTEGER NOT NULL DEFAULT 0
	) WITHOUT ROWID;`,
	// 72: visits turned away because their page was on another hostname, so the
	// setup card can say where they come from (hosts.go). A hostname and a
	// count per site and day, nothing else; a week is kept. setup_mail_at is when
	// the one reminder email about a site with no visit went out; sites already
	// older than the wait start as done, so nobody is told about an old site.
	`CREATE TABLE IF NOT EXISTS rejected_hosts (
		site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		day     TEXT NOT NULL,
		host    TEXT NOT NULL,
		n       INTEGER NOT NULL,
		PRIMARY KEY (site_id, day, host)
	) WITHOUT ROWID;
	ALTER TABLE sites ADD COLUMN setup_mail_at INTEGER NOT NULL DEFAULT 0;
	UPDATE sites SET setup_mail_at = CAST(strftime('%s', 'now') AS INTEGER) WHERE created_at < CAST(strftime('%s', 'now') AS INTEGER) - 259200;`,
	// 73: what each site's Answers cost in a month, kept apart from the runs so
	// that editing a question (which deletes its runs) does not give the site a
	// fresh share. Seeded from the runs that exist now.
	`CREATE TABLE IF NOT EXISTS answer_site_spend (
		site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		month   TEXT NOT NULL,
		micros  INTEGER NOT NULL DEFAULT 0,
		PRIMARY KEY (site_id, month)
	) WITHOUT ROWID;
	INSERT INTO answer_site_spend (site_id, month, micros)
	SELECT r.site_id, strftime('%Y-%m', r.asked_at, 'unixepoch'), sum(r.cost_micros) FROM answer_runs r
	WHERE r.cost_micros > 0 AND r.site_id IN (SELECT id FROM sites) GROUP BY r.site_id, strftime('%Y-%m', r.asked_at, 'unixepoch');`,
	// 74: the team's own social accounts (Channels, social.go) and their views
	// per day. The tokens are sealed; disconnecting deletes the account, its
	// tokens and every day it holds (the platforms require it).
	`CREATE TABLE IF NOT EXISTS social_accounts (
		id          TEXT PRIMARY KEY,
		account_id  TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
		platform    TEXT NOT NULL,
		external_id TEXT NOT NULL,
		app_user_id TEXT NOT NULL DEFAULT '', -- the id a platform's removal call names (not Instagram's insights id)
		handle      TEXT NOT NULL DEFAULT '',
		access_enc  TEXT NOT NULL DEFAULT '',
		refresh_enc TEXT NOT NULL DEFAULT '',
		expires_at  INTEGER NOT NULL DEFAULT 0,
		created_at  INTEGER NOT NULL,
		last_ok_at  INTEGER,
		last_error  TEXT NOT NULL DEFAULT '',
		UNIQUE (account_id, platform, external_id)
	);
	CREATE TABLE IF NOT EXISTS social_daily (
		social_id TEXT NOT NULL REFERENCES social_accounts(id) ON DELETE CASCADE,
		platform  TEXT NOT NULL,
		day       TEXT NOT NULL,
		views     INTEGER NOT NULL,
		PRIMARY KEY (social_id, day)
	) WITHOUT ROWID;`,
	// 75: the outbox of messages that must not be lost (notice_outbox.go): an
	// alert or a notice is written here before it is sent, so a failed send is
	// tried again later instead of dropped. key makes one event one row; account is whose it is (an account that goes takes its rows); form
	// says what body holds; state is pending until it is delivered (sent), or
	// failed once it has been tried for a day.
	`CREATE TABLE IF NOT EXISTS notice_outbox (
		id         TEXT PRIMARY KEY,
		key        TEXT NOT NULL UNIQUE,
		account    TEXT NOT NULL DEFAULT '',
		kind       TEXT NOT NULL,
		form       TEXT NOT NULL,
		target     TEXT NOT NULL DEFAULT '',
		body       TEXT NOT NULL DEFAULT '',
		state      TEXT NOT NULL DEFAULT 'pending',
		tries      INTEGER NOT NULL DEFAULT 0,
		next_at    INTEGER NOT NULL,
		created_at INTEGER NOT NULL,
		last_error TEXT NOT NULL DEFAULT ''
	);
	CREATE INDEX IF NOT EXISTS notice_outbox_due ON notice_outbox (state, next_at);
	CREATE INDEX IF NOT EXISTS notice_outbox_account ON notice_outbox (account);`,
	// 76: the threshold alert (alerts.go): what it counts (metric), over which
	// stretch (period), and the stretch it last fired for (fired_period), so a
	// crossed threshold is told once for each day, week or month.
	`ALTER TABLE alerts ADD COLUMN metric TEXT NOT NULL DEFAULT '';
	ALTER TABLE alerts ADD COLUMN period TEXT NOT NULL DEFAULT '';
	ALTER TABLE alerts ADD COLUMN fired_period TEXT NOT NULL DEFAULT '';`,
	// 77: the uptime check a site's people can steer (uptime.go): a pause,
	// and up to five more paths of the same domain looked at with the
	// homepage. And the funnels a site keeps by name (funnels.go): the steps
	// are a JSON list of pages and goals. All three go with the site.
	`CREATE TABLE IF NOT EXISTS site_uptime (
		site_id   TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		paused    INTEGER NOT NULL DEFAULT 0,
		paused_at INTEGER NOT NULL DEFAULT 0
	) WITHOUT ROWID;
	CREATE TABLE IF NOT EXISTS site_uptime_paths (
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		path       TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		PRIMARY KEY (site_id, path)
	) WITHOUT ROWID;
	CREATE TABLE IF NOT EXISTS funnels (
		id         TEXT PRIMARY KEY,
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		name       TEXT NOT NULL,
		steps      TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		updated_at INTEGER NOT NULL
	) WITHOUT ROWID;
	CREATE INDEX IF NOT EXISTS funnels_site ON funnels(site_id, created_at);`,
	// 78: when the uptime check was paused, so a paused stretch is told as
	// paused (uptime.go): neither up nor down, and out of the uptime share.
	// An open pause has to_at 0.
	`CREATE TABLE IF NOT EXISTS site_uptime_pauses (
		site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		from_at INTEGER NOT NULL,
		to_at   INTEGER NOT NULL DEFAULT 0,
		PRIMARY KEY (site_id, from_at)
	) WITHOUT ROWID;`,
	// 79: the goal a site's first-goal milestone was reached by, so the bell can
	// name it (milestones.go). Empty for the rows made before it was kept.
	`ALTER TABLE milestones ADD COLUMN detail TEXT NOT NULL DEFAULT '';`,
	// 80: a site that changed its domain keeps accepting visits from the old
	// one for a while (domain.go): the old hostname and when that ends, unix
	// seconds; site_domain_changes is when the domain last changed, so it
	// can change only once a day.
	`CREATE TABLE IF NOT EXISTS site_former_hosts (
		site_id    TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		host       TEXT NOT NULL,
		until      INTEGER NOT NULL,
		changed_at INTEGER NOT NULL,
		PRIMARY KEY (site_id, host)
	) WITHOUT ROWID;
	CREATE TABLE IF NOT EXISTS site_domain_changes (
		site_id    TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		changed_at INTEGER NOT NULL
	) WITHOUT ROWID;`,
	// 81: the goal a site counts as its signup (SiteConfig.SignupGoal). No row:
	// the site's own goals are read for one that is called that.
	`CREATE TABLE IF NOT EXISTS site_signup_goal (
		site_id TEXT PRIMARY KEY REFERENCES sites(id) ON DELETE CASCADE,
		goal    TEXT NOT NULL
	) WITHOUT ROWID;`,
	// 82: each time an alert fired, for the bell to tell at the minute it
	// happened (alerts.go MarkFired). Append-only; rows older than a month go.
	`CREATE TABLE IF NOT EXISTS alert_fires (
		id      INTEGER PRIMARY KEY AUTOINCREMENT,
		site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		kind    TEXT NOT NULL,
		at      INTEGER NOT NULL
	);
	CREATE INDEX IF NOT EXISTS alert_fires_site ON alert_fires (site_id, at);
	CREATE INDEX IF NOT EXISTS alert_fires_at ON alert_fires (at);`,
	// 83: what the buyer was charged, when the stored amount is in another
	// currency (the merchant's settlement): refunds and disputes arrive in the
	// charge currency and are scaled by their share of it. Zero and empty mean
	// the stored amount is the charge.
	`ALTER TABLE pay_payments ADD COLUMN charge_amount INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE pay_payments ADD COLUMN charge_currency TEXT NOT NULL DEFAULT '';`,
	// 84: what was bought and how it was paid, when the provider says (a hint
	// carries them for providers that name them on a separate event). Empty
	// means the payload didn't say.
	`ALTER TABLE pay_payments ADD COLUMN product TEXT NOT NULL DEFAULT '';
	ALTER TABLE pay_payments ADD COLUMN method TEXT NOT NULL DEFAULT '';
	ALTER TABLE pay_hints ADD COLUMN product TEXT NOT NULL DEFAULT '';
	ALTER TABLE pay_hints ADD COLUMN method TEXT NOT NULL DEFAULT '';`,
	// 85, 86: reserved: a downstream build uses these slots; keep them no-ops.
	`SELECT 1;`,
	`SELECT 1;`,
	// 87: whether a share link may show how many visitors are on the site now:
	// off unless the owner turns it on, like the notes. A database that an
	// earlier build already took to 85 with this column has it: see
	// migrationApplied.
	`ALTER TABLE site_shares ADD COLUMN live INTEGER NOT NULL DEFAULT 0;`,
	// 88: what a share link shows besides its headline numbers (shares.go):
	// sections is empty for all of them, "-" for none, else the shown ones joined
	// with commas; period is one period the link is fixed to, empty when the
	// reader chooses. A link made before this shows everything and lets the
	// reader choose, as it always did.
	`ALTER TABLE site_shares ADD COLUMN sections TEXT NOT NULL DEFAULT '';
	ALTER TABLE site_shares ADD COLUMN period TEXT NOT NULL DEFAULT '';`,
	// 89: a share made only to be looked at (sharepreview.go): the owner's
	// picture of the page a link would open. Never listed or counted.
	`ALTER TABLE site_shares ADD COLUMN preview INTEGER NOT NULL DEFAULT 0;`,
	// 90: the goals a person only wants to hear of in the bell when they stand
	// out (goalquiet.go), one row per person, site and goal.
	`CREATE TABLE IF NOT EXISTS goal_quiet (
		user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		site_id TEXT NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
		goal    TEXT NOT NULL,
		PRIMARY KEY (user_id, site_id, goal)
	) WITHOUT ROWID;`,
	// 91: the name people search for the site by (the brand searches card): empty is the domain's first label.
	`ALTER TABLE search_console ADD COLUMN brand TEXT NOT NULL DEFAULT '';`,
	// 92: the time up to which a person has read the whole bell of one team (bellread.go): "mark all read" sets it, so no list of
	// ids has to hold every row. One row per person and team, so marking one team's bell never reads another's. A plain
	// IF NOT EXISTS table, so a database stepped back and forward is safe.
	`CREATE TABLE IF NOT EXISTS bell_read_upto (
		user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
		upto       INTEGER NOT NULL,
		PRIMARY KEY (user_id, account_id)
	) WITHOUT ROWID;`,
}

// migrationApplied reports migrations (1-based) whose effect is already in the
// database, so they are only recorded: the share live column, added at 85 by a
// build before the slots were reserved.
func migrationApplied(ctx context.Context, tx *sql.Tx, n int) (bool, error) {
	if n != 87 {
		return false, nil
	}
	var c int
	err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM pragma_table_info('site_shares') WHERE name = 'live'`).Scan(&c)
	return c > 0, err
}

func (s *Store) migrate(ctx context.Context) error { return s.migrateTo(ctx, len(migrations)) }

// MigrateTo brings a database to schema n and no further, the way the release
// that stopped at n left it: tests of upgrades start from there.
func (s *Store) MigrateTo(ctx context.Context, n int) error {
	if n > len(migrations) {
		return fmt.Errorf("no schema %d", n)
	}
	return s.migrateTo(ctx, n)
}

func (s *Store) migrateTo(ctx context.Context, n int) error {
	var v int
	if err := s.DB.QueryRowContext(ctx, `PRAGMA user_version`).Scan(&v); err != nil {
		return err
	}
	if v > len(migrations) {
		return fmt.Errorf("sqlite schema version %d is newer than this binary (%d): refusing to start (downgrade guard)", v, len(migrations))
	}
	for i := v; i < n; i++ {
		tx, err := s.DB.BeginTx(ctx, nil)
		if err != nil {
			return err
		}
		done, err := migrationApplied(ctx, tx, i+1)
		if err != nil {
			tx.Rollback()
			return fmt.Errorf("sqlite migration %d: %w", i+1, err)
		}
		if !done {
			if _, err := tx.ExecContext(ctx, migrations[i]); err != nil {
				tx.Rollback()
				return fmt.Errorf("sqlite migration %d: %w", i+1, err)
			}
		}
		if _, err := tx.ExecContext(ctx, fmt.Sprintf(`PRAGMA user_version = %d`, i+1)); err != nil {
			tx.Rollback()
			return err
		}
		if err := tx.Commit(); err != nil {
			return err
		}
	}
	_, err := s.DB.ExecContext(ctx,
		`INSERT OR IGNORE INTO accounts (id, created_at) VALUES (?, ?)`, DefaultAccount, time.Now().Unix())
	return err
}

// Site implements ingest.Sites from the in-memory cache. On a miss it reloads
// from the database (at most every siteReloadEvery), so sites created by
// another process — the CLI, say — work immediately.
func (s *Store) Site(id string) (ingest.Site, bool) {
	s.mu.RLock()
	site, ok := s.sites[id]
	s.mu.RUnlock()
	if ok || !strings.HasPrefix(id, "tkb_") {
		return site, ok
	}
	s.reloadMu.Lock()
	if time.Since(s.lastReload) >= siteReloadEvery {
		if err := s.reloadSites(context.Background()); err == nil {
			s.lastReload = time.Now()
		}
	}
	s.reloadMu.Unlock()
	s.mu.RLock()
	defer s.mu.RUnlock()
	site, ok = s.sites[id]
	return site, ok
}

func (s *Store) reloadSites(ctx context.Context) error {
	rows, err := s.DB.QueryContext(ctx, `
		SELECT s.id, s.domain, s.allowed, s.hash_mode, s.proxy_key, s.timezone,
		       coalesce(c.exclude_paths, ''), coalesce(c.honor_dnt, 0),
		       coalesce(c.record_city, 1), coalesce(c.bot_strict, 1),
		       coalesce(c.consent_free, 0), coalesce(c.exclude_ips, '')
		FROM sites s LEFT JOIN site_settings c ON c.site_id = s.id`)
	if err != nil {
		return err
	}
	defer rows.Close()
	next := map[string]ingest.Site{}
	for rows.Next() {
		var site ingest.Site
		var allowed, exclude, ips, zone string
		var hash, dnt, city, strict, free int
		if err := rows.Scan(&site.ID, &site.Domain, &allowed, &hash, &site.ProxyKey, &zone, &exclude, &dnt, &city, &strict, &free, &ips); err != nil {
			return err
		}
		if allowed != "" {
			site.Allowed = strings.Split(allowed, ",")
		}
		site.HashMode = hash == 1
		site.Location, _ = time.LoadLocation(zone) // an unknown zone leaves it nil: UTC
		site.HonorDNT = dnt == 1
		site.NoCity = city == 0
		site.BotStrict = strict == 1
		site.ConsentFree = free == 1
		if site.ConsentFree {
			// Consent-free is not a suggestion: the server stops storing the
			// city and honours DNT whatever the other switches say.
			site.NoCity, site.HonorDNT = true, true
		}
		for _, line := range strings.Split(exclude, "\n") {
			if line = strings.TrimSpace(line); line != "" {
				site.ExcludePaths = append(site.ExcludePaths, line)
			}
		}
		site.ExcludeIPs = ipfilter.Prefixes(strings.Split(ips, "\n"))
		next[site.ID] = site
	}
	if err := rows.Err(); err != nil {
		return err
	}
	if err := s.loadFormerHosts(ctx, next); err != nil {
		return err
	}
	s.mu.Lock()
	s.sites = next
	s.mu.Unlock()
	return nil
}

// SiteRow is a site as listed to admins.
type SiteRow struct {
	ID, Domain, Name, Timezone, Currency, ProxyKey string
	LastEventAt                                    int64
	CreatedAt                                      int64 // unix seconds
	WatchedSince                                   int64 // unix seconds: incidents are known from here on
}

// SeenSite records that a site just sent an event. Called at most once a
// minute per site by the ingest handler, so it costs nothing.
func (s *Store) SeenSite(ctx context.Context, site string, at int64) {
	// Best effort: the next event a minute later records it again.
	_, _ = s.DB.ExecContext(ctx, `UPDATE sites SET last_event_at = ? WHERE id = ? AND last_event_at < ?`, at, site, at)
}

var ErrExists = errors.New("site already exists")

// CreateSite adds a site to an account and returns its id (tkb_…).
func (s *Store) CreateSite(ctx context.Context, account, domain, name string) (string, error) {
	domain, err := CleanDomain(domain)
	if err != nil {
		return "", err
	}
	if name == "" {
		name = domain
	}
	id := NewSiteID()
	_, err = s.DB.ExecContext(ctx,
		`INSERT INTO sites (id, account_id, domain, name, created_at, proxy_key) VALUES (?, ?, ?, ?, ?, ?)`,
		id, account, domain, name, time.Now().Unix(), NewProxyKey())
	if err != nil {
		if strings.Contains(err.Error(), "UNIQUE") {
			return "", ErrExists
		}
		return "", err
	}
	// New sites start cookieless; the row says so, so no later default change
	// can flip a site that was created under this one.
	if err := s.SetSiteConfig(ctx, id, DefaultSiteConfig()); err != nil {
		return "", err
	}
	return id, s.reloadSites(ctx)
}

// CleanDomain is the one rule for a site's domain, for adding a site and for
// changing it: what people paste, as the bare lower-case hostname events
// arrive with, or why it cannot be one.
func CleanDomain(domain string) (string, error) {
	domain = normalizeDomain(domain)
	if domain == "" || strings.ContainsAny(domain, " /") {
		return "", errors.New("use a domain like example.com")
	}
	if strings.ContainsAny(domain, ":@?#") {
		return "", errors.New("use just the domain, like example.com: no port, login, or ? and # parts")
	}
	return domain, nil
}

// DeleteSite removes a site and everything the control plane holds about it:
// modules, payment connections and their inbox, ledger and links. The
// analytics rows live in DuckDB and are purged separately, by the writer (it
// owns the only write connection).
func (s *Store) DeleteSite(ctx context.Context, id string) (Removed, error) {
	var out Removed
	tx, err := s.DB.BeginTx(ctx, nil)
	if err != nil {
		return out, err
	}
	defer tx.Rollback()
	var n int
	if err := tx.QueryRowContext(ctx, `SELECT count(*) FROM sites WHERE id = ?`, id).Scan(&n); err != nil {
		return out, err
	}
	if n == 0 {
		return out, auth.ErrNotFound
	}
	// Counted before they go, so the dashboard can say what was removed.
	if err := tx.QueryRowContext(ctx, `SELECT count(*) FROM pay_payments WHERE site_id = ?`, id).Scan(&out.Payments); err != nil {
		return out, err
	}
	if err := tx.QueryRowContext(ctx, `SELECT count(*) FROM pay_connections WHERE site_id = ?`, id).Scan(&out.Connections); err != nil {
		return out, err
	}
	// The inbox hangs off connections, and money tables carry site_id without
	// a foreign key, so they are cleared by hand before the cascade.
	stmts := []string{
		`DELETE FROM pay_inbox WHERE connection_id IN (SELECT id FROM pay_connections WHERE site_id = ?)`,
		`DELETE FROM pay_payments WHERE site_id = ?`,
		`DELETE FROM pay_hints WHERE site_id = ?`,
		`DELETE FROM pay_erased WHERE site_id = ?`,
		`DELETE FROM pay_aliases WHERE site_id = ?`,
		`DELETE FROM pay_refunds WHERE site_id = ?`,
		`DELETE FROM pay_disputes WHERE site_id = ?`,
		`DELETE FROM pay_links WHERE site_id = ?`,
		`DELETE FROM pay_notices WHERE site_id = ?`,
		`DELETE FROM pay_connections WHERE site_id = ?`,
		`DELETE FROM site_modules WHERE site_id = ?`,
		`DELETE FROM sites WHERE id = ?`,
	}
	for _, q := range stmts {
		if _, err := tx.ExecContext(ctx, q, id); err != nil {
			return out, err
		}
	}
	if err := tx.Commit(); err != nil {
		return out, err
	}
	return out, s.reloadSites(ctx)
}

// ExistingSites reports which of ids are still sites. The writer asks before
// every batch, so events still queued for a deleted site are dropped instead
// of being written back after the purge. It reads the table, not the cache.
func (s *Store) ExistingSites(ctx context.Context, ids []string) (map[string]bool, error) {
	out := make(map[string]bool, len(ids))
	if len(ids) == 0 {
		return out, nil
	}
	args := make([]any, len(ids))
	for i, id := range ids {
		args[i] = id
	}
	rows, err := s.DB.QueryContext(ctx, `SELECT id FROM sites WHERE id IN (?`+strings.Repeat(`, ?`, len(ids)-1)+`)`, args...) //nolint:gosec // only placeholders are added; the ids are bound as parameters
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		out[id] = true
	}
	return out, rows.Err()
}

// Removed is what deleting a site took with it, for the dashboard to show.
type Removed struct {
	Events   int64 `json:"events"`
	Sessions int64 `json:"sessions"`
	Payments int64 `json:"payments"`

	Connections int64 `json:"connections"`
}

// EnsureSite returns the id of the account's site for domain, creating it if
// needed.
func (s *Store) EnsureSite(ctx context.Context, account, domain string) (id string, created bool, err error) {
	id, err = s.CreateSite(ctx, account, domain, "")
	if err == nil {
		return id, true, nil
	}
	if err != ErrExists {
		return "", false, err
	}
	norm := normalizeDomain(domain)
	err = s.DB.QueryRowContext(ctx, `SELECT id FROM sites WHERE account_id = ? AND domain = ?`, account, norm).Scan(&id)
	return id, false, err
}

// ListSites returns one account's sites. Anything a customer can reach lists
// sites through this.
func (s *Store) ListSites(ctx context.Context, account string) ([]SiteRow, error) {
	return s.listSites(ctx, `WHERE account_id = ?`, account)
}

// AllSites returns every site in the installation, for the installation's own
// tools and jobs: never for a customer's request.
func (s *Store) AllSites(ctx context.Context) ([]SiteRow, error) {
	return s.listSites(ctx, ``)
}

// SiteRowOf is one site as the background rounds see it.
func (s *Store) SiteRowOf(ctx context.Context, id string) (SiteRow, error) {
	rows, err := s.listSites(ctx, `WHERE id = ?`, id)
	if err != nil {
		return SiteRow{}, err
	}
	if len(rows) == 0 {
		return SiteRow{}, auth.ErrNotFound
	}
	return rows[0], nil
}

func (s *Store) listSites(ctx context.Context, where string, args ...any) ([]SiteRow, error) {
	rows, err := s.reader().QueryContext(ctx, `SELECT id, domain, name, timezone, currency, proxy_key, last_event_at, created_at, max(created_at, coalesce((SELECT since FROM site_watch WHERE site_id = sites.id), 0)) FROM sites `+where+` ORDER BY created_at`, args...) //nolint:gosec // where is a constant fragment from the two callers above; values are bound as parameters
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []SiteRow
	for rows.Next() {
		var r SiteRow
		if err := rows.Scan(&r.ID, &r.Domain, &r.Name, &r.Timezone, &r.Currency, &r.ProxyKey, &r.LastEventAt, &r.CreatedAt, &r.WatchedSince); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

// DailySalt implements ingest.SaltStore: the first salt stored for a day wins.
// Only today's salt is kept: the visitor hash always uses the salt of the day
// the event arrives (an old event's age moves its timestamp, never its hash),
// so nothing needs yesterday's. Older ones are deleted each time a new day's
// salt is asked for.
func (s *Store) DailySalt(day string, fresh []byte) ([]byte, error) {
	ctx := context.Background()
	if _, err := s.DB.ExecContext(ctx, `INSERT OR IGNORE INTO daily_salts (day, salt) VALUES (?, ?)`, day, fresh); err != nil {
		return nil, err
	}
	var salt []byte
	if err := s.DB.QueryRowContext(ctx, `SELECT salt FROM daily_salts WHERE day = ?`, day).Scan(&salt); err != nil {
		return nil, err
	}
	s.PruneSalts(ctx)
	return salt, nil
}

// PruneSalts deletes every salt older than today's. It runs whenever a new
// day's salt is made, and once a day besides, so an instance that gets no
// visits does not keep old salts either.
func (s *Store) PruneSalts(ctx context.Context) {
	cutoff := time.Now().UTC().Format("2006-01-02")
	_, _ = s.DB.ExecContext(ctx, `DELETE FROM daily_salts WHERE day < ?`, cutoff)
}

// Ping reports whether the database is usable.
func (s *Store) Ping(ctx context.Context) error { return s.DB.PingContext(ctx) }

// Close closes the database.
func (s *Store) Close() error {
	if s.Read != nil {
		_ = s.Read.Close()
	}
	return s.DB.Close()
}

// normalizeDomain accepts whatever people paste ("https://www.Example.com/"):
// scheme first, then "www.", then any path — events arrive as bare hostnames.
func normalizeDomain(domain string) string {
	domain = strings.ToLower(strings.TrimSpace(domain))
	domain = strings.TrimPrefix(strings.TrimPrefix(domain, "https://"), "http://")
	domain = strings.TrimPrefix(domain, "www.")
	if i := strings.IndexByte(domain, '/'); i >= 0 {
		domain = domain[:i]
	}
	return domain
}

var b32 = base32.NewEncoding("abcdefghijklmnopqrstuvwxyz234567").WithPadding(base32.NoPadding)

// NewProxyKey returns a per-site secret that same-origin proxies send in
// X-Trckable-Proxy-Key to be trusted with the visitor's IP and cookie.
func NewProxyKey() string {
	b := make([]byte, 16)
	rand.Read(b)
	return fmt.Sprintf("tkb_px_%x", b)
}

// NewSiteID returns "tkb_" + 12 lowercase base32 chars.
func NewSiteID() string {
	b := make([]byte, 8)
	rand.Read(b)
	return "tkb_" + b32.EncodeToString(b)[:12]
}

// SiteZone is a site's time zone; UTC when the site is not found.
func (s *Store) SiteZone(ctx context.Context, site string) string {
	var tz string
	if err := s.reader().QueryRowContext(ctx, `SELECT timezone FROM sites WHERE id = ?`, site).Scan(&tz); err != nil {
		return "UTC"
	}
	return tz
}

// SiteAccount is the account a site belongs to.
func (s *Store) SiteAccount(ctx context.Context, site string) (string, error) {
	var account string
	err := s.reader().QueryRowContext(ctx, `SELECT account_id FROM sites WHERE id = ?`, site).Scan(&account)
	if errors.Is(err, sql.ErrNoRows) {
		return "", auth.ErrNotFound
	}
	return account, err
}
