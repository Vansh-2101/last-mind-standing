import { Game } from "./core/game";
let game: Game;
export function init(now: number) {
  game = new Game(Math.floor(now / 86400000), now, 10000);
}
export function join(id: number, rating: number) {
  game.join(id, rating);
}
export function answer(id: number, r: number, pick: number, now: number) {
  return game.answer(id, r, pick, now);
}
export function snapshot(now: number) {
  game.advance(now);
  return JSON.stringify({
    view: game.view(now),
    picks: game.people.map((x) => x.pick),
    ratings:
      game.phase === 5
        ? game.people.map((x) => Math.max(100, x.rating + x.delta))
        : [],
  });
}
