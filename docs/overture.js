// The crossing • 14-second score and title sequence, built offline from oscillators.
(() => {
  function score(film) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      film.dataset.score = "unsupported";
      return () => {};
    }
    const ctx = new AC();
    const mix = ctx.createGain(),
      echo = ctx.createDelay(1),
      room = ctx.createGain();
    const limit = ctx.createDynamicsCompressor();
    mix.gain.value = 0.72;
    mix.connect(limit).connect(ctx.destination);
    echo.delayTime.value = 0.375;
    room.gain.value = 0.23;
    mix.connect(echo).connect(room).connect(limit);
    room.connect(echo);
    let running = false,
      stopped = false;
    const epoch = performance.now();
    function orchestrate() {
      if (running || stopped || ctx.state !== "running") return;
      running = true;
      film.dataset.score = "playing";
      const elapsed = (performance.now() - epoch) / 1000;
      const zero = ctx.currentTime + 0.04 - elapsed;
      // Late permission joins the current phrase. Never restart a playing film.
      function note(
        t,
        hz,
        len,
        volume,
        attack,
        pan = 0,
        partials = [1, 0.21, 0.06],
        glide = 1,
      ) {
        if (t + len < elapsed + 0.14) return;
        const begin = Math.max(t, elapsed) + zero,
          end = t + zero + len;
        const env = ctx.createGain(),
          side = ctx.createStereoPanner();
        side.pan.value = pan;
        env.gain.setValueAtTime(0.0001, begin);
        env.gain.linearRampToValueAtTime(
          volume,
          Math.min(end - 0.05, begin + attack),
        );
        env.gain.exponentialRampToValueAtTime(0.0001, end);
        env.connect(side).connect(mix);
        partials.forEach((v, i) => {
          const osc = ctx.createOscillator(),
            weight = ctx.createGain();
          weight.gain.value = v;
          const f = hz * (i + 1) * (1 + i * 0.0007);
          osc.frequency.setValueAtTime(f * glide, begin);
          osc.frequency.exponentialRampToValueAtTime(
            f,
            Math.min(end, begin + 0.21),
          );
          osc.connect(weight).connect(env);
          osc.start(begin);
          osc.stop(end + 0.02);
        });
      }
      for (const [at, root] of [
        [0, 73.416],
        [3.1, 98],
        [6.4, 110],
        [9.65, 73.416],
      ]) {
        note(at, root, 5.7, 0.155, 0.76, -0.13);
        note(at, root * 1.5, 5.6, 0.09, 1, 0.2);
        note(at + 0.2, root * 4.006, 4.4, 0.033, 0.95, -0.4, [1, 0.09]);
      }
      const p = [
        293.665, 329.63, 369.994, 440, 493.883, 587.33, 659.26, 739.99,
      ];
      [
        [0.12, 0],
        [0.6, 3],
        [1.06, 4],
        [1.7, 2],
        [2.52, 1],
        [3.14, 0],
        [3.54, 2],
        [3.9, 3],
        [4.25, 5],
        [5.38, 4],
        [5.78, 3],
        [6.5, 1],
        [7.08, 3],
        [7.52, 4],
        [7.93, 6],
        [8.43, 5],
        [9.06, 3],
        [9.72, 0],
        [10.2, 3],
        [10.64, 5],
        [11.07, 7],
        [11.75, 5],
      ].forEach(([at, i], j) =>
        note(
          at,
          p[i],
          2.35,
          0.096,
          0.014,
          j % 2 ? 0.38 : -0.38,
          [1, 0.34, 0.16, 0.075],
          1.003,
        ),
      );
      [
        [2.7, 3],
        [3.55, 5],
        [4.39, 6],
        [5.14, 5],
        [6.52, 4],
        [7.6, 3],
        [8.43, 1],
        [9.75, 0],
      ].forEach(([at, i]) =>
        note(
          at,
          p[i] * 0.999,
          2.85,
          0.066,
          0.26,
          0.07,
          [1, 0.11, 0.024],
          0.978,
        ),
      );
    }
    function wake() {
      if (stopped || (ctx.state === "running" && running)) return;
      ctx
        .resume()
        .then(orchestrate)
        .catch(() => {});
      orchestrate();
    }
    ctx.onstatechange = orchestrate;
    ["pointerdown", "keydown", "touchend"].forEach((k) =>
      film.addEventListener(k, wake),
    );
    wake();
    return function fade() {
      stopped = true;
      ctx.onstatechange = null;
      mix.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.09);
      room.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1);
      setTimeout(() => ctx.close().catch(() => {}), 540);
    };
  }
  window.cctcOpening = function (japan) {
    if (document.querySelector(".film")) return;
    const short = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const film = document.createElement("div");
    const origin = document.activeElement;
    const scroll = document.documentElement.style.overflow;
    film.className = "film crossing" + (japan ? " east" : "");
    film.setAttribute("role", "dialog");
    film.setAttribute("aria-modal", "true");
    film.setAttribute("aria-label", "Chandni Chowk to China • opening");
    film.innerHTML = `
      <div class="panorama"></div><div class="low-cloud"></div>
      <svg class="flight" viewBox="0 0 800 340" aria-hidden="true">
        <path pathLength="1" d="M25 229Q230 -76 506 80T785 105" fill="none" stroke="#ffe9b2" stroke-width=".8"/>
        <circle cx="25" cy="229" r="3" fill="#ffdc89"/><circle cx="785" cy="105" r="3" fill="#ffdc89"/>
        <g class="fold"><path d="M-35 3L-5 5L30 -13L35 -9L29 -10L4 12Z" fill="#ffc073"/>
        <path d="M-10 8L-31 -23L5 9L-6 18Z" fill="#fff2ce"/><path d="M-10 8L8 -28L4 11L-6 18Z" fill="#fff9ed"/>
        <path d="M-10 8L8 -28L-4 10Z" fill="#c04e32"/></g>
      </svg>
      <div class="stamp" aria-hidden="true">学<br>行</div>
      <div class="verse origin">Delhi <i></i> ${japan ? "Tokyo" : "Beijing"}</div>
      <div class="verse latin">Chandni Chowk <em>to</em> China</div>
      <div class="verse han" lang="zh">从月光集市到中国</div>
      <div class="verse coda">${japan ? "学びの旅へ" : "学无止境"}<span>${japan ? "The journey continues in Japan" : "There is no end to learning"}</span></div>
      <button type="button">Skip <span aria-hidden="true">→</span></button>
      <div class="running-ink"></div>`;
    for (let i = 0; i < 13; i++) {
      const petal = document.createElement("i");
      petal.className = "crossing-petal";
      petal.style.cssText =
        "left:" +
        ((i * 47) % 120) +
        "%;animation-delay:-" +
        ((i * 1.73) % 11) +
        "s;animation-duration:" +
        (8 + (i % 6)) +
        "s";
      film.append(petal);
    }
    document.body.append(film);
    document.documentElement.style.overflow = "hidden";
    const skip = film.querySelector("button");
    skip.focus({ preventScroll: true });
    let fade,
      exiting = false;
    try {
      fade = score(film);
    } catch {
      film.dataset.score = "unavailable";
    }
    const timer = setTimeout(() => finish(false), short ? 3100 : 12600);
    function finish(early) {
      if (exiting) return;
      exiting = true;
      clearTimeout(timer);
      fade?.();
      film.classList.add("dissolving");
      if (early || short) film.style.transitionDuration = "260ms";
      setTimeout(
        () => {
          film.remove();
          document.documentElement.style.overflow = scroll;
          if (origin?.isConnected && document.activeElement === document.body)
            origin.focus({ preventScroll: true });
          document.dispatchEvent(new Event("film-end"));
        },
        early || short ? 280 : 1450,
      );
    }
    skip.onclick = () => finish(true);
    film.onkeydown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        finish(true);
      }
      if (e.key === "Tab") {
        e.preventDefault();
        skip.focus();
      }
    };
  };
})();
