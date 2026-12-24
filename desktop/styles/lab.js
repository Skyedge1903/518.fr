const moduleVersions = JSON.parse(document.body.dataset.moduleVersions || "{}");
const moduleUrl = (name) => `/styles/${name}.js?v=${moduleVersions[name] || ""}`;
const [{ cheshire }, { catalog }, { observatory }] = await Promise.all(
  ["cheshire", "catalog", "sky"].map((name) => import(moduleUrl(name))),
);

const dialog = document.querySelector("[data-lab-dialog]");
const select = dialog.querySelector("select");
const scenes = [...select.options];
const previewVersions = JSON.parse(document.body.dataset.previewVersions || "{}");
const player = document.querySelector(".player");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const tiles = [...document.querySelectorAll(".tile-art")];
const canvas = document.querySelector("#sky");
if (canvas) observatory(canvas, dialog);

// Preserve each original simulation's internal coordinate system.
const formats = {
  "edge-puzzle": [800, 450],
  "7df5b9cfa9b8": [500, 540],
  adeca1c5ed4f: [800, 450],
  "chrome-dino": [800, 450],
  "navier-stokes": [800, 450],
  "machinelearning": [800, 450],
  "financial-dashboard": [800, 450],
};
const fit = new ResizeObserver((entries) => {
  for (const { target, contentRect: r } of entries) {
    const frame = target.firstElementChild;
    if (frame)
      frame.style.transform =
        "translate(-50%,-50%) scale(" +
        Math.min(r.width / frame.width, r.height / frame.height) +
        ")";
  }
});
function clear(host) {
  if (!host) return;
  fit.unobserve(host);
  host.replaceChildren();
}
function mount(host, id) {
  if (host.firstElementChild?.dataset.id === id) return;
  clear(host);
  const frame = document.createElement("iframe");
  const [width, height] = formats[id] || [450, 450];
  frame.width = width;
  frame.height = height;
  frame.dataset.id = id;
  frame.title = scenes.find((o) => o.value === id).text;
  if (["edge-puzzle", "geomservice", "machinelearning", "navier-stokes"].includes(id)) {
    frame.classList.add("responsive-preview");
  }
  const version = previewVersions[id] || new URL(import.meta.url).searchParams.get("v");
  frame.src = "/experiments/" + id + ".html" + (version ? "?v=" + version : "");
  frame.referrerPolicy = "no-referrer";
  // Three local scenes fetch data or read image pixels and require their origin.
  if (!["geomservice", "edge-puzzle", "b265ab425201"].includes(id))
    frame.setAttribute("sandbox", "allow-scripts");
  if (host.classList.contains("tile-art")) frame.tabIndex = -1;
  host.append(frame);
  if (!frame.classList.contains("responsive-preview")) fit.observe(host);
}
let screen = player?.querySelector(".screen");
let visible = false;
function refresh() {
  if (reduced.matches) tiles.forEach(clear);
  // The Articles spiral pauses in its own iframe. Keep its canvas and clock
  // across scroll, tab switches and modal viewing instead of remounting it.
  if (screen?.dataset.scene === "adeca1c5ed4f" && !reduced.matches) {
    if (visible && !document.hidden) mount(screen, screen.dataset.scene);
    return;
  }
  if (document.hidden || dialog.open) {
    tiles.forEach(clear);
    clear(screen);
    return;
  }
  if (!screen) return;
  if (visible && (!reduced.matches || player?.dataset.started))
    mount(screen, screen.dataset.scene);
  else clear(screen);
}
function show(root, id) {
  const index = scenes.findIndex((o) => o.value === id);
  root.dataset.index = index;
  root.querySelector(".caption").textContent =
    "0" + (index + 1) + " / " + scenes[index].text;
  if (root === dialog) {
    select.value = id;
    const model = dialog.querySelector(".fluid-model");
    if (model) {
      model.hidden = id !== "navier-stokes";
      model.open = false;
    }
    mount(root.querySelector(".screen"), id);
  } else {
    screen.dataset.scene = id;
    root.querySelector("[data-open]").dataset.open = id;
    refresh();
  }
}
for (const root of [dialog, player].filter(Boolean)) {
  root.querySelectorAll("[data-step]").forEach(
    (btn) =>
      (btn.onclick = () => {
        root.dataset.started = "true";
        show(
          root,
          scenes[
            (Number(root.dataset.index) +
              Number(btn.dataset.step) +
              scenes.length) %
              scenes.length
          ].value,
        );
      }),
  );
}
const visibility = new IntersectionObserver((entries) => {
  for (const entry of entries)
    if (entry.target === screen) {
      visible = entry.isIntersecting;
      refresh();
    }
});
if (player) {
  show(player, scenes[0].value);
  visibility.observe(screen);
}
const showcase = document.querySelector(".showcase");
if (showcase)
  catalog(showcase, (next) => {
    if (screen === next) return;
    visibility.disconnect();
    clear(screen);
    screen = next;
    visible = false;
    if (screen) visibility.observe(screen);
  });
function openScene(id) {
  dialog.showModal();
  dialog.querySelector("[data-close]").focus();
  refresh();
  show(dialog, id);
}
select.onchange = () => show(dialog, select.value);
dialog.querySelector("[data-close]").onclick = () => dialog.close();
dialog.onclose = () => {
  clear(dialog.querySelector(".screen"));
  refresh();
};
dialog.onkeydown = (e) => {
  if (e.target === select) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft")
    dialog
      .querySelector('[data-step="' + (e.key === "ArrowRight" ? 1 : -1) + '"]')
      .click();
};
document
  .querySelectorAll("[data-open]")
  .forEach((btn) => (btn.onclick = () => openScene(btn.dataset.open)));
document.querySelector("[data-tour]")?.addEventListener("click", (e) => {
  e.preventDefault();
  openScene(scenes[0].value);
});
document.addEventListener("visibilitychange", refresh);
reduced.addEventListener("change", refresh);
const idleTiles = new IntersectionObserver((entries) => {
  for (const entry of entries) if (!entry.isIntersecting) clear(entry.target);
});
for (const tile of tiles) {
  idleTiles.observe(tile);
  const card = tile.parentElement;
  tile.style.backgroundImage = "url(/images/" + tile.dataset.scene + ".png)";
  function play() {
    if (reduced.matches || dialog.open) return;
    tiles.forEach(clear);
    mount(tile, tile.dataset.scene);
  }
  card.onpointerenter = (e) => {
    if (e.pointerType === "mouse" && matchMedia("(any-hover:hover)").matches)
      play();
  };

  card.onpointerleave = () => clear(tile);
}

// Circular binary tape. A manual write moves the head and restarts the clock.
const cells = [...document.querySelectorAll(".tape-cell")];
if (cells.length) {
  let head = 4,
    state = 3,
    timer;
  const tape = document.querySelector(".tape-band");
  const status = tape.querySelector(".tape-intro b");
  function write(index) {
    cells[head].classList.remove("is-head");
    head = index;
    const cell = cells[head];
    const bit = Number(cell.textContent);
    const next = (state % 5) + 1;
    cell.classList.add("is-head");
    cell.textContent = 1 - bit;
    status.textContent = "Q" + next + " / READ-WRITE";
    tape.querySelector(".tape-status span").textContent =
      "δ(q" + state + ", " + bit + ") →";
    tape.querySelector(".tape-status b").textContent =
      "q" + next + ", " + (1 - bit) + ", R";
    state = next;
  }
  let inView = false;
  function clock() {
    clearInterval(timer);
    if (inView && !document.hidden && !reduced.matches && !dialog.open)
      timer = setInterval(() => write((head + 1) % cells.length), 850);
  }
  cells[head].classList.add("is-head");
  cells.forEach((cell, i) => {
    cell.title = "Inverser le bit " + (i + 1);
    cell.onclick = () => {
      write(i);
      clock();
    };
  });
  document.addEventListener("visibilitychange", clock);
  new MutationObserver(clock).observe(dialog, {
    attributes: true,
    attributeFilter: ["open"],
  });
  reduced.addEventListener("change", clock);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    clock();
  }).observe(tape);
}

cheshire();
