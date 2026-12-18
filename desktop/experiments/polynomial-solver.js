// Shared clock, only the visible study advances.
const [board, spectral] = document.querySelectorAll("canvas");
const queens = (() => {
  // Eight non-attacking queens. Reveal safe placements and their diagonals.
  const canvas = board,
    ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  const solutions = [];
  function search(rows) {
    if (rows.length === 8) {
      solutions.push(rows);
      return;
    }
    for (let y = 0; y < 8; y++) {
      if (rows.every((v, x) => v !== y && Math.abs(v - y) !== rows.length - x))
        search([...rows, y]);
    }
  }
  search([]);
  let epoch = performance.now(),
    index = 4;
  canvas.onclick = () => {
    epoch = performance.now();
    index = (index + 1) % solutions.length;
  };
  function draw(ms) {
    const t = (ms - epoch) / 1000,
      step = (t % 7) * 1.75,
      n = Math.min(8, Math.floor(step) + 1);
    const rows = solutions[(index + Math.floor(t / 7)) % solutions.length];
    ctx.clearRect(0, 0, 450, 450);
    ctx.save();
    ctx.translate(225, 225);
    ctx.rotate(-0.08);
    ctx.translate(-184, -184);
    for (let x = 0; x < 8; x++)
      for (let y = 0; y < 8; y++) {
        const dx = x - n + 1,
          dy = y - rows[n - 1];
        const hit = dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy);
        ctx.fillStyle =
          hit && n < 8 ? "#9941fc66" : (x + y) % 2 ? "#7341dc44" : "#a08aff18";
        ctx.fillRect(x * 46 + 1, y * 46 + 1, 44, 44);
        ctx.fillStyle = "#be95fd66";
        ctx.fillRect(x * 46 + 22, y * 46 + 22, 2, 2);
      }
    ctx.strokeStyle = "#b687ff88";
    ctx.strokeRect(0, 0, 368, 368);
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.translate(i * 46 + 23, rows[i] * 46 + 23);
      if (i === n - 1) {
        const z = Math.min(1, step - i);
        ctx.scale(0.6 + 0.4 * z, 0.6 + 0.4 * z);
      }
      ctx.shadowBlur = 27;
      ctx.shadowColor = "#b432ff";
      ctx.fillStyle = i === n - 1 ? "#ff8ed4" : "#e0c4ff";
      ctx.beginPath();
      ctx.moveTo(-11, 7);
      for (const [x, y] of [
        [-15, -9],
        [-6, -2],
        [0, -14],
        [6, -2],
        [15, -9],
        [11, 7],
      ])
        ctx.lineTo(x, y);
      ctx.fill();
      ctx.fillRect(-11, 10, 22, 3);
      ctx.restore();
    }
    ctx.restore();
  }
  return draw;
})();
const graph = (() => {
  const c = spectral.getContext("2d");
  c.scale(2, 2);
  c.translate(225, 225);
  const tau = 2 * Math.PI;
  const colors = ["#c49aff", "#6946ff", "#ec84ff", "#90baff"];
  const nodes = Array.from({ length: 64 }, (_, i) => {
    const a = (tau * Math.floor(i / 4)) / 16,
      b = (tau * (i % 4)) / 4 + a * 2;
    return {
      x: (135 + 54 * Math.cos(b)) * Math.cos(a),
      y: (135 + 54 * Math.cos(b)) * Math.sin(a),
      z: 54 * Math.sin(b),
      i,
    };
  });
  function render(ms) {
    const a = ms * 0.00028,
      tilt = 0.87 + 0.4 * Math.sin(a);
    c.clearRect(-225, -225, 450, 450);
    for (const p of nodes) {
      const y = p.x * Math.sin(a) + p.y * Math.cos(a);
      p.u = p.x * Math.cos(a) - p.y * Math.sin(a);
      p.v = y * Math.cos(tilt) - p.z * Math.sin(tilt);
      p.depth = (y * Math.sin(tilt) + p.z * Math.cos(tilt) + 200) / 400;
    }
    for (const p of nodes) {
      for (const step of [p.i % 4 === 3 ? -3 : 1, 4, 5]) {
        const q = nodes[(p.i + step) % 64];
        c.strokeStyle = "rgba(165,125,255," + (0.14 + p.depth * 0.58) + ")";
        c.beginPath();
        c.moveTo(p.u, p.v);
        c.lineTo(q.u, q.v);
        c.stroke();
      }
    }
    for (const p of [...nodes].sort((a, b) => a.depth - b.depth)) {
      const column = Math.floor(p.i / 4),
        phase = ms * 0.0006 - column * 0.048;
      c.fillStyle = colors[(p.i + column + Math.floor(phase) + 4) % 4];
      c.shadowBlur = phase % 1 < 0.15 ? 19 : 5;
      c.shadowColor = c.fillStyle;
      c.beginPath();
      c.arc(p.u, p.v, 2.1 + 4 * p.depth, 0, tau);
      c.fill();
      c.shadowBlur = 0;
    }
  }
  return render;
})();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let start = performance.now();
let active = 0;
function switchView() {
  active = 1 - active;
  board.setAttribute("aria-hidden", String(Boolean(active)));
  spectral.setAttribute("aria-hidden", String(!active));
  start = performance.now();
}
spectral.onclick = switchView;
function animate(now) {
  if (!reduced.matches && now - start >= 7000) switchView();
  if (active) graph(now);
  else queens(now);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
