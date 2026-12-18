const { create } = require("../../desktop/experiments/rubiks-cube.js");
const [size = "3", ...moves] = process.argv.slice(2);
const cube = create(Number(size));
const state =
  moves[0] === "--state" ? moves[1] : cube.apply(cube.solved, moves);
const solution = cube.solve(state);
console.log(
  JSON.stringify({
    state,
    solution,
    verified: solution !== null && cube.apply(state, solution) === cube.solved,
  }),
);
if (!solution) process.exitCode = 2;
