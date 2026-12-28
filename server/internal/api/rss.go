package api

import (
	"bufio"
	"io"
	"os"
	"runtime"
	"strconv"
	"strings"
)

// memoryUse is the process's resident memory — everything, the analytics
// store included, since DuckDB runs inside this process. Linux (every
// container) says it in /proc; elsewhere the Go runtime's own total is the
// best there is, and the source says which one it was.
func memoryUse() (bytes uint64, source string) {
	if kb, ok := procStatus(); ok && kb["VmRSS"] > 0 {
		return kb["VmRSS"] * 1024, "rss"
	}
	var m runtime.MemStats
	runtime.ReadMemStats(&m)
	return m.Sys, "go"
}

// ProcessMemory is the process's resident memory split in two: RssAnon, what
// it allocated, and RssFile, files mapped in. ok is false where /proc is
// missing.
func ProcessMemory() (anon, file uint64, ok bool) {
	kb, ok := procStatus()
	if !ok {
		return 0, 0, false
	}
	return kb["RssAnon"] * 1024, kb["RssFile"] * 1024, true
}

// procStatus reads /proc/self/status.
func procStatus() (kb map[string]uint64, ok bool) {
	f, err := os.Open("/proc/self/status")
	if err != nil {
		return nil, false
	}
	defer f.Close()
	return statusKB(f), true
}

// statusKB picks the memory lines of a /proc status file, in kB:
// "RssAnon:     123456 kB" is {"RssAnon": 123456}.
func statusKB(r io.Reader) map[string]uint64 {
	out := map[string]uint64{}
	sc := bufio.NewScanner(r)
	for sc.Scan() {
		name, rest, found := strings.Cut(sc.Text(), ":")
		if !found || (name != "VmRSS" && name != "RssAnon" && name != "RssFile") {
			continue
		}
		if fields := strings.Fields(rest); len(fields) > 0 {
			if kb, err := strconv.ParseUint(fields[0], 10, 64); err == nil {
				out[name] = kb
			}
		}
	}
	return out
}
