const { solve, gait, lengths } = require("../../desktop/experiments/arachnide.js");
const assert = require("node:assert/strict");
assert.throws(() => solve([0, 0, 0], [4, 0, 0]));
for (let f = 0; f < 360; f++)
  for (let s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const { angles, points } = gait(f / 60, s, i);
      assert(angles.every(Number.isFinite));
      lengths.forEach((l, j) =>
        assert(
          Math.abs(
            Math.hypot(...points[j].map((x, k) => x - points[j + 1][k])) - l,
          ) < 1e-9,
        ),
      );
    }
console.log("2880 targets OK");
