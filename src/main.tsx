import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Volume2,
  VolumeX,
  HelpCircle,
  Flame,
  ArrowRight,
  Trophy,
  Users,
  Clock,
  Wifi,
  Monitor,
  Share2,
  ChevronLeft,
  Zap,
  Radio,
} from "lucide-react";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "./style.css";
import { Game, View, day, cuts } from "./core/game";
import { types } from "./core/puzzles";
let audio: AudioContext | undefined;
function cue(freq = 600) {
  if (localStorage.muted === "1") return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    const o = audio.createOscillator(),
      g = audio.createGain();
    o.frequency.value = freq;
    o.connect(g);
    g.connect(audio.destination);
    g.gain.setValueAtTime(0.08, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.14);
    o.start();
    o.stop(audio.currentTime + 0.15);
  } catch {}
}
function Art() {
  return (
    <svg
      className="art"
      viewBox="0 0 420 330"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinejoin="round"
    >
      <ellipse
        cx="210"
        cy="276"
        rx="188"
        ry="35"
        fill="#d6d5c9"
        stroke="none"
      />
      {[0, 1, 2, 3].map((i) => (
        <g
          key={i}
          transform={`translate(210 ${237 - i * 46}) scale(${1 - i * 0.226} ${1 - i * 0.12})`}
        >
          <path d="M-183 0 0 -64 183 0 183 29 0 93 -183 29Z" fill="#9792fc" />
          <path d="M0 64 183 0V29L0 93Z" fill="#635cd4" />
          <path d="M-183 0 0 -64 183 0 0 64Z" fill="#c4c0ff" />
        </g>
      ))}
      <path
        d="M201 97V14M202 15Q222 26 256 14L250 33 258 45Q222 56 202 45Z"
        fill="#bcfa65"
      />
      {[
        [66, 232],
        [131, 254],
        [219, 278],
        [294, 252],
        [352, 236],
        [122, 189],
        [203, 218],
        [285, 192],
        [172, 144],
        [250, 146],
        [218, 100],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <ellipse rx="20" ry="6" fill="#635cd4" stroke="none" />
          <path
            d="M-15 -6V-19a15 15 0 0 1 30 0V-6Q15 2 0 2T-15 -6"
            fill={i === 10 ? "#bcfa65" : "currentColor"}
          />
          {[-5, 5].map((x) => (
            <ellipse
              key={x}
              cx={x}
              cy="-18"
              rx="2.6"
              ry="5"
              stroke="none"
              fill={i === 10 ? "currentColor" : "white"}
            />
          ))}
        </g>
      ))}
      {[
        [68, 92],
        [331, 116],
        [126, 37],
        [368, 174],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={`translate(${x} ${y})`}
          d="M0 -15Q1 0 12 0Q1 0 0 15Q-1 0 -12 0Q-1 0 0 -15Z"
          fill="currentColor"
        />
      ))}
    </svg>
  );
}
const profile = JSON.parse(
  localStorage.profile || '{"rating":1200,"streak":0,"last":0}',
);
const tier = (n: number) =>
  n >= 1500
    ? "♛ Master"
    : n >= 1300
      ? "♜ Strategist"
      : n >= 1100
        ? "♞ Solver"
        : "♟ Rookie";
let game: Game | undefined,
  socket: WebSocket | undefined,
  id = 0,
  offset = 0,
  seq = 0,
  token = localStorage.arenaSeat || "";
function App() {
  const [v, set] = useState<View>(),
    [online, mode] = useState(false),
    [help, tutorial] = useState(false),
    [muted, mute] = useState(localStorage.muted === "1"),
    [picked, pick] = useState(-1),
    [status, msg] = useState(""),
    [now, tick] = useState(Date.now()),
    [shared, share] = useState("");
  function start() {
    localStorage.seen = "1";
    tutorial(false);
    cue();
    msg("");
    share("");
    pick(-1);
    id = 0;
    offset = 0;
    if (!online) {
      game = new Game(day(), Date.now());
      game.join(0, profile.rating);
      game.advance(Date.now());
      set(game.view(Date.now()));
      return;
    }
    let best = Infinity;
    function connect() {
      msg("Connecting…");
      const ws = (socket = new WebSocket(
        import.meta.env.VITE_WS_URL || "ws://localhost:8080/play",
      ));
      ws.onopen = () => {
        ws.send(JSON.stringify({ type: "join", token }));
        for (let i = 0; i < 5; i++)
          setTimeout(() => {
            if (ws.readyState === 1)
              ws.send(JSON.stringify({ type: "ping", at: Date.now() }));
          }, i * 200);
      };
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (socket !== ws) return;
        if (m.type === "pong") {
          let r = Date.now() - m.at;
          if (r < best) {
            offset = m.now + r / 2 - Date.now();
            best = r;
          }
          return;
        }
        if (m.type === "ack" && m.ok) {
          cue(850);
          return;
        }
        if (m.type === "hello") {
          id = m.id;
          localStorage.arenaSeat = token = m.token;
          seq = m.seq;
          offset = m.now - Date.now();
          best = Infinity;
          return;
        }
        if (m.view) {
          msg("");
          set(m.view);
          pick(m.pick);
        }
      };
      ws.onclose = () => {
        if (socket === ws) {
          msg("Reconnecting…");
          setTimeout(() => socket === ws && connect(), 1400);
        }
      };
    }
    connect();
  }
  useEffect(() => {
    let t = setInterval(() => {
      let n = Date.now() + offset;
      tick(n);
      if (game) {
        game.advance(n);
        pick(game.people[0].pick);
        set(game.view(n));
      }
    }, 100);
    return () => clearInterval(t);
  }, []);
  function home() {
    game = undefined;
    const s = socket;
    socket = undefined;
    s?.close();
    set(undefined);
    msg("");
    offset = 0;
  }
  const me = id < 0 ? undefined : v?.people[id],
    phase = v?.phase,
    r = v?.round || 0,
    p = v?.p;
  useEffect(() => {
    if (phase === undefined) return;
    cue(phase === 4 && me?.out ? 180 : 420 + phase * 120);
    if (phase === 1) pick(-1);
    if (phase === 5 && !me) {
      socket?.close();
      socket = undefined;
    }
    if (phase === 5 && me) {
      const today = day();
      if (profile.last !== today)
        profile.streak = profile.last === today - 1 ? profile.streak + 1 : 1;
      profile.last = today;
      profile.rating = Math.max(100, me.rating + me.delta);
      localStorage.profile = JSON.stringify(profile);
      socket?.close();
      socket = undefined;
      game = undefined;
    }
  }, [phase]);
  function answer(i: number) {
    if (!v || picked >= 0 || me?.out || !me) return;
    if (game) {
      if (!game.answer(id, r, i, Date.now())) return;
      pick(i);
    } else if (socket?.readyState === 1)
      socket.send(
        JSON.stringify({ type: "answer", round: r, pick: i, seq: ++seq }),
      );
    navigator.vibrate?.(25);
    cue(800);
  }
  const alive = v?.people.filter((x) => !x.out) || [],
    left = v ? Math.max(0, Math.ceil((v.end - now) / 1000)) : 0;
  const board = v?.people.slice().sort((a, b) => a.place - b.place);
  const result =
    "Last Mind Standing · Round " +
    me?.history.length +
    "/8 · Top " +
    me?.place +
    "% · " +
    location.origin;
  return (
    <main>
      <header>
        <b>
          <span className="logo">
            <Zap size={21} fill="currentColor" />
          </span>{" "}
          Mind Arena
        </b>
        <div>
          <button
            aria-label="Sound"
            onClick={() => {
              localStorage.muted = muted ? "0" : "1";
              mute(!muted);
              cue();
            }}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
          <button aria-label="How to play" onClick={() => tutorial(true)}>
            <HelpCircle />
          </button>
        </div>
      </header>
      {!v ? (
        <>
          <section className="hero">
            <Art />
            <article>
              <small>
                <i /> DAILY BATTLE ·{" "}
                {new Date().toISOString().slice(5, 10).replace("-", " / ")}
              </small>
              <h1>
                LAST MIND
                <br />
                <em>STANDING</em>
              </h1>
              <p className="facts">
                <Users />
                100 players <Clock />5 min <Trophy />1 winner
              </p>
              <div className="switch">
                {["Offline bots", "Online"].map((s, i) => (
                  <button
                    key={s}
                    className={+online === i ? "on" : ""}
                    disabled={!!status}
                    onClick={() => mode(!!i)}
                  >
                    {i ? <Wifi /> : <Monitor />}
                    {s}
                  </button>
                ))}
              </div>
              <button
                className="cta"
                onClick={() =>
                  status ? home() : localStorage.seen ? start() : tutorial(true)
                }
              >
                {status ? "Cancel · " + status : "Enter arena"} <ArrowRight />
              </button>
            </article>
          </section>
          <footer>
            <b>
              {tier(profile.rating)} · {profile.rating}
            </b>
            <b>
              <Flame size={18} />
              {profile.last >= day() - 1 ? profile.streak : 0} day streak
            </b>
          </footer>
        </>
      ) : id < 0 ? (
        <section className="match">
          <small>LIVE SPECTATOR</small>
          <h2>{phase === 5 ? "Finished" : "Round " + r}</h2>
          <p>
            {alive.length} left · {alive.filter((x) => x.locked).length} locked
            · {left}s
          </p>
          <h3>{p?.title}</h3>
          <p style={{ whiteSpace: "pre-line" }}>
            {p?.flash || p?.prompt || v.key}
          </p>
          <p>{v.key}</p>
          <button onClick={home}>Leave arena</button>
          <aside>
            {board?.map((x) => (
              <div key={x.name}>
                {x.name}
                <strong>
                  {x.place ? "#" + x.place : x.locked ? "Locked" : "Playing"}
                </strong>
              </div>
            ))}
          </aside>
        </section>
      ) : (
        me && (
          <section className="match">
            {phase === 5 ? (
              <>
                <small>FINAL STANDINGS</small>
                <h2>#{me.place} of 100</h2>
                <b>
                  {tier(Math.max(100, me.rating + me.delta))} ·{" "}
                  {Math.max(100, me.rating + me.delta)} (
                  {me.delta >= 0 ? "+" : ""}
                  {me.delta})
                </b>
                <p>
                  {types.map((t, i) => {
                    let a = me.history.filter((_, j) => j % 4 === i);
                    return (
                      <span className="stat" key={t}>
                        {t}{" "}
                        {a.length
                          ? a.filter(Boolean).length + "/" + a.length
                          : "—"}
                      </span>
                    );
                  })}
                </p>
                <button
                  className="cta"
                  onClick={async () => {
                    try {
                      if (navigator.share)
                        await navigator.share({ text: result });
                      else {
                        await navigator.clipboard.writeText(result);
                        share("Copied!");
                      }
                    } catch {
                      share(result);
                    }
                  }}
                >
                  <Share2 />
                  {shared || "Share result"}
                </button>
                <button onClick={home}>
                  <ChevronLeft />
                  Back to arena
                </button>
                <h3>Match leaderboard</h3>
                <aside>
                  {board?.map((x) => (
                    <div key={x.name} className={x === me ? "you" : ""}>
                      #{x.place}　{x === me ? "You" : x.name}{" "}
                      <strong>
                        {x.rating}　{x.delta > 0 ? "+" : ""}
                        {x.delta}
                      </strong>
                    </div>
                  ))}
                </aside>
              </>
            ) : (
              <>
                <b>
                  {status ||
                    (!phase
                      ? "Finding players"
                      : me.out
                        ? "Spectating · #" + me.place
                        : "Round " + r + " / 8")}{" "}
                  <strong>{left}s</strong>
                </b>
                <progress
                  max={v.end - v.start || 1}
                  value={Math.max(0, v.end - now)}
                />
                <div className="panel" key={v.start}>
                  <small>
                    {!phase
                      ? "ONLINE LOBBY"
                      : types[(r - 1) % 4] + " · " + cuts[r - 1] + " advance"}
                  </small>
                  {!p ? (
                    <>
                      <h2>
                        {phase
                          ? "Ready in " + left
                          : v.people.filter((x) => x.human).length + " joined"}
                      </h2>
                      {!phase && "Bots fill open seats at the start."}
                    </>
                  ) : phase === 4 ? (
                    <h2>
                      {me.out === r
                        ? "Eliminated"
                        : me.out
                          ? "Watching"
                          : "Through!"}
                      <br />
                      {alive.length} remain
                    </h2>
                  ) : (
                    <>
                      <h3>{p.flash ? "Memorize this string" : p.title}</h3>
                      <div className={"prompt kind" + p.kind}>
                        {p.flash || p.prompt}
                      </div>
                      <div className={"answers kind" + p.kind}>
                        {p.choices.map((c, i) => (
                          <button
                            disabled={!!me.out || picked >= 0 || phase !== 2}
                            className={
                              v.key === c
                                ? "correct"
                                : picked === i
                                  ? "chosen"
                                  : ""
                            }
                            key={i}
                            onClick={() => answer(i)}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                      <p>
                        {phase === 3
                          ? (me.history.length === r
                              ? me.history[r - 1]
                                ? "Correct! "
                                : "Missed. "
                              : "") + p.explain
                          : picked >= 0
                            ? "Answer locked"
                            : me.out
                              ? "Watching live"
                              : ""}
                      </p>
                    </>
                  )}
                </div>
                <b>
                  <Radio size={18} /> {alive.length} left ·{" "}
                  {alive.filter((x) => x.locked).length} locked{" "}
                  <strong>Top {me.place || alive.length}%</strong>
                </b>
                <div className="dots">
                  {v.people.map((x, i) => (
                    <i
                      title={x.name}
                      key={i}
                      className={x.out ? "out" : x.locked ? "done" : ""}
                    />
                  ))}
                </div>
                <aside className="feed">
                  {v.people
                    .filter((x) => x.out)
                    .sort((a, b) => a.place - b.place)
                    .map((x) => (
                      <div key={x.name}>
                        {x === me ? "You" : x.name} eliminated · R{x.out}
                        <strong>#{x.place}</strong>
                      </div>
                    ))}
                </aside>
                {status && <button onClick={home}>Exit</button>}
              </>
            )}
          </section>
        )
      )}
      {help && (
        <div className="overlay" onClick={() => tutorial(false)}>
          <article onClick={(e) => e.stopPropagation()}>
            <small>HOW TO PLAY</small>
            <h2>Beat the cut.</h2>
            <p>
              Eight rounds of math, patterns, logic and memory. Watch closely
              for a three-second flash.
            </p>
            <p>
              Tap once to lock. Correct answers lead, then speed breaks ties.
              Even a miss can advance. The cut gets tougher each round.
            </p>
            <p>Out? Watch to the end for your rating.</p>
            <button
              className="cta"
              onClick={() => (v || status ? tutorial(false) : start())}
            >
              {v || status ? "Got it" : "Start battle"} <ArrowRight />
            </button>
          </article>
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
