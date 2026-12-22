package api

import (
	"testing"

	"github.com/trckable/trckable/server/internal/query"
	"github.com/trckable/trckable/server/internal/store/sqlite"
)

func TestScopedLinkKeepsNoSignupsPerBucketWhenSignupGoesWithPages(t *testing.T) {
	in := &query.Result{
		Signup: &query.Signup{Goal: "/welcome", Visitors: 3},
		Series: []query.Point{{T: "a", Visitors: 5, Signups: 2}, {T: "b", Visitors: 4, Signups: 1}},
	}
	goals := []query.Group{{Name: "/welcome"}}
	out := scoped(sqlite.Share{Sections: []string{"sources"}}, in, goals)
	if out.Signup != nil {
		t.Fatal("signup shown on a link without pages")
	}
	for _, pt := range out.Series {
		if pt.Signups != 0 {
			t.Fatalf("bucket %s shows %d signups", pt.T, pt.Signups)
		}
	}
	if in.Series[0].Signups != 2 {
		t.Fatal("the cached report was edited")
	}
	if kept := scoped(sqlite.Share{Sections: []string{"sources", "pages"}}, in, goals); kept.Series[0].Signups != 2 {
		t.Fatal("a link with pages loses the signups")
	}
}
