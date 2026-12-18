// Keep the full set of anchors usable without JS. Enhance with one active sheet.
export function catalog(root, onSelect) {
  const entries = [...root.querySelectorAll(".entry")];
  const sheets = [...root.querySelectorAll(".sheet")];
  const filters = [...document.querySelectorAll("[data-filter]")];
  const pager = root.querySelector(".pager");
  const count = document.querySelector(".filter-count");
  const mobile = matchMedia("(max-width:760px)");
  const list = root.querySelector(".entries");
  let size = mobile.matches ? 1 : 5;
  let topic = "all",
    current = 0;
  const matches = () =>
    entries.filter((a) => topic === "all" || a.dataset.topic.includes(topic));
  function select(index, scroll = false) {
    const active = entries[index],
      items = matches();
    current = index;
    root.dataset.active = sheets[index].id;
    const start = Math.floor(items.indexOf(active) / size) * size;
    const page = items.slice(start, start + size);
    entries.forEach((a, i) => {
      a.hidden = !(mobile.matches ? items : page).includes(a);
      if (i === index) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
      sheets[i].hidden = i !== index;
    });
    filters.forEach((btn) => {
      const selected = btn.dataset.filter === topic;
      btn.classList.toggle("is-selected", selected);
      btn.setAttribute("aria-pressed", String(selected));
    });
    pager.hidden = items.length <= size;
    pager.querySelector("span").textContent =
      start + 1 + " — " + (start + page.length) + " / " + items.length;
    if (count) count.textContent = items.length + " OBJECTS";
    const sheet = sheets[index];
    onSelect(sheet.querySelector(".screen"));
    if (mobile.matches) {
      list.scrollTo({
        left: active.offsetLeft,
        behavior: scroll ? "smooth" : "instant",
      });
    }
  }
  mobile.addEventListener("change", () => {
    size = mobile.matches ? 1 : 5;
    select(current);
  });
  list.addEventListener("scrollend", () => {
    if (!mobile.matches) return;
    const visible = matches();
    const snapped = visible.find(
      (a) => Math.abs(a.offsetLeft - list.scrollLeft) < 3,
    );
    if (snapped && snapped !== entries[current])
      activate(entries.indexOf(snapped));
  });
  function activate(index, scroll = false) {
    history.replaceState(null, "", entries[index].hash);
    select(index, scroll);
  }
  entries.forEach(
    (a, i) =>
      (a.onclick = (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        activate(i, true);
      }),
  );
  pager.querySelectorAll("button").forEach(
    (button) =>
      (button.onclick = () => {
        const items = matches(),
          pages = Math.ceil(items.length / size);
        const page = Math.floor(items.indexOf(entries[current]) / size);
        activate(
          entries.indexOf(
            items[
              ((page + Number(button.dataset.pageStep) + pages) % pages) * size
            ],
          ),
        );
      }),
  );
  filters.forEach(
    (btn) =>
      (btn.onclick = () => {
        topic = btn.dataset.filter;
        activate(entries.indexOf(matches()[0]));
      }),
  );
  function fromHash() {
    topic = "all";
    const aliases = new Map([
      ["#edgepuzzle-server", "#edgepuzzle"],
      ["#polynomialwumpus", "#polynomial-solver"],
      ["#spectral-color", "#polynomial-solver"],
    ]);
    const target = aliases.get(location.hash);
    if (target && entries.some(a => a.hash === target))
      history.replaceState(null, "", target);
    select(
      Math.max(
        0,
        entries.findIndex((a) => a.hash === location.hash),
      ),
    );
  }
  window.addEventListener("hashchange", fromHash);
  fromHash();
}
