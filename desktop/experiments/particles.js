const Particles = (() => {
  let bodies = [],
    elapsed = 0;
  function reset() {
    bodies = [];
    for (let sign of [-1, 1])
      for (let i = 0; i < 144; i++) {
        const a = i * 2.39996,
          r = 74 * Math.sqrt(i / 144),
          speed = 0.3 * Math.sqrt(r / 74);
        bodies.push({
          x: sign * 84 + Math.cos(a) * r,
          y: sign * 33 + Math.sin(a) * r,
          vx: -sign * Math.sin(a) * speed,
          vy: sign * Math.cos(a) * speed,
          sign,
        });
      }
    elapsed = 0;
  }
  reset();

  function tick() {
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = 0; j < i; j++) {
        const b = bodies[j],
          x = b.x - a.x,
          y = b.y - a.y,
          d2 = x * x + y * y + 81;
        const strength = (0.05 * a.sign * b.sign) / (d2 * Math.sqrt(d2));
        a.vx += x * strength;
        a.vy += y * strength;
        b.vx -= x * strength;
        b.vy -= y * strength;
      }
    }
    for (const p of bodies) {
      p.x += p.vx;
      p.y += p.vy;
    }
    if (++elapsed >= 760) reset();
  }
  return {
    tick,
    reset,
    get bodies() {
      return bodies;
    },
  };
})();
if (typeof module !== "undefined") module.exports = Particles;
