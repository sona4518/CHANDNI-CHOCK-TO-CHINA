// One return control for document, modal and nested scroll surfaces.
(() => {
  const host = document.createElement("div");
  host.setAttribute("popover", "manual");
  host.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;background:transparent;border:0;overflow:hidden;pointer-events:none;z-index:2147483646";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
button{position:absolute;bottom:max(22px,env(safe-area-inset-bottom));left:max(18px,env(safe-area-inset-left));pointer-events:auto;cursor:pointer;width:66px;height:70px;border-radius:34px 34px 19px 19px;background:radial-gradient(ellipse at 24% 0%,#21827b,#063945 68%,#052432);border:1px solid #f4ce8e;box-shadow:0 8px 22px #012b3c52,inset 0 0 0 4px #043641,inset 0 0 0 5px #ebcd8a69;color:#ffe8bb;font:650 10px system-ui;letter-spacing:.18em;touch-action:manipulation;isolation:isolate;overflow:hidden}
button:before{content:"";position:absolute;inset:0;background:linear-gradient(120deg,transparent 28%,#ffefc544 45%,transparent 65%);transform:translateX(-105%);z-index:-1}
@media(prefers-reduced-motion:no-preference){button:hover:before{transform:translateX(105%);transition:transform .65s}}
button:focus-visible{outline:3px solid #f1a844;outline-offset:4px}
svg{display:block;width:42px;margin:0 auto 1px}
i{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 8% 105%,#ffe6a599,transparent 45%),linear-gradient(175deg,transparent 28%,#52ddd427 55%,#fff6c859 61%,transparent 64%);mask-image:linear-gradient(90deg,#000,transparent 95%)}
em{position:absolute;bottom:64px;left:50px;display:block;width:4px;height:22px;opacity:0;border-radius:100% 0;background:linear-gradient(#fff8c5,#ffaf5366);box-shadow:0 0 10px #fbb35069}
</style><i></i><button type="button" aria-label="Back to top" title="Back to top"><svg viewBox="0 0 48 35" aria-hidden="true"><circle cx="24" cy="13" r="9" fill="#ffce82"/><path d="M1 13 21 20 24 9 27 20 47 13 29 25 24 31 19 25Z" fill="#fff1ce" stroke="#104457" stroke-width="1.3"/><path d="M4 30Q15 26 22 33M44 30Q33 26 26 33" fill="none" stroke="#a7e3d4"/></svg>TOP</button>`;
  const sparks = Array.from({ length: 18 }, () =>
    root.appendChild(document.createElement("em")),
  );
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
  const calm = () =>
    reduced.matches || document.body.dataset.motion === "false";
  function sound(base) {
    if (
      audio?.state !== "running" ||
      calm() ||
      window.studioUI?.settings?.returnSound === false ||
      document.querySelector("#bulletinAudio:not([hidden])")
    )
      return;
    try {
      // Soft struck bronze and a delayed fifth. No upward oscillator sweep.
      const level = base === 220 ? 0.024 : 0.041;
      for (const [ratio, volume, offset, decay] of [
        [1, 1, 0, 0.99],
        [2.007, 0.36, 0, 0.66],
        [3.02, 0.1, 0, 0.44],
        [1.498, 0.44, 0.095, 1.05],
        [2.996, 0.09, 0.15, 0.76],
        [1, 0.09, 0.24, 1.1],
      ]) {
        const o = audio.createOscillator(),
          g = audio.createGain(),
          t = audio.currentTime + offset;
        o.frequency.value = base * ratio;
        g.gain.setValueAtTime(0.00001, t);
        g.gain.linearRampToValueAtTime(level * volume, t + 0.022);
        g.gain.exponentialRampToValueAtTime(0.00001, t + decay);
        o.connect(g).connect(audio.destination);
        o.start(t);
        o.stop(t + decay + 0.01);
      }
    } catch {}
  }
  // One input gesture can produce dozens of compositor scroll events.
  const progress = new WeakMap();
  let token = 0,
    lastWheel = -Infinity,
    inputAt = -Infinity,
    inputPath = [],
    touchY;
  function begin(e) {
    if (flight) return;
    inputPath = e.composedPath();
    inputAt = performance.now();
    token++;
  }
  function listen(name, cb) {
    window.addEventListener(name, cb, { passive: true, capture: true });
  }
  listen("wheel", (e) => {
    if (e.ctrlKey || e.deltaY <= 0 || Math.abs(e.deltaX) > e.deltaY) return;
    const now = performance.now();
    // Small, closely spaced pixel deltas belong to the same touchpad flick.
    if (
      now - lastWheel > 165 ||
      (now - lastWheel > 70 && (e.deltaMode !== 0 || Math.abs(e.deltaY) >= 90))
    )
      begin(e);
    lastWheel = now;
  });
  listen("touchstart", (e) => {
    touchY = e.touches.length === 1 ? e.touches[0].clientY : null;
  });
  listen("touchmove", (e) => {
    if (
      touchY != null &&
      e.touches.length === 1 &&
      touchY - e.touches[0].clientY > 9
    ) {
      begin(e);
      touchY = null;
    }
  });
  listen("keydown", (e) => {
    if (
      !e.repeat &&
      !e.shiftKey &&
      ["ArrowDown", "PageDown", " "].includes(e.key)
    )
      begin(e);
  });
  listen("pointerdown", (e) => {
    if (
      e.pointerType === "mouse" &&
      (e.clientX >= document.documentElement.clientWidth ||
        e.offsetX >= e.target.clientWidth)
    )
      begin(e);
  });
  function track(box) {
    const y = box.scrollTop;
    const state = progress.get(box) || { steps: 0, y: 0 };
    if (y <= 1 || (y < 80 && y < state.y && state.steps >= 12)) {
      progress.delete(box);
      return;
    }
    if (
      y > state.y &&
      state.token !== token &&
      performance.now() - inputAt < 450 &&
      (box === doc || inputPath.includes(box))
    ) {
      state.steps++;
      state.token = token;
    }
    state.y = y;
    progress.set(box, state);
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
        track(box);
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
      if (!d.isConnected || d.matches("dialog:not([open])")) {
        progress.delete(parents.get(d));
        parents.delete(d);
      }
    let box = parents.get(owner);
    // Skip geometry reads after mutations until scrolling could reveal TOP.
    if (!target && (progress.get(box)?.steps || 0)<12 &&
        (progress.get(owner === document.body ? doc : owner)?.steps || 0)<12) return;
    if (!box?.getClientRects().length || box.scrollTop < 1)
      box = owner === document.body ? doc : owner;
    if (
      (progress.get(box)?.steps || 0) < 12 ||
      box.scrollTop <
        (box === target ? 80 : Math.min(400, box.clientHeight * 0.72))
    ) {
      target = null;
      host.remove();
      return;
    }
    if (target === box && host.isConnected) return;
    target = box;
    owner.append(host);
    host.showPopover?.();
    if (calm()) return;
    sound(220);
    const center = "translate(calc(50vw - 52px),-48px)";
    button.animate(
      [
        center + " scale(1.38)",
        center + " scale(.95)",
        "translate(calc(34vw - 40px), -68px) scale(1.1)",
        "translate(0) scale(1)",
      ].map((transform, i) => ({ transform, opacity: i === 0 ? 0 : 1 })),
      { duration: 960, easing: "cubic-bezier(.24,.7,.24,1)" },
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
      progress.delete(box);
      for (const leaf of sparks)
        leaf.getAnimations().forEach((a) => a.cancel());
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
    if (calm()) return finish();
    // Defer audio device startup to an explicit return-to-top gesture.
    if (window.studioUI?.settings?.returnSound !== false) unlock();
    sound(146.83);
    button.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(.91)" },
        { transform: "scale(1.21) translateY(-10px)" },
        { transform: "translateY(-86px) scale(.48)", opacity: 0 },
      ],
      { duration: 600, fill: "forwards" },
    );
    let burst = false;
    function step(now) {
      const elapsed = now - t;
      if (!box.isConnected || document.hidden) return finish();
      if (elapsed >= 1600 && !burst) {
        burst = true;
        sound(293.66);
        fx.animate(
          [
            { transform: "translateY(65%)", opacity: 0 },
            { transform: "translateY(0)", opacity: 0.78 },
            { transform: "translateY(-85%)", opacity: 0 },
          ],
          { duration: 1200, easing: "ease-out" },
        );
        sparks.forEach((leaf, i) => {
          const x = 7 + ((i * 31) % 72),
            y = 46 + ((i * 17) % 58);
          leaf.animate(
            [
              { transform: "scale(.3)", opacity: 0 },
              {
                transform:
                  "translate(" +
                  x * 0.42 +
                  "vw,-" +
                  y * 0.28 +
                  "vh) rotate(42deg)",
                opacity: 0.85,
              },
              {
                transform:
                  "translate(" +
                  x +
                  "vw,-" +
                  y +
                  "vh) rotate(155deg) scale(.45)",
                opacity: 0,
              },
            ],
            {
              duration: 880 + i * 21,
              delay: (i % 6) * 30,
              easing: "cubic-bezier(.2,.53,.5,1)",
            },
          );
        });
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
