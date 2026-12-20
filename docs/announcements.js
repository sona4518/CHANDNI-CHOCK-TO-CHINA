(() => {
  const edition = "1.9.4";
  const key = "announcement-" + edition;
  const summary =
    "A quick update from C C T C. We plan to move expired listings out of your way by December twenty fifth. A private Activities folder is also on our roadmap. Here’s what students asked for.";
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
    <p class="roadDate">20 December 2026 · Student roadmap</p>
    <p>Yeh hamara plan hai. The changes below are not live yet. Open a section for details.</p>
    <article class="roadCard">
    <small>01　 STUDENT REQUEST　 •　 NEXT UPDATE</small>
    <h3>Open opportunities first</h3>
    <strong>Implementation deadline · 25 December 2026</strong>
    <p>Purani deadline, nayi confusion? Students told us that closed calls can bury the ones they can still apply for.</p>
    <details id="freshPlan"><summary>How the clean-up will work</summary>
    <p><b>Check the actual deadline.</b> We plan to check the intake, closing time, time zone and official extensions. Posting date aur last date alag hain. Missing or conflicting dates will go to “Needs verification”.</p>
    <p><b>Keep the feed useful.</b> Expired, withdrawn and superseded calls will move to a searchable archive. Old news and repeated posts will give way to fresh updates. Results, awards and event reports will stay out of open applications.</p>
    <p><b>Keep the history.</b> An older call that is still open stays visible. An official extension or new intake can bring it back. Saved references will remain available with a status label. Less scrolling, more time to apply.</p></details></article>
    <article class="roadCard localPlan">
    <small>02　 PRIVATE BY DESIGN　 •　 DATE TO BE CONFIRMED</small>
    <h3>My Activities, on my device</h3>
    <p>Sirf yeh post hatani hai? “Mark read &amp; remove” will hide just that item for you. The next update from the same source will still appear.</p>
    <details id="activityPlan"><summary>See the proposed controls</summary>
    <p><b>Shortlist · Save · Mark read · Mark unread · Mark read &amp; remove.</b> Use them on opportunities, news and updates. Find saved items, read history and removed posts in Activities. Undo, restore, search by date or source, and delete individual entries or clear history yourself. No automatic deletion.</p>
    <p><b>Sign in first.</b> Guests will see “Please sign in or create an account to use Activities.” On first use, create or choose a private folder on this device and grant access. Reconnect it if access expires.</p>
    <p><b>Aapki history, aapke paas.</b> The plan keeps these activity records and shortlists in your folder, separate by profile. No server copy or cloud database. Choose a folder outside cloud sync. If folder access is unavailable, we will explain the limitation. Other account features stay as they are.</p></details></article>
    <h3>What comes first?</h3>
    <details class="roadList"><summary>10 priorities in order</summary><ol>
    <li>Separate applications from old news</li><li>Show evidence for each scholarship rule</li><li>Check personal eligibility</li><li>Monitor more Chinese sources</li><li>Expand research and books</li><li>Verify supervisors</li><li>Build Literature Review Studio</li><li>Expand HSK Learning World</li><li>Personalise Home and Study Mode</li><li>Add cinematic themes and a journey map</li></ol></details>
    <details class="roadList"><summary>A · A simpler student experience</summary>
    <p>Roz ke kaam pehle. The proposed improvements build on tools you already use.</p><ol>
    <li><b>Personal Home.</b> Resume an application, see today’s opportunities or revisit difficult words.</li>
    <li><b>Three modes.</b> Explore with art, Study with fewer distractions or Research with dense comparisons.</li>
    <li><b>Seven scenes.</b> Suzhou spring, Hangzhou summer, Beijing autumn, Harbin winter, Midnight Shanghai, Dunhuang Manuscript and Bamboo Library with optional soundscapes.</li>
    <li><b>Remember my place.</b> Restore filters and scroll position, even after a trip to the top.</li>
    <li><b>Comparison tray.</b> Compare two or three options by funding, language, deadlines, duration, supervisor, fees and documents. Show only differences.</li>
    <li><b>Announcements.</b> Hindi, English and Mandarin voices, playback speed, important news only, past editions, confirmed calendar dates, Try it now links and optional read-status sync for bulletins only.</li>
    <li><b>Journey map.</b> Explore, find funding, check eligibility, choose a university and supervisor, prepare, apply, track and plan departure.</li>
    <li><b>Quiet study.</b> Pause interruptions and make puzzles optional.</li>
    <li><b>Everyday controls.</b> Search commands, shortcuts, favourites, recent tools, undo, reading progress, one-handed navigation, low-data and offline shelves, accessibility presets, separate audio controls and custom workspaces.</li></ol></details>
    <details class="roadList"><summary>B · Better evidence and deeper learning</summary><p>Har claim ke saath source. See what was checked and where the gaps are.</p><ol>
    <li><b>Better labels.</b> Separate open calls, admissions, extensions, results, events, news, upcoming and uncertain records.</li>
    <li><b>Scholarship evidence.</b> Original Chinese notice, translations, eligibility, fees, stipend, dates, steps, documents, supervisor rules and a dated change log.</li>
    <li><b>Am I eligible?</b> Compare your background and language scores with published rules. Explain matches, gaps, exclusions and unknowns without predicting admission.</li>
    <li><b>China coverage map.</b> Monitor schools, departments, city and provincial offices, CSC, embassies, public WeChat notices, presses, associations, fellowships and research jobs. Distinguish failed checks from no news.</li>
    <li><b>25 research collections.</b> Journalism, political communication, platforms, WeChat, Weibo, Douyin and TikTok, Xiaohongshu, international communication, global media, governance, public opinion, propaganda, censorship, AI, algorithms, digital culture, India–China relations, Global South, film and TV, education, platform labour, computational communication, health, environment and history. Connect timelines, authors, universities, journals and datasets.</li>
    <li><b>Research gaps.</b> Compare years, regions, methods, platforms, open questions and conflicting findings. Sparse results alone do not prove a gap.</li>
    <li><b>Literature Review Studio.</b> Compare theories, samples, methods, findings and limits. Track DOIs, citations, RIS and BibTeX exports, notes, questions, reading priority, corrections and retractions.</li>
    <li><b>Supervisors.</b> Match names, department, role, ORCID, research, methods, projects, contacts and official profiles. Check recruitment separately.</li>
    <li><b>Books.</b> Separate new, forthcoming, rediscovered and revised titles. Track originals, translations, edited volumes, monographs, academic presses, editions, ISBNs and legal access.</li>
    <li><b>HSK Learning World.</b> Tone Theatre, Character Garden, stroke and pinyin games, campus stories, a café, Beijing directions, scholarship interviews, professor meetings, Listening Cinema, Mistake Museum, daily challenges, memory reviews and mock exams.</li>
    <li><b>Weekly digest.</b> Funding, admissions, papers, books, conferences, university and supervisor profiles, a research topic, Mandarin challenge and deadlines. Kiske liye hai? Agla step kya hai?</li>
    <li><b>Weekly audit.</b> Flag duplicates, mislabels, old deadlines, incorrect dates and translations, broken sources, name collisions, retractions, missing issues and unreachable portals.</li></ol></details>
    <details class="roadList"><summary>Progress and remaining checks</summary><p><b>Available now.</b> Spoken updates, local read status, the 16-page quick guide, illustrated manual, desktop installers, tone practice and combined topic search.</p>
    <p><b>Still open.</b> Cross-device bulletin status, reliable access to two Chinese source pages, licensed CNKI, Wanfang and CQVIP feeds, independent record checks, full 3D character motion, physical iPhone and Mac tests and app store publishing.</p><p><b>Later.</b> Resend email setup and Android device checks. Payments and subscriptions stay off.</p></details>
    <h3>Running now · scheduled checks</h3><div id="newsTimes"></div>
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
      clearTimeout(a.greetTimer);
      if (a.greeting) window.speechSynthesis.cancel();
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
    const player = new Audio("bulletin-194.mp3");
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
    run.timer = setTimeout(() => finish(false), 25000);
    function brief() {
      if (run !== active || run.started) return;
      run.started = true;
      clearTimeout(run.greetTimer);
      run.greeting = null;
      if (run.owner !== trip.who() || document.hidden) {
        stop();
        return;
      }
      try {
        player.play().catch(() => finish(false));
      } catch {
        finish(false);
      }
    }
    // Only a device-local voice may receive a profile name.
    const raw = String(account.display || account.name || "").trim();
    const first = raw.includes("@") ? "" : raw.split(/\s+/)[0];
    const valid = /^[\p{L}\p{M}’'-]{1,30}$/u.test(first);
    bar.firstElementChild.textContent = valid
      ? "Hello, " + first + " · Playing announcements…"
      : "Playing announcements…";
    const synth = window.speechSynthesis;
    if (!valid || !synth || synth.speaking || synth.pending) return brief();
    try {
      const lang = /[\u0900-\u097f]/.test(first)
        ? "hi"
        : /\p{Script=Han}/u.test(first)
          ? "zh"
          : "en";
      const voices = synth
        .getVoices()
        .filter((v) => v.localService && v.lang.startsWith(lang));
      const voice =
        voices.find((v) =>
          /zira|heera|hazel|samantha|karen|moira|tessa|susan|female|huihui|kalpana|neerja|aria/i.test(
            v.name,
          ),
        ) || voices[0];
      if (!voice) return brief();
      const greet = (run.greeting = new SpeechSynthesisUtterance(
        { hi: "नमस्ते ", zh: "你好，", en: "Hello, " }[lang] + first,
      ));
      greet.voice = voice;
      greet.lang = voice.lang;
      greet.rate = 0.95;
      greet.onend = greet.onerror = brief;
      run.greetTimer = setTimeout(() => {
        if (run === active && run.greeting) {
          synth.cancel();
          brief();
        }
      }, 3300);
      synth.speak(greet);
    } catch {
      brief();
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
