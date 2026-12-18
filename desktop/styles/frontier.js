(() => {
  "use strict";
  document.body.classList.add("has-js");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Responsive navigation.
  const menuButton = document.querySelector(".menu-toggle");
  const mobileNav = document.querySelector(".mobile-nav");
  if (menuButton && mobileNav) {
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mobileNav.classList.contains("is-open")) {
        menuButton.click();
        menuButton.focus();
      }
    });
    menuButton.addEventListener("click", () => {
      const open = menuButton.getAttribute("aria-expanded") !== "true";
      menuButton.setAttribute("aria-expanded", String(open));
      mobileNav.classList.toggle("is-open", open);
    });
    mobileNav.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        menuButton.setAttribute("aria-expanded", "false");
        mobileNav.classList.remove("is-open");
      }),
    );
  }

  // Section reveal; static content remains readable without JS.
  const revealItems = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.08, rootMargin: "0px 0px -35px 0px" },
    );
    revealItems.forEach((el) => observer.observe(el));
  } else revealItems.forEach((el) => el.classList.add("is-visible"));

  // Pointer tracking for the geometric cards: transform only the static shell.
  if (!matchMedia("(pointer:coarse)").matches && !reduced) {
    document.querySelectorAll(".system-tile").forEach((tile) => {
      tile.addEventListener(
        "pointermove",
        (e) => {
          const r = tile.getBoundingClientRect(),
            x = (e.clientX - r.left) / r.width - 0.5,
            y = (e.clientY - r.top) / r.height - 0.5;
          tile.style.transform = `perspective(900px) rotateX(${(-y * 2.2).toFixed(2)}deg) rotateY(${(x * 2.4).toFixed(2)}deg) translateY(-4px)`;
        },
        { passive: true },
      );
      tile.addEventListener("pointerleave", () => (tile.style.transform = ""));
    });
  }
})();
