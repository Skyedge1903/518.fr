let revision;
async function check() {
  try {
    const response = await fetch("/_revision", { cache: "no-store" });
    if (response.ok) {
      const current = await response.text();
      if (revision && current !== revision) location.reload();
      revision = current;
    }
  } catch {
    /* Flask is restarting. */
  }
  setTimeout(check, 1800);
}
check();
