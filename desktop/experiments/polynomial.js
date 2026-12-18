// Eight non-attacking queens. Reveal safe placements and their diagonals.
const canvas = document.querySelector("canvas"),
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
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
