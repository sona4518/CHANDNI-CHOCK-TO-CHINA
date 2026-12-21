(() => {
  const ids = ["monitor", "themes"];
  let loading;
  async function open(id,topic) {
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
      if(Number.isInteger(topic)){
        const root=document.querySelector('dialog[aria-label="CCTC research desk"][open] > div')?.shadowRoot;
        const button=root?.querySelector('.grid [data-do="tag:'+topic+'"]');
        if(button){
          if(button.getAttribute("aria-pressed")!=="true")button.click();
          root.getElementById("results")?.scrollIntoView({block:"start"});
        }
      }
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
  window.resumeMonitor=async s=>{
    await open(s.page==="themes"?"themes":"monitor");
    window.restorePaper?.(s);
  };
  window.openTheme=topic=>open("themes",topic);
  function deep() {
    const id = location.hash.split("/");
    if (id[0] === "#research" && ids.includes(id[1])) open(id[1]);
  }
  window.cctcAfterOpening(deep);
  addEventListener("hashchange", deep);
})();
