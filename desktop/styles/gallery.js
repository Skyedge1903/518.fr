// A single live view per work. Moving the figure preserves the pause state,
// the orbit angle and the downloaded model when switching sizes.
const viewer = document.querySelector(".art-viewer");
const stage = viewer.querySelector(".art-stage");
const works = [...document.querySelectorAll(".art-grid .specimen")];
const slots = works.map(work => work.parentElement);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let active = -1, opener;
function restore() {
  if (active < 0) return;
  const work = works[active];
  slots[active].append(work);
  slots[active].style.height = "";
  active = -1;
}
function show(index) {
  restore();
  active = (index + works.length) % works.length;
  const work = works[active];
  slots[active].style.height = work.offsetHeight + "px";
  stage.append(work);
  viewer.querySelector(".caption").textContent =
    "0" + (active + 1) + " / " + work.querySelector("figcaption span").textContent;
  if (!viewer.open) viewer.showModal();
  viewer.dispatchEvent(new Event("artchange"));
}
viewer.querySelector("[data-dismiss]").onclick = () => viewer.close();
viewer.querySelector("[data-prev]").onclick = () => show(active - 1);
viewer.querySelector("[data-next]").onclick = () => show(active + 1);
viewer.addEventListener("keydown", event => {
  if (event.target.matches("canvas")) return;
  if (event.key === "ArrowLeft") show(active - 1);
  if (event.key === "ArrowRight") show(active + 1);
});
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener("close", () => {
  restore();
  viewer.dispatchEvent(new Event("artchange"));
  opener?.focus({preventScroll: true});
});

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    observer.unobserve(entry.target);
    start(entry.target).catch(error => console.warn("Vue 3D indisponible", error));
  }
}, { rootMargin: "200px" });

works.forEach((work, index) => {
  work.querySelector("[data-enlarge]").onclick = () => {
    if (viewer.open) viewer.close();
    else {
      opener = work.querySelector("[data-enlarge]");
      show(index);
    }
  };
  if (work.querySelector("canvas")) observer.observe(work);
});

// Soft studio strips reflected in the brass; the background stays transparent.
function clockStudio(T, scene) {
  const panel = document.createElement("canvas");
  panel.width = 512;
  panel.height = 256;
  const c = panel.getContext("2d");
  const sky = c.createLinearGradient(0, 0, 0, 256);
  for (const [y, color] of [
    [0, "#eee4ff"], [.29, "#7656bc"], [.47, "#190f35"],
    [.54, "#473062"], [.69, "#140928"], [1, "#b58673"],
  ]) sky.addColorStop(y, color);
  c.fillStyle = sky;
  c.fillRect(0, 0, 512, 256);
  for (const [x, y, w, h, color] of [
    [18, 60, 44, 122, "#d4bdff"], [109, 38, 96, 46, "#ffeed5"],
    [255, 74, 16, 106, "#9a7fff"], [301, 50, 35, 115, "#fff9e2"],
    [413, 76, 65, 69, "#eadaff"], [26, 201, 453, 8, "#f7b371"],
  ]) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  const map = new T.CanvasTexture(panel);
  map.mapping = T.EquirectangularReflectionMapping;
  map.colorSpace = T.SRGBColorSpace;
  scene.environment = map;
  scene.environmentIntensity = 1.65;
  const trim = new T.MeshStandardMaterial({color: 0xffdd94, metalness: .8, roughness: .19});
  for (const radius of [.798, .927]) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, .006, 8, 160), trim);
    ring.position.z = .469;
    scene.add(ring);
  }
  return trim;
}

async function start(work) {
  const canvas = work.querySelector("canvas");
  const button = work.querySelector(".art-motion");
  const poster = canvas.previousElementSibling;
  const isClock = work.dataset.art === "horloge";
  const [T, response] = await Promise.all([
    import("/experiments/vendor/three-r185/three.module.min.js"),
    fetch(canvas.dataset.model),
  ]);
  if (!response.ok) throw new Error(response.statusText);
  const buffer = await response.arrayBuffer();
  const scene = new T.Scene();
  const trim = isClock ? clockStudio(T, scene) : null;
  // Numbered parts 0–9 retain the materials of the original 3MF.
  // 10–14 are the wheel centres, 15 and 16 the two hands.
  const metal = [
    [0x815130, .67], [0xefbd77, .77], [0xffd987, .58], [0xeb317b, .28],
    [0x7754e9, .44], [0x493565, .6], [0x593277, .69], [0xc1baf1, .61],
    [0xd97650, .58], [0x241439, .35],
  ];
  const pivots = new Map([
    [10, [0, 160.065, -.064]], [11, [27.335, 187.405, .089]],
    [12, [54.30, 177.59, -.154]], [13, [58.53, 161.65, .225]],
    [14, [-37.70, 133.67, .047]], [15, [0, 160.065, -Math.PI / 360]],
    [16, [0, 160.065, -Math.PI / 30]],
  ]);
  const moving = [];
  function clockPart(geometry, kind) {
    if (kind === 17) {
      // The two unindexed contours follow the 3MF bezel, including its asymmetry.
      const vertices = geometry.getAttribute("position");
      const points = Array.from({length: vertices.count}, (_, i) =>
        new T.Vector3().fromBufferAttribute(vertices, i));
      const curve = new T.CatmullRomCurve3(points, true);
      scene.add(new T.Mesh(new T.TubeGeometry(curve, 260, .012, 8, true), trim));
      return;
    }
    const [color, metalness] = metal[kind < 10 ? kind : kind < 14 ? 1 : kind === 14 ? 0 : 4];
    const hand = kind > 14;
    const surface = new T.MeshStandardMaterial({
      color: hand ? 0xc3acff : color, metalness, roughness: hand ? .19 : .275,
      emissive: hand ? 0x482391 : kind === 3 ? 0x8a0033 : 0x080412,
      flatShading: true, side: T.DoubleSide,
    });
    const part = new T.Mesh(geometry, surface);
    if (pivots.has(kind)) {
      const [x, y, speed] = pivots.get(kind);
      part.position.set(x / 100, (y - 160.065) / 100, 0);
      geometry.translate(-part.position.x, -part.position.y, 0);
      moving.push({part, speed});
    }
    scene.add(part);
  }
  const hues = [
    "#377c6d", "#5f8d67", "#a7bb74", "#337763", "#3d8d85", "#718c52", "#91a851",
    "#b468d9", "#a244d8", "#813ec1", "#6627ae", "#ffbf75", "#ffd28b",
  ];
  // Same indexed geometry, material IDs, sheen and light rig as the video.
  for (let offset = 0; offset < buffer.byteLength;) {
    const [kind, size, count] = new Uint32Array(buffer, offset, 3);
    offset += 12;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(buffer, offset, size), 3));
    offset += size * 4;
    geometry.setIndex(new T.BufferAttribute(new Uint32Array(buffer, offset, count), 1));
    offset += count * 4;
    if (isClock) {
      clockPart(geometry, kind);
      continue;
    }
    geometry.computeVertexNormals();
    const silk = new T.MeshPhysicalMaterial({
      color: hues[kind - 293], side: T.DoubleSide, roughness: .52,
      sheen: .47, sheenRoughness: .65,
      sheenColor: new T.Color(kind >= 300 ? "#e792f6" : "#78ceaa"),
    });
    scene.add(new T.Mesh(geometry, silk));
  }
  scene.add(new T.HemisphereLight(0xffedff, 0xa085ff, 1.42));
  for (const [tint, intensity, x, y, z] of [
    [0xffeee3, 2.4, -5, 9, 4], [0xad79ff, 4.2, 3, 3, -5], [0x9fe5ff, 1.3, -4, 1, -1],
  ]) {
    const light = new T.DirectionalLight(tint, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  if (isClock) {
    const key = new T.DirectionalLight(0xffdeb3, 2.45);
    key.position.set(3, 4, 6);
    scene.add(key);
    const edge = new T.DirectionalLight(0x8651ff, 4);
    edge.position.set(-5, 1, 1);
    scene.add(edge);
  }
  const rim = new T.PointLight(0xffbfeb, isClock ? 3 : 13, 6);
  rim.position.set(1, 2, -1);
  scene.add(rim);

  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const camera = new T.PerspectiveCamera(17.5, 1, .1, 95);
  const tau = 2 * Math.PI;
  const smooth = value => {
    const x = Math.max(0, Math.min(1, value));
    return x * x * (3 - 2 * x);
  };
  let playing = !reduced.matches, visible = false, pointer = null;
  let clock = playing ? 0 : 2.5, previous = 0, frame = 0;
  let azimuth = 0, tilt = 0, resume = 0;
  const progress = () => 1 - Math.abs(1 - (clock * 60 / 500) % 2);
  const elevation = u => isClock ? .115 + .08 * Math.cos(clock * .37) : 1.52 * smooth((u - .34) * 1.6);
  function orient(value) {
    const pitch = elevation(progress());
    return Math.max(-1.54 - pitch, Math.min(1.54 - pitch, value));
  }
  function paint() {
    // 501 frames at 60 fps, then retrace the same orbit without a jump cut.
    const u = progress();
    const m = u - .72 * Math.sin(tau * u) / tau;
    const focus = smooth((u - .08) * 1.43);
    const distance = isClock ? 12.35 + .26 * Math.cos(clock * .32) : 13.5 - 9.08 * focus;
    const y = isClock ? -.045 : -1.27 * (1 - focus);
    for (const {part, speed} of moving) part.rotation.z = clock * speed;
    const yaw = (isClock ? .71 * Math.cos(.29 * clock + .92) : .45 + m * 3.93) + azimuth;
    const pitch = elevation(u) + orient(tilt);
    camera.position.set(distance * Math.sin(yaw) * Math.cos(pitch),
      y + distance * Math.sin(pitch), distance * Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(0, y, 0);
    renderer.render(scene, camera);
  }
  function update(now) {
    const dt = Math.min(.08, (now - previous) / 1000);
    previous = now;
    if (now >= resume) {
      clock += dt;
      azimuth *= Math.exp(-3.8 * dt);
      tilt *= Math.exp(-3.8 * dt);
      paint();
    }
    frame = requestAnimationFrame(update);
  }
  function sync() {
    cancelAnimationFrame(frame);
    button.textContent = playing ? "Ⅱ Pause" : "▷ Lecture";
    button.setAttribute("aria-label", playing ? "Suspendre la rotation" : "Reprendre la rotation");
    const obscured = document.querySelector("dialog[open]") && !viewer.contains(work);
    if (visible && !obscured && !document.hidden && playing && !pointer) {
      previous = performance.now();
      frame = requestAnimationFrame(update);
    }
  }
  function toggle() {
    playing = !playing;
    resume = 0;
    sync();
  }
  button.addEventListener("click", toggle);
  canvas.addEventListener("pointerdown", e => {
    if (pointer || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, azimuth, tilt };
    sync();
  });
  canvas.addEventListener("pointermove", e => {
    if (pointer?.id !== e.pointerId) return;
    const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
    if (Math.hypot(dx, dy) < 3 && !pointer.moved) return;
    pointer.moved = true;
    azimuth = pointer.azimuth - tau * dx / canvas.clientWidth;
    tilt = orient(pointer.tilt + Math.PI * dy / canvas.clientHeight);
    paint();
  });
  canvas.addEventListener("pointercancel", () => {
    pointer = null;
    sync();
  });
  canvas.addEventListener("lostpointercapture", e => {
    if (pointer?.id !== e.pointerId) return;
    const moved = pointer.moved;
    pointer = null;
    if (!moved) return toggle();
    azimuth = Math.atan2(Math.sin(azimuth), Math.cos(azimuth));
    resume = performance.now() + 1800;
    sync();
  });
  canvas.addEventListener("keydown", e => {
    if (e.key === " " || e.key === "Enter") toggle();
    else if (e.key === "ArrowLeft") azimuth -= .24;
    else if (e.key === "ArrowRight") azimuth += .24;
    else if (e.key === "ArrowUp") tilt = orient(tilt + .16);
    else if (e.key === "ArrowDown") tilt = orient(tilt - .16);
    else return;
    e.preventDefault();
    if (e.key.startsWith("Arrow")) {
      playing = false;
      sync();
      paint();
    }
  });
  function resize() {
    const size = Math.min(1600, Math.round(canvas.parentElement.clientWidth * devicePixelRatio));
    if (!size) return;
    renderer.setSize(size, size, false);
    paint();
  }
  resize();
  poster.hidden = true;
  canvas.hidden = button.hidden = false;
  canvas.title = "Glisser pour tourner · Cliquer pour suspendre ou reprendre";
  new ResizeObserver(resize).observe(canvas.parentElement);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
  document.addEventListener("visibilitychange", sync);
  viewer.addEventListener("artchange", sync);
  const lab = document.querySelector("[data-lab-dialog]");
  new MutationObserver(sync).observe(lab, {attributes: true, attributeFilter: ["open"]});
  reduced.addEventListener("change", () => { playing = !reduced.matches; sync(); });
  canvas.addEventListener("webglcontextlost", () => {
    poster.hidden = false;
    canvas.hidden = button.hidden = true;
    playing = false;
    sync();
  });
}
