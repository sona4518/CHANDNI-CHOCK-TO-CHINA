import {miniature, profileBars} from "./theme-art";
import {galleryCSS} from "./theme-style";
import {
  topics,
  exportRefs,
  cite,
  norm,
  type Article,
  type Data,
  type Journal,
} from "./scholar";
import type { SupabaseClient } from "@supabase/supabase-js";
type Context = { user?: string; editor?: boolean; db?: SupabaseClient };
type Book = { article: string; folder: string; notes: string; tags: string };
type Override = { article: string; tags: number[] };
const defaults = () => ({
  q: "",
  language: "All languages",
  scope: "All scopes",
  date: "All dates",
  from: "",
  to: "",
  journal: "All journals",
  order: "Newest",
  tags: [] as number[],
  all: false,
  oa: false,
  folder: "All lists",
});
type Filters = ReturnType<typeof defaults>;
type Watch = { name: string; filters: Filters };
const h = (x: unknown) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (k) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        k
      ]!,
  );
const study=(window as any).study;
const host = document.createElement("dialog");
host.ariaLabel = "CCTC research desk";
host.style.cssText =
  "padding:0;border:none;width:100vw;height:100dvh;max-width:100%;max-height:100%;margin:0;background:var(--paper,#fff);border-radius:0;color:var(--ink,#173536);overflow:auto";
document.body.append(host);
const mount = document.createElement("div");
host.append(mount);
const root = mount.attachShadow({ mode: "open" });
(window as any).CCTCMotion?.connect(root);
const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  root.getElementById(id) as T;
const b = (act: string, text: string, active = false) =>
  `<button data-do="${h(act)}" aria-pressed="${active}">${h(text)}</button>`;
const link = (href: string, label: string) =>
  /^https:\/\//i.test(href)
    ? `<a target="_blank" rel="noopener noreferrer" href="${h(href)}">${h(label)} ↗</a>`
    : "";
const select = (id: string, items: string[], v: string) =>
  `<select id="${id}" aria-label="${id}">${items.map((i) => `<option ${v === i ? "selected" : ""}>${h(i)}</option>`).join("")}</select>`;
const input = (id: string, label: string, v = "", type = "text") =>
  `<input type="${type}" id="${id}" value="${h(v)}" aria-label="${label}" placeholder="${label}">`;
declare const LiveData:{paperReview:(a:Article)=>string};
let currentPapers:Article[]=[];
function reviewMessage(a:Article){
  const item=LiveData.paperReview(a);
  if(!item)return "";
  if(item==="dissertation")return "DataCite lists this as a dissertation. Keep your notes here and verify the document type before citing.";
  return "Saved under a previous DOI. Your notes remain here. "+link("https://doi.org/"+item,"Open current DOI "+item);
}
let data: Data,
  ctx: Context = {},
  getContext: () => Context,
  books: Book[] = [],
  alerts: Watch[] = [],
  changes: Override[] = [],
  queue: { id: number; proposal: string; state: string }[] = [];
let page = "monitor",
  f = defaults(),
  count = 15,
  period = "Month",
  search = "",
  timer = 0,
  openId = "",
  reading = "",
  msg = "",
  filtered: Article[] = [],
  generation = 0;
const scroll: Record<string, number> = {};
const day = (days = 0) =>
  new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
let sourcesById = new Map<string,Journal>();
const journal = (a: Article) => sourcesById.get(a.journal)?.name || a.journal;
let compactResearch=false;
try {compactResearch=localStorage.getItem("cctcResearchDensity")==="compact"}catch{}
let lastQuery="",lastNorm="";
function queryKey(query:string){
  if(query!==lastQuery){lastQuery=query;lastNorm=norm(query)}
  return lastNorm;
}
const publicationLabel = (a: Article) =>
  a.id==="f037be22533530e8d45598a4f8324f91"?"2025 · issue 7 · university post 20 Aug":
  a.id==="b71c864e34099f5d4d0e3d272098564c"?"February 2003 · issue 1":a.journal==="1007-8770" && a.source==="OpenAlex" && a.date.endsWith("-01-01")
  ? a.date.slice(0,4)+" · archive · confirm issue date" : a.date;
const lang = (a: Article) =>
  a.lang === "zh"
    ? "Chinese (original)"
    : a.lang === "en"
      ? "English"
      : "Other";
// These arrays are replaced atomically on sync. Resolve per-paper lookups
// once per version, even when an author has saved thousands of records.
let bookRows:Book[]|undefined,overrideRows:Override[]|undefined;
let byBook=new Map<string,Book>(),byOverride=new Map<string,Override>();
const tags = (a: Article) => {
  if(overrideRows!==changes){
    overrideRows=changes;byOverride=new Map(changes.map(c=>[c.article,c]));
  }
  return byOverride.get(a.id)?.tags || a.tags;
};
const book = (a: Article) => {
  if(bookRows!==books){bookRows=books;byBook=new Map(books.map(x=>[x.article,x]))}
  return byBook.get(a.id);
};
let articleIndex=new Map<string,Article>();
const index = new Map<string, string>();
function lowerDate(s:Filters){
  const dt =
    s.date === "Today"
      ? day()
      : s.date === "7 days"
        ? day(6)
        : s.date === "30 days"
          ? day(29)
          : s.date === "Custom"
            ? s.from
            : "";
  return dt;
}
function matches(a:Article,s:Filters,dt=lowerDate(s)){
  if (
    a.date < dt ||
    (s.date === "Custom" && s.to && a.date > s.to) ||
    (s.oa && !a.oa) ||
    (s.journal !== "All journals" && journal(a) !== s.journal) ||
    (s.language !== "All languages" && s.language !== lang(a)) ||
    (s.scope !== "All scopes" &&
      s.scope !== sourcesById.get(a.journal)?.scope)
  )
    return false;
  if (
    s.tags.length &&
    !s.tags[s.all ? "every" : "some"]((i) => tags(a).includes(i))
  )
    return false;
  const key = queryKey(s.q);
  return (
    !key ||
    searchable(a).includes(key) ||
    norm(book(a)?.tags || "").includes(key)
  );
}
const local = () => "cctc:scholar:" + (ctx.user || "guest");
// Compare the release copy with the public index. A slow source must not hold
// up reading, and a late response must not replace filters under the reader.
let newest: Data | undefined;
let checkedAt = 0, opening = 0;
let pendingApply=0, failedCheck=false, warmTask=0, warmed=0;
function searchable(a:Article){
  let value=index.get(a.id);
  if(value===undefined){
    value=norm([a.title,a.abstract,a.indexNote||"",a.doi,journal(a),...a.authors].join(" "));
    index.set(a.id,value);
  }
  return value;
}
function adopt(next:Data){
  if(data!==next){
    sourcesById=new Map(next.journals.map(j=>[j.id,j]));
    data=next;
    currentPapers=next.articles.filter(a=>!LiveData.paperReview(a));
    articleIndex=new Map(next.articles.map(a=>[a.id,a]));
    index.clear();
    warmed=0;
  }
  // Only one warm-up may run, even when local and remote finish together.
  clearTimeout(warmTask);
  function warm(){
    if(data!==next || !host.open || document.hidden)return;
    // No background indexing during a paper or while using a different tool.
    if($<HTMLDialogElement>("reader")?.open || !["monitor","themes","library"].includes(page))return;
    const end=performance.now()+4;
    while(warmed<next.articles.length && performance.now()<end)searchable(next.articles[warmed++]);
    if(warmed<next.articles.length)warmTask=window.setTimeout(warm,32);
  }
  if(warmed<next.articles.length)warmTask=window.setTimeout(warm,90);
}
function applyPending(){
  if(!newest||!data||!host.open||stamp(newest)<=stamp(data)||!$("results"))return;
  const safe=() => !$<HTMLDialogElement>("reader")?.open && !root.activeElement?.matches("input,select,textarea") &&
    !$<HTMLInputElement>("alertName")?.value && !bench.size && ["monitor","themes"].includes(page);
  if(!safe())return;
  const y=host.scrollTop;
  adopt(newest);
  render();
  host.scrollTop=y;
}
function scheduleUpdate(){
  clearTimeout(pendingApply);
  pendingApply=window.setTimeout(applyPending,550);
}
root.addEventListener("focusout",scheduleUpdate);
root.addEventListener("close",scheduleUpdate,true);
root.addEventListener("close",event=>{
  if((event.target as HTMLElement)?.id==="reader"&&host.open&&data)adopt(data);
},true);
let loading: Promise<Data> | undefined;
const stamp = (d?: Data) => Date.parse(d?.logs?.[0]?.time || "") || 0;
function updateAvailable() {
  return stamp(newest) > stamp(data) ? "A newer catalogue is ready. Finish editing or reopen Research to use it." : failedCheck?"Live check unavailable. Showing the last catalogue.":"";
}
window.addEventListener("radar-sync",()=>{
  if(!host.open)return;
  checkedAt=0;
  catalogue().catch(()=>{const note=root.getElementById("catalogueUpdate");if(note)note.textContent="Refresh failed. Showing the last loaded research catalogue."});
});
async function catalogue() {
  if (loading) return loading;
  if (newest && Date.now()-checkedAt < 240000) return newest;
  const load = async (url: string) => {
    const response = await fetch(url, {cache:"no-cache", signal:AbortSignal.timeout(5000)});
    if (!response.ok) throw Error("No catalogue");
    const d: Data = await response.json();
    if (!stamp(d) || !Array.isArray(d.articles) || !d.articles.length ||
      !Array.isArray(d.journals) || !d.journals.length ||
      !d.articles.every(a=>a?.id && a.title && Array.isArray(a.authors)) ||
      !d.journals.every(j=>j?.id && j.name)) throw Error("Incomplete catalogue");
    if(stamp(d)>Date.now()+300000)throw Error("Invalid research timestamp");
    if (stamp(d) > stamp(newest)) {
      newest = d;
      const note = root.getElementById("catalogueUpdate");
      if (note && data){note.textContent=updateAvailable();scheduleUpdate()}
    }
    checkedAt=Date.now();
    return d;
  };
  const jobs = [
    load("research.json"),
    load("https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/research.json"),
  ];
  Promise.allSettled(jobs).then(outcomes=>{
    failedCheck=outcomes.every(r=>r.status==="rejected") ||
      (!!(window as any).cctcNative && outcomes[1].status==="rejected");
    const note=$("catalogueUpdate");
    if(note&&data)note.textContent=updateAvailable();
  });
  loading = (async () => {
    // Prefer the most recent of two fast responses. Keep an earlier usable
    // copy on a complete outage and try again on the next visit.
    if (!newest) await Promise.any(jobs);
    await Promise.race([Promise.allSettled(jobs), new Promise(resolve=>setTimeout(resolve,180))]);
    return newest!;
  })();
  try { return await loading; }
  finally { loading = undefined; }
}

function syncNoticeLibrary() {
  if (!data || ctx.user !== getContext().user) return;
  (window as any).workroom?.library(ctx.user, books, articleIndex);
}
let collectionState:"loading"|"ready"|"failed"="ready";
const libraryHint=()=>collectionState==="loading"
  ? "You can read now. Your saved library is loading…"
  : collectionState==="failed" ? "Library unavailable. Reopen Research to retry before editing saved items." : "";
async function userData() {
  const id = ++generation;
  collectionState=ctx.user ? "loading" : "ready";
  books = [];
  alerts = [];
  changes = [];
  queue = [];
  if (!ctx.user) {
    try {
      const d = JSON.parse(localStorage.getItem(local()) || "{}");
      books = d.books || [];
      alerts = d.alerts || [];
    } catch {}
  }
  if (!ctx.user) syncNoticeLibrary();
  if (!ctx.db) { if(ctx.user)collectionState="failed"; return; }
  const signal = AbortSignal.timeout(6500);
  const read = (table: string) => {
    const result = ctx.db!.from(table).select("*");
    return typeof result.abortSignal === "function" ? result.abortSignal(signal) : result;
  };
  const unavailable = { data: null, error: true };
  const safeRead = async (table: string) => {
    if (signal.aborted) return unavailable;
    let stop: () => void = () => {};
    const timeout = new Promise<typeof unavailable>(resolve => {
      stop = () => resolve(unavailable);
      signal.addEventListener("abort",stop,{once:true});
    });
    try { return await Promise.race([read(table),timeout]); }
    catch { return unavailable; }
    finally { signal.removeEventListener("abort",stop); }
  };
  const [a, o, w, q] = await Promise.all([
    safeRead("rs_overrides"),
    ...["rs_bookmarks", "rs_alerts", "rs_queue"].map((t) =>
      ctx.user
        ? safeRead(t)
        : Promise.resolve({ data: [], error: null }),
    ),
  ]);
  if (id !== generation || ctx.user!==getContext().user) return;
  if(ctx.user)collectionState=o.error||w.error?"failed":"ready";
  changes = a.data || [];
  if (ctx.user) {
    books = o.data || [];
    alerts = w.data || [];
    queue = q.data || [];
    if (!o.error) syncNoticeLibrary();
  }
  if (a.error || o.error || w.error || q.error)
    msg = "Sync unavailable. Reconnect before editing cloud collections.";
}
async function save(table: string, row: object, remove = "", v = "") {
  if (getContext().user !== ctx.user)
    throw Error("Account changed. Reopen Research.");
  if (ctx.user && collectionState!=="ready") throw Error(libraryHint());
  if (ctx.user && ctx.db) {
    const t = ctx.db.from(table);
    const { error } = remove
      ? await t.delete().eq(remove, v)
      : await t.upsert(row);
    if (error) throw error;
    await userData();
  } else {
    if (table === "rs_bookmarks")
      books = [
        ...(!remove ? [row as Book] : []),
        ...books.filter((o) => o.article !== (v || (row as Book).article)),
      ];
    else
      alerts = [
        ...(!remove ? [row as Watch] : []),
        ...alerts.filter((w) => w.name !== (v || (row as Watch).name)),
      ];
    localStorage.setItem(local(), JSON.stringify({ books, alerts }));
    if (table === 'rs_bookmarks') syncNoticeLibrary();
  }
}

// A temporary reading set follows the reader across the two tools.
const bench = new Set<string>();
const selected = () =>
  Array.from(bench)
    .map((id) => data.articles.find((a) => a.id === id))
    .filter((a): a is Article => !!a);
function updateDesk() {
  const target = $("readingSet");
  if (!target) return;
  const articles = selected();
  target.hidden = !articles.length;
  const overlap =
    articles.length > 1
      ? tags(articles[0]).filter((t) =>
          articles.every((a) => tags(a).includes(t)),
        )
      : [];
  target.innerHTML = articles.length
    ? `<div class="row"><h2>Reading set · ${articles.length}/3</h2>${b("senddesk", "Annotate set ↗")}${b("brief", "Reading brief ↓")}${b("setbib", "BibTeX ↓")}${b("unpick", "Clear set")}</div>
  <p>${articles.length === 1 ? "Pick another paper to compare topic tags, sources and publication dates." : overlap.length ? "Shared topics · " + h(overlap.map((i) => topics[i]).join(" • ")) : "No topic tag is shared by every paper."}</p>
  <div class="bench">${articles
    .map(
      (a, i) =>
        `<section><small>0${i + 1} / ${h(publicationLabel(a))} · ${lang(a)}</small><h3>${h(a.title)}</h3>${integrityLabel(a)}<p>${h(journal(a))}</p><p>${h(a.authors.join(", ") || "Author metadata unavailable")}</p><p>${h(
          tags(a)
            .map((i) => topics[i])
            .join(" · ") || "Unclassified",
        )}</p><details><summary>Abstract</summary><p>${h(a.abstract || "No abstract in this index. Check the publisher.")}</p></details><div class="row">${link(a.url, "Source")}${b("pick:" + a.id, "Remove")}</div></section>`,
    )
    .join(
      "",
    )}</div><small>Temporary selection · topic overlap alone cannot establish agreement between papers.</small>`
    : "";
  root
    .querySelectorAll<HTMLButtonElement>(
      '#results article button[data-do^="pick:"]',
    )
    .forEach((btn) => {
      const active = bench.has(btn.dataset.do!.slice(5));
      btn.setAttribute("aria-pressed", String(active));
      btn.textContent = active ? "✓ In set" : "＋ Compare paper";
      btn.disabled = !active && bench.size >= 3;
    });
}
function brief() {
  const entries = selected().map((a, i) =>
    [
      i + 1 + ". " + a.title,
      a.authors.join(", "),
      journal(a) + " · " + publicationLabel(a),
      a.doi || "",
      a.url,
      "Topics: " +
        tags(a)
          .map((t) => topics[t])
          .join(" · "),
      "What question does this paper ask?",
      "Method and evidence:",
      "Page or section checked:",
      "Limitations:",
      "How does this change my argument?",
    ].join("\n"),
  );
  const anchor = document.createElement("a");
  anchor.download = "CCTC-reading-brief.txt";
  anchor.href = URL.createObjectURL(
    new Blob(
      [
        [
          "CCTC / Reading set / " + day(),
          "Verify metadata against each original. Fill the prompts after reading.",
          ...entries,
          "Synthesis • Which findings agree, which conflict, and what is still unknown?",
        ].join("\n\n"),
      ],
      { type: "text/plain;charset=utf-8" },
    ),
  );
  window.cctcSave(anchor);
  setTimeout(() => URL.revokeObjectURL(anchor.href), 15000);
}
function bucket(k: string) {
  const date = new Date(
    k.length === 4 ? k + "-01-01" : k.length === 7 ? k + "-01" : k,
  );
  const start = date.toISOString().slice(0, 10);
  if (k.length === 4) date.setUTCFullYear(date.getUTCFullYear() + 1);
  else if (k.length === 7) date.setUTCMonth(date.getUTCMonth() + 1);
  else date.setUTCDate(date.getUTCDate() + (period === "Week" ? 7 : 1));
  date.setUTCDate(date.getUTCDate() - 1);
  if (f.date === "Custom") {
    f.from = f.from > start ? f.from : start;
    f.to =
      f.to && f.to < date.toISOString().slice(0, 10)
        ? f.to
        : date.toISOString().slice(0, 10);
  } else {
    const min =
      f.date === "Today"
        ? day()
        : f.date === "7 days"
          ? day(6)
          : f.date === "30 days"
            ? day(29)
            : "";
    f.from = min > start ? min : start;
    f.to = date.toISOString().slice(0, 10);
  }
  f.date = "Custom";
}
const localActivities = (window as Window & {activities?: {
  hidden:(x:Article,kind:string)=>boolean;
  button:(x:Article,kind:string)=>HTMLButtonElement
}}).activities;
window.addEventListener("activities-updated",()=>{
  if(host.open && root.getElementById("results")) {results();refreshMap()}
});
declare const Fresh:{reset:()=>void,applies:(d:string)=>boolean,mount:(root:HTMLElement)=>HTMLElement};
window.addEventListener("publication-filter",()=>{if(host.open&&root.getElementById("results")){count=15;results();refreshMap()}});
function results() {
  const since=lowerDate(f);
  const score = (a: Article) =>
    tags(a).filter((t) => !f.tags.length || f.tags.includes(t)).length;
  filtered = (page === "library" ? data.articles : currentPapers).filter(
    (a) =>
      (page !== "library" || (book(a) && (f.folder === "All lists" || f.folder === book(a)?.folder))) &&
      matches(a,f,since) &&
      (page === "library" || (Fresh.applies(a.date) && study?.match(a)!==false && !localActivities?.hidden(a,"Research"))),
  );
  if (f.order === "Most overlap") {
    const overlap=new Map(filtered.map(a=>[a.id,score(a)]));
    filtered.sort((a,b)=>overlap.get(b.id)!-overlap.get(a.id)!);
  }
  if (f.order === "Relevance") {
    const needle=queryKey(f.q);
    const inTitle=new Map(filtered.map(a=>[a.id,Number(norm(a.title).includes(needle))]));
    filtered.sort(
      (a, b) =>
        inTitle.get(b.id)! - inTitle.get(a.id)! ||
        b.relevance - a.relevance,
    );
  }
  // Render no more than 45 cards. Export and search still use the full result set.
  count=Math.max(15,Math.min(Math.ceil(filtered.length/15)*15,Number.isSafeInteger(count)?count:15));
  const start=count>45?count-45:0;
  const visible=$("results");
  visible.inert=false;
  visible.removeAttribute("aria-busy");
  visible.classList.toggle("condensed",compactResearch);
  const summary=$("paperSummary");
  if(summary)summary.textContent=filtered.length.toLocaleString()+" matches · "+filtered.filter(x=>x.oa).length.toLocaleString()+" open access";
  $("results").innerHTML =
    `<div id="readingSet" hidden></div><div class="row"><h2>${filtered.length} papers</h2><label>${input("alertName", "Alert name")}</label>${b("follow", "＋ Follow this search")}${select("format", ["BibTeX", "RIS", "CSV"], "BibTeX")}${b("export", "Export results")}</div>${
      (start?b("earlier","← Earlier papers")+" ":"") + (filtered.length?"<small role=\"status\">Showing "+(start+1)+"–"+Math.min(count,filtered.length)+"</small>":"") + (filtered
        .slice(start, count)
        .map(
          (a) =>
            `<article><small>${h(journal(a))} · ${h(publicationLabel(a))} · ${lang(a)} · ${h(sourcesById.get(a.journal)?.scope)} ${a.oa ? " · Open access" : ""}</small><h3>${b("read:" + a.id, a.title)}</h3><div data-integrity="${h(a.id)}">${integrityLabel(a)}</div><p>${h(a.authors.join(", ") || "Author not supplied")}</p><div class="row">${tags(
              a,
            )
              .map((t) => b("tag:" + t, topics[t], f.tags.includes(t)))
              .join(
                "",
              )}</div><footer>${link(a.url, a.doi || "Publisher")} ${LiveData.paperReview(a)?"":b("pick:" + a.id, "＋ Compare paper")} ${b("save:" + a.id, book(a) ? "✓ " + book(a)!.folder : "＋ Save")}</footer></article>`,
        )
        .join("") ||
      "<p>No results here. Clear a filter or widen the dates.</p>")
    }${count < filtered.length ? b("more", "Load more") : ""}`;
  if(localActivities) $("results").querySelectorAll("article footer").forEach((row,i)=>{
    if(filtered[start+i])row.append(localActivities.button(filtered[start+i],"Research"));
  });
  updateDesk();
}
let refineOpen=false;
function filters() {
  const fields=`<div class="row">${["All languages", "English", "Chinese (original)", "Other"].map((l) => b("lang:" + l, l, l === f.language)).join("")}</div><div class="row">${select("date", ["All dates", "Today", "7 days", "30 days", "Custom"], f.date)}${f.date === "Custom" ? input("from", "From", f.from, "date") + input("to", "Until", f.to, "date") : ""}${select("journal", ["All journals", ...data.journals.map((j) => j.name)], f.journal)}${select("scope", ["All scopes", "Chinese language", "International", "China studies"], f.scope)}${select("order", ["Newest", "Relevance", "Most overlap"], f.order)}${page === "library" ? select("folder", ["All lists", ...new Set(books.map((x) => x.folder))], f.folder) : ""}${b("oa", "Open access", f.oa)}`;
  const search=`<div class="filter">${input("q", "Title, author, journal, DOI or tag", f.q, "search")}`;
  if(page==="themes") return search+`<details id="refine" ${refineOpen?"open":""}><summary>Filters &amp; dates${(f.oa||f.date!=="All dates"||f.journal!=="All journals"||f.scope!=="All scopes"||f.language!=="All languages")?" · On":""}</summary>${fields}</div><div id="ageSlot"></div></details></div>`;
  return search+fields+`${b("clear", "Reset")}</div><div class="row">${select("topic", ["Add theme", ...topics], "Add theme")}${b("mode", f.all ? "Match ALL" : "Match ANY", f.all)}${f.tags.map((t) => b("tag:" + t, topics[t] + " ×", true)).join("")}</div></div>`;
}
function hub(){
  // Count independent matches only once per article, using the same filters as the paper list.
  const base = {...f,tags:[]};
  const today=day();
  const bins=topics.map(()=>({n:0,en:0,zh:0,weeks:Array<number>(8).fill(0)}));
  for(const a of currentPapers){
    if(!Fresh.applies(a.date)||study?.match(a)===false||localActivities?.hidden(a,"Research")||!matches(a,base))continue;
    const age=Math.floor((Date.parse(today)-Date.parse(a.date))/86400000);
    const language=lang(a);
    for(const i of new Set(tags(a))){
      const bin=bins[i];if(!bin)continue;
      bin.n++;if(language==="English")bin.en++;
      if(language==="Chinese (original)")bin.zh++;
      if(age>=0&&age<56)bin.weeks[7-Math.floor(age/7)]++;
    }
  }
  return topics.map((title,i)=>{
    const x=bins[i],active=f.tags.includes(i);
    return `<button data-do="tag:${i}" aria-pressed="${active}" style="--pos:${[42,86,69,58,34,73][i%6]}% ${[65,52,42,70,53,76][i%6]}%">
      ${miniature(i)}<span class="number">${String(i+1).padStart(2,"0")} <em>${x.n} ${x.n===1?"paper":"papers"}</em></span>
      <strong>${h(title)}</strong>
      <span class="domainMeta">${profileBars(x.weeks)}<span>${x.en} EN · ${x.zh} 中文${x.n>x.en+x.zh?" · "+(x.n-x.en-x.zh)+" other":""}</span></span>
      <span class="picked" aria-hidden="true">${active?"✓":"+"}</span></button>`;
  }).join("");
}
function refreshMap(){
  if(page!=="themes"||!$("topicMap"))return;
  $("topicMap").innerHTML=hub();
  $("trends").innerHTML=trends();
  $("matchCount").textContent=filtered.length+" papers ↓";
  $("mix").textContent=f.tags.length?f.tags.length+" selected":"Select themes";
  $("topicStatus").textContent=f.tags.length?(filtered.length?f.tags.map(i=>topics[i]).join(f.all?" ∩ ":" + "):"No papers match. Try Match ANY or reset the filters."):"Select one or more themes. Each chart shows eight weeks of publications.";
}
function themeGallery(){
  return `<div class="mixBar">
    <div><small>主题  /  18 DOMAINS</small><h2 id="mix"></h2></div>
    <div class="controls">${b("mode",f.all?"Match ALL":"Match ANY",f.all)}${b("clear","Reset")}<button data-do="timeline">Trends ↓</button><button data-do="papers" id="matchCount"></button></div>
  </div><p id="topicStatus" role="status"></p><div class="grid" id="topicMap"></div>
  <section id="trends" tabindex="-1"></section>`;
}

function trends() {
  const map = new Map<string, number>(),
    sources = new Map<string, number>(),
    matrix = topics.map(() => topics.map(() => 0));
  for (const a of filtered) {
    sources.set(journal(a), (sources.get(journal(a)) || 0) + 1);
    const domains = new Set(tags(a));
    for (const i of domains) for (const j of domains) matrix[i][j]++;
    const d = new Date(a.date);
    if (!Number.isFinite(d.getTime())) continue;
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const k =
      period === "Week"
        ? d.toISOString().slice(0, 10)
        : a.date.slice(0, period === "Day" ? 10 : period === "Month" ? 7 : 4);
    map.set(k, (map.get(k) || 0) + 1);
  }
  const max = Math.max(1, ...map.values()),
    peak = Math.max(1, ...matrix.flat());
  return `<article><h2>Publication timeline</h2><p>Select a date below to narrow these results. Counts cover indexed records only.</p>${select("period", ["Day", "Week", "Month", "Year"], period)} · ${filtered.filter((a) => a.lang === "en").length} English / ${filtered.filter((a) => a.lang === "zh").length} Chinese
<div class="bars">${[...map]
    .sort()
    .map(
      ([k, n]) =>
        `<div><b>${n}</b><i style="height:${(120 * n) / max}px"></i>${b("bucket:" + k, k)}</div>`,
    )
    .join("")}</div><h2>Leading journals</h2>${[...sources]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([j, n]) => `<p>${h(j)} · ${n}</p>`)
    .join(
      "",
    )}<h2>Shared themes</h2><p>Choose a square to see papers in both fields. Numbers follow the domain cards.</p><div class="scroll"><table><tr><th></th>${topics.map((_, i) => "<th>" + (i + 1) + "</th>").join("")}</tr>${matrix.map((r, i) => `<tr><th>${i + 1} ${h(topics[i])}</th>${r.map((n, j) => `<td><button aria-label="${h(topics[i]+" × "+topics[j])} · ${n} papers" data-do="pair:${i},${j}" title="${h(topics[i] + " × " + topics[j])}" style="background:rgba(23,151,139,${0.06 + 0.55 * Math.sqrt(n / peak)})">${n}</button></td>`).join("")}</tr>`).join("")}</table></div></article>`;
}
let gapsOnly = false;
const indexed = new Map<string, { count: number; last: string }>();
const checkSource = (j: Journal) =>
  /Retry|Review ISSN|unavailable|No records|failed/i.test(j.status || "") ||
  !indexed.has(j.id);
function directory() {
  indexed.clear();
  for (const paper of currentPapers) {
    const item = indexed.get(paper.journal) || { count: 0, last: "" };
    if (item.last < paper.date) item.last = paper.date;
    item.count++;
    indexed.set(paper.journal, item);
  }
  const gaps = data.journals.filter(checkSource).length;
  return `<h2>Journal registry</h2><section class="audit"><strong>${data.journals.length} tracked · ${gaps} to check manually</strong><p>An empty search can still have earlier papers on file. Check the publisher for missing issues.</p>${b("gaps", gapsOnly ? "Show all journals" : "Show gaps only", gapsOnly)}</section>${input("directory", "Name, language or ISSN", search, "search")}<div id="journals"></div><h2>Suggest a journal</h2><p>Editors review publisher identity, peer review, corrections and ownership before adding a source. Index listings alone do not establish journal quality.</p>${ctx.user ? input("proposal", "Official URL, RSS feed or ISSN") + b("suggest", "Submit for review") : "Sign in to submit."}${queue.map((q) => `<p>${h(q.proposal)} · ${q.state} ${ctx.editor ? b("approve:" + q.id, "Reviewed") + b("reject:" + q.id, "Reject") : ""}</p>`).join("")}`;
}
function journals() {
  $("journals").innerHTML =
    data.journals
      .filter(
        (j) =>
          (!gapsOnly || checkSource(j)) &&
          norm([j.name, j.scope, j.issns, j.index].join(" ")).includes(
            norm(search),
          ),
      )
      .map(
        (j) =>
          `<article><small>${checkSource(j) ? "Manual check recommended" : "Indexed"} · ${indexed.has(j.id) ? "Latest indexed publication " + h(indexed.get(j.id)!.last) : "No papers in this catalogue"}</small><h3>${h(j.name)}</h3><p>ISSN ${h(j.issns?.join(" / ") || j.id)} · ${j.scope === "Chinese language" ? "Chinese" : "English"} · ${h(j.scope)}</p><p>${h(j.status==="No records returned"?"No results on last routine check":j.status)} ${j.additionalCheck ? "<br>Extra check · "+h(j.additionalCheck.provider)+" · "+h(j.additionalCheck.checkedAt)+" · "+j.additionalCheck.records+" records screened" : ""} ${j.fallback ? "</p><p>Primary check · "+h(j.fallback.primary)+" · "+h(j.fallback.problem)+" · "+h(j.fallback.attemptedAt)+"<br>Alternative · "+h(j.fallback.alternative)+" · "+(j.fallback.url?link(j.fallback.url,"View metadata query"):h(j.fallback.issue || "No confirmation")) : ""} · Indexing ${h(j.index || "unverified")} · Peer review policy needs independent review</p>${link(j.home || "https://portal.issn.org/resource/ISSN/" + j.id, "Journal record")} ${b("journal:" + j.id, (indexed.get(j.id)?.count || 0) + " papers →")}</article>`,
      )
      .join("") || "No matching journals.";
}
function digest() {
  const now=Date.now(),recent=currentPapers.filter(x=>!x.archiveImport&&x.source!=="OpenAlex archive"&&Date.parse(x.added)>now-86400000&&Date.parse(x.added)<=now);
  return `<h2>Daily digest</h2><p>New matches from the past 24 hours. Follow any combination of keywords, journals and themes.</p>${
    alerts
      .map((w, i) => {
        const since=lowerDate(w.filters);
        const a=recent.filter(x=>matches(x,w.filters,since));
        return `<article><h3>${h(w.name)} · ${a.length} new</h3>${a
          .slice(0, 8)
          .map((x) => b("read:" + x.id, x.title))
          .join(
            "",
          )}<footer>${b("watch:" + i, "All matches") + b("drop:" + i, "Unfollow")}</footer></article>`;
      })
      .join("") || "No saved searches yet."
  }<h2>Collection log</h2>${data.logs.map((l) => `<p>${h(new Date(l.time).toLocaleString())} · +${l.added} papers · ${l.checked} journals checked · ${l.supplemental?l.supplemental+" with extra searches · ":""}${l.empty===undefined ? l.errors+" empty or unavailable" : l.empty+" without results · "+l.errors+" to recheck · "+(l.deferred||0)+" deferred"}</p>`).join("")}`;
}
const pages: Record<string, string> = {
  monitor: "Research Monitor",
  themes: "Theme Explorer",
  directory: "Journals",
  library: "My library",
  digest: "Digest & sync",
};

const integrity = (window as any).StudyHealth;
function integrityLabel(a:Article) {
 const review=reviewMessage(a);if(review)return '<p role="status">'+review+'</p>';
 const check=integrity?.paper(a.doi);
 if(!check?.notes?.length)return "";
 return '<p role="status"><strong>'+(check.notes.some((n:any)=>/retract|withdraw|concern/i.test(n.type))?"Citation warning · ":"Publisher update · ")+h(check.notes.map((n:any)=>n.type).join(", "))+'</strong> · Check before citing</p>';
}
const editorialContext:Record<string,string>={
 "61df414c1e567f3f1b394f51b6cf29eb":"Book review in a journal. Cite the book separately when referring to the original work.",
 "af3c850adaa00eab9787df404fecf178":"Book review in a journal. Distinguish the reviewer from the book editor.",
 "c0807d188eaed7727f123d09a59bdd2c":"The index identifies this item as a book review.",
 "c822cf4db5ed7286db863f0506ddc6c6":"The index identifies this item as a book review.",
 "f037be22533530e8d45598a4f8324f91":"Renmin University posted this article on 20 August 2025. The bibliographic reference gives issue 7 of 2025. The exact journal day is unconfirmed.",
 "b71c864e34099f5d4d0e3d272098564c":"The print issue is February 2003. This study of social networks and economic relationships in China was posted online in 2023.",
 "216d9145fcf6348133ba90655f30ed81":"This scoping review looks at culturally specific communication with robots, including Chinese and British student perceptions.",
 "7d97b0ec3ea5c34bfab834b35fb6b864":"Methods for comparative text analysis, including the representation of Chinese-language studies in a multilingual field."
};
function evidenceFor(a:Article){
 const review=reviewMessage(a);if(review)return '<strong>Saved reference</strong><p>'+review+'</p>';
 const check=integrity?.paper(a.doi);
 const status=check?.failed&&check?.registrar==="CNKI"?"Registered with CNKI. Publisher notices have not been confirmed":check?.failed&&check?.registrar==="DataCite"?"Registered with DataCite. Publisher notices have not been confirmed":!a.doi?"No DOI recorded":!check?"Not checked yet":check.failed||check.recheck||check.archiveReview?"Recheck required":check.notes?.length?"Update linked":"No linked notice in this check";
 return '<strong>Research integrity</strong>'+(editorialContext[a.id]?'<p>Index note · '+h(editorialContext[a.id])+'</p>':'')+'<p>'+status+(check?.checked?" · Last metadata check "+h(check.checked.slice(0,10)):"")+'</p>'+
 (check?.notes||[]).map((n:any)=>'<p>'+h(n.type)+' · '+h(n.source)+(n.also?" + "+h(n.also):"")+" "+h(n.date)+(n.record?" · Record "+h(n.record):"")+(n.doi?' '+link('https://doi.org/'+n.doi,'Read notice'):'')+'</p>').join('')+
 '<small>Coverage can be incomplete. Confirm the current version with the publisher before citing.</small>';
}
function updateWatch(){
 if(!data||!host.open)return;
 const visible=root.querySelectorAll<HTMLElement>("[data-integrity]");
 if(visible.length){
   const byId=articleIndex;
   visible.forEach(node=>{const a=byId.get(node.dataset.integrity!);if(a)node.innerHTML=integrityLabel(a)});
 }
 const summary=$("savedWatch");
 if(summary){
  const ids=new Set(books.map(b=>b.article)),saved=[...ids].flatMap(id=>{
    const a=articleIndex.get(id);return a&&integrity?.paper(a.doi)?.notes?.length?[a]:[];
  });
  summary.innerHTML=saved.length?'<section class="audit"><strong>Updates to saved papers</strong>'+b('paperalerts','Review notices')+'<div class="row">'+saved.map(a=>b('read:'+a.id,a.title)).join('')+'</div></section>':'';
 }
 const reader=$("integrityStatus"),paper=openId?articleIndex.get(openId):undefined;
 if(reader&&paper)reader.innerHTML=evidenceFor(paper);
}
window.addEventListener("watch-ready",updateWatch);

function render() {
  const view = page === "monitor" || page === "themes" || page === "library";
  const last = data.logs[0];
  const empty = data.journals.filter(j => j.status?.startsWith("No records returned")).length;
  const pending = data.journals.filter(j => !j.status || /^(Retry|Review)|unavailable|failed/i.test(j.status)).length;
  const represented = new Set(currentPapers.map(a=>a.journal));
  const missing = data.journals.filter(j=>!represented.has(j.id)).length;
  const coverage = [missing && missing + " with no papers in the catalogue", empty && empty + " returned no results on their last routine check", pending && pending + " to recheck"].filter(Boolean).join(" · ");
  root.innerHTML = `<style>${css}
@media(prefers-reduced-motion:no-preference){
  dialog[data-bloom]{transform-origin:var(--from-x,50%) var(--from-y,50%)}
  @supports(transition-behavior:allow-discrete){
    dialog[data-bloom]:not([open]){
      opacity:0;scale:.14 .2;pointer-events:none;
      transition:opacity .29s,scale .31s cubic-bezier(.47,.03,.72,.33),display .31s allow-discrete,overlay .31s allow-discrete;
    }
    dialog[data-bloom]:not([open])::backdrop{pointer-events:none;opacity:0}
  }
}
main[data-section="themes"] header{
  position:relative;isolation:isolate;overflow:hidden;color:#fff9eb;
  background:linear-gradient(114deg,#1b1420 1%,#461c27 55%,#742c27);
  padding-right:44%;box-shadow:0 12px 28px #2812201f
}
main[data-section="themes"] header::before{
  content:"";position:absolute;inset:0 0 0 39%;z-index:-1;
  background:linear-gradient(90deg,#3a1a26 0%,#421b26f2 21%,#421b26c9 29%,transparent 45%),
    linear-gradient(0deg,#30091380,transparent 34%),url(silk.png) 50% 19%/cover no-repeat;
  mask-image:linear-gradient(90deg,transparent,#000 19%)
}
main[data-section="themes"] header small{color:#ffddac;line-height:1.4}
main[data-section="themes"] header h1{font-size:clamp(35px,4.7vw,64px);text-wrap:balance}
main[data-section="themes"] header p{font-size:15px;color:#ffe3d4;line-height:1.55}
main[data-section="themes"] header .searchHint{border-inline-start:2px solid #dfa268;padding-left:14px}
@media(max-width:740px){
  main[data-section="themes"] header{padding:clamp(158px,44vw,280px) 21px 24px;background:#301622}
  main[data-section="themes"] header::before{inset:0 0 auto;height:clamp(184px,51vw,320px);
    background:linear-gradient(0deg,#301622,transparent 44%),url(silk.png) center 14%/cover no-repeat;mask-image:none}
  main[data-section="themes"] header h1{margin:8px 0}
  main[data-section="themes"] header p{font-size:14px}
}
main[data-section="library"] header,main[data-section="digest"] header{background:linear-gradient(100deg,#052f31ef,#09383a85),url(seasons.png) center 75%/cover}
main nav button{border-radius:22px;min-height:44px}
main article,main .filter{border-radius:20px;box-shadow:0 7px 22px #142b390d}
main #results article{border-inline-start:4px solid var(--primary);overflow-wrap:anywhere}
main .grid button{border-radius:16px;min-height:82px;padding:16px;border:1px solid var(--edge)}
main .grid button small{letter-spacing:.07em}
main .paperTools{display:flex;align-items:center;flex-wrap:wrap;gap:8px;background:var(--surface);border:1px solid var(--edge);border-radius:17px;padding:12px 15px;margin:0 0 18px}
.paperTools strong{margin-right:auto;font-variant-numeric:tabular-nums;color:var(--primary)}
main .paperTools button[hidden]{display:none!important}
main .paperTools button{padding:9px 13px;border-radius:12px}
main #results > article:nth-of-type(n+5){content-visibility:auto;contain-intrinsic-size:auto 270px}
main #results article small{display:block;letter-spacing:.022em;line-height:1.6}
main #results article footer{gap:8px}
main #results article footer a{margin-inline-end:auto;overflow-wrap:anywhere}
main #results.condensed article{padding:13px 17px;margin-block:9px;contain-intrinsic-size:auto 160px}
main #results.condensed article h3{margin:4px 0}
main #results.condensed article h3 button{font-size:21px;min-height:30px}
main #results.condensed article .row{display:none}
main #results.condensed article footer{padding:5px 0 0;margin:6px 0 0}
main #results.condensed article footer :is(a,button){padding:6px 9px;min-height:38px}
main #catalogueUpdate:not(:empty){border-inline-start:3px solid #c88f55;background:var(--surface);padding:12px;margin-block:10px}
main[data-section="monitor"] header{background:linear-gradient(105deg,#041f2afa 3%,#0b3034d6 48%,#071c2240),url(moon-bridge.webp) center 62%/cover}
main[data-section="monitor"] header small{color:#ffe4ac}
main[data-section="monitor"] header .searchHint{max-width:52ch}
@media(max-width:580px){main .paperTools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:9px}.paperTools strong{grid-column:1/-1}main .paperTools button{font-size:13px;min-height:44px;padding:7px 9px}main #results article footer a{width:100%}}
@media(prefers-reduced-motion:reduce){main *,main *::before,main *::after{animation:none!important;transition:none!important}}
main .searchHint{display:block;margin-top:16px;color:white;max-width:64ch;line-height:1.5}
@media(hover:hover) and (prefers-reduced-motion:no-preference){main .grid button{transition:transform .2s,box-shadow .2s}main .grid button:hover{transform:perspective(600px) rotateX(4deg) translateY(-3px);box-shadow:0 12px 26px #132f4624}}
 .publication{padding:12px 18px;border-bottom:1px solid #9aa9ae}.publication summary{cursor:pointer;font-weight:bold}.publication div{display:flex;gap:14px;flex-wrap:wrap;align-items:center}.publication label{display:inline-flex;align-items:center;gap:5px}.publication input{width:18px;min-width:0;height:18px}${galleryCSS}
@media screen and (forced-colors:none) and (prefers-contrast:no-preference){
 main[data-section] nav {background:var(--water-card,var(--surface));border:1px solid var(--water-edge,var(--edge));border-radius:0 0 21px 21px;padding:12px;box-shadow:var(--water-depth)}
 main[data-section] nav button:not([aria-pressed=true]){color:var(--ink);background:var(--water-chip,var(--surface));border:1px solid var(--water-edge,var(--edge));border-radius:18px;box-shadow:var(--water-inset)}
 main[data-section] :is(#results article,.audit,#readingSet,.publication,.bench section,.panel,#reader) {
   background:var(--water-card,var(--surface));color:var(--ink);box-shadow:var(--water-inset);border-radius:19px;border-color:var(--water-edge,var(--edge))
 }
 main[data-section] #reader{background-color:var(--surface);box-shadow:var(--water-depth),-18px 0 52px #02192d35}
 main[data-section] #reader::backdrop{background:#061e2e9e}
 main[data-section] header{box-shadow:var(--water-depth);border-radius:22px;overflow:hidden}
 main[data-section] :is(input[type=search],textarea,select){box-shadow:inset 0 2px 5px #04152312,0 1px 1px var(--water-line);border-radius:14px}
 main[data-section] :is(button[aria-pressed=true],button.primary){box-shadow:inset 0 1.5px 1.5px #ffffff5e,0 5px 12px -8px #06243b68}
}
@media(max-width:560px){main[data-section] nav{padding:7px;border-radius:0 0 14px 14px}}
</style><main data-section="${page}"><nav>${Object.keys(pages)
    .map((p) => b("page:" + p, pages[p], page === p))
    .join(
      "",
    )}${trail.length?b("trail","← Previous tab"):""}${b("books", "Book watch")}${b("cnki", "Chinese journals")}${b("exit", "Close ×")}</nav><header><small>CCTC　/　中国传媒研究　·　${ctx.user ? "Private cloud library" : "Guest · saved on this device"}</small><h1>${pages[page]}</h1><p>${currentPapers.length} papers　/　${data.journals.length} journals${coverage ? '　/　' + coverage : ''}<br>Last sync ${new Date(last.time).toLocaleString()}</p>${view ? '<span class="searchHint">'+(page==="themes"?"Choose Match ALL for papers at the intersection of your themes, or Match ANY to explore more widely.":page==="monitor"?"Start with a topic or DOI. Narrow by language and date, then open a paper to check its source.":"Use a list to group readings by chapter. Check the original before citing.")+'</span>' : ""}</header><div id="savedWatch" aria-live="polite"></div><div role="status" id="catalogueUpdate">${updateAvailable()}</div><div role="status" id="collectionState">${h(libraryHint())}</div><p role="status" id="msg">${h(msg)}</p>${view ? filters() + (page === "themes" ? themeGallery() : "") + '<section id="results"></section>' : page === "directory" ? directory() : digest()}<dialog id="reader"></dialog></main>`;
  if (view) {
    const actions=document.createElement("div");actions.className="paperTools";
    actions.innerHTML='<strong id="paperSummary" role="status"></strong>'+b("papers","Jump to papers ↓")+
      b("density","Compact rows",compactResearch)+b("recent","Last 30 days",f.date==="30 days")+
      b("refreshPapers","Check for updates");
    // Keep a selected date shortcut visible so it can always be cleared.
    if(document.body.hasAttribute("data-simplify-shortcuts") && f.date!=="30 days" && $("date"))
      actions.querySelector<HTMLElement>('[data-do="recent"]')?.setAttribute("hidden","");
    root.querySelector("header")!.after(actions);
    if(page==="themes"){
      const nav=root.querySelector("nav")!;
      const current=nav.querySelector<HTMLElement>('[aria-pressed="true"]');
      if(current)requestAnimationFrame(()=>{
        if(host.open&&nav.isConnected&&nav.scrollWidth>nav.clientWidth)nav.scrollLeft=Math.max(0,current.getBoundingClientRect().left-nav.getBoundingClientRect().left);
      });
      Fresh.mount($("ageSlot"));
      const refine=$<HTMLDetailsElement>("refine");
      refine.ontoggle=()=>{if(refine.isConnected)refineOpen=refine.open};
    }else if(page!=="library"){const box=document.createElement("div");root.querySelector("header")?.after(box);Fresh.mount(box)}
    updateWatch();
    if(study?.enabled()&&page!=="library") root.querySelector("nav")?.insertAdjacentHTML("afterbegin",b("personal","For you · Show everything"));
    if(page==="themes"||page==="monitor"){
      const bar=document.createElement("div");bar.className="row";$("results").before(bar);
      (window as any).workroom?.researchButtons(bar,{mode:"monitor",label:pages[page],page,f});
    }
    results();
    refreshMap();
  }
  if (page === "directory") journals();
}
// Short-lived, tab-local drafts never modify saved library notes automatically.
const noteKey=(id:string)=>"study:note:"+String(ctx.user||"guest")+":"+id;
const forgetNote=(id:string)=>{try{sessionStorage.removeItem(noteKey(id))}catch{}};
// The reader shows at most five results. Keep the previous order and editor overrides.
function relatedPapers(paper:Article){
  const wanted=new Set(tags(paper)), found:Article[]=[];
  if(wanted.size)for(const next of currentPapers){
    if(next.id!==paper.id&&tags(next).some(t=>wanted.has(t)))found.push(next);
    if(found.length===5)break;
  }
  return found;
}
function draftNote(id:string,saved?:Book){
  const note=$<HTMLTextAreaElement>("note");
  if(!note)return;
  const folder=$<HTMLInputElement>("list"),own=$<HTMLInputElement>("own");
  const original=[note.value,folder.value,own.value];
  const hint=document.createElement("div");hint.id="draftAlert";hint.hidden=true;
  note.after(hint);
  function explain(text:string){
    hint.hidden=false;
    hint.replaceChildren(document.createTextNode(text+" "));
    const discard=document.createElement("button");discard.textContent="Discard local draft";
    discard.onclick=()=>{forgetNote(id);[note.value,folder.value,own.value]=original;hint.hidden=true};
    hint.append(discard);
  }
  try{
    const draft=JSON.parse(sessionStorage.getItem(noteKey(id))||"null");
    if(draft&&Date.now()-draft.time<86400000&&draft.values?.length===3&&draft.values.every((x:unknown)=>typeof x==="string")){
      [note.value,folder.value,own.value]=draft.values;
      explain("Recovered a draft from this tab. Save to keep it in your library.");
    }else if(draft)forgetNote(id);
  }catch{}
  for(const field of [note,folder,own])field.addEventListener("input",()=>{
    if(ctx.user!==getContext().user)return;
    try{
      const values=[note.value,folder.value,own.value];
      if(values.every((v,i)=>v===original[i])){forgetNote(id);hint.hidden=true;return}
      sessionStorage.setItem(noteKey(id),JSON.stringify({time:Date.now(),values}));
      if(hint.hidden)explain("Draft kept in this tab for up to 24 hours. Save before closing.");
    }catch{hint.hidden=false;hint.textContent="Draft unavailable. Save your changes before leaving."}
  });
}
function paperLibrary(saved?:Book){
  if(collectionState!=="ready")return '<p role="status">'+h(libraryHint())+'</p>';
  return `<h3>Reading list</h3>${input("list", "List name", saved?.folder || "To read")}${input("own", "Private tags", saved?.tags)}<textarea id="note" maxlength="25000" placeholder="Private notes · Markdown" aria-label="Private notes">${h(saved?.notes)}</textarea>${b("store", "Save notes & list", true)}${saved ? b("remove", "Remove from library") : ""}`;
}
function reader(a: Article) {
  openId = a.id;
  const d = $<HTMLDialogElement>("reader"),
    saved = book(a);
  reading = cite(a, journal(a), "APA 7");
  d.innerHTML = `${b("back", "← Back")}<h2>${h(a.title)}</h2><section id="integrityStatus" class="audit">${evidenceFor(a)}</section><p>${h(a.authors.join(", "))}</p><small>${h(journal(a))} · ${h(publicationLabel(a))} · ${h(a.source)} · ${lang(a)} · ${a.oa ? "Open access" : "Access unconfirmed"}</small><p>${link(a.url, a.doi || "Publisher")}　${link(a.pdf, "PDF")}</p><p>${h(a.abstract || "Abstract not supplied. Check the publisher record.")}</p>${a.indexNote ? "<p><strong>Archive note</strong> · "+h(a.indexNote)+"</p>" : ""}<h3>Subject matches</h3>${
    tags(a)
      .map(
        (i) =>
          `<p>${h(topics[i])} · ${changes.some((c) => c.article === a.id) ? "Editor" : a.scores[i] + (a.inferred?.includes(i) ? " / 100 topic similarity" : " / 100 rule score")}</p>`,
      )
      .join("") || "Awaiting classification"
  }
${ctx.editor ? `<details><summary>Curate labels</summary>${topics.map((t, i) => `<label><input type="checkbox" value="${i}" ${tags(a).includes(i) ? "checked" : ""}> ${h(t)}</label>`).join("")}${b("curate", "Publish labels") + b("restore", "Restore automatic labels")}</details>` : ""}
${LiveData.paperReview(a)?"":`<h3>Citation</h3>${select("style", ["APA 7", "MLA 9", "Chicago", "Harvard"], "APA 7")}<p id="citation">${h(reading)}</p>${b("copy", "Copy citation") + b("bib", "BibTeX") + b("ris", "RIS") + b("csv", "CSV")}<p>Draft only. Check author order, pagination and missing fields before submission.</p>`}
<div id="paperLibrary">${paperLibrary(saved)}</div><p id="feedback" role="status"></p>
<h3>Related papers</h3>${relatedPapers(a)
    .map((x) => b("read:" + x.id, x.title))
    .join("")}`;
  if(!LiveData.paperReview(a)) (window as any).workroom?.paper(d,a,journal(a));
  draftNote(a.id,saved);
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
function download(items: Article[], fmt: string) {
  if(items.some(x=>LiveData.paperReview(x)))throw Error("This list contains an archived reference. Select current journal articles to export.");
  if (!items.length) throw Error("No papers selected.");
  const url = URL.createObjectURL(
    new Blob([exportRefs(items, journal, fmt)], {
      type: "text/plain;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.download = "CCTC-references." + fmt;
  a.href = url;
  window.cctcSave(a);
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
const value = (id: string) => $<HTMLInputElement>(id).value.trim();
let fromHash = "";
function restoreResearchRoute(){
  if(location.hash.startsWith("#research/"))
    history.replaceState(history.state, "", fromHash || location.pathname+location.search);
}
// The close event can run after a rapid reload. Restore the URL in the
// same task as the close so the previous dialog cannot open by mistake.
host.addEventListener("beforetoggle",e=>{
  if((e as ToggleEvent).newState==="closed")restoreResearchRoute();
});
host.addEventListener("cancel",restoreResearchRoute);
const trail: string[] = [];
function route(p: string, record=true) {
  if (record && p !== page && root.querySelector('main[data-section]')) {
    trail.push(page);
    if(trail.length>16) trail.shift();
  }
  // The loading placeholder has no reading position. Preserve the last real tab.
  if(record)scroll[page] = host.scrollTop;
  page = p;
  history.replaceState(history.state, "", "#research/" + p);
  render();
  host.scrollTop = scroll[p] || 0;
  if(record&&data&&warmed<data.articles.length)adopt(data);
  if(!host.getAnimations().length)(window as any).CCTCMotion?.section(root.querySelector("main"));
}
function showError(e: unknown) {
  const target = $("feedback") || $("msg");
  if (target)
    target.textContent =
      e instanceof Error ? e.message : "Unable to sync. Sign in and retry.";
}
async function act(key: string) {
  const [k, v] = key.split(":");
  const a=articleIndex.get(k === "read" || k === "save" ? v : openId)!;
  msg = "";
  if(ctx.user && collectionState!=="ready" && ["store","remove","follow","drop","watch"].includes(k)){
    throw Error(libraryHint());
  }
  if(k==="density"){
    compactResearch=!compactResearch;
    try{localStorage.setItem("cctcResearchDensity",compactResearch?"compact":"full")}catch{}
    $("results").classList.toggle("condensed",compactResearch);
    root.querySelector('[data-do="density"]')?.setAttribute("aria-pressed",String(compactResearch));return;
  }
  if(k==="recent"){
    f.date=f.date==="30 days"?"All dates":"30 days";count=15;render();return;
  }
  if(k==="refreshPapers"){
    const notice=$("catalogueUpdate");
    notice.textContent="Checking the journal index…";
    checkedAt=0;
    await catalogue();
    if(host.open&&notice.isConnected){
      notice.textContent=updateAvailable()||"Using the latest available index · "+new Date(data.logs[0].time).toLocaleString();
      scheduleUpdate();
    }
    return;
  }
  if(k==="timeline"||k==="papers"){
    const target=$(k==="papers"?"results":"trends");
    target.tabIndex=-1;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:"start"});
    return;
  }
  if(k==="personal"){study.toggle();render();return}
  if (k === "gaps") {
    gapsOnly = !gapsOnly;
    render();
    return;
  }
  if (k === "bucket") {
    bucket(v);
    count = 15;
    render();
    $("results").scrollIntoView();
    return;
  }
  if (k === "pick" || k === "unpick") {
    if (k === "unpick") bench.clear();
    else if (bench.has(v)) bench.delete(v);
    else if (bench.size < 3) bench.add(v);
    updateDesk();
    if (bench.size && k === "pick" && bench.has(v))
      $("readingSet").scrollIntoView({ block: "nearest" });
    return;
  }
  if (k === "books" || k === "cnki") return window.studyTools(k, []);
  if (k === "senddesk")
    return window.studyTools(
      "papers",
      selected().map((a) => a.id),
    );
  if (k === "brief") return brief();
  if (k === "setbib") return download(selected(), "bib");
  if (k === 'paperalerts') return (window as any).workroom?.open('Paper alerts');
  if (k === "exit") {
    clearTimeout(savedTimer);
    rememberPaper();
    restoreResearchRoute();
    host.close();
    return;
  }
  if (k === "back") return $<HTMLDialogElement>("reader").close();
  if(k==="trail"){
    clearTimeout(timer);
    if($("q")) f.q=value("q");
    const prior=trail.pop();
    if(prior){
      route(prior,false);
      root.querySelector<HTMLElement>('nav [data-do="page:'+prior+'"]')?.focus({preventScroll:true});
    }
    return;
  }
  if (k === "page") {
    clearTimeout(timer);
    if ($("q")) f.q = value("q");
    route(v);
    return;
  }
  if (k === "read" || k === "save") return reader(a);
  if (k === "copy") {
    await navigator.clipboard.writeText(reading);
    $("feedback").textContent = "Copied";
    return;
  }
  if (["bib", "ris", "csv"].includes(k)) return download([a], k);
  if (k === "export")
    return download(
      filtered,
      value("format") === "BibTeX" ? "bib" : value("format").toLowerCase(),
    );
  if (k === "store" || k === "remove") {
    await save(
      "rs_bookmarks",
      {
        article: a.id,
        folder: value("list") || "To read",
        notes: value("note"),
        tags: value("own"),
      },
      k === "remove" ? "article" : "",
      a.id,
    );
    forgetNote(a.id);
    msg = k === "remove" ? "Removed" : "Saved to library";
  } else if (k === "curate" || k === "restore") {
    await save(
      "rs_overrides",
      {
        article: a.id,
        tags: [
          ...root.querySelectorAll<HTMLInputElement>("details input:checked"),
        ].map((n) => +n.value),
      },
      k === "restore" ? "article" : "",
      a.id,
    );
  } else if (k === "suggest") {
    const proposal = value("proposal");
    if (!/^(https:\/\/\S+|\d{4}-?\d{3}[\dxX])$/.test(proposal))
      throw Error("Enter a secure URL or ISSN.");
    const r = await ctx.db!.from("rs_queue").insert({ proposal });
    if (r.error) throw r.error;
    await userData();
    msg = "Queued for review.";
  } else if (k === "approve" || k === "reject") {
    const r = await ctx
      .db!.from("rs_queue")
      .update({ state: k === "approve" ? "Reviewed" : "Rejected" })
      .eq("id", +v);
    if (r.error) throw r.error;
    await userData();
  } else if (k === "follow") {
    const name = value("alertName") || f.q || "Watch " + (alerts.length + 1);
    if (!name) return;
    await save("rs_alerts", { name, filters: structuredClone(f) });
    msg = "Following · " + name;
  } else if (k === "drop") await save("rs_alerts", {}, "name", alerts[+v].name);
  else if (k === "watch") {
    f = structuredClone(alerts[+v].filters);
    return route("monitor");
  } else if (k === "journal") {
    f = defaults();
    f.journal = data.journals.find((j) => j.id === v)!.name;
    return route("monitor");
  } else if (k === "more" || k==="earlier") {
    const forward=k==="more",old=count;
    count=forward?old+15:Math.max(45,old-15);
    const format=value("format"),alert=value("alertName");
    results();
    $<HTMLInputElement>("alertName").value=alert;
    $<HTMLSelectElement>("format").value=format;
    const card=$("results").querySelectorAll<HTMLElement>("article h3 button")[forward?Math.min(old,30):0];
    card?.focus({preventScroll:true});
    card?.scrollIntoView({block:"center"});
    return;
  } else if (k === "pair") {
    f.tags = [...new Set(v.split(",").map(Number))];
    f.all = true;
  } else if (k === "tag")
    f.tags = f.tags.includes(+v)
      ? f.tags.filter((t) => t !== +v)
      : [...f.tags, +v];
  else if (k === "lang") f.language = v;
  else if (k === "mode") f.all = !f.all;
  else if (k === "oa") f.oa = !f.oa;
  else if (k === "clear") { clearTimeout(timer); f = defaults(); if(page==="themes") Fresh.reset(); }
  count = 15;
  render();
  if(page==="themes"&&["tag","mode","clear","lang","oa"].includes(k))root.querySelector<HTMLButtonElement>('[data-do="'+key+'"]')?.focus({preventScroll:true});
  if (k === "pair") $("results").scrollIntoView();
}
root.addEventListener("click", (e) => {
  const target = (e.target as HTMLElement).closest("button");
  if (target?.dataset.do) act(target.dataset.do).catch(showError);
});
root.addEventListener("input", (e) => {
  const t = e.target as HTMLInputElement;
  if (!["q", "directory"].includes(t.id)) return;
  clearTimeout(timer);
  // Keep a filter change from restoring the previous query. While debouncing,
  // prevent a tap or Enter from acting on a card from the last search.
  if(t.id==="q"){
    f.q=t.value;
    const list=$("results");
    if(list){list.inert=true;list.setAttribute("aria-busy","true")}
  }
  timer = window.setTimeout(() => {
    if(!host.open||!t.isConnected)return;
    if (t.id === "q") {
      f.q = t.value;
      count = 15;
      results();refreshMap();
    } else {
      search = t.value;
      journals();
    }
    // Do not steal focus back from a filter or keyboard user after the delay.
  }, 200);
});
root.addEventListener("change", (e) => {
  const t = e.target as HTMLSelectElement;
  if (t.id === "style") {
    const a = data.articles.find((a) => a.id === openId)!;
    reading = cite(a, journal(a), t.value);
    $("citation").textContent = reading;
    return;
  }
  if (t.id === "topic" && t.selectedIndex)
    return void act("tag:" + (t.selectedIndex - 1));
  if (t.id === "period") period = t.value;
  else if (
    ["order", "journal", "date", "scope", "from", "to", "folder"].includes(t.id)
  )
    Object.assign(f, { [t.id]: t.value });
  else return;
  count = 15;
  render();
});
host.onclose = () => {
  if (host.open) return;
  clearTimeout(timer);clearTimeout(warmTask);
  scroll[page] = host.scrollTop;
  restoreResearchRoute();
  trail.length=0;
  const empty = () => { if (!host.open) root.replaceChildren() };
  if ((window as any).CCTCMotion?.afterClose) (window as any).CCTCMotion.afterClose(host,empty);
  else empty();
};
addEventListener("radar-out", () => {
  try{for(let i=sessionStorage.length-1;i>=0;i--){const k=sessionStorage.key(i);if(k?.startsWith("study:note:"))sessionStorage.removeItem(k)}}catch{}
  generation++;
  opening++;
  collectionState="ready";
  bookRows=overrideRows=undefined;byBook.clear();byOverride.clear();
  books = [];
  alerts = [];
  queue = [];
  bench.clear();
  ctx = {};
  if (host.open) host.close();
});
function rememberPaper(){
  if(!host.open||!["monitor","themes"].includes(page)||!$("results")||ctx.user!==getContext().user)return;
  const d=$<HTMLDialogElement>("reader");
  study?.save({mode:"monitor",dates:(Fresh as any).filterStamp(),label:pages[page],page,f,count,y:host.scrollTop,id:d?.open?openId:"",inner:d?.scrollTop||0});
}
let savedTimer=0;
function scheduleSave(){
  clearTimeout(savedTimer);savedTimer=window.setTimeout(rememberPaper,350);
}
host.addEventListener("scroll",scheduleSave,{passive:true});
root.addEventListener("scroll",scheduleSave,true);
root.addEventListener("click",scheduleSave);
root.addEventListener("input",scheduleSave);
addEventListener("pagehide",rememberPaper);
document.addEventListener("visibilitychange",()=>{if(document.hidden)rememberPaper()});
Object.assign(window, {
  restorePaper:(s:any)=>{
    if(!host.open||!data||!s.f||!Array.isArray(s.f.tags)||!$("results"))return;
    f={...defaults(),...s.f};count=s.count;render();host.scrollTop=s.y;
    const paper=filtered.find(a=>a.id===s.id)||currentPapers.find(a=>a.id===s.id);
    if(s.id&&!paper){$("results")?.prepend(document.createTextNode("The saved paper is unavailable. Your filters have been restored."))}
    if(paper){reader(paper);$<HTMLDialogElement>("reader").scrollTop=s.inner}
  },
  openResearch: async (p: string, get: () => Context) => {
    getContext = get;
    if (ctx.user !== get().user) {
      bench.clear();
      f = defaults();
      search = "";
      msg = "";
      count = 15;
    }
    ctx = get();
    if (!host.open) {
      if(!location.hash.startsWith("#research/"))fromHash=location.hash;
      trail.length=0;host.showModal();
    }
    integrity?.load().catch(()=>{});
    root.innerHTML = `<style>${css}</style><main><h2>Opening research library…</h2><progress></progress></main>`;
    const request = ++opening;
    try {
      const next = await catalogue();
      if (request !== opening || !host.open) return;
      adopt(next);
      ctx = get();
      // A slow cloud library must not block the public catalogue. Keep note
      // editing locked until existing notes are known to avoid overwriting one.
      const owner = ctx.user;
      const pending = userData();
      const syncId = generation;
      const current=()=>request===opening && host.open && syncId===generation && owner===get().user;
      const synced=await Promise.race([pending.then(()=>true),new Promise<false>(r=>setTimeout(()=>r(false),110))]);
      if(!current())return;
      adopt(newest||next);
      route(p,false);
      if(!synced)void pending.then(()=>{
        if(!current())return;
        const status=$("collectionState");
        if(status)status.textContent=libraryHint();
        const panel=$("paperLibrary");
        const reading=$<HTMLDialogElement>("reader")?.open;
        if(reading&&panel&&!panel.querySelector("#note")){
          const paper=articleIndex.get(openId);
          if(paper){
            const saved=book(paper);
            panel.innerHTML=paperLibrary(saved);
            draftNote(openId,saved);
          }
        }
        // Late results must not erase input, scroll position or a guest draft.
        if(!reading&&!root.activeElement?.matches("input,select,textarea")&&!$<HTMLInputElement>("alertName")?.value&&!bench.size){
          if(page==="library"||page==="digest"||changes.length||books.length||alerts.length){
            const position=host.scrollTop;
            render();
            host.scrollTop=position;
          }
        }
        if(msg&&$("msg")&&!$("msg").textContent)$("msg").textContent=msg;
      }).catch(showError);
    } catch {
      if (request !== opening || !host.open) return;
      root.innerHTML =
        "<p>Research is unavailable. Please reconnect.</p>" +
        b("exit", "Close");
    }
  },
});
const css = `:host{display:block;text-align:left;}.audit{background:var(--surface);border-inline-start:4px solid #c68047;padding:18px;border-radius:8px 18px 18px 8px;margin-bottom:16px}.audit p{margin:8px 0}.bench{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr))}.bench section{border-top:3px solid #be7434;background:var(--paper);padding:14px;border-radius:12px}.bench summary{cursor:pointer;font-weight:600}#readingSet{border:1px solid #bc8a55;padding:1rem;border-radius:16px;background:var(--surface);margin-bottom:18px}button:disabled{opacity:.55;cursor:default}.bars button{padding:5px;white-space:nowrap;font:inherit}.bars>div{flex:none}
*{box-sizing:border-box}main{max-width:1230px;margin:auto;padding:0 clamp(14px,4vw,50px) 80px;font:16px/1.6 "Segoe UI","Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif;overflow-wrap:anywhere}
nav,footer,.row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0}nav{padding:10px 0;background:var(--paper);margin:0}nav button:last-child{margin-left:auto}
button,input,textarea,select,a{color:inherit;font:600 14px/1.45 inherit;font-family:inherit;font-size:14px;background:var(--surface);border:1px solid var(--edge);border-radius:11px;padding:11px;max-width:100%;min-height:42px;text-align:left;white-space:normal}
a{color:var(--primary);display:inline-block}button,a,select{cursor:pointer}button:hover{border-color:currentColor}button[aria-pressed=true]{background:#065f56;color:white}button:focus-visible,a:focus-visible{outline:3px solid #cc672a}
header{color:white;padding:clamp(20px,4vw,46px);background:linear-gradient(100deg,#051f2afa,#143339af 68%,#24142242),url(jade.png) center/cover;border-radius:22px;margin:12px 0 22px}header small{color:white}h1,h2,h3 button{font-family:Georgia,"Noto Serif SC","Songti SC",serif;line-height:1.18;letter-spacing:-.02em}h1{font-size:clamp(36px,5vw,66px);font-weight:400;margin:14px 0}h2{font-size:27px;margin:14px auto 14px 0}h3{margin:10px 0}h3 button{background:none;border:none;padding:0;font-size:clamp(22px,3vw,30px)}h3 button:hover{text-decoration:underline}small{color:var(--muted);font-weight:600}
article,.filter{background:var(--surface);border-radius:18px;border:1px solid var(--edge);margin-bottom:14px;padding:clamp(14px,2.6vw,28px)}article p{margin:7px 0}footer{border-top:1px solid var(--edge);padding-top:14px;justify-content:space-between}input:not([type=checkbox]),textarea{display:block;width:100%;margin-bottom:10px;font-size:16px;min-width:0}textarea{min-height:140px}label{display:block}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:10px;margin:18px 0}.grid button{display:grid;align-content:space-between;gap:12px;padding:19px;border-top:3px solid #39998d;transition:transform .2s}.grid button:hover{transform:translateY(-2px)}.grid strong{font:600 18px/1.35 Georgia,serif}.grid button[aria-pressed=true] small{color:white}
dialog[data-bloom]{transform-origin:var(--from-x,50%) var(--from-y,50%)}
@media(prefers-reduced-motion:no-preference){@supports(transition-behavior:allow-discrete){dialog[data-bloom]:not([open]){pointer-events:none;opacity:0;scale:.15;transition:opacity .29s,scale .31s cubic-bezier(.47,.03,.72,.33),display .31s allow-discrete,overlay .31s allow-discrete}}}
dialog{background:var(--paper);color:inherit;border:none;border-radius:18px 0 0 18px;width:min(670px,100vw);max-width:100%;margin:0 0 0 auto;height:100%;max-height:100%;padding:clamp(18px,3vw,36px);overscroll-behavior:contain}dialog::backdrop{background:#05192399}dialog button{margin:3px}dialog p{white-space:pre-wrap}
.scroll,.bars{overflow:auto;max-height:430px}.bars{display:flex;align-items:end;gap:8px;font-size:12px;text-align:center;padding:12px 0}.bars div{min-width:80px}.bars i{display:block;border-radius:5px;background:#269086}th{text-align:left;min-width:32px;font-size:12px}th:first-child{min-width:180px}td button{padding:5px;min-height:33px;min-width:32px;text-align:center}
@media(max-width:600px){nav button{padding:7px;font-size:12px}.row select{flex:1;min-width:120px}.grid{grid-template-columns:1fr 1fr}.grid button{padding:10px}.grid strong{font-size:16px}header small{font-size:12px}}

/* Keep the independent research workspace in the reading palette. */
main nav{background:var(--surface);border-bottom:1px solid var(--edge);padding:10px 6px;box-shadow:0 8px 20px -18px #062c38a6}
main :is(a,button,summary,input,select):focus-visible{outline:3px solid var(--accent);outline-offset:3px}
main :is(article,.filter,.audit){box-shadow:0 10px 24px -18px #062c3859}
main #results article{background:linear-gradient(110deg,color-mix(in srgb,var(--surface) 70%,var(--tint)),var(--surface) 55%);border-inline-start:3px solid var(--primary);padding:clamp(16px,2vw,26px)}
main #results h3 button{font:normal clamp(1.1rem,1.8vw,1.43rem)/1.34 Georgia,serif;letter-spacing:-.012em;text-wrap:pretty;overflow-wrap:anywhere}
main #results article :is(p,small){line-height:1.65}
main :is(table,.number,#topicStatus){font-variant-numeric:tabular-nums}
main .scroll thead th{position:sticky;top:0;background:var(--surface)}
@media(prefers-reduced-motion:no-preference) and (hover:hover){
main #results article{transition:border-color .17s,box-shadow .17s}
main #results article:hover{border-color:var(--primary);box-shadow:0 10px 22px -16px #062c3866}
}
`;

declare global {
  interface Window {
    studyTools: (view: string, items: string[]) => void;
    cctcSave: (a: HTMLAnchorElement) => void;
  }
}
