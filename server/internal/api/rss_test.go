package api

import (
	"strings"
	"testing"
)

func TestStatusKBReadsTheMemoryLines(t *testing.T) {
	const sample = "Name:\ttrckabled\nVmPeak:\t  900000 kB\nVmRSS:\t  129000 kB\nRssAnon:\t   98000 kB\nRssFile:\t   30500 kB\nRssShmem:\t       0 kB\nThreads:\t12\n"
	got := statusKB(strings.NewReader(sample))
	if got["VmRSS"] != 129000 || got["RssAnon"] != 98000 || got["RssFile"] != 30500 || len(got) != 3 {
		t.Errorf("statusKB = %v", got)
	}
}
