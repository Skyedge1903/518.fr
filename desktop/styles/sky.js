import { metal } from "./metal.js";
import { horizon } from "./horizon.js";

function renderer(canvas) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: false,
  });
  if (!gl) return null;
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const vertex = shader(
    gl.VERTEX_SHADER,
    "attribute vec2 aPosition;void main(){gl_Position=vec4(aPosition,0.,1.);}",
  );
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const data = new Uint8Array(256 * 256);
  crypto.getRandomValues(data);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.LUMINANCE,
    256,
    256,
    0,
    gl.LUMINANCE,
    gl.UNSIGNED_BYTE,
    data,
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const programs = new Map();
  return (mode, t, x, y) => {
    if (!programs.has(mode)) {
      const program = gl.createProgram();
      gl.attachShader(program, vertex);
      gl.attachShader(
        program,
        shader(gl.FRAGMENT_SHADER, mode === "metal" ? metal : horizon),
      );
      gl.bindAttribLocation(program, 0, "aPosition");
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(program));
      const uniform = (name) => gl.getUniformLocation(program, name);
      programs.set(mode, {
        program,
        res: uniform("uResolution"),
        time: uniform("uTime"),
        pointer: uniform("uPointer"),
      });
    }
    const { program, res, time, pointer } = programs.get(mode);
    gl.useProgram(program);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(res, canvas.width, canvas.height);
    gl.uniform1f(time, t);
    gl.uniform2f(pointer, x, mode === "metal" ? y : -y);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}
export function observatory(canvas, dialog) {
  const url = new URL(location.href);
  if (url.searchParams.has("v")) {
    url.searchParams.delete("v");
    history.replaceState(null, "", url);
  }
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const pause = document.querySelector("#pause");
  const coords = document.querySelector("#coords");
  const draw = renderer(canvas);
  const elapsed = { horizon: 0, metal: 0 };
  let mode = "horizon",
    dwell = 0,
    paused = motion.matches,
    visible = false,
    raf,
    last,
    x = 0,
    y = 0,
    tx = 0,
    ty = 0;
  function render() {
    draw?.(mode, elapsed[mode], x, y);
  }
  function loop(now) {
    elapsed[mode] += Math.min(0.05, (now - last) / 1000);
    dwell += now - last;
    last = now;
    x += (tx - x) * 0.09;
    y += (ty - y) * 0.09;
    if (dwell >= 6000) choose(mode === "horizon" ? "metal" : "horizon");
    else render();
    raf = requestAnimationFrame(loop);
  }
  function sync() {
    cancelAnimationFrame(raf);
    document.querySelector(".status-bright").textContent = !draw
      ? "PREVIEW"
      : paused
        ? "PAUSED"
        : "OBSERVING";
    pause.hidden = !draw;
    pause.textContent = paused ? "▶" : "Ⅱ";
    pause.setAttribute("aria-label", paused ? "Lecture" : "Pause");
    if (visible && !paused && draw && !document.hidden && !dialog.open) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else render();
  }
  function choose(value) {
    dwell = 0;
    mode = value;
    document
      .querySelectorAll("[data-mode]")
      .forEach((btn) =>
        btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode)),
      );
    document.querySelector("#figure").textContent =
      mode === "metal"
        ? "FIG. 002 / SOFT VIOLET METAL"
        : "FIG. 001 / EVENT HORIZON";
    document.querySelector(".hero-readout b").textContent =
      mode === "metal" ? "RAYMARCH / SDF" : "LIGHT BENDING";
    if (!draw)
      canvas.style.background =
        "center / contain no-repeat url(/images/" + mode + ".png)";
    render();
  }
  document
    .querySelectorAll("[data-mode]")
    .forEach((btn) => (btn.onclick = () => choose(btn.dataset.mode)));
  choose(mode);
  sync();
  pause.onclick = () => {
    paused = !paused;
    sync();
  };
  motion.onchange = () => {
    paused = motion.matches;
    sync();
  };
  canvas.onpointermove = (e) => {
    tx = (e.offsetX / canvas.clientWidth) * 2 - 1;
    ty = (e.offsetY / canvas.clientHeight) * 2 - 1;
    coords.textContent = "X " + tx.toFixed(3) + "\nY " + ty.toFixed(3);
  };
  canvas.onpointerleave = () => {
    tx = ty = 0;
    coords.textContent = "X 0.000\nY 0.000";
  };
  new ResizeObserver(([{ contentRect: r }]) => {
    const d = Math.min(devicePixelRatio, 1.75, 1080 / r.width);
    canvas.width = Math.round(r.width * d);
    canvas.height = Math.round(r.height * d);
    render();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(canvas);
  new MutationObserver(sync).observe(dialog, {
    attributes: true,
    attributeFilter: ["open"],
  });
  document.addEventListener("visibilitychange", sync);
}
