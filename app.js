const $ = (id) => document.getElementById(id);
// Choose once per message. Its name clip, fallback and retries keep the same voice.
window.chooseCctcVoice = (draw = Math.random()) => draw < .9 ? "female" : "male";
const categories = [
  "Scholarship",
  "University admission",
  "Academic mobility",
  "Conference / CFP",
  "Language programme",
  "Research funding",
  "Summer / winter school",
  "Youth / cultural exchange",
];
const stages = [
  "Shortlisted",
  "Applying",
  "Submitted",
  "Accepted",
  "Rejected",
  "Closed",
];
const u =
    "https://english.ucas.ac.cn/index.php/admission/international-students/",
  p = "https://www.isd.pku.edu.cn/en/";
const listings = [
  [
    "anso",
    0,
    "CAS-ANSO Scholarship 2027",
    "UCAS",
    "2027-02-28",
    "Full funding for international master’s and PhD students, including tuition, a living allowance and medical insurance.",
    "Non-Chinese applicants must meet degree, age and language criteria. Submit the UCAS application and arrange referee submissions by the deadline.",
    u +
      "financial-aid/6825-cas-anso-scholarship-2027-call-for-applications-to-study-at-ucas",
  ],
  [
    "ucas",
    0,
    "UCAS International Student Scholarship 2027",
    "UCAS",
    "2027-02-28",
    "Funding for master’s and doctoral study at the University of Chinese Academy of Sciences.",
    "Select the UCAS scholarship in the admissions system. Check language and degree requirements. Visiting programmes have separate timing.",
    u +
      "financial-aid/6827-ucas-scholarship-for-international-students-2027-call-for-application",
  ],
  [
    "grad",
    1,
    "Graduate admissions 2027",
    "UCAS",
    "2027-04-15",
    "Master’s and doctoral degrees for international students. Scholarship deadlines can come earlier.",
    "Review the requirements of your chosen institute and prepare academic documents, language evidence and references.",
    u +
      "notice/6821-call-for-2027-master-s-doctoral-degree-programs-for-international-students",
  ],
  [
    "pku-grad-2027",
    1,
    "Graduate admissions 2027",
    "Peking University",
    "2026-12-25",
    "Master’s and doctoral programmes for international students.",
    "The university lists December 25 as the general deadline (Beijing time), without an exact cutoff hour. For English-taught master’s programmes, check the individual programme guidelines.",
    p + "detail.php?id=841",
  ],
  [
    "pku",
    2,
    "Student exchange",
    "Peking University",
    "",
    "Explore an exchange semester in Beijing.",
    "Check your home university’s nomination process and the current term dates.",
    p + "exchange_program.php",
  ],
  [
    "summer",
    6,
    "International Summer Institute",
    "Peking University",
    "",
    "Explore short courses and summer study in Beijing.",
    "Check the latest course catalogue, costs and registration dates.",
    p + "international_summer_institute.php",
  ],
  [
    "language",
    4,
    "Chinese language testing and study",
    "Chinese Tests Service",
    "",
    "Find HSK exam schedules, preparation materials and test centres.",
    "Check your programme for the required HSK level.",
    "https://www.chinesetest.cn/",
  ],
  [
    "schwarzman",
    0,
    "Schwarzman Scholars",
    "Tsinghua University",
    "",
    "A funded master’s in global affairs at Schwarzman College.",
    "Check the current application cycle and which applicant route applies to you.",
    "https://www.schwarzmanscholars.org/",
  ],
  [
    "visit",
    5,
    "Visiting scholar funding",
    "UCAS",
    "",
    "Senior and regular visiting study options under the UCAS scholarship.",
    "Confirm supervisor arrangements, eligibility and funding with the host institute.",
    u +
      "financial-aid/6827-ucas-scholarship-for-international-students-2027-call-for-application",
  ],
].map(([id, c, title, org, date, desc, more, url]) => ({
  id,
  cat: categories[c],
  title,
  org,
  date,
  desc,
  more,
  url,
}));
const local = location.hostname === "127.0.0.1" && location.port === "4187";
let account = {},
  feed = { items: [], checks: {} },
  tab = "Explore",
  filter = "All",
  signup = false;
let place = "CN",
  rawFeed = { items: [], checks: {} };
const inPlace = (x) => (x.country || "CN") === place;
let notices=[],limitCards=10, lastSearch="";
const originals=(country=place)=>[...posts.filter(x=>x.published),...Fresh.merge(listings),...notices].filter(x=>(x.country||"CN")===country);
let catalogCache;
function catalogueFor(country){
  if(country===place)return guides();
  const items=publicHeadlines().filter(x=>(x.country||"CN")===country);
  return Catalog.unique([...originals(country),...fundingNews(items)]);
}
function fundingNews(items){
  return items.filter(a=>/scholarship|funding|fellowship|奨学金|奖学金|奖助|资助/i.test(a.title))
    .map(a=>CCTCEditions.opportunity({...a,type:"Funding",posted:a.date}));
}
function guides(){
  if(!catalogCache||catalogCache.place!==place||catalogCache.posts!==posts||catalogCache.notices!==notices||catalogCache.feed!==feed||catalogCache.revision!==activities.revision||catalogCache.owner!==account){
    const extra=fundingNews(feed.items);
    catalogCache={place,posts,notices,feed,revision:activities.revision,owner:account,
      rows:Catalog.unique([...originals(),...extra],x=>activities.stateFor(x,"Opportunity")?2:account.records?.[x.id]?1:0)};
  }
  return catalogCache.rows.slice();
}
const calendarDays = Object.fromEntries(
  ["Asia/Tokyo", "Asia/Shanghai"].map((zone) => [
    zone,
    new Intl.DateTimeFormat("sv-SE", { timeZone: zone }),
  ]),
);
const campusDay = country =>
  calendarDays[country === "JP" ? "Asia/Tokyo" : "Asia/Shanghai"].format(
    new Date(),
  );
const today=()=>campusDay(place);
const shortDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const fmt = (d) => {
  const date = new Date(d + "T00:00:00Z");
  return Number.isFinite(+date) ? shortDate.format(date) : "Date unavailable";
};
function el(tag, t, cls) {
  let n = document.createElement(tag);
  n.textContent = t || "";
  n.className = cls || "";
  return n;
}
function btn(t, fn, cls) {
  const b = el("button", t, cls);
  b.onclick = fn;
  return b;
}
function link(t, url) {
  let a = el("a", t + " ↗", "link");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
function opts(n, items) {
  n.replaceChildren(...items.map((t) => new Option(t, t)));
}
function applicationStage(x) {
  return account.records?.[x.id] || (activities.stateFor(x,"Opportunity")?.short ? "Shortlisted" : "");
}
function news(x) {
  let a = link(x.title, x.url);
  a.className = "news";
  window.study?.trust(a,x,null,true);
  a.prepend(el("small", x.org + " · " + fmt(x.date)));
  return a;
}
function navigate(next) {
  window.routeChange?.(next);
  window.hub?.leave();
  tab = next;
  filter = next==="Explore"?"Open":"All";
  $("q").value = "";
  opts($("category"), ["All categories", ...categories]);
  $("category").hidden = tab === "Updates";
  document
    .querySelector(".layout")
    .classList.toggle("single", tab === "Updates");
  document
    .querySelectorAll("[data-tab]")
    .forEach((n) =>
      n.setAttribute("aria-pressed", String(n.dataset.tab === tab)),
    );
  render();
}
let lastChecks;
const cardCache = new WeakMap();
function patchCards(parent, nodes) {
  let current = parent.firstChild;
  for (const node of nodes) {
    if (current === node) current = current.nextSibling;
    else parent.insertBefore(node, current);
  }
  while (current) {
    const old = current;
    current = current.nextSibling;
    old.remove();
  }
}
// Coalesce background feeds finishing together. User navigation and filtering
// stay synchronous and use the newest data, even in a throttled window.
let feedFrame=0;
function scheduleFeedRender(){
  if(!feedFrame)feedFrame=requestAnimationFrame(()=>{
    feedFrame=0;
    render();
  });
}
function render(reason) {
  if(feedFrame&&reason!=="filters"){cancelAnimationFrame(feedFrame);feedFrame=0}
  const localFilter=reason==="filters"&&tab==="Explore"&&document.body.hasAttribute("data-browse");
  if(!localFilter){
    window.dispatchEvent(new Event("radar-render"));
    renderAlerts();
  $("admin").hidden = !account.editor;
    window.hub?.sync();
  }else window.hub?.syncFilters();
  const query = tab==="Explore"?"":$("q").value.toLowerCase().trim(),
    matches = (x) =>
      !query || Object.values(x).join(" ").toLowerCase().includes(query);
  const tracking = tab === "My applications",
    updates = tab === "Updates";
  if(!localFilter){
  $("login").textContent = account.name ? "Account" : "Sign in";
  $("title").textContent = tab === "Explore" ? "Opportunities" : tab;
  if (lastChecks !== feed.checks) {
    lastChecks = feed.checks;
    $("checks").textContent = Object.entries(feed.checks)
      .map(([org, d]) => org + " checked " + new Date(d).toLocaleString())
      .join("\n");
  }
  $("cards").classList.remove("guestList");
  document.body.removeAttribute("data-guest-list");
  }
  const cards = $("cards"), expanded=$("extended"), more=$("goMore");
  if(!localFilter)expanded.hidden=more.hidden=true;
  // Do not rebuild off-screen lists or collapse expanded results on a data refresh.
  if(tab==="Explore" && (window.hub||document.readyState!=="complete") && !document.body.hasAttribute("data-browse"))return;
  const search=JSON.stringify([Fresh.filterStamp(),window.study?.stamp(),tab,place,filter,query,window.hub?.options,$("category").value,$("order").value]);
  if(lastSearch!==search){lastSearch=search;limitCards=10;}
  if(tab!=="Explore") expanded.replaceChildren();
  if (tracking || (updates && !window.newsroom)) cards.replaceChildren();
  const tabs = tracking
    ? ["All", ...stages]
    : updates
      ? []
      : ["All", "Open", "Programme guides", "Source notices", "Upcoming", "Check dates", "Closed"];
  // Retain the tab buttons while filtering so keyboard focus stays in place.
  if (JSON.stringify([...$("tabs").children].map(b=>b.dataset.scope)) !== JSON.stringify(tabs))
    $("tabs").replaceChildren(
    ...tabs.map((t) => {
      let b = btn(t, () => {
        if (filter === t) return;
        filter = t;
        render("filters");
      });
      b.dataset.scope = t;
      return b;
    }),
  );
  for(const b of $("tabs").children)b.setAttribute("aria-pressed",String(b.dataset.scope===filter));
  if (updates) {
    if (window.newsroom)
      return window.newsroom(cards, feed.items.filter(x=>Fresh.news(x)&&matches(x)&&window.study?.match(x)!==false));
    cards.append(
      el(
        "p",
        "Official announcements by publication date. Check the source for application availability.",
      ),
      ...feed.items.filter(x=>Fresh.news(x)&&matches(x)&&window.study?.match(x)!==false).map(news),
    );
    if (cards.children.length === 1)
      cards.append(el("p", "No matching updates."));
    return;
  }
  document.body.toggleAttribute("data-guest-list",tracking && !account.name);
  if (tracking && !account.name) {
    cards.classList.add("guestList");
    cards.append(el("h3","Start your shortlist"));
    cards.append(
      el(
        "p",
        "Sign in to keep a private shortlist and track your applications.",
      ),
      btn("Sign in", showAuth, "solid"),
      btn("Browse opportunities →",()=>{navigate("Explore"); window.hub.open()}),
    );
    return;
  }
  const results = tracking ? [...new Map([...originals(),...guides()].map(x=>[x.id,x])).values()] : guides(),
    day = today(),
    batch = [];
  // Preserve account records made before per-edition IDs without guessing their intake.
  if(tracking){
    const legacy=new Map();
    for(const x of notices.filter(inPlace)){
      const id="notice-"+Array.from(x.url).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
      if(account.records?.[id]&&!legacy.has(id))legacy.set(id,{id,url:x.url,country:x.country,org:x.org,cat:"University admission",title:"Earlier application · "+x.org,notice:true,desc:"Saved by source link. Check the correct intake before transferring a stage.",more:"Earlier versions did not record which round you chose."});
    }
    results.push(...legacy.values());
  }
  const category=$("category").selectedIndex>0 ? $("category").value : null;
  const accepts=Catalog.predicate(window.hub?.options);
  const entries=[];
  const end=Date.parse(day)+14*86400000;
  let soon=0;
  for(const x of results){
    if((category&&x.cat!==category)||!matches(x))continue;
    const status=Catalog.status(x,day);
    if(!tracking&&((filter!=="All"&&filter!==status)||!Fresh.include(x,filter,day,status)||!accepts(x)||
      window.study?.match(x)===false||activities.hidden(x,"Opportunity")))continue;
    const stage=tracking?applicationStage(x):null;
    if(tracking&&(!stage||(filter!=="All"&&filter!==stage)))continue;
    if(status==="Open"&&x.date>=day&&Date.parse(x.date)<=end)soon++;
    entries.push({x,status,stage});
  }
  const total=entries.length,order=$("order").selectedIndex;
  const due=x=>x.date&&x.date>=day?x.date:"9999";
  if(order===1)entries.sort((a,b)=>due(a.x).localeCompare(due(b.x)));
  if(order===2)entries.sort((a,b)=>a.x.title.localeCompare(b.x.title));
  if(!tracking)window.hub?.listSummary?.(total,Math.min(limitCards,total),soon,entries);
  for(const entry of tracking?entries:entries.slice(0,limitCards)){
    const {x,status}=entry,stage=tracking?entry.stage:applicationStage(x);
    const key = JSON.stringify([
      account.uid,
      account.name,
      window.studioUI?.settings.lang,
      place,
      stage,
      status,
      day,
      activities.revision,
      window.enhanceGuide !== undefined,
    ]);
    const cached = cardCache.get(x);
    if (
      !tracking &&
      cached?.key === key &&
      !cached.node.querySelector("[disabled]")
    ) {
      batch.push(cached.node);
      continue;
    }
    const card = el("article"),
      top = el("div", "", "row"),
      bottom = el("div", "", "actions");
    const date = status==="Upcoming"?"Opens "+fmt(x.start):status==="Check dates"?"Recheck original notice":x.deadlineAt && /T.*(Z|[+-]\d\d:\d\d)$/i.test(x.deadlineAt)&&Number.isFinite(Date.parse(x.deadlineAt)) ? (status==="Closed"?"Closed ":"Due ")+new Date(x.deadlineAt).toLocaleString()+" · your time" : ["Closed","Open"].includes(status)
      ? (status === "Closed" ? "Closed " : "Due ") +
        fmt(x.date) +
        (place === "JP" ? " · Tokyo" : " · Beijing")
      : x.notice ? "Source notice · Verify dates" : "Guide · Check dates";
    top.append(el("span", x.cat, "tag"), el("small", date));
    card.dataset.record=x.id; card.dataset.window=status;
    card.append(
      top,
      el("h3", x.title),
      el("small", x.org),
      el("p", x.desc, "awardSummary"),
      bottom,
    );
    bottom.append(
      btn("Details →", (e) => {
        $("body").replaceChildren(
          el("small", x.org + " · " + x.cat),
          el("h2", x.title),
          el("b", date),
          el("p", x.desc),
          el("p", x.more),
          link("Official source", x.url),
        );
        if(x.attachment&&/^https:\/\//i.test(x.attachment))$("body").append(link("Official application guide (PDF)",x.attachment));
        for(const u of x.alternates||[])if(/^https:\/\//i.test(u))$("body").append(link("Additional source",u));
        window.radarExtras?.(x);
        CCTCView.append($("body"),x);
        window.planFrom?.(x);
        window.workroom?.evidence(x);window.study?.detail(x); window.brief?.detail($("body"),x); window.study?.browse(e.currentTarget); $("detail").showModal();
      }),
    );
    bottom.firstElementChild.dataset.reader="";
    window.study?.trust(card,x,bottom);
    if(x.notice) CCTCView.summary(card,x,bottom);
    if (stage) {
      let select = el("select");
      opts(select, [...stages.filter(t=>t!=="Shortlisted"||stage==="Shortlisted"), "Remove"]);
      select.value = stage;
      select.ariaLabel = "Application stage for " + x.title;
      select.onchange = () => {
        if (select.value === "Shortlisted" || (select.value==="Remove" && !account.records?.[x.id])) {
          select.value=stage;
          if (account.records?.[x.id]) {
            activities.open(activities.item(x,"Opportunity"));
          } else activities.unshort(x);
          return;
        }
        if (!account.records?.[x.id] && !confirm("Save this application stage to your account? Your activity history stays local.")) {select.value=stage;return}
        save(x.id, select.value === "Remove" ? "" : select.value, select);
      };
      bottom.append(select);
    } else
      bottom.append(
        btn("＋ Shortlist", (e) =>
          activities.shortlist(x),
        "shortlistAction"),
      );
    bottom.append(activities.button(x,"Opportunity"));
    if (!tracking) window.enhanceGuide?.(card, x, day);
    if (tracking) window.prepare?.(card, x);
    if (!tracking) cardCache.set(x, { key, node: card });
    batch.push(card);
  }
  if(!tracking&&$("windowCount"))$("windowCount").textContent=total+" "+(total===1?"result":"results")+(window.study?.enabled?.()?" · Personalised":"");
  patchCards(cards, tracking?batch:batch.slice(0,20));
  if(!tracking){
    patchCards(expanded,batch.slice(20));
    expanded.hidden=batch.length<=20;
    more.hidden=total<=limitCards;
    more.textContent="Go for more ↓   ·   "+batch.length+" of "+total;
    more.onclick=()=>{
      const next=limitCards;
      limitCards+=10;
      render("filters");
      const first=next<20?cards.children[next]:expanded.children[next-20];
      if(first){first.tabIndex=-1;first.focus({preventScroll:true});first.scrollIntoView({block:"start"});}
    };
  }
  if (!cards.children.length)
    cards.append(
      el(
        "p",
        tracking
          ? "No applications in this view. Shortlist a programme from Explore."
          : filter==="Open"?"No confirmed open deadlines match. Check programme guides and undated notices.":"No matching listings yet. Try another category or search.",
      ),
      btn("Show all opportunities", () => {
        if(tab!=="Explore")navigate("Explore");
        Fresh.reset();window.hub.open("All");
      }, "solid"),
    );
}
async function request(action, data = {}) {
  if (window.cloudAccount) return window.cloudAccount({ action, ...data });
  if (!local) return {};
  const res = await fetch("/account", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...data }),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "Please sign in again.");
  return result;
}
async function save(id, stage, control) {
  control.disabled = true;
  control.setAttribute("aria-busy", "true");
  if (control.tagName === "BUTTON") control.textContent = "Saving…";
  try {
    account = await request("save", { id, stage });
    $("message").textContent = "";
  } catch (e) {
    $("message").textContent = e.message;
  }
  render();
}
// Read only known outcome flags. Never show or log returned OAuth codes.
const signInReturn = new URL(location.href);
const authParams = new URLSearchParams(signInReturn.hash.slice(1));
const failedProvider = signInReturn.searchParams.has("error") || authParams.has("error");
if (failedProvider) {
  for (const name of ["error","error_code","error_description","code","state"]) signInReturn.searchParams.delete(name);
  signInReturn.hash="";
  history.replaceState(history.state,"",signInReturn.pathname + signInReturn.search);
}
function showAuth() {
  window.checkProviders?.();
  $("google").hidden = !!account.name || !window.googleAvailable;
  $("forgot").hidden = !!account.name || signup || !window.radarStore;
  const enabled = local || window.cloudAccount;
  $("info").textContent =
    (account.name && account.uid && typeof account.googleLinked === "boolean"
      ? account.name + (account.googleLinked ? " · Google connected" : " · Google not linked")
      : account.name) ||
    (!enabled
      ? "Cloud sign-in is pending setup. Use Start Radar.cmd on your computer for local accounts."
      : window.cloudAccount
        ? "Track your applications across devices."
        : "Local account on this computer only. Use a unique password. Email is a username and is not verified.");
  $("heading").textContent = account.name
    ? "My account"
    : signup
      ? "Create account"
      : "Sign in";
  $("form").hidden = !!account.name || !enabled;
  $("logout").hidden = !account.name;
  $("form").querySelector("button").textContent = signup
    ? "Create account"
    : window.cloudAccount ? "Sign in with password" : "Sign in";
  $("switch").textContent = signup ? "Sign in" : "Create account";
  $("error").textContent = "";
  if (!$("auth").open) $("auth").showModal();
}
$("switch").onclick = () => {
  signup = !signup;
  showAuth();
};
$("login").onclick = showAuth;
if (failedProvider) {
  showAuth();
  $("error").textContent = "Sign-in could not finish. No new session was created. For Google sign-in, ask the administrator to check the Google credentials. You can still use your email and password.";
}
$("form").onsubmit = async (e) => {
  e.preventDefault();
  const b = e.submitter || $("form").querySelector("button");
  b.disabled = true;
  try {
    $("error").textContent = signup ? "Creating account…" : "Signing in…";
    account = await request(
      signup ? "signup" : "login",
      Object.fromEntries(new FormData(e.target)),
    );
    window.dispatchEvent(new Event("cctc-user-changed"));
    e.target.reset();
    signup = false;
    $("auth").close();
    render();
  } catch (err) {
    $("error").textContent = err.message;
    if (signup && err.code === "confirm_email") {
      signup = false;
      $("form").elements.password.value = "";
      showAuth();
      $("error").textContent = err.message;
    }
  } finally {
    b.disabled = false;
  }
};
$("logout").onclick = async () => {
  try {
    await window.stopDelivery?.();
    account = await request("logout"); window.dispatchEvent(new Event("cctc-user-changed"));
    $("auth").close();
    navigate("Explore");
  } catch (e) {
    $("error").textContent = e.message;
  }
};
document
  .querySelectorAll(".close")
  .forEach((n) => (n.onclick = () => n.parentNode.close()));
document
  .querySelectorAll("[data-tab]")
  .forEach((n) => (n.onclick = () => CCTCMotion.page(()=>navigate(n.dataset.tab),n.dataset.tab==="Explore")));
$("q").oninput = render;
$("category").onchange = ()=>render("filters");
let bulletinSnapshot="", updating=false, updateState="Checking sources…";
async function refresh(){
  if(updating)return;
  updating=true;
  $("refresh").disabled=true;
  $("refresh").textContent="Checking…";
  const live=LiveData.published();
  const urls=live?["https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/updates.json","updates.json"]:["updates.json"];
  try{
    for(const url of [...urls,null]){
      try{
        const r=url&&await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(18000)});
        if(url&&!r.ok)throw Error();
        const data=LiveData.choose('updates',url?await r.json():null);
        if(!LiveData.updates(data)||LiveData.older("updates",data,rawFeed))throw Error("Invalid or older bulletin");
        const snapshot=JSON.stringify(data);
        const changed=bulletinSnapshot!==snapshot;
        if(changed)rawFeed={...data,failed:Array.isArray(data.failed)?data.failed:[],items:CCTCEditions.ordered(CCTCEditions.merge(data.items))};
        if(changed&&url)LiveData.store("updates",data);
        updateState=!url||url!==urls[0]||r.headers.get("X-CCTC-Cache")?"Live refresh failed · stored copy":"";
        if(!changed)return;
        bulletinSnapshot=snapshot;
        CCTCView.index(loadNotices.rows,rawFeed.items);
        window.filterCountry?.();
        scheduleFeedRender();
        dispatchEvent(new Event("catalog-ready"));
        return;
      }catch(e){console.warn("Feed refresh",e.message)}
    }
    updateState="Refresh failed · last available results";
  }finally{
    updating=false;$("refresh").disabled=false;$("refresh").textContent="Refresh ↻";
    window.hub?.health();window.brief?.sync();
  }
}
let posts = [],
  editing = null, postRequest = 0, postPending = false, postsChecked = 0;
$("refresh").onclick = ()=>refreshAll(true);
// Leave the first frame for navigation. Do not hold input on archive and community reads.
function afterFirstPaint(task,timeout){
  const run=()=>{if(window.requestIdleCallback)requestIdleCallback(()=>task(),{timeout});else setTimeout(task,Math.min(150,timeout))};
  if(document.hidden)run();else requestAnimationFrame(()=>setTimeout(run,0));
}
afterFirstPaint(()=>{if(!postPending&&!postsChecked)loadPosts()},350);
function pollPosts(){
  if(!document.hidden && !postPending && Date.now()-postsChecked>=120000)loadPosts();
}
setInterval(pollPosts,120000);
document.addEventListener("visibilitychange",pollPosts);
navigate(tab);
window.cctcSessionReady=request("me")
  .then((a) => {
    account = a; window.dispatchEvent(new Event("cctc-user-changed"));
    // A direct #login visit may open the form before session restoration.
    if (a.name && $("auth").open) {
      $("form").reset();
      showAuth();
    }
    scheduleFeedRender();
  })
  .catch((e) => ($("message").textContent = e.message));
Fresh.refresh();
refresh();
addEventListener("load",()=>{if(!window.hub&&tab==="Explore")scheduleFeedRender()},{once:true});
let lastRefresh=Date.now();
function refreshAll(manual=false){
  if(!manual&&Date.now()-lastRefresh<60000)return;
  lastRefresh=Date.now();
  Fresh.refresh();refresh();loadNotices(manual);if(manual)loadPosts();
  dispatchEvent(new CustomEvent("radar-sync",{detail:{manual}}));
}
setInterval(()=>{if(!document.hidden)refreshAll()},300000);
addEventListener("online",()=>refreshAll(true));
document.addEventListener("visibilitychange",()=>{if(!document.hidden){Fresh.resume();refreshAll()}});

async function loadPosts() {
  if (!window.radarStore) return;
  const requestId=++postRequest;
  postPending=true;
  postsChecked=Date.now();
  try {
    const rows = await window.radarStore.posts();
    // A manual refresh or a post edit can supersede an older background read.
    if(requestId!==postRequest)return;
    $("listingStatus").hidden=true;
    const nextPosts = rows
      .filter((r) => /^https:\/\//.test(r.url))
      .map((r) => ({
        ...r,
        date: r.deadline || "",
        desc: r.description,
        more: "Confirm the current terms with the institution.",
      }));
    if (JSON.stringify(posts) === JSON.stringify(nextPosts)) return;
    posts = nextPosts;
    render();
    dispatchEvent(new Event("catalog-ready"));
  } catch (e) {
    if(requestId!==postRequest)return;
    const notice=$("listingStatus");
    notice.hidden=false;
    notice.replaceChildren(el("span",posts.length?"Showing saved listings. New entries could not load.":"Some additional listings are unavailable."),btn("Try again",async e=>{
      const retry=e.currentTarget;retry.disabled=true;retry.textContent="Retrying…";
      await loadPosts();
    }));
  } finally {
    if(requestId===postRequest)postPending=false;
  }
}
// Feed refreshes replace notice objects. Cache only their immutable edition keys.
// Profile filters, changing dates, saved entries and unread counts stay live.
function alertEdition(x){
  const keys=alertEdition.keys??=new WeakMap();
  if(!keys.has(x))keys.set(x,x.url+x.date+":"+CCTCEditions.short(CCTCEditions.key(x)));
  return keys.get(x);
}
function alerts() {
  const day=today();
  const deadlines = guides().filter(
    (x) =>
      x.date &&
      ["Shortlisted", "Applying"].includes(applicationStage(x)) &&
      Catalog.status(x,day)==="Open" &&
      Date.parse(x.date) - Date.parse(day) <= 14 * 86400000,
  );
  return [
    ...deadlines.map((x) => ({
      ...x,
      title: "Due " + fmt(x.date) + " · " + x.title,
      key: x.id + x.date,
    })),
    ...posts
      .filter(inPlace)
      .filter((x) => x.published)
      .map((x) => ({
        ...x,
        date: x.updated_at.slice(0, 10),
        key: x.id + x.updated_at,
      })),
    ...feed.items.filter(x=>Fresh.news(x)&&window.study?.match(x)!==false).map((x) => ({ ...x, key: alertEdition(x) })),
  ];
}
function seen() {
  if (account.name) return account.seen || [];
  try {
    return JSON.parse(localStorage.getItem("readNotices") || "[]");
  } catch {
    return [];
  }
}
function renderAlerts() {
  const ids=new Set(seen()),items=alerts();
  const unread=items.filter(x=>!ids.has(x.key));
  $("alerts").textContent="Alerts"+(unread.length?" · "+unread.length:"");
  const inbox=$("inbox");
  if(!inbox.open)return;
  const list=$("notices");
  const oldQuery=list.querySelector("input"),oldType=list.querySelector("select");
  const focus=document.activeElement;
  const state={text:oldQuery?.value||"",index:oldType?.selectedIndex||0,top:inbox.scrollTop,
    position:oldQuery?.selectionStart,focus:focus===oldQuery?"input":focus===oldType?"select":""};
  list.replaceChildren();
  const summary=el("div","","inboxSummary");
  summary.append(el("strong",unread.length+" unread"),el("span",items.filter(i=>i.title.startsWith("Due ")).length+" due in 14 days"));
  const mark=btn("Mark all as read",async()=>{
    if(mark.disabled)return;
    const keys=[...new Set([...ids,...items.map(x=>x.key)])].slice(-400);
    const owner=account;
    mark.disabled=true;
    try{
      if(owner.name){
        if(window.radarStore)await window.radarStore.read(keys);
        if(owner!==account)return;
        owner.seen=keys;
      }else localStorage.setItem("readNotices",JSON.stringify(keys));
      renderAlerts();
      list.querySelector("select")?.focus({preventScroll:true});
    }catch{
      mark.disabled=false;
      list.querySelector(".inboxError")?.remove();
      const error=el("p","Unable to save. Try again.","inboxError");
      error.role="alert";summary.after(error);
    }
  },"solid");
  if(unread.length)summary.append(mark);
  list.append(summary);
  for(const i of items){
    const a=news(i);
    if(!ids.has(i.key))a.classList.add("unread");
    list.append(a);
  }
  window.controlAlerts?.(list,items,state);
  inbox.scrollTop=state.top;
}
$("alerts").onclick = () => {
  $("inbox").showModal();
  renderAlerts();
};
const form = $("edit");
// Only the named public listing fields. Never collect auth, credentials or local activities.
const pendingListing=()=>account.editor&&account.uid?"cctc:listing:"+account.uid:"";
function discardListing(){
  try{const k=pendingListing();if(k)sessionStorage.removeItem(k)}catch{}
}
form.addEventListener("input",()=>{
  const k=pendingListing();if(!k)return;
  const draft={};
  for(const name of ["title","org","country","cat","url","deadline","description"])draft[name]=form.elements[name].value;
  try{sessionStorage.setItem(k,JSON.stringify({editing,draft,time:Date.now()}))}catch{}
});
function offerDraft(){
  const k=pendingListing();if(!k)return;
  let row;
  try{row=JSON.parse(sessionStorage.getItem(k))}catch{return}
  if(!row?.draft||!(Date.now()-row.time<86400000))return discardListing();
  const alert=$("listingDraft")||el("div");
  alert.id="listingDraft";form.before(alert);
  alert.replaceChildren(el("p","An unfinished listing is available in this tab."),btn("Resume draft",()=>{
    populate({...row.draft,id:row.editing});alert.remove();
  }),btn("Discard draft",()=>{discardListing();alert.remove()}));
}
addEventListener("radar-out",()=>{discardListing();$("listingDraft")?.remove();form.reset()});
opts(form.elements.cat, categories);
form.onreset = () => {
  editing = null;
};
function populate(x) {
  form.reset();
  editing = x.id || null;
  for (const field of form.elements)
    if (field.name) field.value = x[field.name] || "";
  form.elements.country.value = x.country || "CN";
  if (!x.cat) form.elements.cat.selectedIndex = 0;
  form.elements.title.focus();
  $("result").textContent = "";
}
function manage() {
  window.controlDesk?.();
  const list = $("managed");
  list.replaceChildren();
  if (!posts.length) list.append(el("p", "No custom listings yet."));
  for (const x of posts) {
    const line = el("div", "", "entry");
    line.append(
      el("small", x.published ? "Published" : "Draft"),
      el("strong", x.title),
      btn("Edit", () => populate(x)),
    );
    if (x.published)
      line.append(
        btn("Unpublish", async () => {
          try {
            await window.radarStore.publish({
              id: x.id,
              country: x.country,
              title: x.title,
              org: x.org,
              cat: x.cat,
              description: x.description,
              url: x.url,
              deadline: x.deadline,
              published: false,
            });
            await loadPosts();
            manage();
            $("result").textContent = "Moved to drafts.";
          } catch (e) {
            $("result").textContent = e.message;
          }
        }),
      );
    list.append(line);
  }
  $("review").replaceChildren();
  for (const x of feed.items) {
    const line = el("div", "", "entry");
    line.append(
      news(x),
      btn("Prepare listing", () => populate(x)),
    );
    $("review").append(line);
  }
}
$("admin").onclick = async () => {
  if (!account.editor) return;
  manage();
  $("desk").showModal();
  offerDraft();
  await loadPosts();
  if (account.editor && $("desk").open) manage();
};
form.onsubmit = async (e) => {
  e.preventDefault();
  if (!account.editor) return;
  const row = Object.fromEntries(new FormData(form));
  row.deadline = row.deadline || null;
  row.published = e.submitter.value === "publish";
  if (editing) row.id = editing;
  if (posts.some((p) => p.url === row.url && p.id !== editing)) {
    $("result").textContent =
      "This link is already listed. Edit the existing entry.";
    return;
  }
  e.submitter.disabled = true;
  try {
    await window.radarStore.publish(row);
    discardListing();$("listingDraft")?.remove();
    form.reset();
    await loadPosts();
    manage();
    $("result").textContent = row.published
      ? "Published to Explore."
      : "Draft saved.";
  } catch (err) {
    $("result").textContent = err.message;
  } finally {
    e.submitter.disabled = false;
  }
};

async function loadNotices(manual=false){
  if(loadNotices.busy)return;
  loadNotices.busy=true;
  let changed=false;
  const names=["discovery","field","portals"], snapshots=loadNotices.snapshots??={};
  try {
  const versions=await LiveData.revisions(["campus","monitor"],manual).catch(()=>({}));
  const groups=await Promise.allSettled(names.map(async name=>{
    const revision=versions[name];
    if(revision&&snapshots[name]?.hash===revision.hash)return true;
    if(revision){
      try{
        const result=await LiveData.publicCopy(name,revision,d=>{
          const list=name==="portals"?d.flatMap(x=>x.notices||[]):d.notes||d.notices;
          return list?.length&&list.every(x=>x?.title&&/^https:\/\//i.test(x.url));
        });
        if(result.at<(snapshots[name]?.time||0))return false;
        const rows=name==="portals"?result.data.flatMap(x=>x.notices||[]):result.data.notes||result.data.notices;
        const signature=JSON.stringify(rows);
        if(snapshots[name]?.signature!==signature)changed=true;
        snapshots[name]={time:result.at,rows,signature,hash:result.hash};
        return !result.saved;
      }catch{if(snapshots[name])return false}
    }
    const paths=[name+".json"];
    if(LiveData.published())paths.unshift("https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/"+name+".json");
    for(const path of paths){
      try{
        const response=await fetch(path,{cache:"no-cache",signal:AbortSignal.timeout(12000)});
        if(!response.ok)continue;
        const data=await response.json();
        const rows=name==="portals"?data.flatMap(x=>x.notices||[]):data.notes||data.notices;
        if(!rows?.length||!rows.every(x=>x?.title&&/^https:\/\//i.test(x.url)))continue;
        const time=LiveData.time(name,data);
        if(!time||time<(snapshots[name]?.time||0))continue;
        const signature=JSON.stringify(rows);
        if(snapshots[name]?.signature!==signature){
          snapshots[name]={time,rows,signature};
          changed=true;
        }else snapshots[name].time=time;
        return path===paths[0]&&!response.headers.get("X-CCTC-Cache");
      }catch{}
    }
    return false;
  }));
  loadNotices.failed=names.filter((_,i)=>!groups[i].value);
  const warning="Some source notices could not load. Reconnect and refresh for the full list.";
  if(loadNotices.failed.length)$("message").textContent=warning;
  else if($("message").textContent===warning)$("message").textContent="";
  if(!changed)return;
  const rows=Object.values(snapshots).flatMap(s=>s.rows);
  // Prepare off the visible list. A partial refresh must never remove a saved
  // edition or expose new source rows alongside yesterday's cards.
  // Yield to the browser between batches, including while it has input or
  // a paint pending. Timers also complete on pages whose animation is paused.
  const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
  const byEdition=new Map(), next=[];
  await pause();
  let until=performance.now()+6;
  for(let i=0;i<rows.length;i+=32){
    CCTCEditions.collect(byEdition,rows.slice(i,i+32));
    if(performance.now()>=until){
      await pause();
      until=performance.now()+6;
    }
  }
  const merged=[...byEdition.values()];
  byEdition.clear();
  for(const row of CCTCEditions.ordered(merged)){
    next.push(CCTCEditions.opportunity(row));
    if(next.length%32===0&&performance.now()>=until){
      await pause();
      until=performance.now()+6;
    }
  }
  await pause();
  loadNotices.rows=merged;
  notices=next;
  CCTCView.index(loadNotices.rows,rawFeed.items);
  dispatchEvent(new Event("catalog-ready"));
  scheduleFeedRender();
  } finally {loadNotices.busy=false}
}
afterFirstPaint(()=>{if(!loadNotices.busy&&!loadNotices.rows)loadNotices()},700);
