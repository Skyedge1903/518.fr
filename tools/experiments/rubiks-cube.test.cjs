const assert = require("node:assert/strict");
const { create, moves, inverse } = require("../../desktop/experiments/rubiks-cube.js");
for (const n of [2, 3, 4]) {
  const { solved, apply, solve } = create(n);
  for (const m of moves) {
    assert.equal(apply(solved, Array(4).fill(m)), solved);
    assert.equal(apply(solved, [m, ...inverse([m])]), solved);
    assert.equal(solve(apply(solved, [m])).length, 1);
  }
  for (const path of [
    ["R", "U", "F"],
    ["R", "R", "U", "D", "F", "B'"],
    ["U", "D", "U'"],
  ]) {
    const state = apply(solved, path),
      solution = solve(state);
    assert.equal(apply(state, solution), solved);
    if (solution.length) assert.equal(solve(state, solution.length - 1), null);
  }
  assert.throws(() => solve("oops"));
}
console.log("Cube permutations and shortest paths OK");
