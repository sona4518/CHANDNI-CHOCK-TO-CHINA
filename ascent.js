// One return control for document, modal and nested scroll surfaces.
(() => {
  const host = document.createElement("div");
  host.setAttribute("popover", "manual");
  host.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;background:transparent;border:0;overflow:hidden;pointer-events:none;z-index:2147483646";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
button{position:absolute;bottom:max(24px,env(safe-area-inset-bottom));left:18px;pointer-events:auto;cursor:pointer;width:68px;height:68px;border-radius:50%;background:radial-gradient(circle at 40% 15%,#148981,#053341 72%);border:2px solid #ffdd92;box-shadow:0 7px 22px #001c31aa,inset 0 0 0 4px #062d37,inset 0 0 0 5px #ffe9a755;color:#fff2c3;font:700 11px system-ui;letter-spacing:.15em;touch-action:manipulation}
button:hover,button:focus-visible{outline:3px solid #ffa640;outline-offset:4px}
svg{display:block;width:36px;margin:auto}
i{position:absolute;inset:-50%;background:radial-gradient(circle,transparent 21%,#a9ffef88 24%,#117d9666 25%,transparent 32%),repeating-conic-gradient(from 10deg,#ffe69a55 0deg,transparent .4deg 9deg);mask-image:radial-gradient(circle,transparent 9%,black 25%,transparent 55%);opacity:0}
</style><i></i><button type="button" aria-label="Back to top" title="Back to top"><svg viewBox="0 0 40 30" aria-hidden="true"><path fill="#ffbd65" d="M1 22 20 2 39 22 20 14Z"/><path fill="currentColor" d="M8 28 20 16 32 28 20 23Z"/></svg>TOP</button>`;
  const button = root.querySelector("button"),
    fx = root.querySelector("i"),
    doc = document.scrollingElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let audio, target, flight, frame;
  function unlock() {
    try {
      audio ??= new AudioContext();
      if (audio.state === "suspended") audio.resume().catch(() => {});
    } catch {}
  }
  for (const k of ["pointerdown", "keydown", "touchend"])
    window.addEventListener(k, unlock, { once: true, capture: true });
  function sound(base) {
    if (audio?.state !== "running" || reduced.matches) return;
    try {
      [1, 1.5, 2, 3].forEach((n, i) => {
        let o = audio.createOscillator(),
          g = audio.createGain(),
          t = audio.currentTime + i * 0.061;
        o.frequency.setValueAtTime(base * n * 0.72, t);
        o.frequency.exponentialRampToValueAtTime(base * n, t + 0.15);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.075 / n, t + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + 0.75);
      });
    } catch {}
  }
  const parents = new Map(),
    watched = new WeakSet();
  function scan(node) {
    if (watched.has(node)) return;
    watched.add(node);
    node.addEventListener(
      "scroll",
      (e) => {
        const box = e.target === document ? doc : e.target;
        if (
          !(box instanceof HTMLElement) ||
          box.matches("input,textarea,select") ||
          flight
        )
          return;
        const owner =
          box.closest("dialog") ||
          box.getRootNode().host?.closest("dialog") ||
          document.body;
        if (box.scrollTop > 0) parents.set(owner, box);
        else if (parents.get(owner) === box) parents.delete(owner);
        schedule();
      },
      true,
    );
    const inspect = (e) => {
      if (e.shadowRoot && e !== host) scan(e.shadowRoot);
    };
    node.querySelectorAll("*").forEach(inspect);
    new MutationObserver((changes) => {
      for (const c of changes)
        for (const a of c.addedNodes)
          if (a.nodeType === 1 && a !== host) {
            inspect(a);
            inspect(c.target);
            a.querySelectorAll("*").forEach(inspect);
          }
      schedule();
    }).observe(node, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["open", "hidden"],
    });
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(sync);
  }
  function sync() {
    frame = 0;
    if (flight) return;
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement)
      active = active.shadowRoot.activeElement;
    let owner =
      active?.closest("dialog[open]") ||
      document.querySelector("dialog[open]:modal") ||
      document.body;
    if (owner === document.body && target?.closest("dialog[open]"))
      owner = target.closest("dialog");
    for (const d of parents.keys())
      if (!d.isConnected || d.matches("dialog:not([open])")) parents.delete(d);
    let box = parents.get(owner);
    if (!box?.getClientRects().length || box.scrollTop < 1)
      box = owner === document.body ? doc : owner;
    if (
      // Five typical wheel steps. Count distance so trackpad micro-events cannot trigger it.
      box.scrollTop < 550 &&
      !(box === target && box.scrollTop >= 500)
    ) {
      target = null;
      host.remove();
      return;
    }
    if (target === box && host.isConnected) return;
    target = box;
    owner.append(host);
    host.showPopover?.();
    if (reduced.matches) return;
    sound(220);
    const center = "translate(calc(50vw - 52px),-48px)";
    button.animate(
      [
        center + " scale(1.95)",
        center + " scale(.76)",
        center + " scale(1.24)",
        "translate(0) scale(1)",
      ].map((transform) => ({ transform })),
      { duration: 930, easing: "ease-in-out" },
    );
  }
  for (const k of [
    "pointerdown",
    "pointerup",
    "click",
    "dblclick",
    "contextmenu",
    "wheel",
    "touchstart",
    "touchmove",
    "keydown",
    "keyup",
    "submit",
    "beforeinput",
    "cancel",
  ]) {
    window.addEventListener(
      k,
      (e) => {
        if (flight) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      { capture: true, passive: false },
    );
  }
  button.onclick = () => {
    if (!target || flight) return;
    const box = target,
      start = box.scrollTop,
      t = performance.now();
    flight = true;
    host.style.pointerEvents = "auto";
    button.getAnimations().forEach((a) => a.cancel());
    const finish = () => {
      if (!flight) return;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      box.scrollTo({ top: 0, behavior: "instant" });
      flight = false;
      host.style.pointerEvents = "none";
      button.getAnimations().forEach((a) => a.cancel());
      fx.getAnimations().forEach((a) => a.cancel());
      target = null;
      host.remove();
      const dest = box === doc ? document.body : box;
      if (!dest.hasAttribute("tabindex")) {
        dest.tabIndex = -1;
        dest.addEventListener("blur", () => dest.removeAttribute("tabindex"), {
          once: true,
        });
      }
      dest.focus({ preventScroll: true });
      schedule();
    };
    let raf,
      timer = setTimeout(finish, 3650);
    if (reduced.matches) return finish();
    unlock();
    sound(110);
    button.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(.72)" },
        { transform: "scale(1.65) rotate(12deg)" },
        { transform: "translateY(-94px) scale(.05)", opacity: 0 },
      ],
      { duration: 600, fill: "forwards" },
    );
    let burst = false;
    function step(now) {
      const elapsed = now - t;
      if (!box.isConnected || document.hidden) return finish();
      if (elapsed >= 1600 && !burst) {
        burst = true;
        sound(294);
        fx.animate(
          [
            { transform: "scale(.1)", opacity: 0 },
            { transform: "scale(.85) rotate(7deg)", opacity: 0.85 },
            { transform: "scale(2.4) rotate(14deg)", opacity: 0 },
          ],
          1050,
        );
      }
      if (elapsed >= 1870) {
        const p = Math.min(1, (elapsed - 1870) / 1250);
        box.scrollTo({
          top: (start * (1 + Math.cos(Math.PI * p))) / 2,
          behavior: "instant",
        });
        if (p === 1) {
          sound(440);
          return finish();
        }
      }
      raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
  };
  document.addEventListener("focusin", schedule, true);
  scan(document);
  schedule();
})();
