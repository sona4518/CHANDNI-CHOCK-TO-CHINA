import {embeddedBrochure, reviewedAttachment} from "./attachment-review.mjs";
import editions from "./editions.js";
import fs from "node:fs";
import { load } from "cheerio";
import { spawnSync } from "node:child_process";
import { request } from "./campus-http.mjs";
const read = (f) => JSON.parse(fs.readFileSync(f + ".json")),
  out = "updates16";
const d = read("discovery"),
  f = read("field"),
  portals = read("portals");
const old = fs.existsSync(out + ".json") ? read(out) : {},
  day = new Date().toISOString().slice(0, 10);
const history = old.history||{};
const dossiers = old.dossiers || {},
  changes = old.changes || [],
  pdfs = new Map(
    (old.circulars || [])
      .filter((x) => x.url.startsWith("https:"))
      .map((x) => [x.url, x]),
  ),
  corrections = new Map(
    (old.corrections || []).map((x) => [x.url + x.target, x]),
  ),
  checks = [];
const entries = [
  ...new Map(
    [...d.notices, ...f.notes, ...portals.flatMap((p) => p.notices)].sort((a,b)=>String(a.posted||a.seen||"").localeCompare(String(b.posted||b.seen||""))).map(
      (x) => [x.url, x],
    ),
  ).values(),
];
const queue = new Map();
for (let x of entries) {
  const u = new URL(x.url);
  if (!/^https:$/.test(u.protocol) || !u.hostname.endsWith(".edu.cn")) continue;
  if (!queue.has(u.hostname)) queue.set(u.hostname, []);
  queue.get(u.hostname).push(x);
}
function flush() {
  fs.writeFileSync(
    out + ".json",
    JSON.stringify({
      day,
      dossiers,
      checks,
      changes, history,
      circulars: [...pdfs.values()],
      watch: old.watch,
      corrections: [...corrections.values()],
    }),
  );
}
function signals(content) {
  const lines = content
    .replace(/\s+/g, " ")
    .split(/(?<=[。；！？.])\s*/)
    .flatMap((s) => s.match(/.{1,180}/gu) || []);
  const results = {};
  for (let [k, re] of Object.entries({
    Funding: /学费|奖学金标准|元\/|生活费|tuition|stipend|allowance/i,
    Housing: /住宿费|住宿費|accommodation|housing/i,
    Stipend: /生活费|生活費|monthly allowance|stipend/i,
    Insurance: /insurance|医疗保险|醫療保險/i,
    Tuition: /学费|學費|tuition/i,
    Nationality: /国籍|國籍|non.chinese|citizenship|nationality/i,
    Degree: /学士|博士|硕士|碩士|degree|doctoral|master.s/i,
    Documents:
      /申请材料|申請材料|成绩单|推荐信|transcript|recommendation letter/i,
    Renewal: /年度评审|年度評審|annual review|renewal/i,
    Route: /申请流程|申请方式|申请系统|application portal|apply online/i,
    Restrictions: /不得|不能同时|不可同时|not eligible|other scholarships/i,
    Eligibility:
      /年龄|申请条件|学历要求|学位证书|eligible|age of|years old|bachelor.s degree/i,
    Language: /HSK|TOEFL|IELTS|语言要求/i,
    Deadline: /截止|延期|延长至|deadline|extended until/i,
  })) {
    let s = lines.find((l) => re.test(l));
    if (s) {
      const i = Math.max(0, s.search(re) - 24);
      results[k] = s.slice(i, i + 88).trim();
    }
  }
  return results;
}
const jobs = [...queue.values()];
async function worker() {
  while (jobs.length)
    for (let x of jobs.shift()) {
      let check = { url: x.url };
      checks.push(check);
      try {
        const u = new URL(x.url),
          page = await request(u, u.hostname),
          $ = load(page.text);
        let reviewed=null;
        let files = [...$("a[href]")].flatMap((a) => {
          try {
            const t = new URL($(a).attr("href"), page.url);
            if (t.protocol === "http:") t.protocol = "https:";
            return t.protocol === "https:" &&
              !t.username &&
              !t.password &&
              !t.port &&
              t.hostname === u.hostname &&
              /\.pdf$/i.test(t.pathname) &&
              !/(名单|个人信息|录取结果|winners|nominees)/i.test($(a).text())
              ? [t.href]
              : [];
          } catch {
            return [];
          }
        });
        const embedded = embeddedBrochure(x, $);
        if (embedded) files.unshift(embedded);
        if (page.bytes.subarray(0, 4).toString() === "%PDF") files = [x.url];
        for (let url of [...new Set(files)].slice(0, 3)) {
          const rec = {
            title: x.title,
            url,
            org: x.org,
            date: day,
            info: "PDF · manual review required",
          };
          try {
            const b =
              url === x.url
                ? page.bytes
                : (await request(new URL(url), u.hostname)).bytes;
            if (b.subarray(0, 4).toString() !== "%PDF") continue;
            const note=reviewedAttachment(x,url,b);
            if(note){
              reviewed=note;
              rec.info=note.Deadline+" · "+note.Funding+" · "+note.Degree;
              pdfs.set(url, rec);
              continue;
            }
            const o = spawnSync("python", ["-X", "utf8", "circular.py"], {
              input: b,
              encoding: "utf8",
              timeout: 70000,
            });
            if (o.status === 0 && o.stdout.trim())
              rec.info =
                "Check against original · " +
                (Object.values(signals(o.stdout)).join(" · ") ||
                  "No matching clauses");
          } catch {
            rec.info = "Check PDF at the university";
          }
          pdfs.set(url, rec);
        }
        if (files.includes(x.url)) {
          check.state = "PDF";
          continue;
        }
        $("script,style,nav,footer,header,noscript").remove();
        // The JXNU surrounding menu contains generic tuition, insurance and
        // other labels that do not describe this particular notice.
        const article = u.hostname === "laihua.jxnu.edu.cn" && $(".wp_articlecontent").length
          ? $(".wp_articlecontent") : $("body");
        const extracted = signals(article.text());
        // A new deadline in the notice itself needs fresh editorial comparison.
        const values = reviewed && !extracted.Deadline ? reviewed : extracted;
        if (!Object.keys(values).length) {
          check.state = "No clauses";
          continue;
        }
        let before = dossiers[x.url];
        if (
          before?.values.Deadline &&
          values.Deadline &&
          before.values.Deadline !== values.Deadline
        )
          changes.unshift({
            ...x,
            date: day,
            info:
              "Earlier (" +
              before.day +
              ") " +
              before.values.Deadline +
              " · Now " +
              values.Deadline,
          });
        const edition=editions.key(x);
        if(before&&(before.edition!==edition||JSON.stringify(before.values)!==JSON.stringify(values)))
          (history[x.url]??=[]).push(before);
        dossiers[x.url] = {
          edition,day,
          values,
          links: [...$('a[href^="https://mp.weixin.qq.com/s"]')]
            .slice(0, 3)
            .map((a) => ({
              label: "WeChat · open original",
              url: $(a).attr("href"),
            })),
        };
        check.state = "Read";
      } catch (e) {
        check.state = e.cause?.code || e.message;
      }
      if (checks.length % 8 === 0) flush();
    }
}
async function updates() {
  const records = new Map(
    [
      ...read("research").articles,
      ...read("shelf").records,
      ...read("supplement").records,
      ...read("catalogue").records,
    ].map((x) => [
      (x.doi || x.url.replace(/^https:\/\/doi.org\//, "")).toLowerCase(),
      x,
    ]),
  );
  for (let q of [
    "China media",
    "Chinese journalism",
    "WeChat",
    "Weibo",
    "Chinese social media",
    "新闻传播",
    "中国媒体",
    "Douyin",
    "TikTok",
    "China digital communication",
  ]) {
    const c = { q };
    checks.push(c);
    try {
      let r = await fetch(
        "https://api.crossref.org/works?" +
          new URLSearchParams({
            filter: "is-update:true",
            "query.title": q,
            rows: 500,
            select: "title,DOI,update-to",
            sort: "relevance",
          }),
        { signal: AbortSignal.timeout(30000) },
      );
      if (!r.ok) throw Error("HTTP " + r.status);
      let items = (await r.json()).message.items;
      c.found = items.length;
      for (let item of items)
        for (let v of item["update-to"] || []) {
          const target = v.DOI?.toLowerCase(),
            x = records.get(target);
          if (!x) continue;
          let url = "https://doi.org/" + item.DOI;
          corrections.set(url + target, {
            url,
            target,
            date: v.updated?.["date-time"]?.slice(0, 10),
            org: "Crossref · " + v.label,
            title: x.title,
            info: item.title?.[0],
            links: [{ url: x.url, label: "Original record" }],
          });
        }
    } catch (e) {
      c.state = e.message;
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
}
flush();
await Promise.all([updates(), ...Array.from({ length: 6 }, worker)]);
flush();
console.log(
  day,
  Object.keys(dossiers).length,
  "dossiers",
  pdfs.size,
  "PDFs",
  corrections.size,
  "updates",
  checks.filter((x) => x.q).map((x) => x.found || x.state),
);
