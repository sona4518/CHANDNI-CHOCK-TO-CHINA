(() => {
  const {
      pref,
      savePref,
      stage,
      host,
      screen,
      choose,
      field,
      row,
      checked,
      input,
      planner,
      board,
      sources,
      delivery,
      tour,
      who,
    } = trip,
    ui = studioUI;
  const body = document.body,
    mast = $("mast"),
    q = $("q"),
    hero = document.querySelector(".hero"),
    jp = () => place === "JP",
    nation = () => (jp() ? "Japan" : "China"),
    unit = () => (jp() ? "JPY" : "CNY"),
    low = () => pref("lite") || ui.settings.theme === "Lite";
  const symbols = [
    "M3 5H21V21H3ZM7 2V8M17 2V8M3 11H21M8 16H10",
    "M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z",
    "M12 2a10 10 0 1 0 .01 0M8 16l2-6 6-2-2 6Z",
    "M12 21Q7 17 2 18V4Q8 4 12 7Q16 4 22 4V18Q17 17 12 21V7",
    "M2 20Q2 13 9 13T16 20M9 3a4 4 0 1 0 .01 0M16 4Q22 8 16 11M17 14Q22 15 22 20",
    "M12 2Q5 3 5 11L3 17H21L19 11Q19 3 12 2M10 20Q12 23 14 20",
    "M3 7L12 2L21 7L12 12ZM3 12L12 17L21 12M3 17L12 22L21 17",
    "M3 9H7L20 4V20L7 15H3ZM7 9V15L9 21H13L11 17M22 9V15",
    "M3 6H10L12 8H21V20H3ZM7 13L10 16L16 10",
    "M3 4H21V20H3ZM7 11L11 15L17 8",
  ];
  function icons() {
    let i = 0;
    for (const b of document.querySelectorAll(
      "#routes button:not(.country,.hideRoute,.showRoute)",
    )) {
      if (!b.querySelector("svg"))
        b.insertAdjacentHTML(
          "afterbegin",
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
            symbols[i] +
            '"/></svg>',
        );
      i++;
    }
  }
  new MutationObserver(icons).observe($("routes"), { childList: true });
  icons();
  // Opaque IDs only in browser history. Search text and account data stay in this page.
  const visits=new Map();
  if("scrollRestoration" in history)history.scrollRestoration="manual";
  function newVisit(){return Array.from(crypto.getRandomValues(new Uint32Array(3))).join("-")}
  let active=newVisit(), restoring=false, movement=0;
  const visitCards=()=>[...document.querySelectorAll("#cards article[data-record],#extended:not([hidden]) article[data-record]")];
  function remember(){
    if(!window.hub)return;
    const anchor=body.hasAttribute("data-browse")||tab!=="Explore"?visitCards().find(n=>n.getBoundingClientRect().bottom>100):null;
    visits.set(active,{
      record:anchor?.dataset.record,offset:anchor?.getBoundingClientRect().top,
      owner:who(),place,tab,browse:body.hasAttribute("data-browse"),filter,
      options:{...hub.options},category:$("category").value,sort:$("order").selectedIndex,
      expanded:$("advancedAwards").open,limit:limitCards,q:q.value,dates:Fresh.filterStamp(),
      news:{source,savedOnly,issueWindow},y:scrollY
    });
    if(visits.size>40)visits.delete(visits.keys().next().value);
  }
  function clearVisits(){visits.clear();movement++}
  addEventListener("radar-out",clearVisits);
  addEventListener("cctc-user-changed",clearVisits);
  const push = (t) => {
    if(restoring)return;
    movement++;
    if (tab !== t || body.hasAttribute("data-browse")) {
      remember();
      history.replaceState({...history.state,visit:active},"");
      active=newVisit();
      history.pushState(
        { cctc: t, visit:active },
        "",
        location.pathname + location.search + "#" + encodeURIComponent(t),
      );
      scrollTo(0, 0);
      window.speechSynthesis?.cancel();
    }
  };
  window.routeChange = push;
  function route(event) {
    window.speechSynthesis?.cancel();
    if(event && window.hub){
      const routeName=location.hash;
      if(routeName&&!["#Explore","#Scholarships","#Updates","#My%20applications"].includes(routeName))return;
      const target=event.state?.visit;
      if(target && active===target)return;
      remember();
      active=target||newVisit();
      const s=visits.get(active);
      const serial=++movement;
      if($("detail").open)$("detail").close();
      restoring=true;
      try{
        const base=routeName==="#Updates"?"Updates":routeName==="#My%20applications"?"My applications":"Explore";
        navigate(base);
        if(s&&s.owner===who()&&s.place===place&&s.tab===base){
          Fresh.restore(s.dates);
          if(s.browse)hub.restore(s);
          else{
            q.value=s.q;
            filter=s.filter;
            if(base==="Updates")window.dispatchState.restore(s.news);
            if(base==="My applications"){
              $("category").value=s.category;
              $("order").selectedIndex=s.sort;
            }
            render();
          }
          // A different header height or refreshed list can shift every item.
          requestAnimationFrame(()=>requestAnimationFrame(()=>{
            if(serial!==movement)return;
            const anchor=s.record&&visitCards().find(n=>n.dataset.record===s.record);
            scrollTo({top:anchor?scrollY+anchor.getBoundingClientRect().top-s.offset:s.y,behavior:"instant"});
          }));
        }else if(routeName==="#Scholarships")hub.open();
        else scrollTo({top:0,behavior:"instant"});
      }finally{restoring=false}
      return;
    }
    const t =
      ["Updates", "My applications"].find(
        (x) => location.hash === "#" + encodeURIComponent(x),
      ) || "Explore";
    if (tab !== t) {
      window.routeChange = null;
      navigate(t);
      window.routeChange = push;
    }
  }
  addEventListener("popstate", route);
  let last = "",
    source = "",
    savedOnly = false;
  function mount() {
    const news = tab === "Updates",
      home = tab === "Explore",
      key = tab + place + who();
    body.dataset.space = home ? "explore" : news ? "news" : "apply";
    $("vista").hidden = $("rail").hidden = !home;
    mast.hidden = home;
    $("order").hidden = news;
    document.querySelector(".layout").classList.toggle("single", !home);
    for (const k of [
      "lite",
      "left",
      "thumb",
      "type",
      "quiet",
      "hidefx",
      "hidefeed",
    ])
      body.toggleAttribute("data-" + k, k === "lite" ? low() : pref(k));
    if (key !== last) {
      last = key;
      source = "";
      savedOnly = false;
      if (home) {
        $("finder").insertBefore(q, $("goSearch"));
        chart();
        if (series.length && (offline || Date.now() - lastRateCheck > 1800000))
          rates();
      } else {
        let box = el("div"),
          tools = el("div", "", "tripRow"),
          stats = el("div", "", "stats");
        stats.id = "stats";
        box.append(
          el(
            "small",
            nation().toUpperCase() +
              (news ? "   /   THE DISPATCH" : "   /   PERSONAL WORKSPACE"),
          ),
          el("h1", news ? "Campus dispatch" : "Application desk"),
          q,
        );
        tools.append(
          ...(news
            ? [btn("Refresh feed", refresh), btn("Source health", sources)]
            : [
                btn("Planner", () => planner()),
                btn("Notebook", () => ui.open("Notebook")),
                btn("Export list", exportList),
              ]),
          btn("Settings", () => ui.open("Settings")),
        );
        box.append(tools);
        mast.replaceChildren(box, stats);
        if(news)window.hub?.health();
      }
    }
    if (!home) {
      q.placeholder = news
        ? "Search headlines or institutions"
        : "Search your shortlist";
      const tracked = news?[]:guides().filter((x) => applicationStage(x));
      const clipKeys=new Set(news?pref("clips"+place,[]).map(x=>CCTCEditions.key(x)):[]);
      $("stats").replaceChildren(
        ...(news
          ? [
              [feed.items.length, "Headlines"],
              [new Set(feed.items.map((x) => x.org)).size, "Sources"],
              [feed.items.filter(x=>activities.stateFor(x,"News")?.saved || clipKeys.has(CCTCEditions.key(x))).length,"Saved"],
            ]
          : [
              [tracked.length, "Tracked"],
              ...["Applying", "Submitted", "Accepted"].map((s) => [
                tracked.filter((x) => applicationStage(x) === s).length,
                s,
              ]),
            ]
        ).map(([n, l]) => {
          let item = el("div");
          item.append(el("strong", String(n)), el("span", l));
          return item;
        }),
      );
    }
  }
  addEventListener("radar-render", () => {
    if (tab + place + who() !== last) {
      source = "";
      savedOnly = false;
    }
    queueMicrotask(mount);
  });
  function exportList() {
    let data = guides()
      .filter((x) => applicationStage(x))
      .map((x) =>
        [
          x.title,
          applicationStage(x),
          x.org,
          x.date || "Dates not listed",
          x.url,
          ...pref("docs" + x.id, []),
        ].join("\n"),
      )
      .join("\n\n");
    if (data) download(data, "CCTC-" + place + ".txt");
    else $("message").textContent = "Shortlist a programme before exporting.";
  }
  function download(data, name) {
    const a = el("a");
    a.href = URL.createObjectURL(new Blob([data], { type: "text/plain" }));
    a.download = name;
    window.cctcSave(a);
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  window.prepare = (card, x) => {
    let key = "docs" + x.id,
      docs = pref(key, []),
      d = el("details"),
      s = el("summary"),
      meter = el("progress"),
      types = [
        "Transcripts",
        "Study plan",
        "References",
        "Language evidence",
        "Funding documents",
      ];
    function count() {
      s.textContent = "Preparation · " + docs.length + " of " + types.length;
      meter.max = types.length;
      meter.value = docs.length;
    }
    count();
    d.append(
      s,
      el(
        "small",
        "Personal checklist on this browser. Check the institution’s requirements.",
      ),
      ...types.map((t) =>
        checked(t, docs.includes(t), (v) => {
          docs = v ? [...docs, t] : docs.filter((y) => y !== t);
          savePref(key, docs);
          count();
        }),
      ),
      btn("Schedule a task", () => planner(x.title, x.date || "")),
    );
    card.append(meter, d);
  };
  function speak(text, lang = "en-IN") {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    let utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = 0.87;
    speechSynthesis.speak(utter);
  }
  let lastIssue, issueWindow=24, issueFilter='', restoredWindow;
  window.dispatchState={
    get:()=>({source,savedOnly,issueWindow}),
    restore(s){
      if(!s)return;
      source=String(s.source||"");savedOnly=!!s.savedOnly;
      restoredWindow=Math.max(24,Math.min(10000,Number(s.issueWindow)||24));
      lastIssue=null;
    }
  };
  window.newsroom = (cards, items) => {
    const key = "clips" + place,
      bookmarks = feed.items.filter(x=>activities.stateFor(x,"News")?.saved),
      savedKeys = new Set(bookmarks.map(x=>CCTCEditions.key(x))),
      saved = [...bookmarks,...pref(key, []).filter(y=>!savedKeys.has(CCTCEditions.key(y)))],
      institutions = new Set([...feed.items,...saved].map(x=>x.org));
    if(!institutions.has(source))source="";
    const scope=JSON.stringify([place,who(),source,savedOnly,q.value,Fresh.filterStamp()]);
    if(issueFilter!==scope){issueWindow=24;issueFilter=scope}
    if(restoredWindow){issueWindow=restoredWindow;restoredWindow=0}
    const stamp = JSON.stringify([scope,Fresh.stamp(),window.study?.stamp(),activities.revision,saved]);
    if (lastIssue?.feed === feed.items && lastIssue.stamp === stamp) {
      if(cards.firstElementChild!==lastIssue.nodes[0])cards.replaceChildren(...lastIssue.nodes);
      return;
    }
    const list = el("div", "", "dispatch");
    const org = choose(
      [
        "All institutions",
        ...institutions,
      ],
      source,
    );
    org.ariaLabel = "Filter by institution";
    org.onchange = () => {
      source = org.selectedIndex ? org.value : "";
      render();
    };
    const data = (
      savedOnly
        ? saved.filter((x) => Fresh.applies(x.date) &&
            [x.title, x.org, x.date]
              .join(" ")
              .toLowerCase()
              .includes(q.value.toLowerCase().trim()),
          )
        : items
    ).filter((x) => (savedOnly || !activities.hidden(x,"News")) && (!source || source === x.org));
    const actions = row(
      org,
      btn(
        savedOnly ? "Show latest" : "Saved headlines",
        () => {
          savedOnly = !savedOnly;
          render();
        },
        savedOnly ? "solid" : "",
      ),
      el("small", data.length + " results"),
    );
    if (window.speechSynthesis)
      actions.append(
        btn("Listen to briefing", () =>
          speak(
            data
              .slice(0, 10)
              .map((x) => x.org + ". " + x.title)
              .join(". "),
          ),
        ),
        btn("Stop audio", () => speechSynthesis.cancel()),
      );
    actions.classList.add("dispatchFilters");
    const hits=actions.querySelector("small");hits.role="status";
    if(source||q.value||Fresh.filterStamp().length||savedOnly)actions.append(btn("Clear filters",()=>{
      source="";q.value="";savedOnly=false;
      if(Fresh.filterStamp().length)Fresh.reset();else render();
      q.focus();
    }));
    cards.replaceChildren(actions,list);
    lastIssue = { feed: feed.items, stamp, nodes: [actions, list] };
    let shown=0;
    const more=btn("",()=>{issueWindow+=24;showPage(true)},"moreHeadlines");
    function showPage(moveFocus){
      const start=shown;
      while(shown<Math.min(issueWindow,data.length)){
        const x=data[shown++];
        const a = el("article");
        a.dataset.record=CCTCEditions.short(CCTCEditions.key(x));
      a.append(
        news(x),
        activities.button(x,"News"),
        btn("Source details",(e)=>{
          $("body").replaceChildren(el("h2",x.title),link("Official source",x.url));
          window.study?.detail(x,true); CCTCView.append($("body"),x);window.study?.browse(e.currentTarget);
          $("detail").showModal();
        }),
        btn("Make a note", () =>
          ui.open("Notebook", { title: x.title.slice(0, 120), body: x.url }),
        ),
      );
      if (window.speechSynthesis) a.append(btn("Listen", () => speak(x.title)));
      if(savedOnly&&pref(key,[]).some(y=>y.url===x.url))a.append(btn("Remove legacy bookmark",()=>{
        savePref(key,pref(key,[]).filter(y=>CCTCEditions.key(y)!==CCTCEditions.key(x)));render();
      }));
        const read=[...a.querySelectorAll("button")].find(b=>b.textContent==="Source details");
        if(read)read.dataset.reader="";
        list.append(a);
      }
      if(shown<data.length){
        more.textContent="More updates ↓  ·  "+shown+" of "+data.length;
        list.append(more);
      }else more.remove();
      if(moveFocus){
        const first=list.children[start];
        if(first){first.tabIndex=-1;first.focus({preventScroll:true});first.scrollIntoView({block:"start"})}
      }
    }
    showPage(false);
    if (!data.length)
      list.append(
        el(
          "p",
          source||q.value||Fresh.filterStamp().length ? "No headlines match these filters." : savedOnly
            ? "Save a headline to read it later on this device."
            : "No matching notices.",
        ),
      );
  };
  let series = [],
    days = 30,
    offline = true,
    reverse = false,
    busy = false,
    amount = 1000,
    lastRateCheck = 0, lastRateAttempt = 0;
  // The observer reports visibility after layout. Do not ask for geometry during startup.
  let rateVisible=!("IntersectionObserver" in window);
  async function rates(manual = false) {
    if(!manual&&!rateVisible)return;
    if (busy) return;
    busy = true;
    let preview=false,requested=false;
    try {
      if (!series.length) {
        series = await fetch("rates.json")
          .then((r) => r.json())
          .catch(() => []);
        try {
          const recent = JSON.parse(localStorage.getItem("cctc-rate-cache"));
          if (
            Array.isArray(recent) &&
            recent.at(-1)?.date >= series.at(-1)?.date &&
            ["CNY", "JPY"].every(
              (c) =>
                recent.filter((x) => x?.quote === c && x.rate > 0).length >= 2,
            )
          )
            series = recent;
        } catch {}
        preview=series.length>0;
      }
      if (
        !manual &&
        (low() ||
          document.body.hasAttribute("data-minimal") ||
          document.hidden ||
          tab !== "Explore" ||
          pref("hidefx") ||
          !rateVisible ||
          pref("quiet"))
      )
        return;
      requested=true;
      if(preview)chart();
      lastRateAttempt = Date.now();
      const from = new Date(Date.now() - 95 * 86400000)
        .toISOString()
        .slice(0, 10);
      const data = await fetch(
        "https://api.frankfurter.dev/v2/rates?from=" +
          from +
          "&base=INR&quotes=CNY,JPY",
        { signal: AbortSignal.timeout(12000), credentials:"omit" },
      ).then((r) => {if(!r.ok)throw Error("Rates unavailable");return r.json()});
      // Keep the last complete series if the provider returns partial or older quotes.
      const next=data.filter(x=>x && ["CNY","JPY"].includes(x.quote) &&
        Catalog.valid(x.date) && x.date<=today() && Number.isFinite(x.rate) && x.rate>0)
        .sort((a,b)=>a.date.localeCompare(b.date));
      for(const code of ["CNY","JPY"]){
        const quotes=next.filter(x=>x.quote===code);
        const previous=series.filter(x=>x.quote===code).at(-1);
        if(new Set(quotes.map(x=>x.date)).size<2 || quotes.at(-1).date<previous?.date) throw Error("Incomplete rate history");
      }
      series=next;
      offline = false;
      lastRateCheck = Date.now();
      try {
        localStorage.setItem("cctc-rate-cache", JSON.stringify(series));
      } catch {}
    } catch {
      offline = true;
    } finally {
      busy = false;
      if(requested||preview||!$("money").firstElementChild){
      const editing=$("money").querySelector("input:focus");
      if(editing)editing.addEventListener("blur",()=>setTimeout(()=>{if(editing.isConnected)chart()},0),{once:true});
      else chart();
      }
    }
  }
  function chart() {
    const box = $("money"),
      code = unit(),
      data = series.filter((x) => x.quote === code).slice(-days),
      refresh = btn("↻", () => {
        refresh.textContent = "…";
        rates(true);
      });
    refresh.ariaLabel = "Refresh exchange rates";
    const base = reverse ? code : "INR",
      quote = reverse ? "INR" : code;
    const header = row(
      el("b", base + "  /  " + quote),
      ...[7, 30, 90].map((n) =>
        btn(
          n + "D",
          () => {
            days = n;
            chart();
          },
          days === n ? "solid" : "",
        ),
      ),
      refresh,
    );
    box.replaceChildren(header);
    if (data.length < 2) {
      box.append(
        el(
          "p",
          busy
            ? "Loading reference rates…"
            : "Rates unavailable. Refresh to retry.",
        ),
      );
      return;
    }
    const v = data.map((x) => (reverse ? 1 / x.rate : x.rate)),
      last = v.at(-1),
      hi = Math.max(...v),
      lo = Math.min(...v),
      change = (last / v[0] - 1) * 100;
    const number = el("strong"),
      delta = el(
        "small",
        (change >= 0 ? "↗ +" : "↘ ") + change.toFixed(2) + "%",
      ),
      area = el("div", "", "plot"),
      stamp = el("small");
    let xy = v.map((y, i) => [
      (300 * i) / (v.length - 1),
      68 - (62 * (y - lo)) / (hi - lo || 1),
    ]);
    area.innerHTML =
      '<svg viewBox="0 0 300 78" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".29"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#wash)" points="0,78 ' +
      xy.join(" ") +
      ' 300,78"/><polyline points="' +
      xy.join(" ") +
      '" stroke="currentColor" stroke-width="2" fill="none"/><circle r="4" fill="currentColor"/></svg>';
    area.tabIndex = 0;
    area.ariaLabel = "Rate history. Use the arrow keys.";
    let index;
    function at(i) {
      index = Math.max(0, Math.min(v.length - 1, i));
      let dot = area.querySelector("circle");
      dot.setAttribute("cx", xy[index][0]);
      dot.setAttribute("cy", xy[index][1]);
      number.textContent =
        "1 " + base + " = " + v[index].toFixed(5) + " " + quote;
      stamp.textContent =
        data[index].date +
        (offline
          ? busy
            ? " · Checking for updates"
            : " · Offline snapshot"
          : " · Daily reference") +
        " · Frankfurter";
    }
    area.onpointermove = (e) =>
      at(
        Math.round(
          ((e.clientX - area.getBoundingClientRect().left) / area.clientWidth) *
            (v.length - 1),
        ),
      );
    area.onpointerleave = area.onblur = () => at(v.length - 1);
    area.onkeydown = (e) => {
      if (["ArrowLeft", "ArrowRight"].includes(e.key))
        at(index + (e.key === "ArrowLeft" ? -1 : 1));
    };
    at(v.length - 1);
    const sum = input("number", amount),
      out = el("b");
    sum.min = 0;
    sum.ariaLabel = "Amount in " + base;
    sum.oninput = () => {
      amount = sum.value;
      out.textContent =
        sum.value !== "" && sum.validity.valid
          ? (amount * last).toLocaleString("en-IN", {
              maximumFractionDigits: 2,
            }) +
            " " +
            quote
          : "—";
    };
    sum.step = "any";
    sum.oninput();
    let swap = btn("⇄", () => {
      reverse = !reverse;
      chart();
    });
    swap.ariaLabel = "Reverse conversion";
    const axis = row(
      el("span", fmt(data[0].date).slice(0, 6)),
      el("span", fmt(data.at(-1).date).slice(0, 6)),
    );
    axis.classList.add("axis");
    delta.className = "delta " + (change < 0 ? "negative" : "");
    const convert = row(sum, swap, out);
    convert.classList.add("convert");
    convert.prepend(el("small", base));
    box.append(row(number, delta), area, axis, stamp, convert);
  }
  if ("IntersectionObserver" in window) {
    const observer=new IntersectionObserver(([entry])=>{
      rateVisible=entry.isIntersecting;
      if(rateVisible && Date.now()-lastRateCheck>1800000 && Date.now()-lastRateAttempt>60000)rates();
    });
    observer.observe($("money"));
  }
  setInterval(() => rates(), 1800000);
  addEventListener("online", () => rates());
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - lastRateCheck > 1800000) rates();
  });
  $("learn").onclick = () => openLab();
  $("garden").onclick = () => openGarden();
  window.campus = {
    rate: () => series.filter((x) => x.quote === unit()).at(-1),
    low,
    speak,
    download,
    unit,
    nation,
  };
  route();
  mount();
  rates();

  window.commonRoom = (panel, list, initial, review, cancel) => {
    const topics = [
      "Questions",
      "Ask seniors",
      "Alumni",
      "Study partners",
      "Language exchange",
      "Research",
      "Campus",
      "Internships & jobs",
      "Events",
      "Student diaries",
    ];
    let room = choose(topics, initial),
      nick = input(),
      city = input(),
      date = input("date"),
      search = input("search"),
      filter = choose(["All rooms", ...topics]),
      items = [],
      count = el("small"),
      hint = el("p");
    nick.maxLength = 28;
    city.maxLength = 65;
    search.placeholder = "Search campus, topic or message";
    search.ariaLabel = "Search posts";
    const renderPosts = () => {
      let n = 0;
      for (const [x, line] of items) {
        line.hidden = !!(
          (!review&&!Fresh.applies(x.created?.slice(0,10))) || (filter.selectedIndex && x.topic !== filter.value) ||
          ![x.topic, x.campus, x.message, x.alias]
            .join(" ")
            .toLowerCase()
            .includes(search.value.toLowerCase())
        );
        if (!line.hidden) n++;
      }
      count.textContent = n + " visible of " + list.length + " recent posts";
    };
    filter.onchange = search.oninput = renderPosts;
    if(!review){const range=el("div");panel.append(range);Fresh.mount(range,"Post date");range.addEventListener("change",renderPosts);range.addEventListener("click",e=>{if(e.target.closest("button"))renderPosts()})}
    if (!review) {
      const tips = [
        "Ask anonymously. Leave the pen name blank.",
        "Which decision would you like help with?",
        "Share a first-hand experience and graduation year. Editors check claims separately.",
        "Include your subject, time zone and availability.",
        "Offer a language and say which one you need.",
        "Share your field, methods and collaboration goals.",
        "Enter a campus name so classmates can find this room.",
        "Include the official employer page and closing date. Never ask for money.",
        "Set the event day and include local time and venue.",
        "Tell us one thing you wish you had known.",
      ];
      room.onchange = () => {
        cancel();
        hint.textContent = tips[room.selectedIndex];
      };
      room.onchange();
      panel.append(
        row(field("Room", room), field("Public pen name · optional", nick)),
        hint,
        row(
          field("Campus or city", city),
          field("Event or closing date", date),
        ),
      );
    }

    queueMicrotask(() => {
      if (host.open)
        panel.insertBefore(
          row(field("Browse", filter), search, count),
          panel.querySelector("article"),
        );
    });
    renderPosts();
    return {
      submission: () => ({
        topic: room.value,
        campus: city.value.trim(),
        event_day: date.value || null,
        alias: nick.value.trim(),
      }),
      reply: (x) => {
        room.value = x.topic;
        city.value = x.campus;
        date.value = x.event_day || "";
        hint.textContent = "Reply in " + x.topic;
      },
      register(x, line, reload) {
        items.push([x, line]);
        renderPosts();
        line.append(
          el("span", x.topic, "tag"),
          el(
            "b",
            "  " +
              (x.alias || "Anonymous") +
              (x.alumni_verified ? " · Alumni checked ✓" : ""),
          ),
          el("p", [x.campus, x.event_day].filter(Boolean).join(" · ")),
        );
        if (review && x.topic === "Alumni")
          line.append(
            btn(
              x.alumni_verified
                ? "Remove check"
                : "Confirm alumni verification",
              async () => {
                if (
                  !x.alumni_verified &&
                  !confirm(
                    "Have you independently verified the author’s alumni status for this post?",
                  )
                )
                  return;
                let { error } = await cctcDB
                  .from("cctc_board")
                  .update({ alumni_verified: !x.alumni_verified })
                  .eq("id", x.id);
                if (error) line.append(el("p", error.message));
                else reload();
              },
            ),
          );
      },
    };
  };
  function theme(t) {
    ui.settings.theme = t;
    ui.put("prefs", ui.settings);
    ui.apply();
    window.dispatchEvent(new Event("cctc-style-pick"));
  }
  function palette(options, fn) {
    let a = el("div", "", "palette");
    for (let t of options) {
      let b = btn(t, () => fn(t));
      b.dataset.theme = t;
      b.setAttribute("aria-pressed", String(t === ui.settings.theme));
      a.append(b);
    }
    return a;
  }
  window.guideTour = (i, go, finish) => {
    const scenes = [
      "Choose a destination",
      "Build a shortlist",
      "Set a study goal",
      "Hear your first word",
      "Choose your light",
    ];
    screen("Passport · " + scenes[i]);
    host.dataset.page = "passport";
    const space = el("div", "", "passport"),
      art = el("div", "", "print scene" + i),
      work = el("div"),
      task = el("article"),
      dots = row();
    for (let j = 0; j < 5; j++)
      dots.append(btn("0" + (j + 1), () => go(j), i === j ? "solid" : ""));
    art.append(
      el("span", ["行", "選", "時", "学", "光"][i]),
      el("b", "CCTC     •     " + (i + 1) + " / 5"),
    );
    work.append(
      dots,
      el("h2", scenes[i]),
      el(
        "p",
        [
          "Change destinations any time in Explore. Try it here. Your choice carries into the app.",
          "Try moving a sample application between stages. Your actual list stays private in My applications.",
          "Choose one small goal. It will appear in Focus on this browser. Use Planner for dated reminders.",
          "Listen, then guess the meaning. Learn tracks the words you need to practise again.",
          "Pick a palette for your workspace. Settings also has larger type, reading layouts, glass and low data mode.",
        ][i],
      ),
      task,
    );
    if (!i) {
      const choice = choose(["China", "Japan"], nation()),
        show = () => {
          task.replaceChildren(
            field("Destination", choice),
            el("h3", guides()[0]?.title || nation()),
            el("small", unit() + "  /  " + (jp() ? "Tokyo" : "Beijing")),
          );
        };
      choice.onchange = () => {
        trip.switchTo(choice.value === "Japan" ? "JP" : "CN");
        show();
      };
      show();
    }
    if (i === 1) {
      const status = choose(stages),
        bar = el("progress");
      bar.max = 4;
      status.onchange = () =>
        (bar.value = Math.min(4, status.selectedIndex + 1));
      status.onchange();
      task.append(
        el("small", "PRACTICE ONLY"),
        el("h3", guides()[0]?.title),
        field("Stage", status),
        bar,
      );
    }
    if (i === 2) {
      const goal = input("text", pref("goal", ""));
      goal.placeholder = "Read one university notice";
      goal.maxLength = 120;
      goal.oninput = () => savePref("goal", goal.value);
      task.append(field("Your first goal", goal));
    }
    if (i === 3) {
      let word = jp() ? "奨学金" : "奖学金",
        result = el("p");
      task.append(
        el("h2", word),
        btn("Listen", () => speak(word, jp() ? "ja-JP" : "zh-CN")),
        row(
          ...["Library", "Scholarship", "Station"].map((x, k) =>
            btn(
              x,
              () =>
                (result.textContent =
                  k === 1 ? "✓ Correct!" : "Try again. It helps pay tuition."),
            ),
          ),
        ),
        result,
      );
    }
    if (i === 4)
      task.append(
        palette(
          ["Snow white", "Jade", "Sakura", "Night", "Sunlight", "Wisteria"],
          (t) => {
            theme(t);
            go(i);
          },
        ),
      );
    work.append(
      row(
        btn("Skip", finish),
        ...(i ? [btn("Back", () => go(i - 1))] : []),
        btn(
          i === 4 ? "Enter CCTC" : "Next →",
          () => (i === 4 ? finish() : go(i + 1)),
          "solid",
        ),
      ),
    );
    space.append(art, work);
    stage.replaceChildren(space);
  };
  function one(panel) {
    let goal = input("text", pref("goal", "")),
      box = el("article"),
      count = el("small");
    goal.maxLength = 120;
    goal.placeholder = "One thing to finish";
    goal.oninput = () => savePref("goal", goal.value);
    const update = () =>
      (count.textContent = pref("done", 0) + " goals completed on this device");
    update();
    box.append(
      field("One thing at a time", goal),
      row(
        btn("Complete ✓", () => {
          if (!goal.value.trim()) return;
          savePref("done", pref("done", 0) + 1);
          goal.value = "";
          goal.oninput();
          update();
          box.animate?.([{ opacity: 0.4 }, { opacity: 1 }], { duration: 280 });
        }),
        count,
        btn("Open Zen garden", () => {
          $("studio").close();
          openGarden();
        }),
      ),
    );
    panel.prepend(box);
  }
  function voice(panel) {
    const Recognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const said = el(
      "small",
      "Say explore, updates, applications, learn, garden, notebook, planner or focus. Your browser may process audio online.",
    );
    const trigger = btn("Voice navigation", () => {
      if (!Recognition) {
        said.textContent = "Speech recognition unavailable in this browser.";
        return;
      }
      const rec = new Recognition();
      rec.lang = "en-IN";
      trigger.disabled = true;
      said.textContent = "Listening…";
      const end = () => rec.abort();
      $("studio").addEventListener("close", end, { once: true });
      rec.onend = () => {
        trigger.disabled = false;
        $("studio").removeEventListener("close", end);
      };
      rec.onerror = (e) =>
        (said.textContent = "Voice input unavailable · " + e.error);
      rec.onresult = (e) => {
        const t = e.results[0][0].transcript.toLowerCase(),
          actions = {
            explore: () => navigate("Explore"),
            updates: () => navigate("Updates"),
            applications: () => navigate("My applications"),
            learn: () => openLab(),
            garden: () => openGarden(),
            notebook: () => ui.open("Notebook"),
            planner: () => planner(),
            focus: () => ui.open("Focus"),
          };
        const key = Object.keys(actions).find((k) => t.includes(k));
        if (!key) {
          said.textContent = "Try another command.";
          return;
        }
        if (!["notebook", "focus"].includes(key)) $("studio").close();
        actions[key]();
      };
      rec.start();
    });
    panel.append(trigger, said);
  }
  window.polish = (key, panel) => {
    $("studio").dataset.page = key;
    if (["Focus", "Dashboard"].includes(key)) one(panel);
    if (key === "Dashboard")
      panel.prepend(
        row(
          btn("Study record", () => {
            $("studio").close();
            openLab();
          }),
          btn("Applications", () => {
            $("studio").close();
            navigate("My applications");
          }),
          btn("Daily briefing", () => {
            $("studio").close();
            navigate("Updates");
          }),
        ),
      );
    if (key === "Notebook")
      panel.append(
        btn("Download current note", () => {
          const text = panel.querySelector("textarea");
          if (text)
            download(
              panel.querySelector("input").value + "\n\n" + text.value,
              "study-note.txt",
            );
        }),
      );
    if (key === "Music") {
      let bars = el("div", "", "bars");
      for (let n = 0; n < 32; n++) {
        const b = el("i");
        b.style.animationDelay = -n * 0.21 + "s";
        b.style.height = 20 + Math.abs(Math.sin(n * 0.66)) * 70 + "%";
        bars.append(b);
      }
      panel.prepend(bars);
      panel.append(
        btn("Listen in Sanctuary", () => {
          $("studio").close();
          openGarden();
        }),
      );
    }
    if (key === "Help") {
      let search = input("search");
      search.placeholder = "Find an answer";
      search.ariaLabel = "Search help";
      search.oninput = () =>
        panel.querySelectorAll("details").forEach((d) => {
          d.hidden =
            !d.innerText.toLowerCase().includes(search.value.toLowerCase()) &&
            !d.textContent.toLowerCase().includes(search.value.toLowerCase());
        });
      panel.prepend(
        search,
        btn("Take the passport tour", () => {
          $("studio").close();
          tour(0);
        }),
        btn("Study data credits", () =>
          window.open("./credits.txt", "_blank", "noopener"),
        ),
      );
    }
    if (key !== "Settings") return;
    const choices = Array.from(
      panel.querySelectorAll("select")[1].options,
      (x) => x.value,
    );
    const gallery = el("details", "", "themeGallery");
    gallery.append(el("summary", "Preview colour themes"), palette(choices, (t) => {
      theme(t);
      ui.open("Settings");
    }));
    panel.querySelectorAll("select")[1].closest("label").after(gallery);
    panel.append(el("h3", "Personalise your workspace"));
    for (const [key, label] of Object.entries({
      left: "Left-handed controls",
      thumb: "One-hand navigation bar",
      type: "Reading aid · wider spacing and plain type",
      quiet: "Distraction-free Explore",
      hidefx: "Hide currency widget",
      hidefeed: "Hide latest updates widget",
      lite: "Low data · pause auto rates, art and motion",
    }))
      panel.append(
        checked(label, pref(key), (v) => {
          savePref(key, v);
          mount();
        }),
      );
    let intensity = choose(
      ["Gentle", "Standard", "Strong"],
      pref("strength", "Standard"),
    );
    intensity.onchange = () => savePref("strength", intensity.value);
    panel.append(field("Focus chime intensity", intensity));
    voice(panel);
  };
  const thumb = row(
    ...["Explore", "Updates", "My applications"].map((t) =>
      btn(t, () => CCTCMotion.page(()=>navigate(t),t==="Explore")),
    ),
    btn("Settings", () => ui.open("Settings")),
  );
  thumb.id = "thumb";
  body.append(thumb);
})();
(() => {
  const { row, checked, input, field, choose, pref, savePref, host, planner } =
    trip;
  function searchBox(title) {
    const s = input("search");
    s.placeholder = title;
    s.ariaLabel = title;
    return s;
  }
  window.controlAlerts = (list, items, state) => {
    const tabs=choose(["All alerts","Unread only","Deadlines","News"]);
    const find=searchBox("Search notifications");
    const bar=el("div","","alertFilters"),count=el("small"),empty=el("p","","emptyInbox");
    const links=[...list.querySelectorAll(".news")];
    tabs.ariaLabel="Alert type";
    tabs.selectedIndex=state.index;
    find.value=state.text;
    count.role="status";
    const reset=btn("Clear filters",()=>{
      tabs.selectedIndex=0;find.value="";apply();find.focus();
    });
    function apply(){
      const term=find.value.trim().toLowerCase();
      let n=0;
      links.forEach((a,i)=>{
        const due=items[i].title.startsWith("Due ");
        a.hidden=![true,a.classList.contains("unread"),due,!due][tabs.selectedIndex]||
          !a.textContent.toLowerCase().includes(term);
        if(!a.hidden)n++;
      });
      count.textContent=n+" of "+items.length+" alerts";
      reset.hidden=!tabs.selectedIndex&&!term;
      empty.hidden=!!n;
      empty.textContent=!items.length?"No alerts yet.":tabs.selectedIndex===1&&!term?"You’re all caught up.":"No matching alerts. Try another filter.";
    }
    find.oninput=tabs.onchange=apply;
    const delivery=btn("Delivery & installation",()=>{ $("inbox").close();trip.delivery() });
    bar.append(find,tabs,count,reset,delivery);
    list.querySelector(".inboxSummary").after(bar,empty);
    apply();
    if(state.focus==="input"){find.focus({preventScroll:true});if(state.position!=null)find.setSelectionRange(state.position,state.position)}
    if(state.focus==="select")tabs.focus({preventScroll:true});
  };
  window.controlDesk = () => {
    $("deskSearch")?.remove();
    let panel = el("div"),
      search = searchBox("Find a draft, listing or official notice"),
      status = choose(["All listings", "Published", "Draft"]);
    status.ariaLabel = "Listing status";
    panel.id = "deskSearch";
    search.oninput = status.onchange = () =>
      document
        .querySelectorAll("#managed .entry, #review .entry")
        .forEach((x) => {
          x.hidden =
            !x.textContent.toLowerCase().includes(search.value.toLowerCase()) ||
            (x.parentNode.id === "managed" &&
              status.selectedIndex > 0 &&
              x.querySelector("small").textContent !== status.value);
        });
    panel.append(
      row(search, status),
      row(
        btn("Community queue", () => {
          $("desk").close();
          trip.board(true);
        }),
        btn("Check sources", () => {
          $("desk").close();
          trip.sources();
        }),
      ),
    );
    $("managed").before(panel);
  };
  window.weekPlan = (panel, week, at) => {
    const rail = el("div", "", "weekplot"),
      preview = el("div"),
      name = el("b");
    for (let i = 0; i < 7; i++) {
      let d = at(i),
        tasks = week.filter(
          (x) => Date.parse(x.due) >= d && Date.parse(x.due) < at(i + 1),
        ),
        pending = tasks.filter((x) => !x.done);
      const day = btn("", () => {
        preview.replaceChildren(
          el("h3", d.toLocaleDateString()),
          ...tasks.map((t) =>
            el(
              "p",
              (t.done ? "✓ " : "○ ") +
                new Date(t.due).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                }) +
                " · " +
                t.title,
            ),
          ),
          btn("Add task on this day", () =>
            panel.querySelectorAll(".day")[i].click(),
          ),
        );
      });
      day.append(
        el("small", d.toLocaleDateString("en", { weekday: "short" })),
        el("b", String(d.getDate())),
        el(
          "span",
          pending.length ? pending.length + " due" : tasks.length ? "✓" : "–",
        ),
      );
      rail.append(day);
    }
    name.textContent =
      "Your week   /   " + week.filter((t) => !t.done).length + " to finish";
    panel.children[1].after(name, rail, preview);
  };
  window.matchTools = (panel, hits) => {
    const list = el("div"),
      filter = choose([
        "All suggestions",
        "Funding only",
        "Dated calls",
        "Profile matches",
      ]),
      search = searchBox("Refine recommendations");
    filter.ariaLabel = "Filter suggestions";
    let sets = new Set(),
      comparison = el("div");
    const compare = () => {
      comparison.replaceChildren();
      if (!sets.size) return;
      comparison.append(el("h3", "Compare your choices"));
      for (let x of sets)
        comparison.append(
          row(
            el("b", x.title),
            el("small", x.date || "Check dates"),
            el("span", x.desc),
            link("Source", x.url),
            btn("Plan", () => planner(x.title, x.date)),
          ),
        );
    };
    const range=el("div");panel.append(range);Fresh.mount(range);
    filter.onchange = search.oninput = () => {
      list.replaceChildren();
      let offset=0;
      const more=btn("Show more suggestions",()=>{more.remove();appendPage()});
      function appendPage(){let n=0;
      while(offset<hits.length){const {x,reasons}=hits[offset++];if(!Fresh.applies(x.posted))continue;
        if (
          ![true, x.cat === "Scholarship", x.date, reasons.length][
            filter.selectedIndex
          ] ||
          ![x.title, x.org, x.desc]
            .join(" ")
            .toLowerCase()
            .includes(search.value.toLowerCase())
        )
          continue;
        const tile = el("article");
        tile.append(
          el("h3", x.title),
          el("p", reasons.join(" · ") || "Explore beyond your preferences"),
          row(
            checked("Compare", sets.has(x), (v) => {
              if (v) sets.add(x);
              else sets.delete(x);
              compare();
            }),
            link(x.org, x.url),
            btn("View in Explore", () => {
              host.close();
              navigate("Explore");
              window.hub.open(Catalog.status(x,today()),x.title);
              render();
              $("cards").scrollIntoView();
            }),
          ),
        );
        list.append(tile);if(++n===24)break;
      }
      if(offset<hits.length)list.append(more);
      if(!list.children.length)list.append(el("p","No matches. Try a broader subject."));
      }
      appendPage();
    };
    range.addEventListener("change",filter.onchange);range.addEventListener("click",e=>{if(e.target.closest("button"))filter.onchange()});
    panel.append(row(filter, search), comparison, list);
    filter.onchange();
  };
  window.sourceTools = (panel) => {
    const search = searchBox("Filter sources or check status");
    const box = el("details");
    box.append(el("summary", "My extra notice boards"));
    const title = input(),
      url = input("url"),
      list = el("div"),
      key = "boards" + place;
    function draw() {
      list.replaceChildren();
      for (const [i, x] of pref(key, []).entries())
        list.append(
          row(
            link(x.title, x.url),
            btn("Schedule check", () => planner("Check " + x.title)),
            btn("Remove", () => {
              savePref(
                key,
                pref(key, []).filter((_, j) => i !== j),
              );
              draw();
            }),
          ),
        );
    }
    box.append(
      el(
        "p",
        "Private bookmarks on this device. Schedule your own checks for unmonitored sources.",
      ),
      row(field("Name", title), field("HTTPS address", url)),
      btn("Save source", () => {
        url.setCustomValidity("");
        if (
          !title.value.trim() ||
          !url.validity.valid ||
          !/^https:\/\/[^/]/i.test(url.value)
        ) {
          url.setCustomValidity("Add a name and valid HTTPS link.");
          url.reportValidity();
          return;
        }
        savePref(key, [
          ...pref(key, []),
          { title: title.value.trim(), url: url.value },
        ]);
        title.value = url.value = "";
        draw();
      }),
      list,
    );
    draw();
    search.oninput = () =>
      panel
        .querySelectorAll(".sourceCard")
        .forEach(
          (x) =>
            (x.hidden = !x.textContent
              .toLowerCase()
              .includes(search.value.toLowerCase())),
        );
    panel.append(box, search);
  };
  window.deliveryTools = (panel) => {
    const info = el("article"),
      state = el("small"),
      test = btn("Test local notification", async () => {
        try {
          if (
            !("Notification" in window) ||
            Notification.permission !== "granted"
          )
            throw Error("Enable notifications in browser settings first.");
          const reg = await navigator.serviceWorker.getRegistration();
          if (!reg) throw Error("Open the installed site online first.");
          await reg.showNotification("CCTC · Device check", {
            body: "Your browser accepted a local test notification.",
          });
          state.textContent =
            "Local test requested. Server push delivery needs a separate subscription.";
        } catch (e) {
          state.textContent = e.message;
        }
      });
    info.append(
      el("b", navigator.onLine ? "Connected" : "Offline"),
      el(
        "p",
        "Browser notifications · " +
          (window.Notification?.permission || "Unavailable") +
          "   /   " +
          (matchMedia("(display-mode: standalone)").matches
            ? "App window"
            : "Browser window"),
      ),
      test,
      state,
    );
    panel.append(info);
  };
})();
