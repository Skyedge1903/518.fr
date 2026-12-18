// Three chromatic filaments wind around the same rising conical spiral.
orbit((ctx, camera, t) => {
  const project = camera(0.3 * t, 0.72 + 0.26 * Math.sin(0.53 * t), 172);
  const beads = [];
  for (let arm = 0; arm < 3; arm++) {
    for (let i = 0; i < 320; i++) {
      const u = (i + ((t * 22) % 1)) / 320;
      const a = u * 24 - t * 1.12 + (arm * Math.PI * 2) / 3;
      const r = 0.055 + 0.92 * u;
      const p = project([
        r * Math.cos(a),
        0.75 - 1.42 * u + 0.12 * Math.sin(a * 2 + t),
        r * Math.sin(a),
      ]);
      beads.push({ p, u, arm });
    }
  }
  beads.sort((a, b) => a.p[2] - b.p[2]);
  ctx.globalCompositeOperation = "lighter";
  for (const {
    p: [x, y, z, s],
    u,
    arm,
  } of beads) {
    const light = 0.5 + 0.36 * z;
    const radius = (0.85 + 2.55 * u) * s * s;
    const hue = 280 - 16 * arm - 39 * u;
    const alpha = Math.min(1, 0.31 + light * 0.68) * Math.min(1, (1 - u) * 16);
    ctx.fillStyle = "hsla(" + hue + ",100%,58%," + alpha * 0.09 + ")";
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle =
      "hsla(" + hue + ",100%," + (53 + light * 31) + "%," + alpha + ")";
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
});
