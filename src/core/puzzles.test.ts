import test from "node:test";
import assert from "node:assert/strict";
import { puzzle, solve, types } from "./puzzles";
types.forEach((name, k) =>
  test(name, () => {
    for (let d = 1; d <= 10; d++)
      for (let s = 0; s < 500; s++) {
        const p = puzzle(s * 71771, k, d);
        assert.deepEqual(p, puzzle(s * 71771, k, d));
        assert.equal(solve(p).length, 1);
        assert.equal(new Set(p.choices).size, 4);
      }
  }),
);
