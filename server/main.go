package main

import (
	"crypto/rand"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"github.com/dop251/goja"
	"github.com/gorilla/websocket"
	"log"
	"net/http"
	"os"
	"sync"
	"time"
)

//go:embed rules.js
var rules string

type packet struct {
	Type       string
	Token      string
	At         int64
	Seq, Round int
	Pick       *int
}
type seat struct {
	id, seq int
	conn    *websocket.Conn
	queue   chan any
}
type snapshot struct {
	View           json.RawMessage
	Picks, Ratings []int
}
type arena struct {
	sync.Mutex
	vm           *goja.Runtime
	seats        map[string]*seat
	scores       map[string]int
	count, phase int
	finished     int64
}

func (a *arena) call(name string, args ...any) goja.Value {
	f, _ := goja.AssertFunction(a.vm.Get("Rules").ToObject(a.vm).Get(name))
	values := make([]goja.Value, len(args))
	for i, v := range args {
		values[i] = a.vm.ToValue(v)
	}
	res, err := f(goja.Undefined(), values...)
	if err != nil {
		panic(err)
	}
	return res
}
func (a *arena) reset(now int64) {
	for _, s := range a.seats {
		if s.conn != nil {
			s.conn.Close()
		}
	}
	a.seats = map[string]*seat{}
	a.count = 0
	a.phase = 0
	a.finished = 0
	a.call("init", now)
}
func (a *arena) frame(now int64) snapshot {
	var snap snapshot
	if err := json.Unmarshal([]byte(a.call("snapshot", now).String()), &snap); err != nil {
		panic(err)
	}
	var meta struct{ Phase int }
	json.Unmarshal(snap.View, &meta)
	a.phase = meta.Phase
	if a.phase == 5 && a.finished == 0 {
		a.finished = now
		for t, s := range a.seats {
			if s.id >= 0 {
				a.scores[t] = snap.Ratings[s.id]
			}
		}
	}
	return snap
}
func (s *seat) send(m any) {
	select {
	case s.queue <- m:
	default:
		s.conn.Close()
	}
}
func (a *arena) loop() {
	for range time.Tick(200 * time.Millisecond) {
		a.Lock()
		if a.seats != nil && a.finished == 0 {
			snap := a.frame(time.Now().UnixMilli())
			for _, s := range a.seats {
				if s.conn != nil {
					pick := -1
					if s.id >= 0 {
						pick = snap.Picks[s.id]
					}
					s.send(map[string]any{"view": snap.View, "pick": pick})
				}
			}
		}
		a.Unlock()
	}
}
func (a *arena) play(w http.ResponseWriter, r *http.Request) {
	u := websocket.Upgrader{CheckOrigin: func(r *http.Request) bool {
		o := r.Header.Get("Origin")
		return o == "" || o == os.Getenv("CLIENT_ORIGIN") || o == "http://localhost:5173" || o == "http://127.0.0.1:5173"
	}}
	c, err := u.Upgrade(w, r, nil)
	if err != nil {
		return
	}
	defer c.Close()
	c.SetReadLimit(1024)
	c.SetReadDeadline(time.Now().Add(5 * time.Second))
	var m packet
	if c.ReadJSON(&m) != nil || m.Type != "join" {
		return
	}
	c.SetReadDeadline(time.Time{})
	a.Lock()
	now := time.Now().UnixMilli()
	if a.seats == nil || a.finished != 0 {
		a.reset(now)
	}
	if len(a.seats) >= 300 && a.seats[m.Token] == nil {
		a.Unlock()
		return
	}
	a.frame(now)
	token := m.Token
	s := a.seats[token]
	if s == nil {
		rating, ok := a.scores[token]
		if !ok {
			var b [24]byte
			rand.Read(b[:])
			token = hex.EncodeToString(b[:])
			rating = 1200
		}
		s = &seat{id: -1}
		if a.phase == 0 && a.count < 100 {
			s.id = a.count
			a.count++
			a.call("join", s.id, rating)
		}
		a.seats[token] = s
	}
	if s.conn != nil {
		s.conn.Close()
	}
	q := make(chan any, 12)
	s.conn = c
	s.queue = q
	s.send(map[string]any{"type": "hello", "token": token, "id": s.id, "now": now, "seq": s.seq})
	a.Unlock()
	defer func() {
		a.Lock()
		if s.conn == c {
			s.conn = nil
		}
		close(q)
		a.Unlock()
	}()
	go func() {
		defer c.Close()
		for v := range q {
			c.SetWriteDeadline(time.Now().Add(3 * time.Second))
			if c.WriteJSON(v) != nil {
				return
			}
		}
	}()
	window := time.Now()
	n := 0
	for {
		var p packet
		if c.ReadJSON(&p) != nil {
			return
		}
		if time.Since(window) >= time.Second {
			window = time.Now()
			n = 0
		}
		n++
		if n > 15 {
			return
		}
		a.Lock()
		if s.conn != c || a.seats[token] != s {
			a.Unlock()
			return
		}
		now = time.Now().UnixMilli()
		if p.Type == "ping" {
			s.send(map[string]any{"type": "pong", "at": p.At, "now": now})
		}
		if p.Type == "answer" && s.id >= 0 && p.Seq > s.seq && p.Pick != nil {
			s.seq = p.Seq
			ok := a.call("answer", s.id, p.Round, *p.Pick, now).ToBoolean()
			s.send(map[string]any{"type": "ack", "ok": ok, "seq": p.Seq})
		}
		a.Unlock()
	}
}
func main() {
	a := arena{vm: goja.New(), scores: map[string]int{}}
	if _, err := a.vm.RunString(rules); err != nil {
		log.Fatal(err)
	}
	go a.loop()
	http.HandleFunc("/play", a.play)
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("ok")) })
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Println("listening", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}
