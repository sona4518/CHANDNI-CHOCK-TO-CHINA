(() => {
  const store = window.radarStore,
    panel = $("panel"),
    modal = $("studio"),
    status = $("response");
  const keys = ["Dashboard", "Notebook", "Focus", "Music", "Settings", "Help"];
  const paths = [
    "M3 3h7v9H3z M14 3h7v5h-7z M3 16h7v5H3z M14 12h7v9h-7z",
    "M5 3h15v18H5z M9 3v18 M3 8h4 M3 16h4",
    "M9 2h6 M12 6a8 8 0 1 0 .01 0 M12 10v4l3 2 M18 7l2-2",
    "M9 17V5l11-2v12 M9 17a3 3 0 1 1-3-3h3 M20 15a3 3 0 1 1-3-3h3",
    "M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z",
    "M12 2a10 10 0 1 0 .01 0 M9 9a3 3 0 1 1 4 3q-1 0-1 2 M12 17v.2",
  ];
  function read(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem("radar:" + key)) ?? fallback;
    } catch {
      return fallback;
    }
  }
  function put(key, val) {
    localStorage.setItem("radar:" + key, JSON.stringify(val));
  }
  const settings = read("prefs", {
    theme: "Snow white",
    reading: "Standard",
    lang: "English",
    motion: !matchMedia("(prefers-reduced-motion: reduce)").matches,
    volume: 25,
  });
  const wantsDay = new URLSearchParams(location.search).get("view") === "day";
  function useDay() {
    settings.theme = "Snow white";
    settings.reading = "Standard";
    put("prefs", settings);
  }
  if (wantsDay) useDay();
  const dict = {
    हिन्दी: [
      "डैशबोर्ड",
      "नोटबुक",
      "एकाग्रता",
      "संगीत",
      "सेटिंग्स",
      "मदद",
      "खोजें",
      "खबरें",
      "मेरे आवेदन",
      "टोक्यो",
      "जापान में पढ़ाई",
      "विश्वविद्यालय, विषय या कोर्स खोजें",
      "बीजिंग",
      "नई दिल्ली",
      "अवसर",
      "ताज़ा खबरें",
      "सूचनाएँ",
      "खाता",
      "लॉग इन",
      "विवरण →",
      "＋ सहेजें",
      "सभी",
      "खुले",
      "गाइड",
      "बंद",
      "अंतिम तारीख",
      "नोट सहेजें",
      "नया नोट",
      "शुरू करें",
      "रोकें",
      "सभी श्रेणियाँ", "स्रोत सूचनाएँ", "आगामी", "तारीखें जाँचें",
    ],
    中文: [
      "我的主页",
      "笔记本",
      "专注",
      "音乐",
      "设置",
      "帮助",
      "探索",
      "动态",
      "我的申请",
      "东京",
      "留学日本",
      "搜索学校、项目或关键词",
      "北京",
      "新德里",
      "学习机会",
      "最新动态",
      "通知",
      "账户",
      "登录",
      "详情 →",
      "＋ 收藏",
      "全部",
      "开放申请",
      "项目指南",
      "已截止",
      "截止日期",
      "保存笔记",
      "新笔记",
      "开始",
      "暂停",
      "全部类别", "来源公告", "即将开放", "核对日期",
    ],
  };
  const tr = (i, f) => dict[settings.lang]?.[i] || f;
  function language() {
    document.documentElement.lang =
      { 中文: "zh", हिन्दी: "hi" }[settings.lang] || "en";
    document
      .querySelectorAll("nav [data-tab]")
      .forEach((b, i) => (b.textContent = tr(6 + i, b.dataset.tab)));
    $("welcome").textContent =
      place === "JP" ? tr(10, "STUDY IN JAPAN") : "CHANDNI CHOWK TO CHINA";
    if (tab === "Explore")
      $("q").placeholder = tr(11, "Search across CCTC");
    $("title").textContent = tr(
      tab === "Explore" ? 14 : tab === "Updates" ? 7 : 8,
      tab === "Explore" ? "Opportunities" : tab,
    );
    document.querySelector("aside h2").textContent = tr(15, "Latest updates");
    $("login").textContent = account.name
      ? tr(17, "Account")
      : tr(18, "Sign in");
    $("alerts").textContent = $("alerts").textContent.replace(
      /^Alerts|^सूचनाएँ|^通知/,
      tr(16, "Alerts"),
    );
    // Scope names are stable across reordered controls and newly added stages.
    const labels = {All:21, Open:22, "Programme guides":23, Closed:24,
      "Source notices":31, Upcoming:32, "Check dates":33};
    for (const button of document.querySelectorAll("#tabs button[data-scope]")) {
      const scope=button.dataset.scope;
      const label=tr(labels[scope],scope);
      if(button.textContent!==label)button.textContent=label;
    }
    for (const bar of document.querySelectorAll(":is(#cards,#extended) article[data-record] .actions")) {
      const details=bar.firstElementChild,save=bar.querySelector(".shortlistAction");
      if(details?.tagName==="BUTTON" && details.textContent!==tr(19,"Details →"))details.textContent=tr(19,"Details →");
      if(save&&save.textContent!==tr(20,"＋ Shortlist"))save.textContent=tr(20,"＋ Shortlist");
    }
    if ($("category").options[0])
      $("category").options[0].textContent = tr(30, "All categories");
  }
  window.addEventListener("radar-render", () => queueMicrotask(language));
  $("order").onchange = render;
  function apply() {
    const b = document.body.dataset;
    b.theme = settings.theme;
    b.reading = settings.reading;
    b.motion = settings.motion;
    $("dock").replaceChildren(
      ...keys.map((key, i) => {
        let button = btn("", () => open(key));
        button.id = "tool" + i;
        button.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
          paths[i] +
          '"/></svg>';
        button.append(tr(i, key));
        return button;
      }),
    );
    render();
  }
  let current = "",
    generation = 0;
  function open(key, param) {
    const token = ++generation;
    current = key;
    panel.dataset.view=key;
    panel.replaceChildren();
    status.textContent = "";
    $("toolTitle").textContent = tr(keys.indexOf(key), key);
    if (!modal.open) modal.showModal();
    Promise.resolve(views[key](param, token)).catch(
      (e) => (status.textContent = e.message),
    );
    window.polish?.(key, panel);
    if(key==="Settings"){
      window.StudyHealth?.settings(panel);
      const jumps=el("nav","","settingLinks");jumps.ariaLabel="Jump to settings";
      for(const h of panel.querySelectorAll("h3")){
        const jump=btn(h.textContent,()=>{h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView({block:"center"})});jumps.append(jump);
      }
      if(jumps.childElementCount){
        const query=el("input");
        query.type="search";query.ariaLabel="Find a setting";
        query.placeholder="Find a setting, e.g. motion or updates";
        const found=el("div","","settingHits");
        const count=el("small");count.role="status";
        function searchSettings(){
          const text=query.value.trim().toLowerCase();
          found.replaceChildren();count.textContent="";
          jumps.hidden=!!text;
          if(!text)return;
          const seen=new Set();
          for(const n of panel.querySelectorAll("h3,summary,label,button,.versionDesk strong")){
            if(n.closest(".settingLinks,.settingHits,[hidden]")||n.closest("label")&&n.tagName!=="LABEL")continue;
            const label=[...n.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent).join(" ").trim()||n.innerText?.trim();
            if(!label||!(label+" "+(/animation/i.test(label)?"motion":"")).toLowerCase().includes(text)||seen.has(label))continue;
            seen.add(label);
            found.append(btn(label,()=>{
              query.value="";searchSettings();
              for(let d=n.parentElement?.closest("details");d;d=d.parentElement?.closest("details"))d.open=true;
              const control=n.control||n;
              if(control.tabIndex<0)control.tabIndex=-1;
              control.focus({preventScroll:true});control.scrollIntoView({block:"center"});
            }));
          }
          count.textContent=seen.size?seen.size+" matching settings":"No matching setting. Try another word.";
        }
        query.oninput=searchSettings;
        query.onkeydown=e=>{if(!e.isComposing&&e.key==="Enter"){e.preventDefault();found.firstChild?.click()}};
        panel.prepend(query,count,found,jumps);
      }
    }
    modal.scrollTop = 0;
  }
  modal.addEventListener("close", () => {
    generation++;
    panel.replaceChildren();
  });
  function group(...nodes) {
    const div = el("div", "", "strip");
    div.append(...nodes);
    return div;
  }
  function field(text, input) {
    const label = el("label", text);
    label.append(input);
    return label;
  }
  function select(title, values, value, fn) {
    const x = el("select");
    opts(x, values);
    x.value = value;
    x.onchange = () => {
      if(current==="Settings")x.focus({preventScroll:true});
      fn(x.value);
    };
    return field(title, x);
  }
  function download(text, name, type = "text/plain") {
    const a = el("a");
    a.download = name;
    a.href = URL.createObjectURL(new Blob([text], { type }));
    window.cctcSave(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function calendar(x) {
    const escape = (s) =>
      s
        .replaceAll("\\", "\\\\")
        .replace(/[,;]/g, "\\$&")
        .replace(/\r?\n/g, "\\n");
    download(
      [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//CCTC//EN",
        "BEGIN:VEVENT",
        "UID:" + x.id + "@china-radar",
        "DTSTAMP:" +
          new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
          "Z",
        "DTSTART;VALUE=DATE:" + x.date.replaceAll("-", ""),
        "SUMMARY:" + escape(x.title + " · deadline (local deadline date)"),
        "URL:" + x.url,
        "BEGIN:VALARM",
        "TRIGGER:-P2D",
        "ACTION:DISPLAY",
        "DESCRIPTION:Check application deadline",
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR",
        "",
      ].join("\r\n"),
      "deadline.ics",
      "text/calendar",
    );
  }
  window.radarExtras = (x) => {
    const note = btn("Take notes", () => {
      $("detail").close();
      open("Notebook", { title: x.title, body: x.url + "\n" });
    });
    const links = group(
      note,
      btn("Copy source", async (e) => {
        try {
          await navigator.clipboard.writeText(x.url);
          e.target.textContent = "Copied";
        } catch {
          e.target.textContent = "Use the official link above";
        }
      }),
    );
    if (x.date) links.append(btn("Add to calendar", () => calendar(x)));
    $("body").append(links);
  };
  const all = guides;
  function dashboard() {
    const items = all().filter((x) => applicationStage(x));
    const active = items.filter((x) =>
      ["Applying", "Shortlisted"].includes(applicationStage(x)),
    );
    const due = active
      .filter((x) => Catalog.status(x,today())==="Open")
      .sort((a, b) => a.date.localeCompare(b.date));
    const metrics = el("div", "", "metrics");
    for (const [label, value] of [
      ["Saved", items.length],
      ["In progress", active.length],
      [
        "Submitted",
        items.filter((x) => applicationStage(x) === "Submitted").length,
      ],
    ]) {
      const box = el("div");
      box.append(el("b", String(value)), el("small", label));
      metrics.append(box);
    }
    const thisWeek=items.filter(x=>Catalog.status(x,today())==="Open"&&x.date&&Date.parse(x.date)-Date.parse(today())<=7*86400000&&["Shortlisted","Applying"].includes(applicationStage(x)));
    if(thisWeek.length){const week=el("section","","dueWeek");week.append(el("h3","Due in the next seven days"));for(const x of thisWeek.sort((a,b)=>a.date.localeCompare(b.date)))week.append(link(fmt(x.date)+" · "+x.title,x.url));panel.append(week)}
    panel.append(el("h3","Application overview"),metrics);
    if (!account.name)
      panel.append(
        btn(
          "Sign in to track applications",
          () => {
            modal.close();
            showAuth();
          },
          "solid",
        ),
      );
    panel.append(el("h3", "Upcoming deadlines"));
    const deadlines=due;
    if (!due.length)
      panel.append(
        el(
          "p",
          "Shortlist an opportunity to track its deadline here.",
        ),
      );
    for (const x of deadlines) {
      const line = el("div", "", "entry");
      const days = (Date.parse(x.date) - Date.parse(today())) / 86400000;
      line.append(
        el(
          "small",
          fmt(x.date) +
            " · local deadline · " +
            (days ? days + " days left" : "Today"),
        ),
        el("strong", x.title + " · " + x.org),
        btn("Calendar", () => calendar(x)),
        link("Check source", x.url),
      );
      panel.append(line);
    }

    panel.append(
      el("h3", "Application checklist"),
      el(
        "small",
        "Saved on this device. Check each university’s requirements.",
      ),
    );
    const key =
        (place === "JP" ? "JP:" : "") +
        "tasks-" +
        (account.uid || account.name || "guest"),
      tasks = read(key, []);
    for (const t of [
      "Confirm eligibility",
      "Prepare transcripts",
      "Ask for references",
      "Review study plan",
      "Check the official deadline",
    ]) {
      const c = el("input");
      c.type = "checkbox";
      c.checked = tasks.includes(t);
      c.onchange = () => {
        if (c.checked) tasks.push(t);
        else tasks.splice(tasks.indexOf(t), 1);
        put(key, tasks);
      };
      const l = field(t, c);
      l.className = "check";
      panel.append(l);
    }
  }
  async function notebook(initial, token) {
    const cloud = store && account.uid,
      key = "notes-" + (account.name || "guest");
    panel.append(
      el(
        "p",
        cloud
          ? "Private notes synced to your account."
          : "Notes stay in this browser. Anyone using this browser profile may read them.",
      ),
    );
    const loading = el("p", "Opening notebook…");
    if (cloud) panel.append(loading);
    let notes;
    try {
      notes = cloud ? await store.notes() : read(key, []);
    } finally {
      loading.remove();
    }
    if (token !== generation) return;
    const title = el("input"),
      body = el("textarea"),
      list = el("div"),
      search = el("input");
    title.maxLength = 120;
    body.maxLength = 12000;
    body.rows = 7;
    search.type = "search";
    search.placeholder = "Search notes";
    search.ariaLabel = "Search notes";
    let id;
    function edit(note = {}) {
      id = note.id;
      title.value = note.title || "";
      body.value = note.body || "";
      remove.hidden = !id;
      status.textContent = "";
      modal.scrollTop = 0;
    }
    function refreshList() {
      list.replaceChildren(
        ...notes
          .filter((n) =>
            (n.title + " " + n.body)
              .toLowerCase()
              .includes(search.value.toLowerCase()),
          )
          .map((n) => btn(n.title, () => edit(n), "note")),
      );
    }
    const remove = btn("Delete", async () => {
      if (!id || !confirm("Delete this note?")) return;
      try {
        if (cloud) await store.eraseNote(id);
        notes.splice(
          notes.findIndex((n) => n.id === id),
          1,
        );
        if (!cloud) put(key, notes);
        edit();
        refreshList();
      } catch (e) {
        status.textContent = e.message;
      }
    });
    const save = btn(
      tr(26, "Save note"),
      async () => {
        if (!title.value.trim() || !body.value.trim()) {
          status.textContent = "Enter a title and note.";
          return;
        }
        save.disabled = true;
        try {
          const n = {
            title: title.value.trim(),
            body: body.value,
            id: id || crypto.randomUUID(),
          };
          const saved = cloud ? await store.writeNote(n) : n;
          if (id)
            notes.splice(
              notes.findIndex((r) => r.id === id),
              1,
            );
          notes.unshift(saved);
          if (!cloud) put(key, notes);
          id = saved.id;
          remove.hidden = false;
          refreshList();
          status.textContent = "Note saved.";
        } catch (e) {
          status.textContent = e.message;
        } finally {
          save.disabled = false;
        }
      },
      "solid",
    );
    search.oninput = refreshList;
    panel.append(
      field("Title", title),
      field("Note", body),
      group(
        save,
        btn(tr(27, "New note"), () => edit()),
        remove,
        btn("Export notes", () =>
          download(
            notes.map((n) => n.title + "\n" + n.body).join("\n\n"),
            "CCTC-notes.txt",
          ),
        ),
      ),
      search,
      list,
    );
    edit(initial);
    refreshList();
  }
  let audio,
    gain,
    player,
    step = 0;
  function unlock() {
    if (!audio) {
      audio = new AudioContext();
      gain = audio.createGain();
      gain.gain.value = settings.volume / 100;
      gain.connect(audio.destination);
    }
    audio.resume();
  }
  function tone(freq, duration, level, type = "sine", delay = 0) {
    if (!audio) return;
    const o = audio.createOscillator(),
      amp = audio.createGain(),
      t = audio.currentTime + delay;
    o.type = type;
    o.frequency.value = freq;
    o.connect(amp);
    amp.connect(gain);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(level, t + 0.045);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.start(t);
    o.stop(t + duration + 0.02);
  }
  const scores = {
    "Fuji · Floating lanterns": [0, 5, 7, 8, 12, 17, 12, 8, 7, 5, 3, 0],
    "Yue · Moon garden": [0, 7, 12, 14, 16, 14, 7, 4, 2, 7, 9, 4],
    "Raga · First light": [0, 7, 0, 12, 16, 17, 19, 23, 19, 17, 16, 12],
    "Lotus · Monsoon": [0, 12, 7, 5, 14, 12, 5, 2, 5, 7, 0, 5, 7, 10, 12, 14],
    "Silk · Three rivers": [
      0, 7, 3, 5, 7, 12, 15, 17, 19, 14, 12, 10, 7, 3, 5, 2,
    ],
    "Bridge · Dusk": [0, 4, 7, 9, 14, 12, 7, 4, 7, 16, 14, 9],
  };
  function play() {
    const name = settings.score || Object.keys(scores)[place === "JP" ? 0 : 1],
      sequence = scores[name];
    const f = 196 * 2 ** (sequence[step % sequence.length] / 12);
    if (step % 4 === 0) tone(98, 4, 0.19);
    if (name !== "Yue · Moon garden") tone(147, 3, 0.1, "sine", 0.24);
    tone(f, 2.7, 0.3, "triangle");
    tone(f * 2, 1, 0.08, "sine", 0.05);
    step++;
  }
  function music() {
    const v = el("input");
    v.type = "range";
    v.min = 0;
    v.max = 80;
    v.value = settings.volume;
    v.oninput = () => {
      settings.volume = +v.value;
      if (gain) gain.gain.value = v.value / 100;
      put("prefs", settings);
    };
    const start = btn(
      player ? "Stop music" : "Play music",
      () => {
        unlock();
        if (player) {
          clearInterval(player);
          player = null;
          start.textContent = "Play music";
        } else {
          step = 0;
          play();
          player = setInterval(play, 810);
          start.textContent = "Stop music";
        }
      },
      "solid",
    );
    panel.append(
      el(
        "p",
        "Original instrumental loops inspired by Indian drones and Chinese plucked strings. Sound starts only when you press play.",
      ),
      select(
        "Soundscape",
        Object.keys(scores),
        settings.score || Object.keys(scores)[place === "JP" ? 0 : 1],
        (v) => {
          step = 0;
          settings.score = v;
          put("prefs", settings);
        },
      ),
      field("Music and chime volume", v),
      start,
    );
  }
  let timerEnd = 0,
    remaining = 1500,
    alarm = read("alarm", 0);
  function ring(label) {
    [392, 494, 587, 784].forEach((f, i) =>
      tone(
        f,
        2,
        { Gentle: 0.12, Standard: 0.4, Strong: 0.72 }[
          window.trip?.pref("strength", "Standard")
        ] || 0.4,
        "sine",
        i * 0.21,
      ),
    );
    $("reminder").hidden = false;
    $("reminder").replaceChildren(
      el("b", label),
      btn("Dismiss", () => ($("reminder").hidden = true)),
    );
    if (window.Notification?.permission === "granted" && settings.notify)
      try {
        new Notification("CCTC", { body: label });
      } catch {}
  }
  function focus() {
    const display = el("div", "", "counter");
    display.id = "counter";
    const start = btn(
      timerEnd ? tr(29, "Pause") : tr(28, "Start"),
      () => {
        unlock();
        if (timerEnd) {
          remaining = Math.ceil((timerEnd - Date.now()) / 1000);
          timerEnd = 0;
        } else timerEnd = Date.now() + remaining * 1000;
        open("Focus");
      },
      "solid",
    );
    const at = el("input");
    at.type = "datetime-local";
    if (alarm)
      at.value = new Date(alarm - new Date(alarm).getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
    panel.append(
      display,
      group(
        ...[5, 15, 25, 50].map((m) =>
          btn(m + " min", () => {
            timerEnd = 0;
            remaining = m * 60;
            open("Focus");
          }),
        ),
      ),
      group(
        start,
        btn("Reset", () => {
          timerEnd = 0;
          remaining = 1500;
          open("Focus");
        }),
      ),
      el("h3", "Personal alarm"),
      field("Your local date and time", at),
      group(
        btn("Set alarm", () => {
          unlock();
          const t = new Date(at.value).getTime();
          if (!(t > Date.now())) {
            status.textContent = "Choose a future time.";
            return;
          }
          alarm = t;
          put("alarm", alarm);
          open("Focus");
        }),
        btn("Cancel alarm", () => {
          alarm = 0;
          put("alarm", 0);
          open("Focus");
        }),
      ),
      el(
        "p",
        alarm
          ? "Alarm set for " + new Date(alarm).toLocaleString()
          : "No alarm set.",
      ),
      el(
        "small",
        "Keep this tab open and device awake. Background tabs may delay alerts. For important dates use Add to calendar.",
      ),
    );
    tick();
  }
  let clockKey;
  function drawClock(id, city, timeZone, now) {
    const lang = document.documentElement.lang;
    const date = now.toLocaleDateString(lang, {
      timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    const time = now.toLocaleTimeString(lang, {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    $(id).replaceChildren(
      el("span", city),
      el("strong", time),
      el("span", date, "clockDate"),
    );
  }
  function tick(now = new Date()) {
    const key = [
      place,
      document.documentElement.lang,
      Math.floor(now.getTime() / 60000),
    ].join("-");
    if (clockKey !== key) {
      clockKey = key;
      const japan = place === "JP";
      drawClock(
        "destinationClock",
        japan ? tr(9, "Tokyo") : tr(12, "Beijing"),
        japan ? "Asia/Tokyo" : "Asia/Shanghai",
        now,
      );
      drawClock("indiaClock", tr(13, "New Delhi"), "Asia/Kolkata", now);
    }
    if (timerEnd && timerEnd <= Date.now()) {
      timerEnd = 0;
      remaining = 1500;
      ring("Session complete. Stretch your legs and rest your eyes.");
      if (modal.open && current === "Focus") open("Focus");
    }
    if (alarm && alarm <= Date.now()) {
      alarm = 0;
      put("alarm", 0);
      ring("Your study alarm is due.");
    }
    const sec = timerEnd
      ? Math.ceil((timerEnd - Date.now()) / 1000)
      : remaining;
    if ($("counter"))
      $("counter").textContent =
        String(Math.floor(sec / 60)).padStart(2, "0") +
        ":" +
        String(sec % 60).padStart(2, "0");
  }
  function preferences() {
    const change = (k) => (v) => {
      // Preferences can redraw the entire panel. Anchor the active control across a font or theme change.
      const before = document.activeElement;
      const selector = before?.tagName==="SELECT"?"select":"select,button,input";
      const index = [...panel.querySelectorAll(selector)].indexOf(before);
      const top = before?.getBoundingClientRect().top;
      const scroll = modal.scrollTop;
      settings[k] = v;
      put("prefs", settings);
      apply();
      if(k==="theme")window.dispatchEvent(new Event("cctc-style-pick"));
      tick();
      if (!modal.open || current!=="Settings") return;
      open("Settings");
      const after = panel.querySelectorAll(selector)[index];
      if (after && after.tagName===before.tagName) {
        after.focus({preventScroll:true});
        modal.scrollTop += after.getBoundingClientRect().top - top;
      } else modal.scrollTop=scroll;
    };
    panel.append(
      el("h3","Language and appearance"),
      select(
        "Language · भाषा · 语言",
        ["English", "हिन्दी", "中文"],
        settings.lang,
        change("lang"),
      ),
      el(
        "small",
        "Navigation and core actions change language. Detailed guidance and source text remain in their original language.",
      ),
      select(
        "Colour theme",
        [
          "Snow white",
          "Ice",
          "Wisteria",
          "Matcha",
          "Rose quartz",
          "Ocean",
          "Coal",
          "Jade",
          "Sakura",
          "Indigo",
          "Night",
          "Contrast",
          "Light",
          "Dark",
          "Sepia",
          "Daylight",
          "Sunlight",
          "Lite",
          "Porcelain",
          "Vermilion",
          "Midnight",
        ],
        settings.theme,
        change("theme"),
      ),
      select(
        "Reading layout",
        ["Standard", "Large", "Quiet", "Spacious"],
        settings.reading,
        change("reading"),
      ),
      btn(settings.motion ? "Pause animation" : "Enable animation", () =>
        change("motion")(!settings.motion),
      ),
    );
    panel.append(el("h3","Launch and navigation"),
      btn(settings.returnSound===false?"Enable TOP chime":"Mute TOP chime",()=>change("returnSound")(settings.returnSound===false)));
    window.hub?.settings(panel); window.addJourneySettings?.(panel);
    panel.append(el("h3","Browser alerts"));
    if ("Notification" in window)
      panel.append(
        btn(
          settings.notify ? "Disable browser alerts" : "Enable browser alerts",
          async () => {
            if (settings.notify) return change("notify")(false);
            if ((await Notification.requestPermission()) === "granted")
              change("notify")(true);
            else
              status.textContent =
                "Browser notifications are unavailable. In-app alerts are still active.";
          },
        ),
      );
    panel.append(
      el(
        "p",
        "Browser alerts cover new notices, focus sessions and alarms while this page is open. Preferences are saved on this device.",
      ),
    );
  }
  let lastFeed = null,
    lastPlace = place;
  window.addEventListener("radar-render", () => {
    if (lastPlace !== place) {
      lastFeed = null;
      lastPlace = place;
    }
    if (!feed.items.length) return;
    const ids = new Set(feed.items.map((x) => x.url));
    if (
      lastFeed &&
      !window.pushActive &&
      settings.notify &&
      window.Notification?.permission === "granted"
    ) {
      const added = feed.items.filter((x) => !lastFeed.has(x.url));
      if (added.length)
        try {
          new Notification("CCTC · " + added.length + " new", {
            body: added[0].title,
          });
        } catch {}
    }
    lastFeed = ids;
  });
  async function help(_, token) {
    const faq=el("input");faq.type="search";faq.ariaLabel=faq.placeholder="Search help";panel.append(faq);faq.oninput=()=>{for(const d of panel.querySelectorAll("details"))d.hidden=!d.textContent.toLowerCase().includes(faq.value.toLowerCase().trim())};
    for (const [q, a] of [
      [
        "Why is an opportunity missing?", "Reset publication dates and advanced filters, then check Upcoming, Closed and Check dates. Verify the original notice for your specific route."],["How do I apply?",
        "Open Details, check the official source and submit there. Changing your stage only updates your own tracker.",
      ],
      [
        "Where are my reminders?",
        "Shortlist a programme or mark it Applying for a 14-day alert. Check the institution’s time zone. Use Planner to schedule device reminders.",
      ],
      [
        "What is a guide?",
        "A starting point without a confirmed closing date. Check the institution for current availability.",
      ],
      [
        "How do I focus?",
        "Choose Quiet in Settings for a simpler reading layout. Start a timer in Focus. Music is optional.",
      ],
      [
        "How do I sign in?",
        "Choose Sign in and create an account. Confirm your email first. Public confirmation delivery may be limited during setup. Never send a password in feedback.",
      ],
    ]) {
      const d = el("details");
      d.append(el("summary", q), el("p", a));
      panel.append(d);
    }
    panel.append(el("h3", "Feedback"));
    if (!account.uid) {
      panel.append(
        btn("Sign in to send feedback", () => {
          modal.close();
          showAuth();
        }),
      );
      return;
    }
    const input = el("textarea");
    input.maxLength = 1500;
    const send = btn(
      "Send feedback",
      async () => {
        if (input.value.trim().length < 5) {
          status.textContent = "Please add more detail.";
          return;
        }
        send.disabled = true;
        try {
          await store.sendFeedback(input.value.trim());
          open("Help");
        } catch (e) {
          status.textContent = e.message;
          send.disabled = false;
        }
      },
      "solid",
    );
    panel.append(
      field("What could we improve?", input),
      send,
      el("h3", account.editor ? "Feedback inbox" : "My feedback"),
    );
    const rows = await store.feedback();
    if (token !== generation) return;
    for (const r of rows) {
      const line = el("div", "", "entry");
      line.append(
        el(
          "small",
          (r.resolved ? "Resolved" : "Received") +
            " · " +
            fmt(r.created_at.slice(0, 10)),
        ),
        el("p", r.message),
      );
      if (account.editor)
        line.append(
          btn(r.resolved ? "Reopen" : "Resolve", async () => {
            try {
              await store.resolve(r.id, !r.resolved);
              open("Help");
            } catch (e) {
              status.textContent = e.message;
            }
          }),
        );
      panel.append(line);
    }
  }
  const views = {
    Dashboard: dashboard,
    Notebook: notebook,
    Focus: focus,
    Music: music,
    Settings: preferences,
    Help: help,
  };
  if (store) {
    const retry=btn("Retry sign-in options",()=>providers());
    retry.hidden=true;
    $("google").after(retry);
    let pending,attempts=0,retryTimer;
    function providers(){
      if(pending)return pending;
      clearTimeout(retryTimer);
      retry.disabled=true;
      pending=store.providers().then(p=>{
        attempts=0;
        window.googleAvailable=!!p.google;
        $("google").hidden=!p.google||!!account.name;
        retry.hidden=true;
      }).catch(()=>{
        retry.hidden=!!account.name;
        if(++attempts<3)retryTimer=setTimeout(providers,attempts*3000);
      }).finally(()=>{pending=null;retry.disabled=false});
      return pending;
    }
    window.checkProviders=()=>{if(window.googleAvailable===undefined&&!account.name)providers();retry.hidden=!!account.name||!attempts};
    addEventListener("online",()=>{if(window.googleAvailable===undefined)providers()});
    providers();
    if (window.cctcNative) $("google").textContent = "Use Google in browser ↗";
    $("google").onclick = async () => {
      try {
        if (window.cctcNative) {
          location.href = window.cctcHome + "#login";
          return;
        }
        await store.google();
      } catch (e) {
        $("error").textContent = e.message;
      }
    };
    $("forgot").onclick = async () => {
      const email = $("form").elements.email;
      if (!email.reportValidity()) return;
      try {
        await store.forgot(email.value);
        $("error").textContent =
          "If registered, check your email for a reset link.";
      } catch (e) {
        $("error").textContent = e.message;
      }
    };
    const change = btn("Change password", async () => {
      const pw = pass.value;
      if (pw.length < 10) {
        $("error").textContent = "Use at least 10 characters.";
        return;
      }
      try {
        await store.change(pw);
        pass.value = "";
        $("error").textContent = "Password updated.";
      } catch (e) {
        $("error").textContent = e.message;
      }
    });
    const pass = el("input");
    pass.type = "password";
    pass.autocomplete = "new-password";
    pass.placeholder = "New password";
    pass.ariaLabel = "New password";
    const box = el("details");
    box.append(el("summary", "Change password"), pass, change);
    box.hidden = true;
    $("logout").before(box);
    window.addEventListener("radar-render", () => {
      box.hidden = !account.uid;
      if (window.radarRecovery && account.uid) {
        window.radarRecovery = false;
        showAuth();
        box.open = true;
      }
    });
    window.addEventListener("radar-out", () => {
      account = {};
      posts = posts.filter((x) => x.published);
      $("desk").close();
      $("edit").reset();
      $("managed").replaceChildren();
      modal.close();
      $("inbox").close();
      pass.value = "";
      render();
    });
  }
  window.studioUI = { wantsDay, useDay, settings, tick, open, apply, put };
  apply();
  tick();
  setInterval(tick, 1000);
})();

;(() => {
  const picker = document.getElementById("toolFinder");
  const search = picker.querySelector("input");
  const results = picker.querySelector("div");
  const status = picker.querySelector("p");
  function populate(){
    const list = [];
    function link(title,group,action,keywords=""){
      if(title && !list.some(x=>x.title===title)) list.push({title,group,action,keywords});
    }
    for(const [selector,title,keywords] of [
      ["#awardsOpen","Scholarship Opportunities","funding bursaries grants admissions"],
      ["#deadlineOpen","Deadline studio","deadlines calendar application"],
      ["#fdLaunch","Research desk","library papers"],
      ['[data-rs="monitor"]',"Research Monitor","journals articles papers"],
      ['[data-rs="themes"]',"Theme Explorer","trends domains"],
      ["#toolsOpen","Student tools","directory"],
      ["#getApp","Install and share","download guide pdf"]
    ]){
      const target=document.querySelector(selector);
      if(target && !target.hidden && getComputedStyle(target).display!=="none")
        link(title,"Explore",()=>target.click(),keywords);
    }
    for(const b of document.querySelectorAll("#chooseTools [data-view]")){
      if(getComputedStyle(b).display==="none")continue;
      const title=b.querySelector("span")?.firstChild?.textContent?.trim();
      link(title,"Student tools",()=>b.click(),b.querySelector("em")?.textContent || "");
    }
    for(const b of document.querySelectorAll("#routes button,#dock button")){
      if(b.closest("[hidden],#appearance") || b.disabled || getComputedStyle(b).display==="none") continue;
      const title=b.textContent.trim();
      if(b.classList.contains("country") || !title || /^(Hide|Show|Explore Japan|Explore China)/i.test(title))continue;
      link(title,"Workspace",()=>b.click(),({Settings:"theme language colour reading",Planner:"deadlines calendar",Dashboard:"applications saved",Notebook:"notes"})[title]);
    }
    const words=search.value.trim().toLowerCase().split(/\s+/);
    results.replaceChildren();
    for(const item of list){
      if(!words.every(w=>[item.title,item.group,item.keywords].join(" ").toLowerCase().includes(w)))continue;
      const b=document.createElement("button");
      b.textContent=item.title;
      const tag=document.createElement("small");
      tag.textContent=item.group+"  ↗";
      b.append(tag);
      b.onclick=()=>{picker.close();item.action()};
      results.append(b);
    }
    status.textContent=results.childElementCount ? results.childElementCount+" available · Enter opens the first result" : "No matching tool. Try a shorter name.";
    results.scrollTop=0;
  }
  search.oninput=populate;results.onkeydown=e=>{if(!["ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();if(e.key==="ArrowUp")(e.target.previousElementSibling||search).focus();else e.target.nextElementSibling?.focus()};
  search.onkeydown=e=>{if(e.key==="ArrowDown"){e.preventDefault();results.firstElementChild?.focus()}if(e.key==="Enter" && !e.isComposing){e.preventDefault();results.firstElementChild?.click()}};
  const launcher=document.getElementById("findTool");
  launcher.title="Find a tool (Ctrl or ⌘ + K)";
  launcher.setAttribute("aria-keyshortcuts","Control+k Meta+k");
  document.addEventListener("keydown",e=>{
    if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=="k"||e.altKey||e.shiftKey||e.isComposing||e.repeat||
      e.target.closest("input,textarea,select,[contenteditable]")||document.querySelector("dialog[open],.film")||$("rail").hidden)return;
    e.preventDefault();launcher.click();
  });
  launcher.onclick=()=>{search.value="";populate();picker.showModal();search.focus()};
})();
