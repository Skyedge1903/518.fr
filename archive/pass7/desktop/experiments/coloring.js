// Three concentric cycles, triangulated between rings. Neighbours must differ.
const canvas = document.querySelector("canvas"),
  c = canvas.getContext("2d");
const button = document.querySelector("button"),
  statusLine = document.querySelector("#status");
const colors = ["#9361ff", "#64f1df", "#ff8ccf"];
const nodes = Array.from({ length: 36 }, (_, id) => ({ id, ink: -1 }));
const edges = [];
for (const p of nodes) {
  const k = p.id % 12,
    r = (p.ring = Math.floor(p.id / 12));
  p.solution = (r + k) % 3;
  const next = r * 12 + ((k + 1) % 12);
  edges.push([p, nodes[next]]);
  if (r < 2) edges.push([p, nodes[p.id + 12]], [p, nodes[next + 12]]);
}
c.scale(2, 2);
let manual = false,
  time = 0,
  last = 0,
  hover = null;
function dot(p, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(p.x, p.y, r, 0, Math.PI * 2);
  c.fill();
}
function render(now) {
  if (!manual) time += Math.min(50, now - last);
  last = now;
  const step = Math.floor(time / 115) % 54;
  c.clearRect(0, 0, 450, 450);
  for (const p of nodes) {
    const a = (p.id * Math.PI) / 6 + time * 0.00015 - p.ring * 0.22;
    const radius = 60 + 63 * p.ring + 5 * Math.sin(3 * a + time * 0.0015);
    const z = Math.sin(a) * radius;
    p.x = 225 + radius * Math.cos(a);
    p.y = 204 + z * (0.81 + 0.1 * Math.sin(time * 0.001)) + (p.ring - 1) * 12;
    if (!manual) p.ink = (p.id * 13) % 36 <= step ? p.solution : -1;
  }
  let errors = 0;
  for (const [a, b] of edges) {
    const bad = a.ink === b.ink && a.ink >= 0;
    if (bad) errors++;
    c.lineWidth = bad ? 2 : 1;
    c.strokeStyle = bad
      ? "#ff525e"
      : a === hover || b === hover
        ? "#ffffff"
        : a.ink < 0 || b.ink < 0
          ? "#8a77bd45"
          : "#bfa3ff99";
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
  }
  for (const p of nodes) {
    const color = colors[p.ink] || "#322654";
    dot(p, p === hover ? 13 : 10, "#120d24");
    c.shadowColor = color;
    c.shadowBlur = 18;
    dot(p, p === hover ? 10 : 7, color);
    c.shadowBlur = 0;
    dot(p, 2, "#efeaff");
  }
  const message = manual
    ? errors
      ? errors + " conflit" + (errors > 1 ? "s" : "") + " · clic sur un sommet"
      : "Résolu · 3 couleurs"
    : "3 COULEURS / " + Math.min(36, step + 1) + " SUR 36";
  if (statusLine.textContent !== message) statusLine.textContent = message;
  requestAnimationFrame(render);
}
function pick(e) {
  return nodes.find((p) => Math.hypot(e.offsetX - p.x, e.offsetY - p.y) < 15);
}
function play() {
  manual = true;
  for (const p of nodes) p.ink = (p.solution + (p.id % 7 === 0 ? 1 : 0)) % 3;
  button.textContent = "Solution";
}
button.onclick = () => {
  if (!manual) return play();
  manual = false;
  time = 36 * 115;
  button.textContent = "À toi de jouer";
};
canvas.onpointermove = (e) => (hover = pick(e));
canvas.onpointerleave = () => (hover = null);
canvas.onclick = (e) => {
  const p = pick(e);
  if (!p) return;
  if (!manual) play();
  p.ink = (p.ink + 1) % 3;
};
requestAnimationFrame(render);
