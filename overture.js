// Sunrise • 17-second score and title sequence, built offline from oscillators.
(() => {
  function recorded(film) {
    const audio = new Audio("opening-"+film.dataset.scene+".mp3");
    const prompt = film.querySelector(".filmAudio");
    const epoch = performance.now();
    let ended = false;
    function play(){
      if(ended)return;
      if(audio.readyState>0)audio.currentTime=(performance.now()-epoch)/1000;
      audio.play().then(()=>{
        if(ended)return;
        film.dataset.score="playing";
        prompt.hidden=true;
      }).catch(()=>{if(!ended){film.dataset.score="tap";prompt.hidden=false}});
    }
    film.dataset.score="recorded";
    prompt.onclick=play;
    prompt.hidden=true;
    play();
    return ()=>{ended=true;audio.pause();audio.removeAttribute("src");audio.load()};
  }
  function score(film) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return recorded(film);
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
      const prompt = film.querySelector(".filmAudio");
      if (prompt === document.activeElement) film.querySelector("button").focus();
      prompt.hidden = true;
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
    const prompt = film.querySelector(".filmAudio");
    prompt.hidden = ctx.state === "running";
    prompt.onclick = wake;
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
    const scenes = ["dawn", "silk", "sentinel"];
    let bag;
    try { bag = JSON.parse(localStorage.getItem("cctc:filmQueue")); } catch {}
    if (!Array.isArray(bag) || !bag.length || bag.length > 2 ||
        new Set(bag).size !== bag.length || bag.some(s => !scenes.includes(s) || s === lastScene)) {
      bag = scenes.slice();
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag[0] === lastScene) [bag[0], bag[1]] = [bag[1], bag[0]];
    }
    lastScene = bag.shift();
    try { localStorage.setItem("cctc:filmQueue", JSON.stringify(bag)); } catch {}
    try {
      localStorage.setItem("cctc:lastScene", lastScene);
    } catch {}
    return lastScene;
  }
  // One continuous textured surface. Fixed roots, inertial wind response and
  // neighbouring springs transport a gust down the hair and folds.
  function wind(film, scene) {
    const canvas = film.querySelector("canvas"),
      silk = scene === "silk";
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!gl) {
      canvas.hidden = true;
      return;
    }
    const pic = new Image();
    canvas.style.visibility = "hidden";
    pic.onload = () => {
      if (!film.isConnected) return;
      const program = gl.createProgram();
      function compile(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
          throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      }
      compile(
        gl.VERTEX_SHADER,
        "attribute vec2 uv;attribute vec3 pos;uniform vec2 scale;varying vec2 tex;varying float light;void main(){tex=uv;float w=1.0-pos.z/2200.0;vec2 screen=(pos.xy-vec2(836.,470.5))/vec2(836.,470.5);gl_Position=vec4(screen.x*scale.x,-screen.y*scale.y+(1.0-scale.y)*w,0.,w);light=1.+pos.z*.003;}",
      );
      compile(
        gl.FRAGMENT_SHADER,
        "precision mediump float;uniform sampler2D art;varying vec2 tex;varying float light;void main(){gl_FragColor=vec4(texture2D(art,tex).rgb*light,1.);}",
      );
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      gl.useProgram(program);
      const mesh = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, mesh);
      for (const loc of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, loc, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
      const cols = 192,
        rows = 112,
        stride = cols + 1,
        count = stride * (rows + 1);
      const uv = new Float32Array(2 * count),
        pos = new Float32Array(3 * count),
        ids = [],
        nodes = [];
      const clamp = (t) => Math.max(0, Math.min(1, t)),
        smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
      for (let j = 0, n = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++, n++) {
          const x = (1672 * i) / cols,
            y = (941 * j) / rows,
            X = Math.abs(x - 836);
          uv[n * 2] = i / cols;
          uv[n * 2 + 1] = j / rows;
          pos[n * 3] = x;
          pos[n * 3 + 1] = y;
          if (i < cols && j < rows)
            ids.push(n, n + 1, n + stride, n + 1, n + stride + 1, n + stride);
          const edge = smooth(Math.min(x, 1672 - x, y, 941 - y) / 85);
          if (!edge) continue;
          const bell = (v, w) => Math.exp(-(v * v) / (w * w));
          let a = 0,
            b = 0,
            c = 0,
            delay = 0;
          if (silk) {
            const distance = smooth((714 - x) / 540);
            const locks =
              distance *
              bell(y - (350 + distance * 88), 156) *
              smooth((698 - x) / 67) *
              smooth((y - 179) / 96);
            const wing = smooth((X - 270) / 390) * bell(y - 570, 206);
            const sleeve = smooth((X - 108) / 300) * smooth((y - 490) / 300);
            const veil = smooth((y - 315) / 115) * wing;
            a = 9 * locks + 11 * sleeve + 5 * veil;
            b = 28 * locks + 24 * veil + 9 * sleeve;
            c = 8 * locks + 20 * veil + 14 * sleeve;
            delay = X / 177 + y / 305;
          } else {
            const beard =
              smooth((y - 446) / 350) *
              bell(X, Math.max(46, 105 - (y - 480) * 0.14)) *
              smooth((896 - y) / 85);
            const tip =
              bell(X - (64 + 0.32 * (y - 380)), 17) *
              smooth((y - 374) / 90) *
              smooth((528 - y) / 68);
            const temples = bell(X - 212, 50) * bell(y - 337, 113);
            a = 18 * beard + 3 * tip + 4 * temples;
            b = 2 * beard + 2 * tip + 4 * temples;
            c = 6 * beard + 2 * tip;
            delay = (y - 380) / 168 + X / 160;
          }
          if ((a + b) * edge < 0.06) continue;
          nodes.push({
            n,
            x,
            y,
            a: a * edge,
            b: b * edge,
            c: c * edge,
            delay,
            v: 0,
            u: 0,
          });
        }
      const buffer = (name, width, arr, usage) => {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, arr, usage);
        const attr = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(attr);
        gl.vertexAttribPointer(attr, width, gl.FLOAT, false, 0, 0);
        return buf;
      };
      const fixed = buffer("uv", 2, uv, gl.STATIC_DRAW),
        dynamic = buffer("pos", 3, pos, gl.DYNAMIC_DRAW);
      const idx = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx);
      gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        new Uint16Array(ids),
        gl.STATIC_DRAW,
      );
      const scale = gl.getUniformLocation(program, "scale"),
        travel = new Float32Array(count);
      // Solve distances in camera space on the existing portrait surface.
      // Pin the face and roots. Shear links prevent folds from inverting.
      const rest = pos.slice(),
        movable = new Float32Array(count),
        links = [];
      for (const p of nodes) movable[p.n] = Math.min(1, (p.a + p.b) / 8);
      for (let n = 0; n < count; n++) {
        const i = n % stride,
          j = Math.floor(n / stride);
        for (const [di, dj] of [
          [1, 0],
          [0, 1],
          [1, 1],
          [-1, 1],
          [2, 0],
          [0, 2],
        ]) {
          if (i + di < 0 || i + di > cols || j + dj > rows) continue;
          const m = n + di + stride * dj,
            w = movable[n] + movable[m];
          if (!w) continue;
          const a = n * 3,
            b = m * 3;
          const length = Math.hypot(
            rest[a] - rest[b],
            rest[a + 1] - rest[b + 1],
          );
          links.push({
            a,
            b,
            length,
            u: movable[n] / w,
            v: movable[m] / w,
            stiffness:
              Math.max(Math.abs(di), dj) === 2 ? 0.12 : di && dj ? 0.28 : 0.65,
          });
        }
      }
      function constrain() {
        for (let pass = 0; pass < 3; pass++)
          for (const { a, b, length, u, v, stiffness } of links) {
            const x = pos[b] - pos[a],
              y = pos[b + 1] - pos[a + 1],
              z = pos[b + 2] - pos[a + 2];
            const dist = Math.sqrt(x * x + y * y + z * z) || 1;
            const correction = (1 - length / dist) * stiffness;
            pos[a] += x * correction * u;
            pos[a + 1] += y * correction * u;
            pos[a + 2] += z * correction * u;
            pos[b] -= x * correction * v;
            pos[b + 1] -= y * correction * v;
            pos[b + 2] -= z * correction * v;
          }
      }
      let start = performance.now(),
        last = 0;
      canvas.addEventListener("webglcontextlost", () => {
        canvas.style.visibility = "hidden";
      });
      function frame(now) {
        if (!film.isConnected || gl.isContextLost()) {
          gl.deleteTexture(mesh);
          for (let b of [fixed, dynamic, idx]) gl.deleteBuffer(b);
          gl.deleteProgram(program);
          return;
        }
        requestAnimationFrame(frame);
        if (
          document.hidden ||
          now - last < 30 ||
          !canvas.clientWidth ||
          !canvas.clientHeight
        )
          return;
        const dt = last ? Math.min(0.04, (now - last) / 1000) : 0.016,
          t = (now - start) / 1000;
        last = now;
        const density = Math.min(
          devicePixelRatio || 1,
          2560 / canvas.clientWidth,
          1600 / canvas.clientHeight,
        );
        let w = Math.round(canvas.clientWidth * density),
          h = Math.round(canvas.clientHeight * density);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        let ratio = Math.max(w / 1672, h / 941);
        gl.uniform2f(scale, (ratio * 1672) / w, (ratio * 941) / h);
        for (let p of nodes) {
          let n = p.n,
            pressure =
              0.75 * Math.sin(t * 1.38 - p.delay) +
              0.27 * Math.cos(t * 0.8 - 0.53 * p.delay) +
              0.13 * Math.sin(2.2 * t - p.delay * 1.6);
          let restoring =
            travel[n - 1] +
            travel[n + 1] +
            travel[n - stride] +
            travel[n + stride] -
            4 * p.u;
          p.v += dt * (21 * (pressure - p.u) - 7 * p.v + 12 * restoring);
        }
        for (let p of nodes) {
          p.u += dt * p.v;
          travel[p.n] = p.u;
          let k = p.n * 3;
          pos[k] = p.x + p.a * p.u;
          pos[k + 1] = p.y + p.b * (0.75 * p.u + 0.16 * p.v);
          pos[k + 2] = p.c * p.u;
        }
        constrain();
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
        gl.drawElements(gl.TRIANGLES, ids.length, gl.UNSIGNED_SHORT, 0);
        canvas.style.visibility = "visible";
      }
      canvas.dataset.surface = scene;
      requestAnimationFrame(frame);
    };
    pic.src = scene + ".png";
  }

  // Both renderers follow the same timeline, including when a network stalls.
  function startLake(film) {
    const epoch = performance.now();
    const holder = film.querySelector(".dawn");
    const elapsed = () => (performance.now() - epoch) / 1000;
    const active = () =>
      film.isConnected && !film.classList.contains("dissolving");
    function draw() {
      if (!active() || holder.querySelector("canvas")) return;
      try {
        window.paintDawn(film, epoch);
      } catch (e) {
        console.warn("Using painted sunrise", e);
      }
      film.dataset.camera = holder.querySelector("canvas") ? "live" : "still";
    }
    if (
      film.clientWidth < film.clientHeight ||
      navigator.connection?.saveData ||
      navigator.onLine === false
    ) {
      draw();
      return;
    }
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:1;opacity:0;transition:opacity .35s";
    holder.append(video);
    let failed = false,
      delayed,
      fade,
      timeout;
    function release() {
      clearTimeout(delayed);
      clearTimeout(fade);
      clearTimeout(timeout);
      video.onplaying = video.onerror = video.onwaiting = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
      video.remove();
    }
    function fallback() {
      if (failed || !active()) return;
      failed = true;
      release();
      draw();
    }
    function buffer() {
      clearTimeout(delayed);
      delayed = setTimeout(() => {
        if (!active() || failed) return;
        clearTimeout(fade);
        draw();
        if (holder.querySelector("canvas")) video.style.opacity = "0";
      }, 360);
    }
    video.onerror = fallback;
    video.onwaiting = buffer;
    let lastSeek = -10;
    video.onplaying = () => {
      if (!active() || failed) return;
      const t = elapsed();
      if (
        t > lastSeek + 1.5 &&
        Math.abs(video.currentTime - t) > 0.45 &&
        video.seekable.length &&
        video.seekable.end(video.seekable.length - 1) > t
      ) {
        lastSeek = t;
        video.currentTime = t;
        return;
      }
      clearTimeout(delayed);
      clearTimeout(timeout);
      clearTimeout(fade);
      video.style.opacity = "1";
      film.dataset.camera = "film";
      fade = setTimeout(() => holder.querySelector("canvas")?.remove(), 400);
    };
    buffer();
    timeout = setTimeout(fallback, 9500);
    const packed =
      ["file:", "capacitor:"].includes(location.protocol) ||
      ["cctc.invalid", "appassets.androidplatform.net"].includes(
        location.hostname,
      );
    video.src = packed ? "lake.mp4" : "lake-web.mp4";
    video.play().catch(fallback);
    return release;
  }
  window.cctcAfterOpening = function(run) {
    if (document.querySelector(".film")) document.addEventListener("film-end", run, { once:true });
    else run();
  };
  window.cctcOpening = function (japan, calm = false) {
    if(window.StudyHealth?.recovering)return;
    if (document.querySelector(".film")) return;
    const short = calm || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const film = document.createElement("dialog");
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
   <div class="verse latin" lang="en">Chandni Chowk to China</div>
 </div>
 <button type="button">Skip <span aria-hidden="true">→</span></button>
 <button class="filmAudio" type="button" hidden>♪ Enable sound</button>`;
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
          ? ["Chandni Chowk", "to China"]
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
    film.showModal();
    film.oncancel = e => { e.preventDefault(); finish(true); };
    let stopLake;
    if (!short && scene === "dawn") {
      try {
        stopLake = startLake(film);
      } catch (e) {
        console.warn("Using painted sunrise", e);
      }
    } else if (!short) {
      try { wind(film, scene); } catch { /* retain the portrait */ }
    }
    document.documentElement.style.overflow = "hidden";
    const skip = film.querySelector("button");
    film.tabIndex = -1;
    film.focus({ preventScroll: true });
    let fade,
      exiting = false;
    try {
      fade = score(film);
    } catch {
      try { fade=recorded(film); } catch { film.dataset.score = "unavailable"; }
    }
    const timer = setTimeout(() => finish(false), short ? 3100 : 15100);
    function finish(early) {
      if (exiting) return;
      exiting = true;
      clearTimeout(timer);
      // A failed audio device must never leave a modal over the app.
      try { fade?.(); } catch (error) { console.warn("Opening audio cleanup",error); }
      film.classList.add("dissolving");
      if (early || short) film.style.transitionDuration = "260ms";
      setTimeout(
        () => {
          try { stopLake?.(); } catch (error) { console.warn("Opening video cleanup",error); }
          try { film.close(); } catch (error) { console.warn("Opening dialog cleanup",error); }
          film.remove();
          document.documentElement.style.overflow = scroll;
          if (origin?.isConnected && document.activeElement === document.body) {
            try { origin.focus({ preventScroll: true }); } catch { /* detached host */ }
          }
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
        const sound = film.querySelector(".filmAudio");
        if (document.activeElement === skip && !sound.hidden) sound.focus();
        else skip.focus();
      }
    };
  };
})();
