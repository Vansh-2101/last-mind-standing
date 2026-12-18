import { random, puzzle, solve } from "./puzzles";
export const cuts = [80, 64, 51, 40, 25, 12, 5, 1];
export const phases = [
  "WAITING",
  "COUNTDOWN",
  "ROUND_ACTIVE",
  "ROUND_RESULTS",
  "ELIMINATION",
  "FINISHED",
];
export const day = () => Math.floor(Date.now() / 86400000);
export const flashMs = 3000;
function bot(seed: number, rating: number, d: number, k: number) {
  const r = random(seed),
    z = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
  const edge = (rating - 1200) / 350;
  return {
    time: Math.round(
      (k === 3 ? flashMs : 0) +
        Math.max(
          650,
          (3500 + d * 1550 + k * 550) * Math.exp(0.42 * z - 0.21 * edge),
        ),
    ),
    right: r() < 0.25 + 0.73 / (1 + Math.exp(0.64 * (d - 6) - edge)),
  };
}
function player(i: number) {
  const r = random((i + 1) * 987659);
  return {
    name:
      [
        "Nova",
        "Iris",
        "Kai",
        "Pico",
        "Luna",
        "Niko",
        "Ash",
        "Remy",
        "Zara",
        "Jin",
        "Adi",
      ][i % 11] +
      (10 + Math.floor(i / 11)),
    rating: Math.round(800 + 800 * r()),
    out: 0,
    place: 0,
    pick: -1,
    time: 0,
    human: false,
    history: [] as boolean[],
    delta: 0,
  };
}
export type Player = ReturnType<typeof player>;
export class Game {
  people = Array.from({ length: 100 }, (_, i) => player(i));
  round = 0;
  phase = 0;
  start = 0;
  end = 0;
  key = "";
  order: number[] = [];
  p = puzzle(1, 0, 1);
  plans: ReturnType<typeof bot>[] = [];
  constructor(
    public seed: number,
    now: number,
    wait = 0,
  ) {
    this.start = now;
    this.end = now + wait;
  }
  join(i: number, rating = 1200) {
    if (!this.phase)
      Object.assign(this.people[i], {
        human: true,
        name: "Mind " + (i + 1),
        rating,
      });
  }
  advance(now: number) {
    while (this.phase < 5 && now >= this.end) {
      this.start = this.end;
      if (this.phase === 4) this.phase = this.round === 8 ? 5 : 1;
      else this.phase++;
      if (this.phase === 1) {
        let k = this.round % 4,
          d = [1, 2, 3, 4, 6, 7, 9, 10][this.round++];
        let seed = this.seed * 123457 + this.round * 59999;
        this.p = puzzle(seed, k, d);
        this.key = solve(this.p)[0];
        this.plans = this.people.map((p, i) =>
          bot(seed + i * 12371, p.rating, d, k),
        );
        this.people.forEach((p) => {
          p.pick = -1;
          p.time = 0;
        });
      }
      if (this.phase === 3) this.rank();
      if (this.phase === 4)
        this.order.forEach((id, i) => {
          if (i >= cuts[this.round - 1])
            Object.assign(this.people[id], { out: this.round, place: i + 1 });
        });
      if (this.phase === 5) {
        this.people[this.order[0]].place = 1;
        rate(this.people);
        break;
      }
      this.end += [0, 3000, 26000 + this.round * 1000, 4000, 3000][this.phase];
    }
    if (this.phase === 2) this.moveBots(now - this.start);
  }
  moveBots(elapsed: number) {
    this.people.forEach((p, i) => {
      let b = this.plans[i];
      if (p.human || p.out || p.pick >= 0 || b.time > elapsed) return;
      p.time = b.time;
      p.pick =
        (this.p.choices.indexOf(this.key) + (b.right ? 0 : 1 + (i % 3))) % 4;
    });
  }
  answer(id: number, round: number, pick: number, now: number) {
    this.advance(now);
    const p = this.people[id],
      time = now - this.start;
    if (
      this.phase !== 2 ||
      this.round !== round ||
      !p?.human ||
      p.out ||
      p.pick >= 0 ||
      time < 350 + (this.p.kind === 3 ? flashMs : 0) ||
      !Number.isInteger(pick) ||
      pick < 0 ||
      pick > 3
    )
      return false;
    p.pick = pick;
    p.time = time;
    return true;
  }
  rank() {
    this.moveBots(26000 + this.round * 1000 - 1);
    const score = (p: Player) =>
      (p.history[this.round - 1] ? 0 : 50000) + (p.time || 40000);
    this.order = [];
    this.people.forEach((p, i) => {
      if (!p.out) {
        p.history.push(this.p.choices[p.pick] === this.key);
        this.order.push(i);
      }
    });
    const r = random(this.seed + this.round),
      ties = this.people.map(() => r());
    this.order.sort(
      (a, b) =>
        score(this.people[a]) - score(this.people[b]) || ties[a] - ties[b],
    );
  }
  view(now: number) {
    const reveal = this.phase >= 3,
      active = this.phase === 2,
      flash = active && this.p.kind === 3 && now - this.start < flashMs;
    return {
      round: this.round,
      phase: this.phase,
      start: this.start,
      end: this.end,
      seed: this.seed,
      key: reveal ? this.key : "",
      p:
        active || reveal
          ? {
              ...this.p,
              flash: flash ? this.p.flash : "",
              choices: flash ? [] : this.p.choices,
              explain: reveal ? this.p.explain : "",
            }
          : null,
      people: this.people.map(({ pick, time, ...p }) => ({
        ...p,
        locked: pick >= 0,
      })),
    };
  }
}
export type View = ReturnType<Game["view"]>;
// Gradient of log P(full ordering), with a running sum of reciprocal risk sets.
function rate(players: Player[]) {
  const order = [...players].sort((a, b) => a.place - b.place);
  const weights = order.map((p) => Math.exp((p.rating - 1200) / 400));
  let sum = weights.reduce((a, b) => a + b),
    inv = 0;
  order.forEach((p, i) => {
    inv += 1 / sum;
    p.delta = Math.round(32 * (1 - weights[i] * inv));
    sum -= weights[i];
  });
}
