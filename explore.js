// One sunlight cycle per open session. Sign-out starts a fresh welcome.
window.dayGreeting = (() => {
  const sun=$("dayView"), storage="cctc.greetedAccount";
  let greeted="", current, notice, expiry, waiting;

  const firstName = raw => {
    const name=String(raw || "").normalize("NFC").trim();
    if(name.includes("@"))return "";
    const first=name.replace(/^(?:(?:dr|prof|mr|mrs|miss|ms|shri|sri|smt)\.?\s+)+/iu,"").split(/\s+/)[0];
    return /^[\p{L}\p{M}’'-]{1,40}$/u.test(first) ? first : "";
  };
  function clear(){
    clearTimeout(expiry);
    if(waiting)document.removeEventListener("film-end",waiting);
    waiting=null;
    notice?.remove();notice=null;
    if(current){current.pause();current=null}
  }
  function play(kind,raw){
    clear();
    const name=firstName(raw), hour=new Date().getHours();
    const cue=kind==="day"?"thanks":hour<12?"morning":hour<17?"afternoon":"evening";
    const phrase={thanks:"Thank you",morning:"Good morning",afternoon:"Good afternoon",evening:"Good evening"}[cue];
    const line=phrase+(name?", "+name+" ji":"")+"!";
    // Only known clips are loaded. Never insert user input into a URL.
    const speaker=Math.random()<.5?"female":"male";
    const personal=/^(shubham|शुभम)$/iu.test(name)?"-shubham":"";
    function show(){
      waiting=null;
      if(document.hidden||window.cctcBulletin?.playing?.())return;
      notice=el("div","","greetLine");
      notice.setAttribute("role","status");
      (document.querySelector("dialog[open]")||document.body).append(notice);
      expiry=setTimeout(clear,9500);
      const player=current=new Audio("voice-"+speaker+"-"+cue+personal+".mp3");
      function listen(){
        if(current!==player)return;
        notice.textContent=line;
        player.play().catch(()=>{
          if(current===player&&notice)notice.append(btn("Play greeting",listen));
        });
      }
      listen();
    }
    if(document.querySelector(".film")){
      waiting=show;
      document.addEventListener("film-end",show,{once:true});
    }else show();
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden)clear()});
  addEventListener("cctc-bulletin-start",clear);
  function reset(){
    clear();greeted="";
    try{sessionStorage.removeItem(storage)}catch{}
    sun.classList.remove("sunlit");
    void sun.offsetWidth;
    sun.classList.add("sunlit");
  }
  function welcome(id,raw){
    if(!id||id==="guest"||id===greeted||!firstName(raw))return;
    try{if(sessionStorage.getItem(storage)===id){greeted=id;return}}catch{}
    greeted=id;
    try{sessionStorage.setItem(storage,id)}catch{}
    play("login",raw);
  }
  sun.classList.add("sunlit");
  addEventListener("cctc-user-changed",()=>{if(!account.uid&&!account.name)reset()});
  return {reset,welcome,thanks(){
    sun.classList.remove("sunlit");
    play("day",window.trip.profileName()||account.display||account.name);
  }};
})();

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
  $("dayView").onclick = () => {
    dayView();
    window.dayGreeting.thanks();
  };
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
    if (source === next) {
      if (picture.complete && picture.naturalWidth && picture.hidden) picture.onload();
      return;
    }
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
  // Restored pages can miss an image event while the document is frozen.
  function recoverPainting() {
    if (source && picture.complete && !picture.naturalWidth) source = "";
    paint();
  }
  addEventListener("pageshow", recoverPainting);
  addEventListener("online", recoverPainting);
  const monitor = new MutationObserver(paint);
  monitor.observe(body, {
    attributes: true,
    attributeFilter: ["data-lite", "data-theme", "data-place"],
  });
  function go() {
    if(tab==="Explore"&&window.hub)return hub.search();
    const found = $("cards").querySelector("article") || $("cards");
    found.tabIndex = -1;
    found.focus({ preventScroll: true });
    found.scrollIntoView({ block: "start" });
  }
  $("goSearch").onclick = go;
  $("q").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); go(); }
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
    const heading = el("h2", "Compare programmes");
    const grid = el("div", "", "compareGrid");
    content.append(
      el("small", campus.nation().toUpperCase() + "   /   PROGRAMME DETAILS"),
      heading,
    );
    if (full)
      content.append(
        el("p", "Three programmes selected. Remove one to add another."),
      );
    let decision=study.compare(programs);content.append(decision,grid);
    function build(x) {
      const box=el("section");
      box.append(
        el("small", x.org),
        el("h3", x.title),
        el(
          "p",
          x.date ? "Deadline · " + fmt(x.date) : "Check dates with provider",
        ),
        el("p", x.desc),
      );
      box.append(
        btn("Remove", () => {
          savePref(
            compareKey(),
            chosen().filter((id) => id !== x.id),
          );

          box.remove();
          const next=study.compare(chosen().map(id=>guides().find(x=>x.id===id)));decision.replaceWith(next);decision=next;
          sync();
          if (!chosen().length) modal.close();
        }),
      );
      grid.append(box);
    }
    programs.forEach(build);
    content.append(btn("Return to results", () => modal.close(), "solid"));
  }
  let lens = "Recent",
    country = place;
  const rule =
    /scholar|application|admission|exchange|programme|program\b|fellowship|enrol|tuition|internship|summer school|research grant|call for|registration|deadline|opportunit|apply|training|workshop|招生|申请|奨学金|奖学金|募集/i;
  let lastHeadlines, lastLens, lastRevision;
  function headlines() {
    if (lastRevision===activities.revision && lastHeadlines === feed.items && country === place && lastLens === lens)
      return;
    lastRevision=activities.revision;lastHeadlines = feed.items;
    if (country !== place) {
      country = place;
      lens = "Recent";
    }
    lastLens = lens;
    let data = feed.items.filter(x=>window.study?.match(x)!==false&&!activities.hidden(x,"News"));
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
    $("news").replaceChildren(...data.slice(0, 4).map(x=>{
      const row=el("div","","actHeadline");
      row.append(news(x),activities.button(x,"News"));return row;
    }));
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
    if(window.hub){$("goSearch").textContent="↵";return}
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
