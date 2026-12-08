package sqlite

import (
	"context"
	"database/sql"
	"errors"
)

const (
	bellKeep   = 300 // how many read marks one person keeps; the bell lists a week
	bellPerPut = 100 // how many ids one request may carry
	bellIDMax  = 120
)

// ErrBellRead: notice ids that are not a short list of short strings.
var ErrBellRead = errors.New("that is not a list of notices")

// BellRead returns the ids of the notices a person has read, newest first.
func (s *Store) BellRead(ctx context.Context, user string) ([]string, error) {
	rows, err := s.DB.QueryContext(ctx, `SELECT notice_id FROM bell_read WHERE user_id = ? ORDER BY at DESC, notice_id LIMIT ?`, user, bellKeep)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []string{}
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		out = append(out, id)
	}
	return out, rows.Err()
}

// BellReadUpto is the time (unix seconds) up to which a person has read the whole bell of one team: every notice of it at or
// before that time is read. 0 when they never marked all there.
func (s *Store) BellReadUpto(ctx context.Context, user, account string) (int64, error) {
	var upto int64
	err := s.DB.QueryRowContext(ctx, `SELECT upto FROM bell_read_upto WHERE user_id = ? AND account_id = ?`, user, account).Scan(&upto)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, nil
	}
	return upto, err
}

func checkBellIDs(ids []string) error {
	for _, id := range ids {
		if id == "" || len(id) > bellIDMax {
			return ErrBellRead
		}
	}
	return nil
}

// MarkBellRead adds notices to a person's read list (ones already there keep
// their time) and drops the oldest beyond what the bell can show.
func (s *Store) MarkBellRead(ctx context.Context, user string, ids []string, now int64) error {
	if len(ids) > bellPerPut {
		return ErrBellRead
	}
	return s.markBellRead(ctx, user, "", ids, 0, now)
}

// MarkBellReadAll marks the whole bell of a team read up to `upto` (it never goes back; other teams' bells are not touched), and keeps `ids` besides: the rows whose own
// time has not settled yet (a day's row, the hour still going), which the time alone would not read; no more than the list keeps.
func (s *Store) MarkBellReadAll(ctx context.Context, user, account string, ids []string, upto, now int64) error {
	return s.markBellRead(ctx, user, account, ids[:min(len(ids), bellKeep)], upto, now)
}

func (s *Store) markBellRead(ctx context.Context, user, account string, ids []string, upto, now int64) error {
	if err := checkBellIDs(ids); err != nil {
		return err
	}
	tx, err := s.DB.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if upto > 0 {
		if _, err := tx.ExecContext(ctx, `INSERT INTO bell_read_upto (user_id, account_id, upto) VALUES (?, ?, ?)
			ON CONFLICT(user_id, account_id) DO UPDATE SET upto = MAX(upto, excluded.upto)`, user, account, upto); err != nil {
			return err
		}
	}
	for _, id := range ids {
		if _, err := tx.ExecContext(ctx, `INSERT OR IGNORE INTO bell_read (user_id, notice_id, at) VALUES (?, ?, ?)`, user, id, now); err != nil {
			return err
		}
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM bell_read WHERE user_id = ? AND notice_id NOT IN
		(SELECT notice_id FROM bell_read WHERE user_id = ? ORDER BY at DESC, notice_id LIMIT ?)`, user, user, bellKeep); err != nil {
		return err
	}
	return tx.Commit()
}
