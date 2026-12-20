// Public metadata only. No proxy login, CAPTCHA solving, paywall handling or full text storage.
import { load } from "cheerio";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { setDefaultResultOrder } from "node:dns";
import net from "node:net";
setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamilyAttemptTimeout(4000);
const now = new Date(),
  today = now.toISOString().slice(0, 10),
  day = 86400000;
const clean = (s) =>
  String(s || "")
    .replace(/\s+/gu, " ")
    .trim();
const key = (s) =>
  clean(s)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
const text = (s) => clean(load(String(s || "")).text());
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function date(y, m, d) {
  let s = [y, m, d].map((n) => String(n).padStart(2, "0")).join("-");
  return /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
    ? s
    : null;
}
export function extractDate(s) {
  const m = s.match(
    /(20\d{2})\s*[年./-]\s*(\d{1,2})\s*[月./-]\s*(\d{1,2})(?!\d)/,
  );
  return m && date(m[1], m[2], m[3]);
}
const award =
  /奖[助学金]|奬學金|獎學金|资助|奖学金|基金项目|scholarship|fellowship|stipend|bursar/i;
const call =
  /国际学生|留学生|来华留学|汉语桥|招生简章|交换生|招生信息|研修生|暑期学校|本科生招生|国际中文教师|申请指南|招收|报名|国际暑期|admission|enrolment|international students|summer school|application guide|call for applications|exchange program/i;
const irrelevant =
  /举行|表彰|采购|颁发|毕业|新生学号|注册日程|秉承|办证|CSC资助高校|设计（论文）|学位审核|nomination|waiting list|awardees|scholarship students|^scholarships?$|scholarship management|^the other scholarships|^scholarships information|scholarship information and tips|^.{0,3}video|2025-2026 Academic|^.{120,}$|公示|评审结果|获奖名单|评选结果|录取名单|颁奖|名单公布|closing ceremony|成果|开学典礼|毕业典礼|毕业生|申请结果|奖学金评审|获得.{0,15}奖学金|报道|名单|结果通知|已结束|winners|results of|arrivals|registration guide|orientation|test results/i;
export function parseIndex(html, url, org) {
  const $ = load(html);
  $("script,style").remove();
  const found = new Map(),
    more = new Set();
  for (const a of $("a[href]")) {
    const node = $(a);
    let u;
    try {
      u = new URL(node.attr("href"), url);
    } catch {
      continue;
    }
    if (
      u.hostname !== new URL(url).hostname ||
      !/^https?:$/.test(u.protocol) ||
      u.username ||
      u.password ||
      /\.(exe|zip|js|rar)$/i.test(u.pathname)
    )
      continue;
    u.protocol = "https:";
    u.hash = "";
    if (u.href === url) continue;
    const title = clean(node.attr("title") || node.text());
    if (!title || title.length > 290 || irrelevant.test(title)) continue;
    if (
      /奖学金|招生信息|通知公告|招生简章|招生动态|新闻公告|招生通知|国际学生招生|留学生招生|通知通告|奖助金|最新公告|scholarship|announcements/i.test(
        title,
      ) &&
      title.length < 33 &&
      !/\d{4}|\.pdf/i.test(title + u.pathname)
    )
      more.add(u.href);
    if (!(award.test(title) || call.test(title)) || title.length < 8) continue;
    const around =
      node.closest("li,tr,article,dd").first().text() || node.parent().text();
    const printed =
      extractDate(around.length < 380 ? around : title) ||
      extractDate(u.pathname);
    if (printed && (printed > today || now - Date.parse(printed) > 370 * day))
      continue;
    const year = title.match(/20\d{2}/g)?.map(Number);
    if (year && Math.max(...year) < now.getUTCFullYear()) continue;
    if (!printed && !year && (!award.test(title) || title.length < 10))
      continue;
    found.set(u.href, {
      title,
      url: u.href,
      org,
      posted: printed || null,
      type: award.test(title) ? "Funding" : "Admissions",
      lang: /[\u3400-\u9fff]/.test(title) ? "中文" : "Other",
    });
  }
  return {
    items: [...found.values()],
    more: [...more],
    count: $("a[href]").length,
  };
}
const subjects =
  /journalis|news(paper)?s?\b|\bmedia\b|broadcast|television|social network|internet|online censorship|platform|propaganda|public opinion|weibo|digital culture|wechat|tiktok|douyin|popular culture|communicat(ion|ing)|digital authoritarian|press freedom|新闻|传播|社交|媒体|传媒|舆论|视听|出版|短视频|直播|数字文化|全球叙事|报业|纪录片/i;
const china =
  /\bchin(a|ese)\b|sino-|hong kong|weibo|wechat|douyin|xiaohongshu|bilibili|pekin[g]?|beijing|中国|华人|中华|香港|微信|微博|抖音|小红书/i;
const offTopic =
  /wireless|telecommunicat|routing|batter(y|ies)|optic(al)? (network|fib)|quantum|biomed|porous media|communication systems|physical layer|signal processing|antennas|social media marketing for|international conference on|transactions on|transportation|cellular|nanoparticle/i;
export function useful(title, context = "") {
  return (
    !offTopic.test(title) &&
    subjects.test(title) &&
    (china.test(title + " " + context) ||
      (/[\u4e00-\u9fff]/.test(title) && /新闻|传媒|传播|媒体/.test(title)))
  );
}
export function isbn(v) {
  const x = String(v || "")
    .toUpperCase()
    .replace(/[^0-9X]/g, "");
  if (
    /^\d{13}$/.test(x) &&
    [...x].reduce((s, c, i) => s + Number(c) * (i % 2 ? 3 : 1), 0) % 10 === 0
  )
    return x;
  if (
    /^\d{9}[\dX]$/.test(x) &&
    [...x].reduce((s, c, i) => s + (c === "X" ? 10 : Number(c)) * (10 - i), 0) %
      11 ===
      0
  )
    return x;
  return "";
}
function precision(p) {
  if (
    !p?.length ||
    p[0] < 1900 ||
    p[0] > now.getUTCFullYear() + 4 ||
    !date(p[0], p[1] ?? 1, p[2] ?? 1)
  )
    return "";
  return p
    .slice(0, 3)
    .map((n) => String(n).padStart(2, "0"))
    .join("-");
}
function names(a = []) {
  return a
    .map((p) => clean(p.name || [p.given, p.family].join(" ")))
    .filter(Boolean)
    .slice(0, 14);
}
export function crossBook(x) {
  const title = clean(
      [...(x.title || []), ...(x.subtitle || [])].map(text).join(": "),
    ),
    doi = x.DOI?.toLowerCase(),
    date = precision(
      (x["published-print"] || x.published || x["published-online"])?.[
        "date-parts"
      ]?.[0],
    );
  if (
    !/^(monograph|book|edited-book|reference-book)$/.test(x.type) ||
    !doi ||
    !useful(title) ||
    !date
  )
    return;
  return {
    title,
    doi,
    date,
    authors: names(x.author),
    editors: names(x.editor),
    publisher: clean(x.publisher).replace(/Press(?=[A-Z])/, "Press, "),
    isbn: (x.ISBN || []).map(isbn).filter(Boolean),
    lang: x.language || "und",
    description: summary(x.abstract),
    url: "https://doi.org/" + doi,
    source: "Crossref",
    kind: x.type,
  };
}
function summary(s) {
  let a = text(s).replace(/^Abstract\s*/i, "");
  return a.length <= 295 ? a : a.slice(0, 290).replace(/\s+\S*$/, "") + "…";
}
function googleBook(x) {
  const v = x.volumeInfo || {},
    title = clean([v.title, v.subtitle].filter(Boolean).join(": ")),
    date = precision(v.publishedDate?.split("-").map(Number));
  if (!date || !useful(title) || !x.id || !v.publisher) return;
  return {
    title,
    date,
    authors: v.authors || [],
    editors: [],
    publisher: v.publisher,
    isbn: (v.industryIdentifiers || [])
      .map((a) => isbn(a.identifier))
      .filter(Boolean),
    lang: v.language || "und",
    description: summary(v.description),
    source: "Google Books",
    url: "https://books.google.com/books?id=" + encodeURIComponent(x.id),
    kind: "book",
  };
}
export function coalesce(books) {
  const seen = new Map(),
    list = [];
  for (let b of books) {
    const keys = [
        b.doi,
        ...b.isbn,
        "title:" + key(b.title) + key(b.publisher) + b.date.slice(0, 4),
      ].filter(Boolean),
      old = keys.map((id) => seen.get(id)).find(Boolean);
    if (old) {
      if (old.seen > b.seen) old.seen = b.seen;
      old.isbn = [...new Set([...old.isbn, ...b.isbn])];
      for (const k of ["authors", "editors", "description"])
        if (!old[k]?.length && b[k]?.length) old[k] = b[k];
    } else list.push(b);
    for (const k of keys) seen.set(k, old || b);
  }
  return list.sort((a, b) => b.date.localeCompare(a.date));
}
async function request(url, json = false) {
  const attempt=()=>fetch(url, {
    signal: AbortSignal.timeout(14500),
    headers: {
      "User-Agent":
        "CCTC/1.4 public catalogue (+https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA)",
    },
  });
  let r
  try {r=await attempt()}catch(e){await wait(1200);r=await attempt()}
  if(r.status>=500){await wait(2500);r=await attempt()}
  if (!r.ok) throw Error("HTTP " + r.status);
  if (json) return r.json();
  if (new URL(r.url).hostname !== new URL(url).hostname)
    throw Error("Transferred domain");
  const buf = await r.arrayBuffer(),
    s = new TextDecoder().decode(buf);
  return /charset\s*=\s*["']?(gbk|gb2312|gb18030)/i.test(s.slice(0, 1600))
    ? new TextDecoder("gb18030").decode(buf)
    : s;
}

const picks = JSON.parse(
  fs.readFileSync(new URL("./journal-picks.json", import.meta.url)),
);
const feeds = [
  ["北京大学", "isd.pku.edu.cn/"],
  ["清华大学", "is.tsinghua.edu.cn/"],
  ["复旦大学", "iso.fudan.edu.cn/"],
  ["浙江大学", "iczu.zju.edu.cn/"],
  ["中国人民大学", "iso.ruc.edu.cn/"],
  ["中国传媒大学", "cucsie.cuc.edu.cn/"],
  ["上海交通大学", "isc.sjtu.edu.cn/"],
  ["南京大学", "hwxy.nju.edu.cn/"],
  ["同济大学", "study.tongji.edu.cn/"],
  ["武汉大学", "admission.whu.edu.cn/"],
  ["北京师范大学", "iso.bnu.edu.cn/"],
  ["华东师范大学", "lxs.ecnu.edu.cn/"],
  ["中山大学", "iso.sysu.edu.cn/"],
  ["西安交通大学", "sie.xjtu.edu.cn/"],
  ["厦门大学", "admissions.xmu.edu.cn/"],
  ["山东大学", "www.istudy.sdu.edu.cn/"],
  ["哈尔滨工业大学", "studyathit.hit.edu.cn/"],
  ["北京理工大学", "isc.bit.edu.cn/"],
  ["天津大学", "sie.tju.edu.cn/"],
  ["中国科学技术大学", "isa.ustc.edu.cn/"],
  ["四川大学", "global.scu.edu.cn/"],
  ["北京语言大学", "admission.blcu.edu.cn/"],
  ["东南大学", "cis.seu.edu.cn/"],
  ["华中科技大学", "iso.hust.edu.cn/"],
  ["北京航空航天大学", "is.buaa.edu.cn/"],
  ["华南理工大学", "sie.scut.edu.cn/"],
  ["大连理工大学", "sie.dlut.edu.cn/"],
  ["重庆大学", "study.cqu.edu.cn/"],
  ["上海大学", "apply.shu.edu.cn/"],
  ["南京师范大学", "iis.njnu.edu.cn/"],
  ["南京航空航天大学", "cie.nuaa.edu.cn/"],
  ["湖南大学", "sie.hnu.edu.cn/"],
  ["中国科学院大学", "english.ucas.ac.cn/"],
  ["西北工业大学", "studyat.nwpu.edu.cn/"],
  ["中国留学基金委", "www.csc.edu.cn/"],
  ["留学中国", "www.campuschina.org/"],
  ["教育部", "www.moe.gov.cn/jyb_xxgk/s5743/s5744/"],
  ["中文教育中心", "www.chinese.cn/"],
  ["留学上海", "study.edu.sh.gov.cn/"],
  ["北京外国语大学", "osao.bfsu.edu.cn/"],
  ["中国驻印度大使馆", "in.china-embassy.gov.cn/"],
];
const press = [
  [
    3680,
    "数字媒体技术",
    "孙璐",
    "2026-08",
    "9787565741081",
    "A technical introduction to digital media production.",
  ],
  [
    2401,
    "人工智能新闻传播实务",
    "朱滨 陈欣文",
    "2025-11",
    "9787565740688",
    "Generative AI in journalism practice and newsroom workflows.",
  ],
  [
    5,
    "DeepSeek风暴：重塑内容生产与传播",
    "张凌霄 赵琳琳 刘庆振",
    "2025-04",
    "9787565739361",
    "How generative tools affect content production and distribution.",
  ],
  [
    2153,
    "中国新闻传播研究：国际传播能力建设（2023）",
    "*",
    "2023-12",
    "9787565734984",
    "Capacity building in international communication.",
  ],
  [
    3110,
    "中国新闻传播研究：中华文明与全球传播（2025）",
    "*",
    "2025-12",
    "9787565741227",
    "Global communication, Chinese culture and AI applications.",
  ],
  [
    2152,
    "中国新闻传播研究：国际传播与文明互鉴（2022）",
    "*",
    "2022-08",
    "9787565731976",
    "International communication and cultural exchange.",
  ],
  [
    2400,
    "中国新闻传播研究：数字出版研究",
    "*",
    "2025-11",
    "9787565740411",
    "Studies in digital publishing and communication research.",
  ],
  [
    101,
    "中国新闻传播研究.世界新格局下的国际传播",
    "*",
    "2024-12",
    "9787565738173",
    "International communication in a changing world order.",
  ],
  [
    2306,
    "中国新闻传播研究：新时代的国际传播（2020）",
    "",
    "2020-11",
    "9787565728846",
    "Research on international communication and theories of journalism.",
  ],
  [
    3080,
    "新时代国际传播案例教程",
    "",
    "2025-04",
    "9787565738586",
    "Case studies on communicating across borders and social networks.",
  ],
];
const base = "https://www.cucp.com.cn/";
const portals = {
  新闻与传播评论: "whds",
  新闻与写作: "xwxz",
  全球传媒学刊: "qqcm",
  未来传播: "cmxb",
  新闻潮: "xwcy",
  青年记者: "qnjz",
  视听: "shit",
  出版发行研究: "cbfx",
  传媒观察: "cmgc",
  新闻界: "news",
  中国编辑: "bjzg",
};
async function run() {
  const file = "discovery.json",
    prior = fs.existsSync(file)
      ? JSON.parse(fs.readFileSync(file))
      : { books: [], notices: [], checks: [] };
  const checks = [],
    notices = [],
    books = [],
    toc = picks.map((a) => ({ ...a, seen: today }));
  const check = async (group, name, url, fn) => {
    const entry = {
      group,
      name,
      url,
      attempted: today,
      count: 0,
      last: prior.checks.find((c) => c.name === name)?.last || null,
    };
    checks.push(entry);
    try {
      entry.count = await fn();
      if (entry.count) entry.last = today;
      else entry.issue = "No matching metadata";
    } catch (e) {
      entry.issue = clean(e.cause?.code || e.message).slice(0, 62);
    }
  };
  const tasks = feeds.map(([org, u]) => async () => {
    let url = "https://" + u;
    await check("Notices", org, url, async () => {
      let { items, more, count } = parseIndex(await request(url), url, org);
      if (!count) throw Error("No public index links");
      for (let next of more.slice(0, 6)) {
        await wait(650);
        try {
          items.push(...parseIndex(await request(next), next, org).items);
        } catch {}
      }
      notices.push(...items);
      return new Set(items.map((x) => x.url)).size;
    });
  });
  for (let [name, id] of Object.entries(portals)) {
    const url = "https://" + id + ".cbpt.cnki.net/portal";
    tasks.push(() =>
      check("Journals", name, url, async () => {
        const $ = load(await request(url)),
          items = [];
        if (!key($("title").text()).includes(key(name)))
          throw Error("Check journal landing page");
        $("a[href]").each((_, a) => {
          let link;
          try {
            link = new URL($(a).attr("href"), url);
          } catch {
            return;
          }
          const title = clean($(a).text());
          if (
            link.origin === new URL(url).origin &&
            /article|abstract|detail|paper|doi/i.test(
              link.pathname + link.search,
            ) &&
            title.length >= 9 &&
            title.length <= 170 &&
            !/下载|查看|须知|启事|投稿/.test(title)
          )
            items.push({ org: name, title, url: link.href });
        });
        toc.push(...items);
        return items.length;
      }),
    );
  }
  for (const [id, title, people, dt, num, description] of press) {
    if (!isbn(num)) throw Error(title + " ISBN");
    books.push({
      title,
      authors: people && people !== "*" ? people.split(" ") : [],
      editors:
        people === "*" ? ["高晓虹", "刘宏", "赵淑萍", "曾祥敏", "秦瑜明"] : [],
      publisher: "中国传媒大学出版社",
      date: dt,
      isbn: [num],
      description,
      lang: "zh",
      url: base + "Book/Details/" + id,
      source: "CUCP",
      kind: people === "*" ? "edited-book" : "book",
    });
  }
  for (const [name, url] of [
    ["中国传媒大学出版社", base],
    ["中国人民大学出版社", "https://www.crup.com.cn/"],
    ["北京大学出版社", "https://www.pup.cn/"],
    ["清华大学出版社", "https://www.tup.com.cn/"],
    ["复旦大学出版社", "https://www.fudanpress.com/"],
    ["Columbia University Press", "https://cup.columbia.edu/"],
    ["MIT Press", "https://mitpress.mit.edu/"],
    ["Hong Kong University Press", "https://hkupress.hku.hk/"],
  ]) {
    tasks.push(() =>
      check("Books", name, url, async () => {
        let $ = load(await request(url)),
          links = new Set(),
          n = 0;
        for (let a of $("a[href]")) {
          const title = clean($(a).attr("title") || $(a).text());
          let u;
          try {
            u = new URL($(a).attr("href"), url);
          } catch {
            continue;
          }
          if (
            u.origin !== new URL(url).origin ||
            u.href === url ||
            !useful(title) ||
            title.length < 6 ||
            title.length > 180 ||
            links.has(u.href)
          )
            continue;
          links.add(u.href);
          if (links.size > 14) break;
          await wait(850);
          try {
            const doc = load(await request(u.href));
            doc("script,style").remove();
            let content = clean(doc("body").text());
            const num = isbn(content.match(/97[89](?:[-\s]?\d){10}/)?.[0]),
              dt =
                extractDate(content) ||
                content.match(/20\d\d-(?:0[1-9]|1[0-2])\b/)?.[0];
            if (
              !num ||
              !dt ||
              !key(doc("title").text() + doc("h1,h2,h3,h5").text()).includes(
                key(title),
              )
            )
              continue;
            books.push({
              title,
              date: dt,
              isbn: [num],
              authors: [],
              editors: [],
              publisher: name,
              source: "Press catalogue",
              url: u.href,
              lang: /[\u4e00-\u9fff]/.test(title) ? "zh" : "und",
              kind: "book",
            });
            n++;
          } catch {}
        }
        return n;
      }),
    );
  }
  const providers = async () => {
    const terms = [
      "Chinese journalism",
      "China digital media",
      "China social media",
      "Chinese political communication",
      "China propaganda",
      "China censorship",
      "China public opinion",
      "Chinese television",
      "China global media",
      "China communication",
      "中国 新闻传播",
      "中国 新媒体",
      "Chinese platforms",
      "China AI communication",
      "Chinese internet",
    ];
    for (let i = 0; i < terms.length; i++) {
      let q = terms[i],
        from = String(now.getUTCFullYear() - 3) + "-01-01",
        until = String(now.getUTCFullYear() + 2) + "-12-31";
      const url =
        "https://api.crossref.org/works?query.title=" +
        encodeURIComponent(q) +
        "&filter=type:book,type:monograph,type:edited-book,from-pub-date:" +
        from +
        ",until-pub-date:" +
        until +
        "&rows=90";
      await check("Books", "Crossref · " + q, url, async () => {
        const results = (await request(url, true)).message.items
          .map(crossBook)
          .filter(Boolean);
        books.push(...results);
        return results.length;
      });
      await wait(1000);
    }
    for (let q of [
      "中国新闻传播",
      "中国社交媒体",
      "中国数字出版",
      "Chinese journalism",
      "China media",
    ]) {
      const url =
        "https://www.googleapis.com/books/v1/volumes?printType=books&maxResults=35&orderBy=newest&q=" +
        encodeURIComponent(q);
      await check("Books", "Google Books · " + q, url, async () => {
        let r = await request(url, true),
          results = (r.items || []).map(googleBook).filter(Boolean);
        books.push(...results);
        return results.length;
      });
      await wait(1300);
    }
  };
  const work = async () => {
    while (tasks.length) await tasks.shift()();
  };
  await Promise.all([providers(), ...Array.from({ length: 7 }, work)]);
  const merge = (records, old) => {
    let map = new Map();
    for (let v of old)
      if (now - Date.parse(v.last) < 120 * day) map.set(v.url, v);
    for (let v of records)
      map.set(v.url, {
        ...v,
        seen: map.get(v.url)?.seen || today,
        last: today,
      });
    const seen = new Set();
    return [...map.values()]
      .sort((a, b) => (b.posted || b.seen).localeCompare(a.posted || a.seen))
      .filter((v) => {
        const k = v.org + key(v.title);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
  };
  let entries = coalesce([
    ...books.map((b) => ({ ...b, seen: today })),
    ...prior.books,
    ...(fs.existsSync('shelf.json') ? JSON.parse(fs.readFileSync('shelf.json')).books : []),
  ]);
  const res = {
    updated: today,
    notices: merge(
      notices,
      prior.notices.filter((a) => !irrelevant.test(a.title)),
    ),
    toc: merge(toc, prior.toc || []),
    books: entries,
    archive: prior.archive || {},
    checks: checks.sort((a, b) => a.name.localeCompare(b.name, "zh")),
  };
  if (!checks.some((x) => x.count)) throw Error("No source returned matches");
  fs.writeFileSync(file, JSON.stringify(res, null, 2) + "\n");
  console.log(
    res.updated,
    res.notices.length,
    res.books.length,
    res.toc.length,
    res.checks.filter((a) => a.count).length,
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await run();
