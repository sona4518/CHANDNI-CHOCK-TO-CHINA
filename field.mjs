import fs from "node:fs";
import { load } from "cheerio";
import { parseIndex, coalesce, crossBook } from "./discovery.mjs";
const d = JSON.parse(fs.readFileSync("discovery.json")),
  r = JSON.parse(fs.readFileSync("research.json"));
const day = new Date().toISOString().slice(0, 10),
  path = "field.json",
  old = fs.existsSync(path) ? JSON.parse(fs.readFileSync(path)) : {};
let checks = [],
  notes = new Map((old.notes || []).map((x) => [x.url, x])),
  papers = new Map((old.papers || []).map((x) => [x.url, x])),
  books = [];
let tasks = [],
  pause = (n) => new Promise((resolve) => setTimeout(resolve, n));
export function finalize(out) {
  out.notes = out.notes.filter(
    (x) =>
      !/代表团|活动成功|宣传大使|故事素材|安全管理|课程建设|运动训练专业|优师计划|强基计划|评审结果|获奖名单|ceremony|alumni visit/i.test(
        x.title,
      ),
  );
  for (const x of out.notes) {
    if (!x.quote) continue;
    const m = x.quote.match(/(20\d\d)年\s*(\d{1,2})月\s*(\d{1,2})日/);
    if ((x.quote.match(/20\d\d/g) || []).length !== 1) {
      delete x.quote;
      continue;
    }
    const date = m
      ? Date.UTC(+m[1], +m[2] - 1, +m[3])
      : Date.parse(x.quote.match(/[a-z]{3,9} \d{1,2},? 20\d\d/i)?.[0] + " UTC");
    if (Number.isFinite(date))
      x.candidate = new Date(date).toISOString().slice(0, 10);
  }
}
function jsonCheck(s) {
  return !/<title>[^<]*(captcha|forbidden|access denied|just a moment)/i.test(
    s,
  );
}
async function run(url, kind, parse) {
  let item = {
    url,
    kind,
    date: day,
    found: 0,
    last: old.checks?.find((x) => x.url === url)?.last || null,
  };
  checks.push(item);
  for (let k = 0; k < 2; k++)
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(9500),
        redirect: "error",
      });
      if (!res.ok) throw Error("HTTP " + res.status);
      let s = await res.text();
      if (/charset=["']?gb/i.test(s.slice(0, 500)))
        throw Error("Check encoding");
      if (!jsonCheck(s)) throw Error("Check response");
      item.found = parse(s);
      item.last = day;
      item.state = item.found ? "Matched" : "No match";
      return;
    } catch (e) {
      item.state = e.cause?.code || e.message;
      if (/HTTP 4/.test(item.state)) break;
      await pause(1200);
    }
}
const sites =
  "admission.bnu.edu.cn sie.whu.edu.cn international.njau.edu.cn sie.gdufs.edu.cn sie.zuel.edu.cn study.bfsu.edu.cn study.cqu.edu.cn iso.hust.edu.cn iso.nankai.edu.cn study.sjtu.edu.cn admissions.szu.edu.cn sie.xmu.edu.cn sie.dlut.edu.cn study.bupt.edu.cn iso.bfsu.edu.cn iso.cuhk.edu.cn issc.pku.edu.cn study.bit.edu.cn international.uibe.edu.cn studyinchina.csc.edu.cn study.tongji.edu.cn study.nwpu.edu.cn study.cau.edu.cn international.swufe.edu.cn study.nankai.edu.cn study.xmu.edu.cn sie.hainanu.edu.cn study.hnu.edu.cn admission.blcu.edu.cn study.shu.edu.cn".split(
    " ",
  );
for (const h of sites) {
  let url = "https://" + h + "/";
  tasks.push(() =>
    run(url, "Admissions", (s) => {
      let { items } = parseIndex(s, url, h);
      for (let x of items)
        notes.set(x.url, {
          ...x,
          seen: notes.get(x.url)?.seen || day,
          last: day,
        });
      return items.length;
    }),
  );
}
const leads = [
  ...new Map([...d.notices, ...notes.values()].map((x) => [x.url, x])).values(),
];
for (let x of leads.filter(
  (x) =>
    !x.url.endsWith(".pdf") && /^https:\/\/[\w.-]+\.edu\.cn\//i.test(x.url),
)) {
  tasks.push(() =>
    run(x.url, "Notice detail", (s) => {
      let $ = load(s);
      $("script,style,nav,footer").remove();
      let t = $("body").text().replace(/\s+/g, " ");
      let hit = t.match(
        /(?:截止日期|申请截止时间|报名截止|截止至|申请截至|deadline(?: for applications)?|apply by)[^。；\n]{0,48}?(20\d{2}[年./-]\s*\d{1,2}[月./-]\s*\d{1,2}日?|\w{3,9} \d{1,2},? 20\d\d|\d{1,2} \w{3,9} 20\d\d)/i,
      );
      let prior = notes.get(x.url);
      notes.set(x.url, {
        ...x,
        seen: prior?.seen || x.seen || day,
        checked: day,
        quote: hit?.[0],
        signals: [
          ...new Set(
            t.match(
              /HSK\s*[1-6]|IELTS|TOEFL|本科|硕士|博士|全额奖学金|学费|住宿费|生活费|医疗保险|导师|stipend|tuition|doctoral|master's/gi,
            ) || [],
          ),
        ].slice(0, 14),
      });
      return hit ? 1 : 0;
    }),
  );
}
for (const url of [
  "https://cjjc.ruc.edu.cn/CN/article/showBrowseTopList.do",
  "https://cjjc.ruc.edu.cn/CN/home",
  ...Array.from(
    { length: 12 },
    (_, i) =>
      "https://cjjc.ruc.edu.cn/CN/Y" +
      day.slice(0, 4) +
      "/V" +
      (Number(day.slice(0, 4)) - 1978) +
      "/I" +
      (i + 1),
  ),
]) {
  tasks.push(() =>
    run(url, "CJJC", (s) => {
      let $ = load(s),
        n = 0;
      $("a[href]").each((_, a) => {
        let title = $(a).text().trim(),
          u = new URL($(a).attr("href"), url);
        if (
          u.origin !== "https://cjjc.ruc.edu.cn" ||
          !/^\/CN\/(?:abstract|10\.|Y\d+\/V\d+\/I\d+\/\d+)/.test(u.pathname) ||
          title.length < 9 ||
          title.length > 160
        )
          return;
        papers.set(u.href, {
          title,
          url: u.href,
          org: "国际新闻界",
          seen: papers.get(u.href)?.seen || day,
        });
        n++;
      });
      return n;
    }),
  );
}
async function library() {
  for (const q of [
    "Chinese media",
    "China digital governance",
    "WeChat China",
    "Chinese public diplomacy",
    "Chinese news media",
    "China soft power",
    "Chinese films",
    "China internet censorship",
    "Chinese mass communication",
    "中国新闻学",
    "中国网络舆情",
    "中国国际传播",
    "中国数字文化",
    "China platform economy",
    "Chinese broadcasting",
    "China global communication",
    "China digital nationalism",
  ]) {
    let url =
      "https://api.crossref.org/works?query.title=" +
      encodeURIComponent(q) +
      "&filter=type:book,type:edited-book,type:monograph,from-pub-date:2010-01-01&rows=200";
    await run(url, "Books", (s) => {
      let b = JSON.parse(s).message.items.map(crossBook).filter(Boolean);
      books.push(...b);
      return b.length;
    });
    await pause(1100);
  }
}
async function worker() {
  while (tasks.length) {
    await tasks.shift()();
    await pause(800);
  }
}
await Promise.all([library(), ...Array.from({ length: 4 }, worker)]);
d.books = outBooks();
function outBooks() {
  return coalesce([
    ...d.books,
    ...books.map((b) => ({ ...b, seen: day })),
    ...(old.books || []),
  ]);
}
fs.writeFileSync("discovery.json", JSON.stringify(d, null, 2) + "\n");
let history = [
  ...(old.history || []).filter((x) => x.date !== day),
  {
    date: day,
    checks: checks.length,
    success: checks.filter((x) => x.found).length,
    failures: checks.filter((x) => !["Matched", "No match"].includes(x.state))
      .length,
  },
].slice(-90);
let out = {
  day,
  checks,
  history,
  notes: [...notes.values()].filter(
    (x) => Date.parse(day) - Date.parse(x.last || x.seen) < 120 * 86400000,
  ),
  papers: [...papers.values()],
  books: coalesce([
    ...d.books,
    ...books.map((b) => ({ ...b, seen: day })),
    ...(old.books || []),
  ]),
};
finalize(out);
fs.writeFileSync(path, JSON.stringify(out));
console.log(
  history.at(-1),
  out.notes.length,
  out.papers.length,
  out.books.length,
);
