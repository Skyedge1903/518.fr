// Perspective camera shared by the two square scenes. Units run from -1 to 1.
function orbit(draw) {
  const canvas = document.querySelector("canvas"),
    ctx = canvas.getContext("2d");
  canvas.width = canvas.height = 900;
  ctx.scale(2, 2);
  ctx.lineCap = ctx.lineJoin = "round";
  let tx = 0,
    ty = 0,
    x = 0,
    y = 0;
  canvas.onpointermove = (e) => {
    tx = e.offsetX / 450 - 0.5;
    ty = e.offsetY / 450 - 0.5;
  };
  canvas.onpointerleave = () => {
    tx = ty = 0;
  };
  function camera(yaw, pitch, size) {
    const a = Math.cos(yaw + x),
      b = Math.sin(yaw + x),
      c = Math.cos(pitch + y),
      d = Math.sin(pitch + y);
    return ([u, v, w]) => {
      const z = w * a - u * b,
        depth = z * c + v * d,
        scale = 7 / (7 - depth);
      return [
        225 + size * (u * a + w * b) * scale,
        225 + size * (v * c - z * d) * scale,
        depth,
        scale,
      ];
    };
  }
  const epoch = performance.now();
  function frame(now) {
    x += (tx - x) * 0.065;
    y += (ty - y) * 0.065;
    ctx.clearRect(0, 0, 450, 450);
    draw(ctx, camera, (now - epoch) / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
