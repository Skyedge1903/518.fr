// Continuous cellular automaton. A padded torus keeps the inner kernel branch-free.
const n = 88,
  r = 13,
  stride = n + 2 * r;
const grid = new Float32Array(stride * stride),
  next = new Float32Array(n * n);
const kernel = [];
for (let y = -r; y <= r; y++)
  for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y) / r;
    if (d > 0 && d < 1) kernel.push([y * stride + x, (4 * d * (1 - d)) ** 4]);
  }
const weight = kernel.reduce((sum, k) => sum + k[1], 0);
const weights = Float32Array.from(kernel, (k) => k[1] / weight);
const offsets = Int32Array.from(kernel, (k) => k[0]);
const growth = Float32Array.from(
  { length: 2049 },
  (_, i) =>
    0.1 * (2 * Math.max(0, 1 - ((i / 2048 - 0.15) / 0.045) ** 2) ** 4 - 1),
);
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d");
const buffer = document.createElement("canvas");
buffer.width = buffer.height = n;
const b = buffer.getContext("2d"),
  pixels = b.createImageData(n, n);
// Orbium unicaudatus O2u, Bert Chan's Lenia catalogue (R=13, T=10).
const orbium =
  "7.MD6.qL$6.pKqEqFURpApBRAqQ$5.VqTrSsBrOpXpWpTpWpUpCrQ$4.CQrQsTsWsApITNPpGqGvL$3.IpIpWrOsGsBqXpJ4.LsFrL$A.DpKpSpJpDqOqUqSqE5.ExD$qL.pBpTT2.qCrGrVrWqM5.sTpP$.pGpWpD3.qUsMtItQtJ6.tL$.uFqGH3.pXtOuR2vFsK5.sM$.tUqL4.GuNwAwVxBwNpC4.qXpA$2.uH5.vBxGyEyMyHtW4.qIpL$2.wV5.tIyG3yOxQqW2.FqHpJ$2.tUS4.rM2yOyJyOyHtVpPMpFqNV$2.HsR4.pUxAyOxLxDxEuVrMqBqGqKJ$3.sLpE3.pEuNxHwRwGvUuLsHrCqTpR$3.TrMS2.pFsLvDvPvEuPtNsGrGqIP$4.pRqRpNpFpTrNtGtVtStGsMrNqNpF$5.pMqKqLqRrIsCsLsIrTrFqJpHE$6.RpSqJqPqVqWqRqKpRXE$8.OpBpIpJpFTK!"
    .split("$")
    .map((row) => {
      const values = [];
      for (const [, count, symbol] of row.matchAll(/(\d*)([p-y]?[A-X]|\.)/g)) {
        const prefix =
          symbol.length === 2 ? (symbol.charCodeAt(0) - 111) * 24 : 0;
        const value =
          symbol === "."
            ? 0
            : (prefix + symbol.at(-1).charCodeAt(0) - 64) / 255;
        values.push(...Array(Number(count || 1)).fill(value));
      }
      return values;
    });
function seed(cx, cy) {
  orbium.forEach((row, y) =>
    row.forEach((a, x) => {
      next[((cy + y - 10 + n) % n) * n + ((cx + x - 10 + n) % n)] = a;
    }),
  );
}
function reset() {
  next.fill(0);
  seed(19, 22);
  seed(63, 20);
  seed(40, 61);
}

function step() {
  for (let y = 0; y < stride; y++) {
    const row = ((y + n - r) % n) * n;
    for (let x = 0; x < stride; x++)
      grid[y * stride + x] = next[row + ((x + n - r) % n)];
  }
  let mass = 0;
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i++) {
      let u = 0;
      const j = (y + r) * stride + x + r;
      for (let k = 0; k < weights.length; k++)
        u += grid[j + offsets[k]] * weights[k];
      const a = (next[i] = Math.max(
        0,
        Math.min(1, next[i] + growth[Math.round(2048 * u)]),
      ));
      mass += a;
      const glow = Math.min(1, u * 4);
      pixels.data[i * 4] = 75 + 175 * a;
      pixels.data[i * 4 + 1] = 15 + 202 * a * a;
      pixels.data[i * 4 + 2] = 185 + 70 * glow;
      pixels.data[i * 4 + 3] = 255 * Math.min(1, a * 2.5 + glow * 0.42);
    }
  b.putImageData(pixels, 0, 0);
  ctx.clearRect(0, 0, 450, 450);
  ctx.drawImage(buffer, 0, 0, 450, 450);
  if (mass < 8) reset();
}
canvas.onpointerdown = (e) =>
  seed(Math.floor((e.offsetX * n) / 450), Math.floor((e.offsetY * n) / 450));
reset();
let last = 0;
function animate(ms) {
  if (ms - last >= 41) {
    step();
    last = ms;
  }
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
