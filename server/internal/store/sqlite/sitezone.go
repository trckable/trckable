package sqlite

import (
	"context"
	"time"
)

// zoneTTL is how long a site's time zone is reused by the live stream, which asks once per event.
const zoneTTL = time.Minute

type zoneEntry struct {
	loc *time.Location
	at  time.Time
}

// ZoneOf is a site's time zone for the live stream (who is new today), kept for a minute so a busy site costs no read per event. Nil when it cannot be read.
func (s *Store) ZoneOf(site string) *time.Location {
	if v, ok := s.zones.Load(site); ok {
		if e := v.(zoneEntry); time.Since(e.at) < zoneTTL {
			return e.loc
		}
	}
	var loc *time.Location
	if si, err := s.SiteInfo(context.Background(), site); err == nil {
		if l, err := time.LoadLocation(si.Timezone); err == nil {
			loc = l
		}
	}
	s.zones.Store(site, zoneEntry{loc: loc, at: time.Now()})
	return loc
}
