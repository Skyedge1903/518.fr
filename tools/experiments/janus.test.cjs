const assert = require("node:assert/strict");
const system = require("../../desktop/experiments/janus.js");
const start = system.bodies.map(({ x, y }) => [x, y]);
for (let frame = 0; frame < 60; frame++) system.tick();
assert.equal(system.bodies.length, 1024);
assert(system.bodies.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)));
assert.notDeepEqual(system.bodies.map(({ x, y }) => [x, y]), start);
system.reset();
assert.deepEqual(system.bodies.map(({ x, y }) => [x, y]), start);
