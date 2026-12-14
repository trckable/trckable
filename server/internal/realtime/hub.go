// Package realtime fans committed events out to live dashboard streams.
// Publishing never blocks the writer: a slow subscriber just misses events.
package realtime

import (
	"strconv"
	"sync"
	"sync/atomic"
	"time"

	"github.com/trckable/trckable/server/internal/event"
)

// Live is the slim, privacy-safe shape sent to dashboards.
type Live struct {
	Kind    string `json:"kind"` // pageview | goal | sale
	TS      int64  `json:"ts"`
	Path    string `json:"path,omitempty"`
	Goal    string `json:"goal,omitempty"`
	Label   string `json:"label,omitempty"` // the goal's name as written, when it differs from the key
	Channel string `json:"channel,omitempty"`
	Ref     string `json:"referrer,omitempty"`
	Country string `json:"country,omitempty"`
	City    string `json:"city,omitempty"`
	Device  string `json:"device,omitempty"`
	Browser string `json:"browser,omitempty"`
	OS      string `json:"os,omitempty"`
	App     string `json:"app,omitempty"` // how a phone or tablet visit reached the page when not by the browser: "app" or a social app's key
	// Visitor is the pseudonymous id, so the dashboard can open this person's
	// journey. It is derived from a daily-rotating salted hash and never
	// contains an IP, an email or anything a visitor typed.
	Visitor string `json:"visitor,omitempty"`
	// New: the visitor's first visit is known and is today in the site's time zone. Never guessed: false when unknown.
	New bool `json:"new,omitempty"`
	// A sale carries what arrived and nothing about who paid: no email, no
	// customer, not even which visit earned it — that is worked out later.
	Amount   int64  `json:"amount,omitempty"`
	Currency string `json:"currency,omitempty"`
	Exponent int    `json:"exponent,omitempty"`
	// What the money was, in words (see revenue.Notice): new | upgrade |
	// renewal | sale | refund, the line to show, and whether it was found late
	// (shown with its own time, not as arriving).
	Change string `json:"change,omitempty"`
	Text   string `json:"text,omitempty"`
	Late   bool   `json:"late,omitempty"`
}

// Hub routes events to per-site subscribers.
type Hub struct {
	// Label names a goal as it was written; nil shows the key.
	Label func(site, goal string) string
	// Zone is a site's time zone, for telling who is new today; nil (or a nil answer) marks nobody new.
	Zone func(site string) *time.Location

	mu   sync.RWMutex
	subs map[string]map[chan Live]struct{}
	// ver counts each site's commits, so a cached report for a range that
	// includes today knows it has been overtaken by a new visit or sale.
	ver sync.Map // site -> *atomic.Uint64
}

// Version is the site's commit count: it moves whenever an event or a sale
// for the site is committed. Zero until the first one.
func (h *Hub) Version(site string) uint64 {
	if c, ok := h.ver.Load(site); ok {
		return c.(*atomic.Uint64).Load()
	}
	return 0
}

// Bump moves the site's version without an event: something a report can see
// changed in the store (a visit was written out).
func (h *Hub) Bump(site string) { h.bump(site) }

func (h *Hub) bump(site string) {
	c, _ := h.ver.LoadOrStore(site, new(atomic.Uint64))
	c.(*atomic.Uint64).Add(1)
}

func New() *Hub { return &Hub{subs: map[string]map[chan Live]struct{}{}} }

// Subscribe returns a channel of the site's live events and a cancel func.
func (h *Hub) Subscribe(site string) (<-chan Live, func()) {
	ch := make(chan Live, 64)
	h.mu.Lock()
	if h.subs[site] == nil {
		h.subs[site] = map[chan Live]struct{}{}
	}
	h.subs[site][ch] = struct{}{}
	h.mu.Unlock()
	return ch, func() {
		h.mu.Lock()
		delete(h.subs[site], ch)
		h.mu.Unlock()
	}
}

// Publish sends committed events to subscribers (called by the writer).
func (h *Hub) Publish(evs []event.Event) {
	last := ""
	for i := range evs {
		if evs[i].Site != last {
			last = evs[i].Site
			h.bump(last)
		}
	}
	h.mu.RLock()
	defer h.mu.RUnlock()
	if len(h.subs) == 0 {
		return
	}
	for i := range evs {
		e := &evs[i]
		subs := h.subs[e.Site]
		if len(subs) == 0 || e.Kind == event.KindEngagement {
			continue
		}
		l := Live{TS: e.TS, Visitor: strconv.FormatUint(e.Visitor, 36), Path: e.Path, Channel: e.Channel, Ref: e.RefHost, Country: e.Country, City: e.City, Device: e.Device, Browser: e.Browser, OS: e.OS, App: e.App}
		if h.Zone != nil {
			l.New = event.FirstToday(e.FirstSeen, time.UnixMilli(e.TS), h.Zone(e.Site))
		}
		if e.Kind == event.KindGoal {
			l.Kind, l.Goal = "goal", e.Goal
			if h.Label != nil {
				if n := h.Label(e.Site, e.Goal); n != e.Goal {
					l.Label = n
				}
			}
		} else {
			l.Kind = "pageview"
		}
		for ch := range subs {
			select {
			case ch <- l:
			default: // subscriber too slow: drop rather than block ingest
			}
		}
	}
}

// Sale is money that reached the ledger, as the live stream tells it.
type Sale struct {
	TS       int64
	Amount   int64
	Currency string
	Exponent int
	Change   string
	Text     string
	Late     bool
}

// PublishSale announces money the ledger has just recorded.
func (h *Hub) PublishSale(site string, s Sale) {
	h.bump(site)
	h.mu.RLock()
	defer h.mu.RUnlock()
	l := Live{Kind: "sale", TS: s.TS, Amount: s.Amount, Currency: s.Currency, Exponent: s.Exponent, Change: s.Change, Text: s.Text, Late: s.Late}
	for ch := range h.subs[site] {
		select {
		case ch <- l:
		default: // a slow dashboard misses a coin; the ledger does not
		}
	}
}
