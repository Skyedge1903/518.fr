// Illustrative complementary contracts. Never read or transmit market data.
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
ctx.scale(2, 2);
let start = performance.now();
canvas.onclick = () => (start = performance.now());
function draw(ms) {
  const t = (ms - start) / 1000;
  ctx.clearRect(0, 0, 450, 450);
  ctx.font = "13px monospace";
  ctx.fillStyle = "#c6aefb";
  ctx.fillText("POLYMARKET   /   SIMULATION", 32, 62);
  const series = [[], []];
  for (let i = 0; i <= 192; i++) {
    const a = i / 25 + t * 0.52;
    const yes =
      0.52 +
      0.105 * Math.sin(a) +
      0.045 * Math.sin(2.7 * a) +
      0.014 * Math.cos(13 * a);
    const no = 1 - yes + 0.04 * Math.cos(a * 1.7) + 0.018 * Math.sin(a * 7);
    series[0].push(yes);
    series[1].push(no);
  }
  const y = (p) => 220 - (p - 0.5) * 580;
  for (let i = 0; i <= 8; i++) {
    ctx.fillStyle = "#a982fb23";
    ctx.fillRect(32 + i * 48, 100, 1, 240);
    ctx.fillRect(32, 100 + i * 30, 384, 1);
  }
  for (let i = 0; i <= 192; i++) {
    const gap = 1 - series[0][i] - series[1][i];
    ctx.fillStyle = gap > 0 ? "#fa6ebe88" : "#985dfd66";
    ctx.fillRect(32 + i * 2, 220, 1, -gap * 650);
  }
  series.forEach((s, j) => {
    const color = j ? "#ff8fd4" : "#b296ff";
    ctx.strokeStyle = ctx.fillStyle = ctx.shadowColor = color;
    ctx.shadowBlur = 15;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    s.forEach((v, i) => ctx.lineTo(32 + 2 * i, y(v)));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(416, y(s[192]), 5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.font = "bold 17px monospace";
    ctx.fillText(
      (j ? "NON  " : "OUI  ") + (100 * s[192]).toFixed(1) + " ¢",
      32 + j * 235,
      380,
    );
  });
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
