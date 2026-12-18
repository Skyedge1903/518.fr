const { gait } = require("../../desktop/experiments/arachnide.js");
console.log("t,side,leg,yaw,pitch,bend");
for (let frame = 0; frame < 120; frame++)
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const t = frame / 60;
      console.log([t, side, i, ...gait(t, side, i).angles].join(","));
    }
