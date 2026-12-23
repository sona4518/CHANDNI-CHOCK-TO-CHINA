import fs from "node:fs";
import { createJournalClient } from "./journal-http.mjs";
const get = createJournalClient();
import { classify } from "./scholar.ts";
import { createHash } from "node:crypto";
const r = JSON.parse(fs.readFileSync("research.json")),
  journals = JSON.parse(fs.readFileSync("journals.json")),
  now = new Date().toISOString(),
  seen = new Set(
    r.articles
      .flatMap((x) => [x.doi, x.url, x.title.toLowerCase()])
      .filter(Boolean),
  );
const add = (
  title,
  authors,
  url,
  date,
  journal,
  source,
  doi = "",
  volume = "",
  issue = "",
  pages = "",
  lang = "zh",
) => {
  if (
    !title ||
    !date ||
    !journal ||
    seen.has(url) ||
    seen.has(title.toLowerCase()) ||
    seen.has(doi) ||
    !/^https:\/\//.test(url) ||
    date > now.slice(0, 10)
  )
    return;
  let id = createHash("sha256")
    .update(doi || url)
    .digest("hex")
    .slice(0, 32);
  r.articles.push({
    title,
    authors,
    url,
    date,
    journal,
    source,
    doi,
    volume,
    issue,
    pages,
    lang,
    id,
    abstract: "",
    pdf: "",
    external: url,
    oa: false,
    ...classify(title, ""),
    added: now,
  });
  seen.add(url);
  seen.add(title.toLowerCase());
  if (doi) seen.add(doi);
};
let before = r.articles.length;
for (let [title, authors, pg] of [
  ["2025年中国的传播学研究", ["《国际新闻界》传播学年度综述课题组"], "25-49"],
  [
    "直面“数智化生存”：2025年新媒体与智能传播研究综述",
    ["苏涛", "彭兰"],
    "50-68",
  ],
])
  add(
    title,
    authors,
    "https://cjjc.ruc.edu.cn/CN/Y2026/V48/I1/" + pg.split("-")[0],
    "2026-01-01",
    "1002-5685",
    "Publisher",
    "",
    "48",
    "1",
    pg,
  );
const retry = process.argv.includes("--retry-failed");
const earlier = r.archive?.checks || [];
const checks = [];
for (const term of [
  "Chinese journalism",
  "China media",
  "China political communication",
  "Chinese social media",
  "China internet censorship",
  "WeChat China",
  "Weibo news",
  "China global communication",
  "Chinese propaganda",
  "China digital platforms",
  "China public opinion",
  "China television",
  "China newspapers",
  "China broadcasting",
  "China artificial intelligence journalism",
  "China digital nationalism",
  "China public diplomacy",
  "Chinese media India",
  "Chinese mass communication",
  "China digital culture",
]) {
  const prior = earlier.find(x=>x.term===term);
  if(retry && prior && !prior.issue){checks.push(prior);continue;}
  let count = r.articles.length,
    issue = "";
  try {
    const res = await get(
      "https://api.crossref.org/works?filter=type:journal-article,from-pub-date:2010-01-01,until-pub-date:" +
        now.slice(0, 10) +
        "&query.title=" +
        encodeURIComponent(term) +
        "&rows=200",
    );
    if (!Array.isArray(res?.message?.items)) throw Error("No archive metadata");
    for (let x of res.message.items) {
      const name = x["container-title"]?.[0]?.replaceAll("&amp;", "&"),
        title = x.title?.[0],
        p = x.published?.["date-parts"]?.[0],
        doi = x.DOI?.toLowerCase();
      if (
        !p?.[0] ||
        !doi ||
        !name ||
        !title ||
        title.includes("<") ||
        /^(retracted|withdrawn|correction to|erratum)/i.test(title) ||
        !classify(title, "").relevance ||
        !/journalis|broadcast|television|media\b|weibo|wechat|platform|propaganda|public opinion|communication|press freedom|news|censorship|tiktok|douyin|digital culture|digital nationalism|public diplomacy/i.test(
          title,
        ) ||
        /medical|medicine|health|nursing|veterinary|surgery|engineering|chemistry|retract|conference proceedings/i.test(
          name + " " + title,
        )
      )
        continue;
      const issns = (x.ISSN || []).filter((i) => /^\d{4}-\d{3}[\dX]$/.test(i));
      let j = r.journals.find(
        (j) =>
          issns.some((i) => j.id === i || j.issns?.includes(i)) ||
          j.name.toLowerCase() === name.toLowerCase(),
      );
      if (
        !j &&
        journals.length < 500 &&
        issns.length &&
        /journalism|media|communication|china quarterly|china journal|china information|asian studies|chinese political|contemporary china|chinese studies|internet|digital culture/i.test(
          name,
        ) &&
        !/<|&lt;/.test(name)
      ) {
        let record = {
          id: issns[0],
          name,
          scope: "International",
          broad: true,
          index: "Crossref · candidate",
          home: "https://doi.org/" + doi,
        };
        journals.push(record);
        j = { ...record, issns, status: "Crossref · topic search" };
        r.journals.push(j);
      }
      if (j)
        add(
          title,
          (x.author || [])
            .map((a) => [a.given, a.family].filter(Boolean).join(" ") || a.name)
            .filter(Boolean),
          "https://doi.org/" + doi,
          [p[0], p[1] || 1, p[2] || 1]
            .map((i) => String(i).padStart(2, "0"))
            .join("-"),
          j.id,
          "Crossref",
          doi,
          x.volume,
          x.issue,
          x.page,
          x.language || "und",
        );
    }
  } catch (e) {
    issue = e.message;
  }
  checks.push({ term, issue, added: r.articles.length - count, attempted:now });
  await new Promise((res) => setTimeout(res, 1250));
}
console.log(
  "new records",
  r.articles.length - before,
  "journals",
  journals.length,
  checks.filter((x) => x.issue).length,
  "failed",
);
r.articles.sort((a, b) => b.date.localeCompare(a.date));
r.archive = retry ? { ...r.archive, retried: now, checks } : { date: now, checks };
fs.writeFileSync("research.json", JSON.stringify(r));
fs.writeFileSync("journals.json", JSON.stringify(journals, null, 2) + "\n");
