(() => {
  const { row, input, field, pref, savePref } = trip,
    ui = studioUI;
  const picture = $("painting"),
    body = document.body,
    notice = $("viewNotice");
  const initial = new URL(location.href);
  if (initial.searchParams.get("view") === "day") {
    initial.searchParams.delete("view");
    history.replaceState(history.state, "", initial);
  }
  let source = "",
    remaining = 0;
  function showNotice(message, action) {
    clearTimeout(remaining);
    notice.replaceChildren(el("span", message));
    if (action) notice.append(action);
    notice.append(btn("Dismiss", () => (notice.hidden = true)));
    notice.hidden = false;
    if (!action) remaining = setTimeout(() => (notice.hidden = true), 4200);
  }
  function dayView() {
    ui.wantsDay = !account.uid;
    ui.useDay();
    trip.dayPrefs();
    trip.paint();
    ui.apply();
    showNotice(
      "Day view restored. Your profile, study progress and applications are unchanged.",
    );
    setTimeout(checkSurface, 350);
  }
  $("dayView").onclick = dayView;
  function checkSurface() {
    if (
      body.dataset.theme !== "Snow white" ||
      body.dataset.finish !== "Paper" ||
      matchMedia("(forced-colors: active)").matches
    )
      return;
    const rgb = getComputedStyle(
      document.querySelector("header"),
    ).backgroundColor.match(/\d+/g);
    if (
      (rgb &&
        rgb.length >= 3 &&
        rgb.slice(0, 3).every((x) => Number(x) < 125)) ||
      (!document.querySelector("#vista").hidden &&
        getComputedStyle($("welcome")).backgroundColor !== "rgba(0, 0, 0, 0)")
    )
      showNotice(
        "Day view is on. If this page still looks dark, pause the night-mode extension for this site and reload. In Edge, open Extensions or try Ctrl + Shift + N.",
        btn("Check again", dayView),
      );
  }
  let retry = 0;
  picture.onerror = () => {
    if (!source) return;
    if (retry++ === 0 && navigator.onLine) {
      picture.src = source + "?retry=1";
      return;
    }
    picture.hidden = true;
    body.dataset.artError = "true";
    showNotice(
      "The landscape could not load. Your tools are still available.",
      btn(
        "Reload artwork",
        () => {
          source = "";
          paint();
        },
        "art-retry",
      ),
    );
  };
  picture.onload = () => {
    picture.hidden = false;
    if (body.dataset.artError && notice.querySelector(".art-retry"))
      notice.hidden = true;
    delete body.dataset.artError;
  };
  function paint() {
    const next = place === "JP" ? "fuji.png" : "jade.png";
    $("loadArt").hidden = !campus.low();
    if (campus.low()) {
      if (notice.querySelector(".art-retry")) notice.hidden = true;
      picture.hidden = true;
      picture.removeAttribute("src");
      source = "";
      return;
    }
    if (source === next) return;
    source = next;
    retry = 0;
    picture.hidden = true;
    picture.src = next;
  }
  $("loadArt").onclick = () => {
    savePref("lite", false);
    if (ui.settings.theme === "Lite") {
      ui.settings.theme = "Snow white";
      ui.put("prefs", ui.settings);
    }
    ui.apply();
    paint();
  };
  const monitor = new MutationObserver(paint);
  monitor.observe(body, {
    attributes: true,
    attributeFilter: ["data-lite", "data-theme", "data-place"],
  });
  function go() {
    const found = $("cards").querySelector("article") || $("cards");
    found.tabIndex = -1;
    found.focus({ preventScroll: true });
    found.scrollIntoView({ block: "start" });
  }
  $("goSearch").onclick = go;
  $("q").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) go();
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.key !== "/" ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      document.querySelector("dialog[open]") ||
      e.target.closest("textarea,input,select,[contenteditable]")
    )
      return;
    e.preventDefault();
    $("q").focus();
    $("q").select();
  });
  // Comparisons and user-entered estimates are isolated by account and destination.
  const compareKey = () => "comparison-" + place;
  const chosen = () =>
    pref(compareKey(), []).filter((id) => guides().some((x) => x.id === id));
  function sync() {
    const ids = chosen(),
      strip = $("compareStrip");
    strip.hidden = !ids.length || tab !== "Explore";
    if (!strip.hidden)
      strip.replaceChildren(
        el("strong", ids.length + " / 3 selected"),
        btn("Compare & budget", () => compare(), "solid"),
        btn("Clear", () => {
          savePref(compareKey(), []);
          sync();
        }),
      );
    document.querySelectorAll("[data-compare]").forEach((b) => {
      const selected = ids.includes(b.dataset.compare);
      if (b.getAttribute("aria-pressed") === String(selected)) return;
      b.setAttribute("aria-pressed", String(selected));
      b.textContent = selected ? "✓ Selected" : "＋ Compare";
    });
  }
  window.enhanceGuide = (card, x, day) => {
    const top = card.querySelector(".row"),
      action = btn("＋ Compare", () => {
        let ids = chosen();
        if (ids.includes(x.id)) ids = ids.filter((id) => id !== x.id);
        else if (ids.length === 3) return compare(true);
        else ids.push(x.id);
        savePref(compareKey(), ids);
        sync();
      });
    action.dataset.compare = x.id;
    action.className = "pin";
    action.ariaLabel = "Compare " + x.title + " at " + x.org;
    const deadline = top.querySelector("small");
    if (x.date && x.date >= day) {
      const days = Math.round(
        (Date.parse(x.date) - Date.parse(day)) / 86400000,
      );
      if (days <= 14)
        deadline.prepend(
          el("b", days ? days + "d left · " : "Today · ", "closing"),
        );
    }
    top.append(action);
  };
  function compare(full = false) {
    const { modal, content } = campus.space("Compare programmes", "comparison");
    const programs = chosen().map((id) => guides().find((x) => x.id === id));
    const rate = campus.rate(),
      unit = campus.unit(),
      currency = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
    const heading = el("h2", "Compare programmes");
    const grid = el("div", "", "compareGrid");
    content.append(
      el("small", campus.nation().toUpperCase() + "   /   PERSONAL ESTIMATES"),
      heading,
    );
    if (full)
      content.append(
        el("p", "Three programmes selected. Remove one to add another."),
      );
    content.append(
      el(
        "p",
        "Enter your annual fees and monthly costs in " +
          unit +
          ". Estimates are saved in this browser. Confirm amounts with each institution.",
      ),
      grid,
    );

    const entries = new Map();
    const limit = input(
      "number",
      pref("monthly-limit-" + place, trip.profileBudget() ?? ""),
    );
    limit.min = "0";
    limit.step = "any";
    limit.placeholder = "Optional";
    const control = field("Monthly budget in ₹ ", limit);
    control.className = "ceiling";
    const report = btn("Download comparison ↓", () => {
      const lines = [
        "CCTC   /   " + campus.nation() + "   /   " + today(),
        "Personal estimates · amounts in " + unit,
        rate
          ? "1 INR = " +
            rate.rate +
            " " +
            unit +
            " on " +
            rate.date +
            " · Frankfurter"
          : "No INR reference available",
      ];
      if (limit.value && limit.validity.valid)
        lines.push("Monthly budget in INR · " + limit.value);
      for (const [item, entry] of entries) {
        lines.push(
          "",
          item.title + " · " + item.org,
          item.date ? "Deadline · " + item.date : "Verify deadlines",
          item.url,
        );
        entry.inputs.forEach((n, i) =>
          lines.push(
            costs[i] +
              " · " +
              (n.value && n.validity.valid
                ? n.value
                : i === 2 && n.validity.valid
                  ? "0"
                  : "—"),
          ),
        );
        lines.push(
          entry.amount.textContent,
          entry.label.textContent,
          entry.fit.textContent,
        );
      }
      campus.download(
        lines.join("\n"),
        "CCTC-" + place + "-" + today() + ".txt",
      );
    });
    const controls = row(control, report);
    controls.classList.add("budgetTools");
    content.insertBefore(controls, grid);
    const costs = ["Annual fees", "Living costs / month", "Funding / year"];
    limit.oninput = () => {
      if (limit.validity.valid) savePref("monthly-limit-" + place, limit.value);
      for (const entry of entries.values()) entry.sum();
    };
    function build(x) {
      const box = el("section"),
        key = "budget-" + place + "-" + x.id,
        stored = pref(key, ["", "", ""]),
        amount = el("strong"),
        label = el("small"),
        fit = el("div", "", "fit"),
        meter = el("div", "", "measure");
      amount.setAttribute("aria-live", "polite");
      box.append(
        el("small", x.org),
        el("h3", x.title),
        el(
          "p",
          x.date ? "Deadline · " + fmt(x.date) : "Check dates with provider",
        ),
        el("p", x.desc),
      );
      const inputs = costs.map((name, i) => {
        const n = input("number", stored[i]);
        n.min = "0";
        n.step = "any";
        n.placeholder = i === 2 ? "0" : "Enter amount";
        n.oninput = () => {
          if (n.validity.valid) {
            stored[i] = n.value;
            savePref(key, stored);
          }
          sum();
        };
        box.append(field(name + " · " + unit, n));
        return n;
      });
      function sum() {
        fit.textContent = "";
        meter.hidden = true;
        fit.classList.remove("over");
        if (
          inputs.some((n) => !n.validity.valid) ||
          inputs.slice(0, 2).some((n) => n.value === "")
        ) {
          amount.textContent = "Enter fees and living costs";
          label.textContent = "";
          return;
        }
        const [fees, living, funding] = inputs.map((n) => Number(n.value));
        const net = Math.max(0, fees + 12 * living - funding);
        amount.textContent = currency.format(net) + " " + unit + " / year";
        label.textContent = rate
          ? "≈ ₹" +
            currency.format(net / rate.rate) +
            " · Rate on " +
            fmt(rate.date)
          : "INR conversion unavailable";

        if (!rate) return;
        const monthly = net / rate.rate / 12;
        fit.textContent = "≈ ₹" + currency.format(monthly) + " / month";
        if (!limit.value || !limit.validity.valid) return;
        const delta = Number(limit.value) - monthly;
        fit.textContent +=
          " · ₹" +
          currency.format(Math.abs(delta)) +
          (delta < 0 ? " over budget" : " left");
        fit.classList.toggle("over", delta < 0);
        meter.hidden = false;
        meter.style.setProperty(
          "--share",
          Math.min(100, (monthly / Math.max(1, limit.value)) * 100) + "%",
        );
        meter.classList.toggle("over", delta < 0);
      }
      entries.set(x, { amount, label, fit, inputs, sum });
      box.append(
        amount,
        label,
        meter,
        fit,
        link("Official details", x.url),
        btn("Remove", () => {
          savePref(
            compareKey(),
            chosen().filter((id) => id !== x.id),
          );
          entries.delete(x);
          box.remove();
          sync();
          if (!chosen().length) modal.close();
        }),
      );
      sum();
      grid.append(box);
    }
    programs.forEach(build);
    content.append(btn("Return to results", () => modal.close(), "solid"));
  }
  let lens = "Recent",
    country = place;
  const rule =
    /scholar|application|admission|exchange|programme|program\b|fellowship|enrol|tuition|internship|summer school|research grant|call for|registration|deadline|opportunit|apply|training|workshop|招生|申请|奨学金|奖学金|募集/i;
  let lastHeadlines, lastLens;
  function headlines() {
    if (lastHeadlines === feed.items && country === place && lastLens === lens)
      return;
    lastHeadlines = feed.items;
    if (country !== place) {
      country = place;
      lens = "Recent";
    }
    lastLens = lens;
    let data = feed.items;
    const focused = data.filter((x) => rule.test(x.title));
    const bar = $("newsLens");
    bar.replaceChildren(
      ...["Recent", "Study calls"].map((k) => {
        const b = btn(k, () => {
          lens = k;
          headlines();
        });
        b.setAttribute("aria-pressed", String(lens === k));
        return b;
      }),
    );
    if (lens !== "Recent") data = focused;
    $("news").replaceChildren(...data.slice(0, 4).map(news));
    if (lens !== "Recent" && !data.length)
      $("news").append(
        el(
          "p",
          "No matching headlines right now. Check the full feed or official sources.",
        ),
      );
    if (lens !== "Recent")
      $("news").append(
        el(
          "small",
          "Filtered by headline keywords. Check dates at the source.",
        ),
      );
  }
  function refreshView() {
    paint();
    sync();
    if (tab !== "Explore") return;
    headlines();
    const count = $("cards").querySelectorAll("article").length;
    $("goSearch").textContent = $("q").value.trim() ? count + " ↵" : "↵";
  }
  addEventListener("radar-render", () => queueMicrotask(refreshView));

  document
    .querySelector(".brand")
    .addEventListener("click", () => navigate("Explore"));
  // The initial request can complete before all deferred scripts are ready.
  render();
  setTimeout(checkSurface, 1200);
})();
