const $ = (id) => document.getElementById(id);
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
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(
    new Date(),
  );
const fmt = (d) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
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
function news(x) {
  let a = link(x.title, x.url);
  a.className = "news";
  a.prepend(el("small", x.org + " · " + fmt(x.date)));
  return a;
}
function navigate(next) {
  tab = next;
  filter = "All";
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
function render() {
  const query = $("q").value.toLowerCase().trim(),
    matches = (x) => Object.values(x).join(" ").toLowerCase().includes(query);
  const tracking = tab === "My applications",
    updates = tab === "Updates";
  $("login").textContent = account.name ? "Account" : "Sign in";
  $("title").textContent = tab === "Explore" ? "Opportunities" : tab;
  $("news").replaceChildren(...feed.items.slice(0, 4).map(news));
  $("checks").textContent = Object.entries(feed.checks)
    .map(([org, d]) => org + " checked " + new Date(d).toLocaleString())
    .join("\n");
  const cards = $("cards");
  cards.replaceChildren();
  const tabs = tracking
    ? ["All", ...stages]
    : updates
      ? []
      : ["All", "Open", "Programme guides", "Closed"];
  $("tabs").replaceChildren(
    ...tabs.map((t) => {
      let b = btn(t, () => {
        filter = t;
        render();
      });
      b.setAttribute("aria-pressed", String(t === filter));
      return b;
    }),
  );
  if (updates) {
    cards.append(
      el(
        "p",
        "Official announcements by publication date. Check the source for application availability.",
      ),
      ...feed.items.filter(matches).map(news),
    );
    if (cards.children.length === 1)
      cards.append(el("p", "No matching updates."));
    return;
  }
  if (tracking && !account.name) {
    cards.append(
      el(
        "p",
        "Sign in to keep a private shortlist and track your applications.",
      ),
      btn("Sign in", showAuth, "solid"),
    );
    return;
  }
  for (const x of listings) {
    const stage = account.records?.[x.id],
      status = !x.date
        ? "Programme guides"
        : x.date < today()
          ? "Closed"
          : "Open";
    if (
      !matches(x) ||
      (tracking && !stage) ||
      ($("category").selectedIndex > 0 && x.cat !== $("category").value) ||
      (filter !== "All" && filter !== (tracking ? stage : status))
    )
      continue;
    const card = el("article"),
      top = el("div", "", "row"),
      bottom = el("div", "", "actions");
    const date = x.date
      ? (status === "Closed" ? "Closed " : "Due ") + fmt(x.date) + " · Beijing"
      : "Guide · Check dates";
    top.append(el("span", x.cat, "tag"), el("small", date));
    card.append(
      top,
      el("h3", x.title),
      el("small", x.org),
      el("p", x.desc),
      bottom,
    );
    bottom.append(
      btn("Details →", () => {
        $("body").replaceChildren(
          el("small", x.org + " · " + x.cat),
          el("h2", x.title),
          el("b", date),
          el("p", x.desc),
          el("p", x.more),
          link("Official source", x.url),
        );
        $("detail").showModal();
      }),
    );
    if (stage) {
      let select = el("select");
      opts(select, [...stages, "Remove"]);
      select.value = stage;
      select.ariaLabel = "Application stage for " + x.title;
      select.onchange = () =>
        save(x.id, select.value === "Remove" ? "" : select.value, select);
      bottom.append(select);
    } else
      bottom.append(
        btn("＋ Shortlist", (e) =>
          account.name ? save(x.id, "Shortlisted", e.target) : showAuth(),
        ),
      );
    cards.append(card);
  }
  if (!cards.children.length)
    cards.append(
      el(
        "p",
        tracking
          ? "No applications in this view. Shortlist a programme from Explore."
          : "No matching listings yet. Try another category or search.",
      ),
      btn("Show all opportunities", () => navigate("Explore"), "solid"),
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
  try {
    account = await request("save", { id, stage });
    $("message").textContent = "";
  } catch (e) {
    $("message").textContent = e.message;
  }
  render();
}
function showAuth() {
  const enabled = local || window.cloudAccount;
  $("info").textContent =
    account.name ||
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
    : "Sign in";
  $("switch").textContent = signup ? "Sign in" : "Create account";
  $("error").textContent = "";
  if (!$("auth").open) $("auth").showModal();
}
$("switch").onclick = () => {
  signup = !signup;
  showAuth();
};
$("login").onclick = showAuth;
$("form").onsubmit = async (e) => {
  e.preventDefault();
  const b = e.submitter;
  b.disabled = true;
  try {
    account = await request(
      signup ? "signup" : "login",
      Object.fromEntries(new FormData(e.target)),
    );
    e.target.reset();
    signup = false;
    $("auth").close();
    render();
  } catch (err) {
    $("error").textContent = err.message;
  } finally {
    b.disabled = false;
  }
};
$("logout").onclick = async () => {
  try {
    account = await request("logout");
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
  .forEach((n) => (n.onclick = () => navigate(n.dataset.tab)));
$("q").oninput = render;
$("category").onchange = render;
async function refresh() {
  try {
    const r = await fetch("updates.json", { cache: "no-store" });
    if (!r.ok) throw Error();
    const data = await r.json();
    data.items = data.items.filter((i) =>
      /^https:\/\/www\.(isd\.pku\.edu\.cn|schwarzmanscholars\.org)\//.test(
        i.url,
      ),
    );
    feed = data;
    render();
  } catch {
    $("checks").textContent =
      "Updates unavailable. Open via Start Radar.cmd or try again later.";
  }
}
$("refresh").onclick = refresh;
navigate(tab);
request("me")
  .then((a) => {
    account = a;
    render();
  })
  .catch((e) => ($("message").textContent = e.message));
refresh();
setInterval(refresh, 900000);
