(() => {
  const { row, choose, field, pref, savePref, input } = trip;
  const still = () =>
    !studioUI.settings.motion ||
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    campus.low();
  campus.celebrate = (m) => {
    if (still()) return;
    for (let i = 0; i < 30; i++) {
      const petal = el("i", "", "confetti");
      petal.style.left = Math.random() * 95 + "%";
      m.append(petal);
      petal.animate(
        [
          { translate: "0 0", rotate: "0deg" },
          { translate: "45px 75vh", rotate: i * 62 + "deg", opacity: 0 },
        ],
        { duration: 1450 + i * 31 },
      ).onfinish = () => petal.remove();
    }
  };
  window.openGarden = () => {
    const { modal, content } = campus.space("Sanctuary", "sanctuary"),
      card = el("div", "", "lake"),
      canvas = el("canvas"),
      three = el("div"),
      controls = row(),
      timer = el("b"),
      goal = input("text", pref("goal", "")),
      minutes = choose(["5", "15", "25", "45", "60"], "25"),
      cat = btn("", ""),
      note = el("p"),
      mode = choose(
        [
          "Koi garden",
          "Lantern night",
          "Cherry blossom",
          "Snow window",
          "Rain window",
          "3D study room",
        ],
        pref("scene", "Koi garden"),
      ),
      weather = el("small");
    goal.maxLength = 120;
    goal.ariaLabel = "Focus goal";
    goal.placeholder = "One thing to finish";
    goal.oninput = () => savePref("goal", goal.value);
    cat.className = "pet";
    cat.ariaLabel = "Visit your study cat";
    cat.innerHTML =
      '<svg viewBox="0 0 100 85"><path d="M15 49L11 5L35 19Q50 14 65 19L89 5L85 49Q94 77 50 79Q6 77 15 49Z" fill="#ffedce" stroke="#61372a" stroke-width="3"/><path d="M17 11L32 22L19 32M82 11L70 22L82 32" fill="#e88773"/><path d="M27 40Q32 47 38 40M62 40Q68 47 73 40M41 51Q46 59 50 51Q54 59 59 51M22 53L4 49M78 53L96 49M22 58L4 62M78 58L96 62" fill="none" stroke="#412724" stroke-width="3" stroke-linecap="round"/></svg>';
    let visits = pref("visits", 0);
    cat.onclick = () => {
      savePref("visits", ++visits);
      note.textContent =
        [
          "Stretch your paws. Then one more word.",
          "No thesis was ever written in a single nap.",
          "Your next deadline is not a scratching post.",
          "今天加油！ You’ve got this.",
        ][visits % 4] +
        "   ·   " +
        visits +
        " pets";
    };
    card.append(three, canvas, cat, timer);
    const reset = () => {
      end = 0;
      minutes.disabled = false;
      left = Number(minutes.value) * 60;
      start.textContent = "Start focus";
      tick();
    };
    let left = 1500,
      end = 0;
    const tick = () => {
      if (end) {
        left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        if (!left) {
          end = 0;
          note.textContent = "Session complete. Time to rest.";
          savePref("sessions", pref("sessions", 0) + 1);
          campus.celebrate(modal);
          start.textContent = "New session";
          minutes.disabled = false;
        }
      }
      timer.textContent =
        String(Math.floor(left / 60)).padStart(2, "0") +
        ":" +
        String(left % 60).padStart(2, "0");
    };
    const start = btn(
      "Start focus",
      () => {
        if (end) {
          tick();
          end = 0;
          start.textContent = "Resume";
        } else {
          if (!left) reset();
          end = Date.now() + left * 1000;
          start.textContent = "Pause";
          minutes.disabled = true;
        }
      },
      "solid",
    );
    minutes.onchange = reset;
    reset();
    const interval = setInterval(tick, 500);
    controls.append(
      field("Scene", mode),
      field("Minutes", minutes),
      start,
      btn("Reset", reset),
      btn("Music", () => studioUI.open("Music")),
    );
    content.append(
      el(
        "small",
        "静   /   SANCTUARY   •   " +
          pref("sessions", 0) +
          " sessions completed",
      ),
      el("h2", "A little breathing room"),
      card,
      weather,
      goal,
      controls,
      note,
    );
    note.textContent =
      "Keep Sanctuary open during this timer. Tap your study companion for a break.";
    const c = canvas.getContext("2d"),
      dots = Array.from({ length: 88 }, () => [
        Math.random(),
        Math.random(),
        Math.random(),
      ]),
      fish = Array.from({ length: 7 }, (_, i) => ({
        x: 0.23 + 0.53 * Math.random(),
        y: 0.3 + 0.45 * Math.random(),
        dir: i,
        phase: i * 5,
      }));
    let target = null,
      frame,
      last = 0,
      t = 0,
      dispose = () => {},
      serial = 0;
    function draw(now) {
      if (!modal.open) return;
      if (!still() && mode.selectedIndex !== 5)
        frame = requestAnimationFrame(draw);
      if (document.hidden || (now - last < 32 && !still())) return;
      last = now;
      t += 0.034;
      let w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      c.clearRect(0, 0, w, h);
      const scene = mode.selectedIndex;
      if (!scene) {
        if (target) {
          const f = (Date.now() - target.when) / 4500;
          c.strokeStyle = "#fff9";
          c.beginPath();
          c.arc(target.x * w, target.y * h, 6 + f * 34, 0, 7);
          c.stroke();
          if (f > 1) target = null;
        }
        for (const a of fish) {
          const angle = Math.atan2(
            (target ? target.y : 0.52 + Math.sin(t * 0.25 + a.phase) * 0.3) -
              a.y,
            (target ? target.x : 0.52 + Math.cos(t * 0.3 + a.phase) * 0.34) -
              a.x,
          );
          a.dir += Math.sin(angle - a.dir) * 0.1;
          a.x += Math.cos(a.dir) * 0.0017;
          a.y += Math.sin(a.dir) * 0.0027;
          c.save();
          c.translate(a.x * w, a.y * h);
          c.rotate(a.dir);
          c.scale(w < 500 ? 0.75 : 1, w < 500 ? 0.75 : 1);
          c.shadowColor = "#102537a6";
          c.shadowBlur = 5;
          c.shadowOffsetY = 6;
          c.fillStyle = a.phase % 2 ? "#fef2ce" : "#ed763d";
          c.beginPath();
          c.ellipse(0, 0, 22, 8, 0, 0, 7);
          c.fill();
          c.shadowBlur = 0;
          c.shadowOffsetY = 0;
          c.beginPath();
          c.moveTo(-13, 0);
          let d = Math.sin(t * 5 + a.phase) * 6;
          c.lineTo(-35, d - 8);
          c.lineTo(-31, d);
          c.lineTo(-35, d + 8);
          c.fill();
          c.fillStyle = a.phase % 2 ? "#d94520" : "#fff4ce";
          for (let x of [-8, 9]) {
            c.beginPath();
            c.ellipse(x, 1, 5, 6, 0.7, 0, 7);
            c.fill();
          }
          c.fillStyle = "#301218";
          c.fillRect(15, -4, 2, 2);
          c.restore();
        }
      } else
        for (let i = 0; i < (scene === 1 ? 14 : dots.length); i++) {
          const [x, y, v] = dots[i];
          c.save();
          c.translate(
            (x * w + Math.sin(t + v * 10) * 15 + w) % w,
            ((((y +
              t *
                (scene === 1 ? -0.035 : scene === 4 ? 0.74 : 0.08) *
                (v + 0.4)) %
              1) +
              1) %
              1) *
              h,
          );
          c.fillStyle = ["", "#ffab52", "#ffbfce", "#fff", "#b4d9f999"][scene];
          if (scene === 1) {
            c.shadowBlur = 20;
            c.shadowColor = "#ff4d21";
            c.fillRect(-7, -9, 15, 18);
            c.fillStyle = "#ffe2aa";
            c.fillRect(-5, -2, 11, 10);
          } else if (scene === 4) c.fillRect(0, 0, 1, 22);
          else {
            c.beginPath();
            c.ellipse(0, 0, scene === 2 ? 5 : 2, 2, t + v * 20, 0, 7);
            c.fill();
          }
          c.restore();
        }
    }
    canvas.onpointerdown = (e) => {
      const b = canvas.getBoundingClientRect();
      target = {
        x: (e.clientX - b.left) / b.width,
        y: (e.clientY - b.top) / b.height,
        when: Date.now(),
      };
      if (still()) draw(performance.now());
    };
    mode.onchange = async () => {
      const token = ++serial;
      savePref("scene", mode.value);
      dispose();
      dispose = () => {};
      cancelAnimationFrame(frame);
      card.dataset.scene = mode.selectedIndex;
      canvas.hidden = mode.selectedIndex === 5;
      weather.textContent =
        mode.selectedIndex === 0
          ? "Tap the pond to draw the koi closer."
          : mode.value;
      if (mode.selectedIndex !== 5) {
        draw(performance.now() + 60);
        return;
      }
      weather.textContent = "Preparing your desk…";
      try {
        await campus.script("three.min.js");
        if (serial !== token) return;
        dispose = room(three);
        weather.textContent =
          "Drag across the room to look around. Use the wheel to zoom.";
      } catch {
        weather.textContent =
          "3D unavailable here. Try enabling WebGL or use a painted scene.";
      }
    };
    mode.onchange();
    modal.addEventListener("close", () => {
      serial++;
      clearInterval(interval);
      cancelAnimationFrame(frame);
      dispose();
    });
  };
  function room(box) {
    const T = window.THREE,
      renderer = new T.WebGLRenderer({ antialias: true }),
      scene = new T.Scene(),
      camera = new T.PerspectiveCamera(46, 1, 0.1, 100);
    const canvas = renderer.domElement;
    box.append(canvas);
    scene.background = new T.Color("#14223b");
    const group = new T.Group();
    scene.add(group);
    const cube = new T.BoxGeometry(1, 1, 1),
      round = new T.SphereGeometry(1, 28, 18),
      materials = new Map();
    function put(x, y, z, w, h, d, color, geo = cube, glow = false) {
      if (!materials.has(color))
        materials.set(
          color,
          glow
            ? new T.MeshBasicMaterial({ color })
            : new T.MeshStandardMaterial({ color, roughness: 0.82 }),
        );
      const obj = new T.Mesh(geo, materials.get(color));
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      group.add(obj);
      return obj;
    }
    const wood = "#884833",
      oak = "#b56940",
      dark = "#361e25",
      jade = "#38625c",
      gold = "#ffbe60";
    for (let i = 0; i < 22; i++)
      put(-4.2 + i * 0.4, -0.1, 0, 0.397, 0.18, 7, i % 2 ? oak : wood);
    put(0, 2.2, -3.3, 9, 5, 0.1, "#183855");
    put(0.7, 3.2, -3.12, 0.78, 0.78, 0.1, "#ffebb9", round, true);
    for (let i = 0; i < 14; i++)
      put(
        -4 + i * 0.66,
        0.6,
        -3,
        0.8,
        1 + Math.sin(i * 2.45) * 0.7,
        0.15,
        "#163339",
        round,
      );
    for (let i = -4; i <= 4; i++) put(i, 2, -2.78, 0.09, 5, 0.1, dark);
    for (let i = 0; i < 5; i++) put(0, i, -2.78, 9, 0.08, 0.11, dark);
    for (let side of [-1, 1]) {
      put(side * 4.2, 2, 0, 0.2, 5, 7, wood);
      put(side * 2.8, 3.7, -1.6, 0.035, 1.8, 0.035, gold);
      put(side * 2.8, 2.75, -1.6, 0.39, 0.5, 0.39, "#ff6731", round, true);
      for (let n = -1; n <= 1; n += 2)
        put(side * 2.8, 2.75 + n * 0.46, -1.6, 0.36, 0.1, 0.36, gold);
    }
    put(0, 1, 0, 4.2, 0.18, 1.75, wood);
    put(0, 0.035, 0.5, 4.6, 0.04, 3.7, "#682d31");
    for (let x of [-1.85, 1.85])
      for (let z of [-0.71, 0.71]) put(x, 0.5, z, 0.15, 1, 0.15, dark);
    put(0, 0.23, 1.62, 0.95, 0.24, 0.61, jade, round);
    put(0, 1.11, 0, 1.7, 0.035, 1.1, "#ffecba");
    for (let i = 0; i < 9; i++)
      put(
        -0.62 + i * 0.15,
        1.14,
        -0.15,
        0.035,
        0.01,
        0.25 + Math.sin(i) * 0.1,
        dark,
      );
    for (let i = 0; i < 5; i++)
      put(
        -1.43,
        1.14 + i * 0.11,
        0,
        0.76,
        0.095,
        0.9,
        [jade, dark, oak][i % 3],
      ).rotation.y = 0.12 * i;
    put(1.48, 1.3, 0, 0.27, 0.35, 0.27, jade, round);
    for (let i = -2; i <= 2; i++)
      put(1.48 + i * 0.075, 1.75, 0, 0.03, 0.89, 0.03, oak).rotation.z =
        -i * 0.2;
    scene.add(new T.HemisphereLight("#ffe9be", "#ffb47a", 1.6));
    for (let x of [-2.65, 2.65]) {
      const lamp = new T.PointLight("#ffaf69", 9, 10);
      lamp.position.set(x, 2.68, 0.3);
      scene.add(lamp);
    }
    let yaw = 0.12,
      dist = 5.7;
    function render() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.position.set(Math.sin(yaw) * dist, 2.85, Math.cos(yaw) * dist);
      camera.lookAt(0, 1.48, 0);
      renderer.render(scene, camera);
    }
    canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
    canvas.onpointermove = (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) {
        yaw = Math.min(0.84, Math.max(-0.84, yaw - e.movementX * 0.006));
        render();
      }
    };
    canvas.onwheel = (e) => {
      e.preventDefault();
      dist = Math.max(3, Math.min(7, dist + e.deltaY * 0.005));
      render();
    };
    const observer = new ResizeObserver(render);
    observer.observe(box);
    render();
    return () => {
      observer.disconnect();
      cube.dispose();
      round.dispose();
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    };
  }
})();
