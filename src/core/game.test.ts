import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "./game";
test("deadlines, lock, redaction and placement", () => {
  let g = new Game(100, 0);
  g.join(0);
  assert(!g.answer(0, 1, 1, 3100));
  assert(g.answer(0, 1, g.p.choices.indexOf(g.key), 4000));
  assert(!g.answer(0, 1, 2, 4500));
  assert.equal(g.view(5000).key, "");
  g.advance(324000);
  assert.equal(g.phase, 5);
  assert.equal(new Set(g.people.map((p) => p.place)).size, 100);
  assert(g.people.find((p) => p.place === 1)!.delta > 0);
});
