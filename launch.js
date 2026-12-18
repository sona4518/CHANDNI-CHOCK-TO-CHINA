(() => {
  const ids = ["monitor", "themes"];
  let loading;
  async function open(id) {
    const button = document.querySelector('[data-rs="' + id + '"]');
    button.setAttribute("aria-busy", "true");
    try {
      if (!loading)
        loading = new Promise((ok, fail) => {
          const s = document.createElement("script");
          s.src = "research.js";
          s.onload = ok;
          s.onerror = fail;
          document.head.append(s);
        });
      await loading;
      await window.openResearch(id, () => ({
        user: account.uid,
        editor: account.editor,
        db: window.cctcDB,
      }));
    } catch (e) {
      loading = null;
      console.error(e);
      button.querySelector("span").textContent = "Could not load · Retry ↗";
    } finally {
      button.removeAttribute("aria-busy");
    }
  }
  document
    .querySelectorAll("[data-rs]")
    .forEach((b) => (b.onclick = () => open(b.dataset.rs)));
  function deep() {
    const id = location.hash.split("/");
    if (id[0] === "#research" && ids.includes(id[1])) open(id[1]);
  }
  deep();
  addEventListener("hashchange", deep);
})();
