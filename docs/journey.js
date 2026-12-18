(() => {
  const db = window.cctcDB,
    ui = window.studioUI,
    settings = ui.settings,
    body = document.body;
  const host = el("dialog", "", "journey"),
    stage = el("div"),
    exit = btn("×", () => host.close(), "close"),
    warning = el("p", "", "warn");
  host.id = "journey";
  exit.ariaLabel = "Close";
  warning.role = "alert";
  host.append(exit, stage, warning);
  body.append(host);
  let forced = false,
    profile = null,
    active = "",
    epoch = 0;
  const jp = () => place === "JP",
    who = () => account.uid || account.name || "guest";
  function pref(key, fallback = false) {
    try {
      return (
        JSON.parse(localStorage.getItem("trip:" + who() + ":" + key)) ??
        fallback
      );
    } catch {
      return fallback;
    }
  }
  function savePref(key, v) {
    localStorage.setItem("trip:" + who() + ":" + key, JSON.stringify(v));
  }
  function row(...children) {
    const n = el("div", "", "tripRow");
    n.append(...children);
    return n;
  }
  function field(label, n) {
    const l = el("label", label);
    l.append(n);
    return l;
  }
  function input(type = "text", value = "") {
    const i = el("input");
    i.type = type;
    i.value = value;
    return i;
  }
  function choose(options, v) {
    const n = el("select");
    opts(n, options);
    n.value = v || options[0];
    return n;
  }
  function checked(label, yes, fn) {
    const n = input("checkbox");
    n.checked = yes;
    n.onchange = () => fn(n.checked);
    const l = el("label", "", "tripCheck");
    l.append(n, label);
    return l;
  }
  async function result(q) {
    const { data, error } = await q;
    if (error) throw error;
    return data;
  }
  function action(title, fn, cls = "") {
    return btn(
      title,
      async (e) => {
        const b = e.currentTarget;
        b.disabled = true;
        warning.textContent = "";
        try {
          await fn();
        } catch (err) {
          warning.textContent = err.message || "Please retry.";
        } finally {
          b.disabled = false;
        }
      },
      cls,
    );
  }
  function screen(title, lock = false) {
    host.dataset.page = title;
    forced = lock;
    exit.hidden = lock;
    warning.textContent = "";
    stage.replaceChildren(
      el("small", jp() ? "日本  /  JAPAN" : "中国  /  CHINA", "kicker"),
      el("h2", title),
    );
    host.setAttribute("aria-label", title);
    if (!host.open) host.showModal();
    host.scrollTop = 0;
    return ++epoch;
  }
  host.oncancel = (e) => {
    if (forced) e.preventDefault();
  };
  host.onclose = () => {
    if (!host.open) {
      epoch++;
      stage.replaceChildren();
      forced = false;
    }
  };
  function need() {
    if (!account.uid || !db) {
      stage.append(
        el("p", "Sign in to sync this space across your devices."),
        btn(
          "Sign in",
          () => {
            host.close();
            showAuth();
          },
          "solid",
        ),
      );
      return true;
    }
  }
  function greet(cjk = false) {
    let h = new Date().getHours(),
      i = h < 12 ? 0 : h < 17 ? 1 : 2;
    return (
      (cjk
        ? jp()
          ? ["おはようございます", "こんにちは", "こんばんは"]
          : ["早上好", "下午好", "晚上好"]
        : ["Good morning", "Good afternoon", "Good evening"])[i] +
      (cjk ? "，" : ", ") +
      (profile?.display_name || "")
    );
  }
  let flip = false;
  setInterval(() => {
    flip = !flip;
    if (
      !document.hidden &&
      profile &&
      settings.motion &&
      body.dataset.theme !== "Lite"
    ) {
      for (const n of document.querySelectorAll(".hello")) {
        n.textContent = greet(flip);
        n.animate?.(
          [
            { opacity: 0.2, transform: "translateY(4px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 520 },
        );
      }
    }
  }, 3500);
  function avatar(src) {
    const img = el("img", "", "portrait");
    img.alt = "Profile";
    img.src = src;
    return img;
  }
  async function decodePhoto(file) {
    if (window.createImageBitmap) {
      try {
        return await createImageBitmap(file);
      } catch {}
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    try {
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async function picture(file) {
    if (
      !file ||
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 6000000
    )
      throw Error("Choose a JPEG, PNG or WebP image under 6 MB.");
    const img = await decodePhoto(file),
      c = el("canvas"),
      n = Math.min(img.width, img.height);
    c.width = c.height = 192;
    c.getContext("2d").drawImage(
      img,
      (img.width - n) / 2,
      (img.height - n) / 2,
      n,
      n,
      0,
      0,
      192,
      192,
    );
    img.close?.();
    return c.toDataURL("image/jpeg", 0.82);
  }
  function editProfile(required = false) {
    const token = screen(
      required ? "Make this space yours" : "My profile",
      required,
    );
    const name = input(
      "text",
      profile?.display_name ||
        (account.editor ? "Shubham Kumar" : account.display || ""),
    );
    name.maxLength = 48;
    name.placeholder = "Your name";
    const photo = input("file"),
      preview = el("div"),
      level = choose(
        ["Any", "Undergraduate", "Master", "PhD", "Research"],
        profile?.level,
      ),
      subject = input("text", profile?.subject || ""),
      budget = input("number", profile?.budget ?? "");
    budget.min = 0;
    budget.max = 10000000;
    subject.maxLength = 90;
    let value = profile?.photo,
      funding = !!profile?.funding;
    if (value) preview.append(avatar(value));
    photo.accept = "image/jpeg,image/png,image/webp";
    photo.onchange = async () => {
      value = null;
      preview.replaceChildren();
      try {
        value = await picture(photo.files[0]);
        preview.append(avatar(value));
        warning.textContent = "";
      } catch (e) {
        warning.textContent = e.message;
      }
    };
    stage.append(
      el(
        "p",
        "A name and profile image are required for your private workspace. You can use an illustration. Only a small cropped copy is saved.",
      ),
      preview,
      field("Profile image", photo),
      field("Display name", name),
      field("Target qualification", level),
      field("Subjects or interests · comma separated", subject),
      field("Monthly budget in INR · optional", budget),
      checked("Prioritise scholarships", funding, (v) => (funding = v)),
      action(
        "Save profile",
        async () => {
          if (!name.value.trim() || !value || !budget.reportValidity())
            throw Error("Add your name and wait for a valid image preview.");
          const data = await result(
            db
              .from("cctc_profiles")
              .upsert({
                owner: account.uid,
                display_name: name.value.trim(),
                photo: value,
                level: level.value,
                subject: subject.value,
                budget: budget.value ? Number(budget.value) : null,
                funding,
              })
              .select()
              .single(),
          );
          if (epoch !== token) return;
          profile = data;
          paint();
          if (required) {
            sessionStorage.setItem("hello:" + active, "1");
            welcome();
          } else host.close();
        },
        "solid",
      ),
    );
    if (required) stage.append(action("Sign out", logout));
  }
  async function logout() {
    await window.stopDelivery?.();
    account = await request("logout");
    host.close();
    navigate("Explore");
  }
  function welcome() {
    screen("Welcome", true);
    stage.append(
      avatar(profile.photo),
      el("h2", greet(), "hello"),
      el("p", jp() ? "A new chapter in Japan." : "A new chapter in China."),
      btn("A note from the creator →", letter, "solid"),
    );
    const id = epoch;
    setTimeout(() => {
      if (epoch === id) letter();
    }, 7100);
  }
  function letter() {
    screen("Welcome to CCTC", true);
    const note = el("div", "", "welcomeNote");
    const reminder = el(
      "p",
      "Sirf CCTC par bharosa mat karna. Official websites khud bhi regularly check karte rehna.",
      "reminderText",
    );
    reminder.lang = "hi-Latn";
    const wish = el("p", "祝你学业顺利，一路顺风！", "wish");
    wish.lang = "zh-Hans";
    const portrait = el("img");
    portrait.src = "creator.jpeg";
    portrait.alt = "SHUBHAM KUAMR";
    portrait.className = "founderPortrait";
    const credit = el("figure", "", "founder");
    credit.append(
      portrait,
      el("figcaption", "SHUBHAM KUAMR"),
      el("small", "Creator & maintainer · CCTC"),
    );
    note.append(
      credit,
      el(
        "p",
        "Welcome to Chandni Chowk to China. This space is maintained by Shubham for students following opportunities across China and Japan. Start with one question, save the sources you trust and build a reading list at your own pace.",
      ),
      el(
        "p",
        "CCTC brings together scholarship and admissions notices from official sources, including smaller university offices. Some announcements may be missed or appear here late.",
      ),
      el(
        "p",
        "Before you apply, check the latest requirements, deadline and time zone on the university’s website. Set a reminder to revisit the pages that matter to you.",
      ),
      reminder,
      wish,
      el(
        "small",
        "Use the Research Monitor to follow journals and the Theme Explorer to find connections across fields.",
        "signature",
      ),
    );
    stage.append(
      note,
      btn("Show me around →", () => tour(0), "solid"),
      btn("Skip tour", finish),
    );
  }
  function tour(i) {
    window.guideTour(i, tour, finish);
  }
  function finish() {
    if (!profile) return host.close();
    screen("Welcome back");
    stage.append(
      el("h2", greet(), "hello"),
      btn("Explore", () => host.close(), "solid"),
    );
    const id = epoch;
    setTimeout(() => {
      if (id === epoch) host.close();
    }, 1750);
  }
  function dayPrefs() {
    savePref("finish", "Paper");
    for (const k of ["lite", "quiet", "hideJapan", "hidefx", "hidefeed"])
      savePref(k, false);
  }
  function paint() {
    const band = $("salute");
    band.hidden = !profile;
    band.replaceChildren();
    if (profile)
      band.append(
        avatar(profile.photo),
        el("strong", greet(), "hello"),
        btn("My profile", () => editProfile()),
        btn("Read creator note", letter),
      );
    $("profileEdit").hidden = !profile;
    body.dataset.place = place;
    body.dataset.finish = pref("finish", "Paper");
    const dest = btn(
      jp() ? "中国   Explore China →" : "日本   Explore Japan →",
      () => switchTo(jp() ? "CN" : "JP"),
      "country",
    );
    const rail = $("routes");
    rail.replaceChildren();
    if (jp() || !pref("hideJapan")) rail.append(dest);
    if (!jp() && !pref("hideJapan"))
      rail.append(
        btn(
          "Hide",
          () => {
            savePref("hideJapan", true);
            paint();
          },
          "hideRoute",
        ),
      );
    if (!jp() && pref("hideJapan"))
      rail.append(
        btn(
          "Show Japan",
          () => {
            savePref("hideJapan", false);
            paint();
          },
          "showRoute",
        ),
      );
    for (const [label, fn] of [
      ["Planner", () => planner()],
      ["Matches", matches],
      ["Atlas", atlas],
      [jp() ? "Japanese" : "Mandarin", study],
      ["Community", () => board()],
      ["Alerts & install", delivery],
      ["Sources", sources],
    ])
      rail.append(action(label, fn));
    if (account.editor) rail.append(action("Review", () => board(true)));
    ui.tick();
  }
  function switchTo(next) {
    place = next;
    savePref("country", place);
    weather().catch(() => {});
    filterCountry();
    paint();
    navigate("Explore");
    if (settings.motion)
      document
        .querySelector(".hero")
        .animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 650 });
  }
  async function session() {
    const id = who();
    if (id === active) return;
    active = id;
    if (ui.wantsDay) {
      dayPrefs();
      if (id !== "guest") ui.wantsDay = false;
    }
    profile = null;
    host.close();
    if (id !== "guest" && account.uid) window.pushActive = false;
    const dest = new URLSearchParams(location.search).get("dest");
    const next = (dest || pref("country", "CN")) === "JP" ? "JP" : "CN";
    if (place === next) {
      paint();
      weather().catch(() => {});
    } else switchTo(next);
    if (!account.uid || !db) return;
    if (!$("auth").open && !document.querySelector(".film"))
      screen("Opening your workspace…", true);
    try {
      const saved = await result(
        db.from("cctc_profiles").select("*").maybeSingle(),
      );
      if (id !== active) return;
      if (document.querySelector(".film"))
        await new Promise((resolve) =>
          document.addEventListener("film-end", resolve, { once: true }),
        );
      if (id !== active) return;
      profile = saved;
      paint();
      if ($("auth").open) {
        $("auth").addEventListener(
          "close",
          () => {
            if (id === active && !profile) editProfile(true);
          },
          { once: true },
        );
        return;
      }
      existing()
        .then(async (sub) => {
          if (!sub) return;
          const { data } = await db
            .from("cctc_devices")
            .select("news")
            .eq("endpoint", sub.endpoint)
            .maybeSingle();
          if (active === id) window.pushActive = !!data?.news;
        })
        .catch(() => {});
      if (!saved) return editProfile(true);
      if (!sessionStorage.getItem("hello:" + id)) {
        sessionStorage.setItem("hello:" + id, "1");
        welcome();
      } else host.close();
    } catch (e) {
      if (id !== active) return;
      screen("Profile unavailable", true);
      stage.append(
        el("p", "Check your connection to load your private workspace."),
        action("Retry", () => {
          active = "";
          session();
        }),
        action("Sign out", logout),
      );
    }
  }
  window.addEventListener("radar-render", () => queueMicrotask(session));
  window.addEventListener("radar-out", () => {
    sessionStorage.removeItem("hello:" + active);
    host.close();
  });
  $("profileEdit").onclick = () => {
    $("auth").close();
    editProfile();
  };
  window.addJourneySettings = (panel) => {
    panel.append(
      checked("Show Japan switch", !pref("hideJapan"), (v) => {
        savePref("hideJapan", !v);
        paint();
      }),
      checked(
        "Opening film on launch",
        localStorage.getItem("cctcFilm") !== "false",
        (v) => {
          savePref("film", v);
          localStorage.setItem("cctcFilm", String(v));
        },
      ),
      btn("Replay opening", () => {
        $("studio").close();
        cinema(true);
      }),
      btn("Tour", () => {
        $("studio").close();
        tour(0);
      }),
      btn("Alerts & install", () => {
        $("studio").close();
        delivery();
      }),
    );
    const finish = choose(
      ["Paper", "Glass", "Liquid crystal", "Ink"],
      pref("finish", "Paper"),
    );
    finish.onchange = () => {
      savePref("finish", finish.value);
      paint();
    };
    panel.append(
      field("Surface", finish),
      btn("Clear city weather", () => {
        savePref("weather" + place, null);
        weather();
      }),
    );
  };
  function matches() {
    screen("Find a match");
    if (!profile) {
      stage.append(
        el("p", "Set your level and interests after sign-in."),
        btn("Sign in", () => {
          host.close();
          showAuth();
        }),
      );
      return;
    }
    const { subject, level, funding, budget } = profile;
    stage.append(
      el(
        "p",
        "Ranked by your profile, not a guarantee of eligibility. Verify costs and requirements with each school.",
      ),
      btn("Adjust profile", () => editProfile()),
    );
    if (budget)
      stage.append(
        el(
          "p",
          "Your budget · ₹" +
            budget.toLocaleString("en-IN") +
            " per month. Tuition and living costs need a manual check.",
        ),
        btn("Estimate living costs", atlas),
      );
    const terms = subject
      .toLowerCase()
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const hits = guides()
      .filter((x) => !x.date || x.date >= today())
      .map((x) => {
        const txt = [x.title, x.desc, x.more, x.org].join(" ").toLowerCase(),
          reasons = terms.filter((t) => txt.includes(t));
        if (level !== "Any" && txt.includes(level.toLowerCase()))
          reasons.push(level);
        if ((funding || budget) && x.cat === "Scholarship")
          reasons.push("Funding options");
        return { x, reasons };
      })
      .sort((a, b) => b.reasons.length - a.reasons.length);
    window.matchTools(stage, hits);
  }
  function sources() {
    screen("Source check");
    const failed = (rawFeed.failed || []).filter(
      (x) => japanSources.includes(x) === jp(),
    );
    stage.append(
      el(
        "p",
        feed.items.length +
          " notices · " +
          Object.keys(feed.checks).length +
          " sources checked. Times shown on this device. A recent check does not guarantee full coverage.",
      ),
    );
    window.sourceTools(stage);
    for (const org of new Set([...Object.keys(feed.checks), ...failed])) {
      const card = el("article", "", "sourceCard");
      stage.append(card);
      const list = feed.items.filter((x) => x.org === org),
        d = feed.checks[org];
      card.append(
        el("h3", org),
        el(
          "p",
          (failed.includes(org)
            ? "Latest check failed · "
            : !d || Date.now() - Date.parse(d) > 86400000
              ? "Check overdue · "
              : "") +
            (d ? new Date(d).toLocaleString() : "No successful check") +
            " · " +
            list.length +
            " notices",
        ),
      );
      if (list.length)
        card.append(
          btn("See notices", () => {
            host.close();
            navigate("Updates");
            $("q").value = org;
            render();
          }),
        );
    }
    stage.append(
      btn("Schedule a manual check", () =>
        planner("Check a university notice board"),
      ),
      btn("Report missing coverage", () => {
        host.close();
        ui.open("Help");
      }),
    );
  }
  function localDate(d) {
    return new Date(+d - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  }
  window.planFrom = (x) =>
    $("body").append(
      btn("Plan a reminder", () => {
        $("detail").close();
        planner(x.title, x.date);
      }),
    );
  async function planner(title = "", date = "", offset = 0) {
    const id = screen("Weekly planner");
    if (need()) return;
    const loading = el("p", "Loading your week…");
    loading.role = "status";
    stage.append(loading);
    const items = await result(
      db.from("cctc_plan").select("*").eq("country", place).order("due"),
    ).finally(() => loading.remove());
    if (id !== epoch) return;
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - ((from.getDay() + 6) % 7) + 7 * offset);
    const at = (i) => {
      const d = new Date(from);
      d.setDate(d.getDate() + i);
      return d;
    };
    const early = date
      ? new Date(
          Date.parse(date + "T09:00:00" + (jp() ? "+09:00" : "+08:00")) -
            2 * 86400000,
        )
      : null;
    const name = input("text", title.slice(0, 140)),
      due = input(
        "datetime-local",
        early
          ? localDate(
              early > Date.now() ? early : new Date(Date.now() + 3600000),
            )
          : localDate(offset ? at(1) : new Date(Date.now() + 3600000)),
      );
    name.maxLength = 140;
    name.placeholder = "e.g. Request a reference";
    const repeat = choose(["Once", "Weekly × 4", "Weekly × 8"]);
    const kind = choose([
      "Goal",
      "Document",
      "Class",
      "Application",
      "Interview",
      "Review",
    ]);
    stage.append(
      el(
        "small",
        "Local time · " +
          Intl.DateTimeFormat().resolvedOptions().timeZone +
          (date
            ? " · Verify the official cutoff for " +
              date +
              ". Adjust the suggested reminder."
            : ""),
      ),
      field("Task", name),
      row(field("Type", kind), field("Repeat", repeat)),
      field("Remind me", due),
      action(
        "Add to planner",
        async () => {
          if (!name.value.trim() || !due.value)
            throw Error("Enter a task and time.");
          if (new Date(due.value) <= new Date())
            throw Error("Choose a future time for your reminder.");
          const batch = Array.from(
            { length: [1, 4, 8][repeat.selectedIndex] },
            (_, i) => {
              const time = new Date(due.value);
              time.setDate(time.getDate() + 7 * i);
              return {
                owner: account.uid,
                country: place,
                title: name.value.trim(),
                kind: kind.value,
                due: time.toISOString(),
              };
            },
          );
          await result(
            db.from("cctc_plan").insert(batch.length === 1 ? batch[0] : batch),
          );
          const monday = new Date(due.value);
          monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
          monday.setHours(0, 0, 0, 0);
          await planner(
            "",
            "",
            offset + Math.round((monday - from) / 604800000),
          );
        },
        "solid",
      ),
      action("Alert preferences", delivery),
    );
    const week = items.filter(
      (x) => Date.parse(x.due) >= from && Date.parse(x.due) < at(7),
    );
    stage.append(
      row(
        action("← Week", () => planner("", "", offset - 1)),
        action("Today", () => planner()),
        action("Week →", () => planner("", "", offset + 1)),
      ),
      el(
        "strong",
        week.filter((x) => x.done).length + " of " + week.length + " complete",
      ),
    );
    window.weekPlan(stage, week, at);
    function task(x) {
      stage.append(
        row(
          action(x.done ? "✓ Done" : "○ Finish", async () => {
            await result(
              db.from("cctc_plan").update({ done: !x.done }).eq("id", x.id),
            );
            await planner("", "", offset);
          }),
          el(
            "span",
            x.title + " · " + x.kind + " · " + new Date(x.due).toLocaleString(),
          ),
          action("Remove", async () => {
            if (confirm("Remove this task?")) {
              await result(db.from("cctc_plan").delete().eq("id", x.id));
              await planner("", "", offset);
            }
          }),
        ),
      );
    }
    for (let i = 0; i < 7; i++) {
      const d = at(i);
      stage.append(
        btn(
          d.toLocaleDateString("en", {
            weekday: "short",
            day: "numeric",
            month: "short",
          }) + "  ＋",
          () => {
            due.value = localDate(d).slice(0, 10) + "T09:00";
            name.focus();
          },
          "day",
        ),
      );
      week
        .filter((x) => Date.parse(x.due) >= d && Date.parse(x.due) < at(i + 1))
        .forEach(task);
    }
    const rest = items.filter((x) => !x.done && !week.includes(x));
    if (rest.length) {
      stage.append(el("h3", "Outside this week"));
      rest.forEach(task);
    }
  }
  function study() {
    queueMicrotask(() =>
      stage.insertBefore(
        btn(
          "Language lab  ·  Levels, games & exams →",
          () => {
            host.close();
            openLab();
          },
          "solid",
        ),
        stage.children[2],
      ),
    );
    screen(jp() ? "Japanese · JLPT practice" : "Mandarin · HSK practice");
    const words = desks[place].words.split(";").map((w) => w.split("|")),
      key = "learn:" + place,
      known = pref(key, []);
    let cursor = Math.floor(Date.now() / 86400000) % words.length;
    const deck = el("section", "", "deck");
    const pad = el("canvas"),
      writing = el("details");
    pad.width = pad.height = 360;
    pad.style =
      "width:min(100%,280px);display:block;background:linear-gradient(90deg,transparent 49.7%,#aa383825 50%,transparent 50.3%),linear-gradient(0deg,transparent 49.7%,#aa383825 50%,transparent 50.3%),#fff5dd;touch-action:none;border-radius:12px;margin:auto";
    pad.ariaLabel = "Practice drawing the character";
    const ctx = pad.getContext("2d");
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0b3938";
    function point(e) {
      const r = pad.getBoundingClientRect();
      return [
        ((e.clientX - r.left) * 360) / r.width,
        ((e.clientY - r.top) * 360) / r.height,
      ];
    }
    pad.onpointerdown = (e) => {
      pad.setPointerCapture(e.pointerId);
      ctx.beginPath();
      ctx.moveTo(...point(e));
    };
    pad.onpointermove = (e) => {
      if (pad.hasPointerCapture(e.pointerId)) {
        ctx.lineTo(...point(e));
        ctx.stroke();
      }
    };
    writing.append(
      el("summary", "Brush practice · draw by hand"),
      pad,
      btn("Clear ink", () => ctx.clearRect(0, 0, 360, 360)),
    );
    stage.append(
      deck,
      writing,
      link(
        "Official test resources",
        jp() ? "https://www.jlpt.jp/e/" : "https://www.chinesetest.cn/",
      ),
    );
    function show() {
      ctx.clearRect(0, 0, 360, 360);
      const [word, roman, meaning] = words[cursor],
        hint = el("p", "Choose the meaning"),
        quiz = row();
      const pronounce = btn("▷ Listen", () => {
        if (!window.speechSynthesis) {
          hint.textContent = "Speech unavailable on this device";
          return;
        }
        const voice = new SpeechSynthesisUtterance(word);
        voice.lang = jp() ? "ja-JP" : "zh-CN";
        voice.rate = 0.78;
        voice.onerror = () =>
          (hint.textContent =
            "Install a voice for this language in device settings.");
        speechSynthesis.cancel();
        speechSynthesis.speak(voice);
      });
      deck.replaceChildren(
        el(
          "small",
          "Daily practice · " +
            known.length +
            " / " +
            words.length +
            " learned on this device",
        ),
        el("strong", word, "glyph"),
        el("p", roman),
        pronounce,
        hint,
        quiz,
        btn("Next card →", () => {
          cursor = (cursor + 1) % words.length;
          show();
        }),
      );
      for (const choice of [
        meaning,
        words[(cursor + 5) % words.length][2],
        words[(cursor + 13) % words.length][2],
      ].sort(() => Math.random() - 0.5))
        quiz.append(
          btn(choice, () => {
            hint.textContent =
              choice === meaning
                ? jp()
                  ? "正解！ Correct."
                  : "答对了！ Correct."
                : "Try again · listen for the sounds.";
            if (choice === meaning && !known.includes(word)) {
              known.push(word);
              savePref(key, known);
              deck.firstChild.textContent =
                known.length + " / " + words.length + " learned";
            }
          }),
        );
    }
    show();
  }
  function atlas() {
    screen(jp() ? "Japan · Campus atlas" : "China · Campus atlas");
    const cities = desks[place].cities,
      map = el("div", "", "atlas"),
      info = el("div");
    stage.append(
      el(
        "p",
        "Choose a campus. Locations are approximate. Open the map for streets and directions.",
      ),
      map,
      info,
    );
    const lat = cities.map((x) => x[2]),
      lon = cities.map((x) => x[3]);
    function visit([city, uni, y, x, url]) {
      const key = "cost:" + city,
        cost = pref(key, [0, 0, 0]),
        total = el("p");
      info.replaceChildren(
        el("h3", city + " · " + uni),
        row(
          link("Campus", url),
          link(
            "OpenStreetMap",
            "https://www.openstreetmap.org/?mlat=" +
              y +
              "&mlon=" +
              x +
              "#map=15/" +
              y +
              "/" +
              x,
          ),
        ),
        el("h3", "Monthly budget · INR"),
        el(
          "small",
          "Enter your own estimates to compare cities on this device.",
        ),
      );
      const sum = () => {
        const v = cost.reduce((a, b) => a + b, 0);
        total.textContent =
          "₹" +
          v.toLocaleString("en-IN") +
          (profile?.budget
            ? " · ₹" +
              (profile.budget - v).toLocaleString("en-IN") +
              " remaining"
            : "");
      };
      const inputs = ["Rent", "Food", "Transport"].map((l, i) => {
        const n = input("number", cost[i]);
        n.min = 0;
        n.oninput = () => {
          cost[i] = Math.max(0, Number(n.value));
          savePref(key, cost);
          sum();
        };
        return field(l, n);
      });
      info.append(row(...inputs), total);
      window.cityTools(info, cities);
      sum();
      info.append(
        action("Explore campus map", () => {
          const frame = el("iframe");
          frame.title = city + " campus map";
          frame.style = "width:100%;height:280px;border:0;border-radius:14px";
          frame.src =
            "https://www.openstreetmap.org/export/embed.html?bbox=" +
            [x - 0.018, y - 0.012, x + 0.018, y + 0.012].join(",") +
            "&layer=mapnik&marker=" +
            y +
            "," +
            x;
          info.querySelector("iframe")?.remove();
          info.append(frame);
        }),
        action("Use city weather for artwork", async () => {
          savePref("weather" + place, [city, y, x]);
          await weather();
          paint();
        }),
        link("Weather by Open-Meteo", "https://open-meteo.com/"),
      );
      if (jp())
        info.append(
          link("Living cost guide", japanBase + "life/cost-of-living/"),
        );
    }
    const pct = (arr, v) =>
      21 +
      (58 * (v - Math.min(...arr))) / (Math.max(...arr) - Math.min(...arr));
    for (const c of cities) {
      const pin = btn("● " + c[0], () => visit(c));
      pin.style.left = pct(lon, c[3]) + "%";
      pin.style.bottom =
        pct(lat, c[2]) +
        ({ Kyoto: 16, Shanghai: 11, Hangzhou: -6 }[c[0]] || 0) +
        "%";
      map.append(pin);
    }
    visit(cities[0]);
  }
  async function board(review = false, room = "Questions") {
    const id = screen(review ? "Editorial review" : "Student common room");
    if (need()) return;
    const loading = el("p", "Loading discussions…");
    loading.role = "status";
    stage.append(loading);
    const list = await result(
      db
        .from("cctc_board")
        .select(
          "id,parent,message,state,created,topic,alias,campus,event_day,alumni_verified",
        )
        .eq("country", place)
        .order("created", { ascending: false })
        .limit(150),
    ).finally(() => loading.remove());
    if (id !== epoch) return;
    const msg = el("textarea"),
      notice = el(
        "p",
        "Post a question or experience for editorial review. Approved text is shared with members alongside any public pen name you choose. No personal details.",
      ),
      thread = el("div");
    let parent = null;
    const rooms = window.commonRoom(stage, list, room, review, () => {
      parent = null;
      thread.textContent = "";
    });
    msg.maxLength = 900;
    msg.ariaLabel = "Message";
    if (!review)
      stage.append(
        notice,
        thread,
        msg,
        action(
          "Send for review",
          async () => {
            if (msg.value.trim().length < 4)
              throw Error("Please write at least four characters.");
            await result(
              db.from("cctc_board").insert({
                country: place,
                message: msg.value.trim(),
                parent,
                ...rooms.submission(),
              }),
            );
            await board(false, rooms.submission().topic);
          },
          "solid",
        ),
      );
    if (review)
      stage.append(
        el(
          "small",
          "Published · " +
            list.filter((x) => x.state === "published").length +
            "   /   Hidden · " +
            list.filter((x) => x.state === "hidden").length +
            "   /   Programme guides · " +
            guides().length,
        ),
        row(
          btn("Source health", sources),
          btn("Reports & feedback", () => {
            host.close();
            ui.open("Help");
          }),
        ),
      );
    stage.append(
      el(
        "p",
        list.length +
          " recent contributions · " +
          list.filter((x) => x.state === "pending").length +
          " pending",
      ),
    );
    for (const x of list) {
      const line = el("article"),
        root = list.find((y) => y.id === x.parent);
      rooms.register(x, line, () => board(true));
      if (x.parent)
        line.append(
          el(
            "small",
            "Reply to · " +
              (root?.state === "published"
                ? root.message.slice(0, 95)
                : "earlier post"),
          ),
        );
      line.append(
        el("small", x.state + " · " + new Date(x.created).toLocaleDateString()),
        el("p", x.message),
      );
      if (review) {
        for (const state of ["published", "hidden"])
          line.append(
            action(state === "published" ? "Approve" : "Hide", async () => {
              await result(
                db.from("cctc_board").update({ state }).eq("id", x.id),
              );
              await board(true);
            }),
          );
      } else if (x.state === "published")
        line.append(
          btn("Reply", () => {
            rooms.reply(x);
            parent = x.id;
            thread.textContent = "Replying to " + x.message.slice(0, 70);
            msg.focus();
          }),
          action("Report", async () => {
            await radarStore.sendFeedback(
              "Community report " + x.id + " · " + x.message.slice(0, 160),
            );
            line.append(el("small", "Reported to editors"));
          }),
        );
      stage.append(line);
    }
    if (review) {
      const logs = await result(
        db
          .from("cctc_audit")
          .select("created,action,target")
          .order("created", { ascending: false })
          .limit(30),
      );
      if (epoch !== id) return;
      stage.append(el("h3", "Recent editorial changes"));
      for (const a of logs)
        stage.append(
          el(
            "p",
            new Date(a.created).toLocaleString() +
              " · " +
              a.action +
              " · " +
              a.target.slice(0, 8),
          ),
        );
    }
  }
  const service =
    !window.cctcNative &&
    "serviceWorker" in navigator &&
    isSecureContext &&
    location.protocol !== "file:"
      ? navigator.serviceWorker
          .register("./sw.js")
          .then(() =>
            Promise.race([
              navigator.serviceWorker.ready,
              new Promise((r) => setTimeout(() => r(null), 30000)),
            ]),
          )
          .catch(() => null)
      : Promise.resolve(null);
  async function existing() {
    const reg = await service;
    return reg?.pushManager?.getSubscription();
  }
  window.stopDelivery = async () => {
    if (!account.uid || !navigator.serviceWorker) return;
    try {
      const sub = await (
        await navigator.serviceWorker.getRegistration()
      )?.pushManager?.getSubscription();
      if (sub) {
        await sub.unsubscribe();
        if (account.uid)
          await db.from("cctc_devices").delete().eq("endpoint", sub.endpoint);
      }
    } catch {}
    window.pushActive = false;
  };
  async function delivery() {
    const id = screen("Alerts & install");
    const state = el("p", "Preparing offline guides…");
    state.role = "status";
    stage.append(el("h3", "Keep CCTC on your home screen"), state);
    service
      .then(async (reg) => {
        state.textContent =
          reg && (await caches.match(new URL("./", location.href).href))
            ? "✓ Offline guides ready"
            : "Offline guides not ready yet. Reopen online to check.";
      })
      .catch(() => (state.textContent = "Offline storage unavailable."));
    if (window.cctcNative) {
      state.textContent =
        "Offline guides included. For background push, sign in on the web and choose Alerts & install → Save device alerts. Keep notifications allowed for that browser.";
      stage.append(
        action("Open CCTC in browser ↗", () => {
          location.href = window.cctcHome + "#login";
        }),
      );
      return;
    }
    window.deliveryTools(stage);
    stage.append(
      btn("Install & share", () => window.showInstall(), "solid"),
      el(
        "p",
        "Open once online to save the guide and practice cards for offline use. Sign-in and synced work need a connection.",
      ),
    );
    if (!account.uid) {
      stage.append(el("small", "Sign in to set up device alerts."));
      return;
    }
    let sub;
    try { sub = await existing(); } catch {
      if (id === epoch) stage.append(el("p","Could not check this device. Allow site notifications, reload and reopen Alerts & install."));
      return;
    }
    if (id !== epoch) return;
    if (
      !("PushManager" in window) ||
      !("Notification" in window) ||
      !(await service)
    ) {
      stage.append(
        el("p", "Open the installed app or a browser with Web Push support."),
      );
      return;
    }
    const prev = sub
      ? await result(
          db
            .from("cctc_devices")
            .select("news,tasks,country")
            .eq("endpoint", sub.endpoint)
            .maybeSingle(),
        )
      : null;
    if (id !== epoch) return;
    let news = prev?.news ?? true,
      tasks = prev?.tasks ?? true;
    const area = choose(
      ["China", "Japan"],
      (prev?.country || place) === "JP" ? "Japan" : "China",
    );
    stage.append(
      el("h3", prev && Notification.permission === "granted" ? "Background alerts enabled" : "Enable background alerts"),
      el("p", "Browser permission · " + ({granted:"Allowed", denied:"Blocked — allow notifications in site settings", default:"Not requested yet"}[Notification.permission]) + " · " + (prev ? "Device saved on server" : "Device not registered yet")),
      el(
        "p",
        "For this device only. We check due tasks in both countries every five minutes. Delivery depends on your browser and OS. Add a planner reminder from an opportunity’s details.",
      ),
      checked("Planner reminders", tasks, (v) => (tasks = v)),
      checked("New notices", news, (v) => (news = v)),
      field("News destination", area),
      action(
        "Save device alerts",
        async () => {
          if (!news && !tasks) {
            await window.stopDelivery();
            return delivery();
          }
          if ((await Notification.requestPermission()) !== "granted")
            throw Error("Allow notifications in browser settings first.");
          const reg = await service;
          const { key } = await fetch(
            radarConfig.url + "/functions/v1/cctc-delivery",
          ).then((r) => r.json());
          if (!key)
            throw Error("Delivery service is warming up. Try again shortly.");
          const device =
            sub ||
            (await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: key,
            }));
          const { endpoint, keys } = device.toJSON();
          try {
            await result(
              db.from("cctc_devices").upsert({
                owner: account.uid,
                endpoint,
                keys,
                news,
                tasks,
                country: area.value === "Japan" ? "JP" : "CN",
              }),
            );
          } catch (e) {
            if (!prev) await device.unsubscribe();
            throw e;
          }
          window.pushActive = news;
          await delivery();
        },
        "solid",
      ),
    );
    if (prev && Notification.permission === "granted")
      stage.append(
        action("Send server test", async () => {
          const { data, error } = await db.functions.invoke("cctc-delivery", {
            body: { test: sub.endpoint },
          });
          if (error?.context?.status === 429) throw Error("Wait one minute before sending another test.");
          if (error?.context?.status === 401) throw Error("Sign in again before testing alerts.");
          if (error || !data?.sent)
            throw Error(
              "Test failed. Check permissions or re-enable device alerts.",
            );
          warning.textContent =
            "Push service accepted the test. Check the notification centre on this device.";
        }),
      );
    if (sub)
      stage.append(
        action("Turn off on this device", async () => {
          await window.stopDelivery();
          await delivery();
        }),
        action("Test local notification", async () => {
          await (
            await service
          ).showNotification("CCTC", {
            body: "Local notification test · your desk is ready.",
          });
        }),
      );
  }
  function cinema(replay = false) {
    if (
      !replay &&
      (!settings.motion ||
        settings.theme === "Lite" ||
        localStorage.getItem("cctcFilm") === "false")
    )
      return;
    const film = el("div", "", "film"),
      sky = el("div", "", "moon"),
      title = el("div", "", "filmTitle");
    title.append(
      el("span", "Chandni Chowk to China"),
      el("span", "从月光集市到中国"),
    );
    const controls = row(),
      skip = btn("Skip →", end),
      sound = btn("♫  Play with sound", () => {
        const audio = new AudioContext();
        audio.resume();
        film
          .getAnimations({ subtree: true })
          .forEach((a) => (a.currentTime = 0));
        for (const [i, hz] of [
          196, 294, 392, 440, 587, 784, 660, 587, 392,
        ].entries()) {
          const osc = audio.createOscillator(),
            gain = audio.createGain(),
            t = audio.currentTime + i * 0.38;
          osc.frequency.value = hz;
          osc.type = i % 2 ? "sine" : "triangle";
          gain.gain.setValueAtTime(0, t);
          gain.gain.linearRampToValueAtTime(0.065, t + 0.06);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
          osc.connect(gain).connect(audio.destination);
          osc.start(t);
          osc.stop(t + 2);
        }
        sound.hidden = true;
        film.sound = audio;
        clearTimeout(timer);
        timer = setTimeout(end, 5400);
      });
    function end() {
      clearTimeout(timer);
      film.sound?.close();
      film.remove();
      document.dispatchEvent(new Event("film-end"));
      document.removeEventListener("keydown", key);
    }
    function key(e) {
      if (e.key === "Escape") end();
    }
    document.addEventListener("keydown", key);
    controls.append(sound, skip);
    film.append(
      sky,
      el("small", "C C T C    ·    学 无 止 境"),
      title,
      controls,
    );
    body.append(film);
    let timer = setTimeout(end, 5200);
  }
  async function weather() {
    const data = pref("weather" + place),
      id = active,
      region = place;
    delete body.dataset.sky;
    $("skyCaption")?.remove();
    if (!data) return;
    const [city, lat, lon] = data;
    const r = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=" +
        lat +
        "&longitude=" +
        lon +
        "&current=temperature_2m,weather_code",
      { signal: AbortSignal.timeout(7000) },
    );
    if (!r.ok) throw Error("Weather unavailable. Please try later.");
    const { current: c } = await r.json();
    if (id !== active || region !== place) return;
    body.dataset.sky =
      c.weather_code >= 51 ? "rain" : c.weather_code > 1 ? "cloud" : "clear";
    const a = link(
      city + " · " + c.temperature_2m + " °C · Open-Meteo",
      "https://open-meteo.com/",
    );
    a.id = "skyCaption";
    $("times").append(a);
  }
  function light() {
    const hour = new Date().getHours();
    body.dataset.light =
      hour < 6 || hour >= 19 ? "dusk" : hour < 10 ? "dawn" : "day";
  }
  window.trip = {
    profileBudget: () => profile?.budget,
    paint,
    dayPrefs,
    pref,
    savePref,
    row,
    field,
    input,
    choose,
    checked,
    screen,
    stage,
    host,
    tour,
    planner,
    board,
    study,
    sources,
    delivery,
    matches,
    atlas,
    switchTo,
    who,
  };
  light();
  setInterval(light, 60000);
  setInterval(() => weather().catch(() => {}), 1800000);
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone)
    cinema();
  session();
  existing()
    .then((x) => (window.pushActive = !!x))
    .catch(() => {});
})();
