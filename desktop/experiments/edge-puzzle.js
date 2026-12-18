const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
ctx.scale(2, 2);
const image = new Image();
image.onerror = () => {
  image.onerror = null;
  image.src = "/images/edge-puzzle.png?v=788a5a64e868";
  image.onload = () => ctx.drawImage(image, 0, 0, 800, 450);
};
const atlas = document.createElement("canvas");
atlas.width = atlas.height = 768;
const brush = atlas.getContext("2d");
const clamp = (t) => Math.max(0, Math.min(t, 1));
const ease = (t) => 1 - (1 - clamp(t)) ** 3;
let start = 0;
// Preserve the 48px source grid and remap its values only once.
image.onload = () => {
  brush.drawImage(image, 0, 0);
  let pixels;
  try {
    pixels = brush.getImageData(0, 0, 768, 768);
  } catch {
    // Privacy protections may block readback. The original atlas still draws.
    requestAnimationFrame(render);
    return;
  }
  const
    p = pixels.data;
  for (let i = 0; i < p.length; i += 4) {
    const l = (p[i] * 0.32 + p[i + 1] * 0.53 + p[i + 2] * 0.15) / 255;
    p[i] = 12 + 156 * l * l;
    p[i + 1] = 6 + 123 * l * l;
    p[i + 2] = 29 + 219 * l;
  }
  brush.putImageData(pixels, 0, 0);
  requestAnimationFrame(render);
};
image.src = "/images/edge-puzzle.jpg?v=991bead42ae7";
const pieces = Array.from({ length: 256 }, (_, i) => {
  const col = i % 16,
    row = i >> 4,
    x = (col - 7.5) * 24,
    y = (row - 7.5) * 24;
  const a = i * 2.39996;
  return {
    col,
    row,
    x,
    y,
    side: x > 0 ? 1 : -1,
    a,
    rank: Math.hypot(x, y) + 20 * Math.sin(a),
  };
}).sort((a, b) => a.rank - b.rank);
function render(now) {
  if (!start) start = now;
  const time = ((now - start) * 0.001) % 12;
  ctx.clearRect(0, 0, 800, 450);
  ctx.save();
  ctx.translate(400, 225);
  ctx.strokeStyle = "#ac8cff28";
  ctx.lineWidth = 0.8;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(-192, 24 * i);
    ctx.lineTo(192, 24 * i);
    ctx.moveTo(24 * i, -192);
    ctx.lineTo(24 * i, 192);
    ctx.stroke();
  }
  let count = 0;
  pieces.forEach(({ col, row, x, y, a, side }, i) => {
    const f = clamp((time + 0.85 - i * 0.026) / 1.32);
    const pull = 1 - ease(f) + ease((time - 9.6 - (255 - i) * 0.004) / 1.35);
    const theta = a + time * 0.39;
    const dx = (292 + Math.cos(theta) * 65) * side;
    const dy = Math.sin(theta) * 172;
    const size = 23.8 - 9 * pull;
    ctx.save();
    ctx.translate(
      x + (dx - x) * pull,
      y + (dy - y) * pull + Math.sin(pull * Math.PI) * Math.cos(a) * 24,
    );
    ctx.rotate(pull * (a % 6.28));
    ctx.globalAlpha = 1 - 0.63 * pull;
    ctx.drawImage(
      atlas,
      col * 48,
      row * 48,
      48,
      48,
      -size / 2,
      -size / 2,
      size,
      size,
    );
    if (pull < 0.001) count++;
    if (f > 0.53 && f < 1 && time < 9) {
      ctx.strokeStyle = "rgba(215,195,255," + Math.sin((f - 0.53) * 6.67) + ")";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-size / 2, -size / 2, size, size);
    }
    ctx.restore();
  });
  ctx.fillStyle = "#beacff";
  ctx.font = "12px monospace";
  ctx.fillText("EDGE / 16²", -385, -205);
  ctx.fillText(String(count).padStart(3, "0") + " / 256", 300, 210);
  ctx.restore();
  requestAnimationFrame(render);
}
canvas.onclick = () => {
  start = 0;
};
canvas.onkeydown = (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    start = 0;
  }
};
