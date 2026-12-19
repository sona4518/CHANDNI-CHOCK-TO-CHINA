// Sunrise • 17-second score and title sequence, built offline from oscillators.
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
    mix.gain.value = 0.8;
    mix.connect(limit).connect(ctx.destination);
    echo.delayTime.value = 0.49;
    room.gain.value = 0.205;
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
      const style = film.dataset.scene;
      if (style !== "dawn") {
        const storm = style === "sentinel";
        const noise = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++)
          samples[i] = Math.random() * 2 - 1;
        for (let onset of [0.15, 4.32, 8.84, 12.8]) {
          if (elapsed > onset + 0.12) continue;
          let t = onset + zero,
            w = ctx.createBufferSource(),
            low = ctx.createBiquadFilter(),
            a = ctx.createGain();
          w.buffer = noise;
          w.loop = true;
          low.type = "lowpass";
          low.frequency.setValueAtTime(storm ? 155 : 530, t);
          low.frequency.exponentialRampToValueAtTime(
            storm ? 420 : 1250,
            t + 0.81,
          );
          a.gain.setValueAtTime(0.0001, t);
          a.gain.linearRampToValueAtTime(storm ? 0.11 : 0.035, t + 0.72);
          a.gain.exponentialRampToValueAtTime(0.0001, t + 2.81);
          w.connect(low).connect(a).connect(mix);
          w.start(t);
          w.stop(t + 2.85);
          if (storm) {
            note(onset, 49, 3, 0.18, 0.035, 0, [1, 0.5, 0.18], 2.5);
            note(onset + 0.32, 73.416, 2, 0.076, 0.07, -0.4, [1, 0.27], 1.42);
          } else
            for (let i = 0; i < 4; i++)
              note(
                onset + i * 0.125,
                [440, 493.88, 587.33, 880][i],
                2.5,
                0.035,
                0.03,
                i * 0.22 - 0.32,
                [1, 0.17, 0.09],
              );
        }
      }
      // D major ninth, a suspended fourth, a low B minor and an open fifth.
      // A long attack leaves room for the bell over the rising sun.
      for (const [at, tonic, third, fifth] of [
        [0, 73.416, 184.997, 220],
        [4.2, 49, 146.832, 196],
        [8.55, 61.735, 146.832, 184.997],
        [12.82, 73.416, 164.814, 220],
      ]) {
        note(at, tonic, 6.9, 0.138, 0.9, 0, [1, 0.35, 0.12, 0.04]);
        note(at + 0.04, tonic * 2, 6.4, 0.059, 1.24, -0.22, [1, 0.18, 0.06]);
        note(at + 0.16, third, 6.88, 0.072, 1.35, 0.24, [1, 0.07]);
        note(at + 0.49, fifth, 5.28, 0.05, 1.45, -0.19, [1, 0.12]);
        note(at + 0.82, third * 2.005, 5.7, 0.018, 1.65, 0.5, [1, 0.05]);
      }
      const tones = [
        220, 246.942, 293.665, 329.628, 369.994, 440, 493.883, 587.33, 659.26,
      ];
      const notes = [
        [0.17, 2],
        [0.91, 5],
        [1.68, 7],
        [2.4, 6],
        [3.82, 4],
        [4.22, 2],
        [5.18, 5],
        [6.03, 6],
        [6.94, 3],
        [7.42, 2],
        [8.59, 1],
        [9.42, 4],
        [10.19, 5],
        [10.92, 7],
        [11.82, 8],
        [12.91, 7],
        [13.58, 5],
        [14.38, 2],
      ];
      notes.forEach(([at, i], n) => {
        note(
          at,
          tones[i],
          3.58,
          0.083,
          0.042,
          n % 2 ? 0.36 : -0.35,
          [1, 0.25, 0.08, 0.028],
          1.002,
        );
        note(
          at + 0.013,
          tones[i] * 2.002,
          1.85,
          0.019,
          0.09,
          n % 2 ? -0.4 : 0.42,
          [1, 0.05],
        );
      });
      for (const [at, i] of [
        [1.9, 4],
        [3.36, 5],
        [4.81, 6],
        [6.12, 5],
        [7.28, 3],
        [8.82, 2],
        [10.2, 4],
        [11.4, 5],
        [12.75, 3],
        [13.89, 2],
      ])
        note(at, tones[i], 3.9, 0.062, 0.41, 0.04, [1, 0.12, 0.015], 0.974);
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
  // Daily use should never force a choice. Exclude the previous opening when storage allows.
  let lastScene;
  function chooseScene() {
    try {
      lastScene = localStorage.getItem("cctc:lastScene") || lastScene;
    } catch {}
    const candidates = ["dawn", "silk", "sentinel"].filter(
      (s) => s !== lastScene,
    );
    lastScene = candidates[Math.floor(Math.random() * candidates.length)];
    try {
      localStorage.setItem("cctc:lastScene", lastScene);
    } catch {}
    return lastScene;
  }
  // A draped gauze mesh, fine curved strands rooted at the temples and chin,
  // and a separate depth field of petals or embers. Faces are always stationary.
  function wind(film, scene) {
    const canvas = film.querySelector("canvas"),
      g = canvas.getContext("2d");
    if (!g) return;
    const silk = scene === "silk",
      start = performance.now();
    const { sin, cos, pow } = Math;
    const frac = (n) => n - Math.floor(n),
      seed = (n) => frac(sin(n * 33.144 + 1) * 3221.73);
    const width = 1672,
      height = 941;
    let last = 0;
    function frame(ms) {
      if (!film.isConnected) return;
      requestAnimationFrame(frame);
      if (document.hidden || ms - last < 31) return;
      last = ms;
      let t = (ms - start) * 0.001,
        w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      let d = Math.min(devicePixelRatio || 1, 7680 / w, 4320 / h);
      if (
        canvas.width !== Math.round(w * d) ||
        canvas.height !== Math.round(h * d)
      ) {
        canvas.width = Math.round(w * d);
        canvas.height = Math.round(h * d);
      }
      const scale = Math.max(w / width, h / height);
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      g.translate(w / 2, 0);
      g.scale(scale, scale);
      g.translate(-width / 2, 0);
      // Edge-anchored sheer silk folds transported away from both sleeves.
      if (silk)
        for (let side of [-1, 1])
          for (let k = 0; k < 4; k++) {
            const path = new Path2D();
            for (let step = 0; step <= 100; step++) {
              let u = step <= 50 ? step / 50 : (100 - step) / 50;
              let phase = 9 * u - 1.11 * t + side + 0.28 * k;
              let x = 836 + side * (270 + u * 690 + k * 11);
              let depth = 22 * sin(phase * 0.6);
              let y =
                610 +
                39 * k -
                150 * u +
                u * (115 * sin(phase * 0.58) + 42 * cos(phase * 1.2)) +
                depth;
              if (step > 50) y += 12 + u * (22 + 20 * sin(phase * 1.5));
              path.lineTo(x, y);
            }
            g.fillStyle = k % 2 ? "rgba(248,84,42,.28)" : "rgba(148,8,9,.29)";
            g.fill(path);
            g.strokeStyle = "rgba(255,187,106,.43)";
            g.lineWidth = 1.3;
            g.stroke(path);
          }
      for (let i = 0; i < (silk ? 72 : 168); i++) {
        let k = seed(i),
          q = seed(i + 205),
          strand = new Path2D();
        let hair = silk || i < 40,
          side = i % 2 === 0 ? 1 : -1;
        for (let s = 0; s <= 26; s++) {
          let u = s / 26,
            phase = t * 1.21 - 6 * u + k * 1.2;
          let x, y;
          if (hair) {
            x = (silk ? 706 : 648) - u * (360 + q * 320);
            y =
              (silk ? 295 : 328) +
              k * 98 +
              u * (59 + k * 203) +
              u * (62 * sin(phase) + 31 * cos(phase * 1.2 + k * 1.2));
          } else if (i < 76) {
            x = 834 + side * (57 + u * (155 + q * 122));
            y =
              465 +
              k * 29 +
              59 * sin(3 * u) -
              u * 32 +
              u * (25 * sin(phase) + 19 * q);
          } else {
            x =
              843 +
              (k - 0.5) * (221 + u * 261) -
              u * u * (114 + 52 * sin(phase) + 36 * cos(phase * 0.75 + q));
            y = 556 + q * 46 + u * (296 + 149 * q);
          }
          strand.lineTo(x, y);
        }
        g.lineWidth = 0.55 + 1.4 * q;
        g.strokeStyle =
          i % 9 === 0
            ? "rgba(255,185,106,.41)"
            : silk
              ? "rgba(44,16,9,.32)"
              : "rgba(16,10,9,.58)";
        g.stroke(strand);
      }
      g.setTransform(d, 0, 0, d, 0, 0);
      for (let i = 1; i < (silk ? 24 : 64); i++) {
        let z = seed(i),
          x = w * frac(seed(i + 31) - t * (0.016 + z * 0.045)),
          y =
            h * frac(seed(i + 102) + (silk ? 1 : -1) * t * (0.015 + z * 0.042));
        if (Math.abs(x / w - 0.5) < 0.14 && y / h < 0.53) continue;
        g.save();
        g.translate(x, y);
        g.rotate(t * z + i);
        g.scale(0.35 + z, 0.35 + z);
        g.fillStyle = silk ? "rgba(165,36,18,.47)" : "rgba(255,189,91,.79)";
        g.beginPath();
        g.ellipse(
          0,
          0,
          silk ? 5 : 2.5,
          0.4 + (silk ? 2 : 1) * Math.abs(cos(i + t)),
          0,
          0,
          7,
        );
        g.fill();
        g.restore();
      }
    }
    requestAnimationFrame(frame);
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
 <div class="dawn" aria-hidden="true">
  <div class="sky-haze"></div><div class="sunrise"></div>
  <div class="valley"></div><div class="drifting"></div><div class="sun-water"></div>
 </div>
 <div class="dawn-type">
   <div class="verse han" lang="zh-Hans">从月光集市到中国</div>
   <div class="verse kana" lang="ja">チャンドニー・チョークから中国へ</div>
   <div class="verse latin" lang="hi-Latn">Chandni Chowk se China tak</div>
 </div>
 <button type="button">Skip <span aria-hidden="true">→</span></button>`;
    const scene = chooseScene();
    film.dataset.scene = scene;
    if (scene !== "dawn")
      film.querySelector(".dawn").outerHTML =
        '<div class="posterLayer" aria-hidden="true"><canvas></canvas></div>';
    // Stagger the glyphs along an arc. Keep words and Japanese units together.
    for (const [n, line] of Array.from(
      film.querySelectorAll(".verse"),
    ).entries()) {
      const title = line.textContent;
      const units =
        n === 2
          ? ["Chandni Chowk", "se China tak"]
          : n === 1
            ? ["チャンドニー・チョーク", "から中国へ"]
            : [title];
      line.setAttribute("aria-label", title);
      line.textContent = "";
      let i = 0;
      for (const unit of units) {
        if (n === 2 && i) line.append(" ");
        const word = document.createElement("span");
        word.className = "phrase";
        word.ariaHidden = "true";
        for (const glyph of Array.from(unit)) {
          const part = document.createElement("span");
          part.textContent = glyph === " " ? "\u00a0" : glyph;
          const x = i++ / (title.length - 1);
          part.style.setProperty("--offset", x * 0.92 + n * 4.45 + 0.38 + "s");
          part.style.setProperty(
            "--delta",
            Math.cos(x * Math.PI) * 0.54 + "em",
          );
          word.append(part);
        }
        line.append(word);
      }
    }
    document.body.append(film);
    if (scene !== "dawn" && !short) wind(film, scene);
    document.documentElement.style.overflow = "hidden";
    const skip = film.querySelector("button");
    film.tabIndex = -1;
    film.focus({ preventScroll: true });
    let fade,
      exiting = false;
    try {
      fade = score(film);
    } catch {
      film.dataset.score = "unavailable";
    }
    const timer = setTimeout(() => finish(false), short ? 3100 : 15100);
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
        early || short ? 280 : 1880,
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
