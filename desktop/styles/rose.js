// Episode 008, opening shot. Load the renderer and the mesh only near the diptych.
const canvas = document.querySelector(".rose-view canvas");
const button = document.querySelector(".rose-motion");
const poster = canvas.previousElementSibling;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  start().catch((error) => console.warn("Rose 3D indisponible", error));
}, { rootMargin: "200px" });
observer.observe(canvas.parentElement);

async function start() {
  const [T, response] = await Promise.all([
    import("/experiments/vendor/three-r185/three.module.min.js"),
    fetch(canvas.dataset.model),
  ]);
  if (!response.ok) throw new Error(response.statusText);
  const buffer = await response.arrayBuffer();
  const scene = new T.Scene();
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
  const rim = new T.PointLight(0xffbfeb, 13, 6);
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
  const elevation = u => 1.52 * smooth((u - .34) * 1.6);
  function orient(value) {
    const pitch = elevation(progress());
    return Math.max(-1.54 - pitch, Math.min(1.54 - pitch, value));
  }
  function paint() {
    // 501 frames at 60 fps, then retrace the same orbit without a jump cut.
    const u = progress();
    const m = u - .72 * Math.sin(tau * u) / tau;
    const focus = smooth((u - .08) * 1.43);
    const distance = 13.5 - 9.08 * focus, y = -1.27 * (1 - focus);
    const yaw = .45 + m * 3.93 + azimuth;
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
    if (visible && !document.hidden && playing && !pointer) {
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
    const size = Math.min(960, Math.round(canvas.parentElement.clientWidth * devicePixelRatio));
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
  reduced.addEventListener("change", () => { playing = !reduced.matches; sync(); });
  canvas.addEventListener("webglcontextlost", () => {
    poster.hidden = false;
    canvas.hidden = button.hidden = true;
    playing = false;
    sync();
  });
}
