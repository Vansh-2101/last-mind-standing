package main

import (
	"encoding/json"
	"github.com/dop251/goja"
	"testing"
)

func TestTimeline(t *testing.T) {
	a := arena{vm: goja.New(), scores: map[string]int{}}
	if _, err := a.vm.RunString(rules); err != nil {
		t.Fatal(err)
	}
	a.reset(0)
	a.call("join", 0, 1200)
	for _, c := range []struct {
		round, ms int
		ok        bool
	}{{1, 13001, false}, {2, 14600, false}, {1, 14601, true}, {1, 14602, false}, {1, 40000, false}} {
		if a.call("answer", 0, c.round, 0, c.ms).ToBoolean() != c.ok {
			t.Fatal(c)
		}
	}
	for _, now := range []int64{127000, 131000} {
		var v struct {
			Key string
			P   struct {
				Flash   string
				Choices []string
			}
		}
		if err := json.Unmarshal(a.frame(now).View, &v); err != nil {
			t.Fatal(err)
		}
		if v.Key != "" || (now == 127000) != (v.P.Flash != "") || (now == 127000) == (len(v.P.Choices) > 0) {
			t.Fatal(v)
		}
	}
	if len(a.frame(334000).Ratings) != 100 {
		t.Fatal("missing ratings")
	}
}
