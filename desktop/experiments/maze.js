const cells = Array.from({ length: 125 }, (_, i) => [
  i % 5,
  Math.floor(i / 5) % 5,
  Math.floor(i / 25),
]);
function distance(i, j) {
  return cells[i].reduce((sum, v, k) => sum + Math.abs(v - cells[j][k]), 0);
}
// Seeded depth-first carving gives the thumbnail and player identical passages.
let seed = 535;
function random() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
}
const edges = cells.map(() => []);
function carve(i) {
  const adjacent = cells.map((_, j) => j).filter((j) => distance(i, j) === 1);
  while (adjacent.length) {
    const [j] = adjacent.splice(Math.floor(random() * adjacent.length), 1);
    if (edges[j].length) continue;
    edges[i].push(j);
    edges[j].push(i);
    carve(j);
  }
}
carve(0);
function solve(goal) {
  const open = new Set([0]),
    cost = [0],
    parent = [];
  const score = (i) => cost[i] + distance(i, goal);
  while (open.size) {
    const i = [...open].reduce((a, b) => (score(a) < score(b) ? a : b));
    if (i === goal) {
      const path = [];
      for (let j = i; j !== undefined; j = parent[j]) path.unshift(j);
      return path;
    }
    open.delete(i);
    for (const j of edges[i]) {
      if (cost[j] <= cost[i] + 1) continue;
      parent[j] = i;
      cost[j] = cost[i] + 1;
      open.add(j);
    }
  }
}
const path = solve(124);
const shell = Array.from({ length: 8 }, (_, i) =>
  [1, 2, 4].map((bit) => (i & bit ? 1 : -1)),
);
orbit((ctx, camera, t) => {
  const project = camera(
    -0.58 + 0.22 * Math.sin(t * 0.47),
    0.46 + 0.1 * Math.sin(t * 0.7),
    119,
  );
  const points = cells.map((p) => project(p.map((v) => (v - 2) * 0.4)));
  const box = shell.map(project);
  function line(a, b, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  function dot(p, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p[0], p[1], r * p[3], 0, Math.PI * 2);
    ctx.fill();
  }
  for (const bit of [1, 2, 4]) {
    const [u, v] = [1, 2, 4].filter((i) => i !== bit);
    for (const i of [0, bit]) {
      ctx.beginPath();
      for (const j of [i, i + u, i + u + v, i + v])
        ctx.lineTo(box[j][0], box[j][1]);
      ctx.fillStyle = "rgba(128,97,245,.043)";
      ctx.fill();
    }
    box.forEach((p, i) => {
      if (!(i & bit)) line(p, box[i + bit], "#b49aff88", 1.25);
    });
  }
  points.forEach((p, i) => {
    for (const j of edges[i])
      if (i < j) line(p, points[j], "#9971f655", 2.4 * p[3]);
    dot(p, 2, "#d7c8ff99");
  });
  const progress = Math.min(1, (t % 8) / 5.7) * (path.length - 1);
  let tip = points[0];
  for (let k = 1; k <= Math.ceil(progress); k++) {
    const a = points[path[k - 1]],
      b = points[path[k]];
    tip = a.map((v, i) => v + (b[i] - v) * Math.min(1, progress - k + 1));
    const hue = 267 + (57 * k) / path.length;
    line(a, tip, "hsla(" + hue + ",100%,60%,.22)", 12 * a[3]);
    line(a, tip, "hsl(" + hue + ",100%,74%)", 5 * a[3]);
    line(a, tip, "#ffd2f7aa", 1.6 * a[3]);
  }
  dot(points[0], 6, "#efbaff");
  dot(points[124], 10, "#a027ff88");
  dot(points[124], 4, "#ff74c9");
  ctx.shadowColor = "#ec49ff";
  ctx.shadowBlur = 22;
  dot(tip, 6, "#ffc5ee");
  ctx.shadowBlur = 0;
});
