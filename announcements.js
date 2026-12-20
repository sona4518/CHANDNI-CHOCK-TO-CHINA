(() => {
  const edition = "1.9.3";
  const key = "announcement-" + edition;
  const summary =
    "Welcome back to Chandni Chowk to China. There's a new quick guide for students. Practise Mandarin tones in Study Path, or combine research topics using a plus sign. The next scheduled checks cover scholarships and research. Here are the details.";
  const schedules = [
    ["Research Monitor", 1, 20],
    ["OpenAlex archive", 3, 45],
    ["University and scholarship notices", 5, 35],
    ["Research databases", 6, 10],
  ];
  const seen = new Set();
  let active;
  const panel = document.createElement("dialog");
  panel.id = "bulletin";
  panel.setAttribute("aria-labelledby", "newsHeading");
  panel.innerHTML = `<header><button aria-label="Close announcements" type="button">×</button><small>CCTC　 /　 ${edition}</small><h2 id="newsHeading">Announcements</h2></header>
    <section><p id="newsVoice" role="status"></p><button id="newsReplay">Replay audio</button> <button id="newsRead">Mark as read</button>
    <h3>What’s new</h3>
    <p><b>Start in minutes.</b> The new 16-page student guide brings together the main tools, download links and large QR codes.</p>
    <p><b>Hear a tone.</b> In HSK Studio, open Study path → Tones. Listen to the word, then identify the dictionary tone of the specified syllable.</p>
    <p><b>Search two topics.</b> In Research desk → Library, select All topics and try <strong>media + WeChat</strong>. The China archive now includes 1,492 additional Chinese-language leads from 2006–2016.</p>
    <h3>Next scheduled checks</h3><div id="newsTimes"></div>
    <p><small>Shown in your local time. Checks may start late and may find no new records. Feature release dates will appear here once confirmed.</small></p>
    <details><summary>Read the audio summary</summary><p>${summary}</p></details>
    <p><a href="https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest" target="_blank" rel="noopener">Release notes & downloads ↗</a></p></section>`;
  const bar = document.createElement("div");
  bar.id = "bulletinAudio";
  bar.hidden = true;
  bar.innerHTML =
    '<span role="status">Playing announcements…</span><button>Read now</button><button>Stop</button>';
  document.body.append(panel, bar);
  const find = (id) => document.getElementById(id);
  const status = find("newsVoice");
  function refresh() {
    const btn = find("announcements");
    if (!btn) return;
    const fresh = !(seen.has(trip.who()) || trip.pref(key));
    btn.classList.toggle("unheard", fresh);
    btn.setAttribute(
      "aria-label",
      fresh ? "Announcements, new" : "Announcements",
    );
    btn.title = fresh
      ? "New announcements · Listen, then read"
      : "Listen to announcements";
  }
  function mark() {
    if (!panel.open || document.hidden || panel.dataset.owner !== trip.who())
      return;
    seen.add(trip.who());
    try {
      trip.savePref(key, true);
    } catch {}
    find("newsRead").hidden = true;
    refresh();
  }
  function times() {
    const now = new Date();
    const rows = schedules
      .map(([name, h, m]) => {
        const date = new Date(now);
        date.setUTCHours(h, m, 0, 0);
        if (date <= now) date.setUTCDate(date.getUTCDate() + 1);
        return { name, date };
      })
      .sort((a, b) => a.date - b.date);
    find("newsTimes").replaceChildren(
      ...rows.map(({ name, date }) => {
        const row = document.createElement("div"),
          t = document.createElement("time");
        t.dateTime = date.toISOString();
        t.textContent = date.toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
          timeZoneName: "short",
        });
        row.append(name, t);
        return row;
      }),
    );
  }
  function stop() {
    const a = active;
    active = null;
    if (a) {
      clearTimeout(a.timer);
      a.player.pause();
    }
    bar.hidden = true;
    find("newsReplay").disabled = false;
  }
  function show(heard) {
    stop();
    if (!panel.open) {
      panel.dataset.owner = trip.who();
      times();
      panel.showModal();
      panel.scrollTop = 0;
    }
    status.textContent = heard
      ? "Audio complete"
      : "You can read the summary below or replay the audio.";
    find("newsRead").hidden = heard || seen.has(trip.who()) || !!trip.pref(key);
    if (heard) mark();
  }
  function play() {
    if (active) return;
    const player = new Audio("bulletin-193.mp3");
    const run = (active = { player, owner: trip.who() });
    function finish(ok) {
      if (run !== active) return;
      if (run.owner !== trip.who() || document.hidden) {
        stop();
        return;
      }
      show(ok);
    }
    if (panel.open) {
      status.textContent = "Playing announcements…";
      find("newsReplay").disabled = true;
    } else bar.hidden = false;
    player.onended = () => finish(true);
    player.onerror = () => finish(false);
    run.timer = setTimeout(() => finish(false), 35000);
    try {
      player.play().catch(() => finish(false));
    } catch {
      finish(false);
    }
  }
  panel.querySelector("header button").onclick = () => panel.close();
  panel.onclose = () => {
    if (!panel.open) stop();
  };
  find("newsReplay").onclick = play;
  find("newsRead").onclick = mark;
  bar.children[1].onclick = () => show(false);
  bar.children[2].onclick = stop;
  addEventListener("keydown", (e) => {
    if (active && !panel.open && e.key === "Escape") stop();
  });
  addEventListener("storage", refresh);
  addEventListener("cctc-user-changed", () => {
    if (active && active.owner !== trip.who()) stop();
    if (panel.open && panel.dataset.owner !== trip.who()) panel.close();
    refresh();
  });
  window.cctcBulletin = { play, refresh };
  if (window.trip) refresh();
})();
