import { publicationTitle, retainByline } from "./publication-title.mjs";
import fs from "node:fs";
import { coalesce, crossBook } from "./discovery.mjs";
const file = "shelf.json",
  day = new Date().toISOString().slice(0, 10),
  history = process.argv.includes("--history");
let old = fs.existsSync(file)
  ? JSON.parse(fs.readFileSync(file))
  : { books: [], records: [] };
const books = [],
  records = new Map(old.records.map((x) => [x.url, x])),
  checks = [];
function flush() {
  fs.writeFileSync(
    file,
    JSON.stringify({
      day,
      checks,
      books: coalesce([...old.books, ...books]),
      records: [...records.values()],
    }),
  );
}
const topics =
  "journalism|news media|media|press|newspaper|broadcasting|television|social media|mass communication|international communication|political communication|propaganda|public opinion|soft power|public diplomacy|digital platforms|internet|digital media|film|digital culture|censorship|Weibo|WeChat|Douyin|TikTok|Xiaohongshu|Bilibili|digital nationalism|media education|news reporting|news discourse|global media|media coverage|media framing|media representation|media industry|media policy|media effects|media literacy|media convergence|media regulation|media systems|platform governance|state media|new media|online news|online discourse|media freedom|television news|foreign correspondents|journalists|public relations|platform labour|social networks|popular culture|cross cultural communication|digital journalism|social networking|communication studies|media and society|media history|media communication|news consumption|AI journalism|media diplomacy|cultural diplomacy".split(
    "|",
  );
const geo =
  /\b(china|chinese|beijing|hong kong|shanghai|weibo|wechat|douyin|xiaohongshu|bilibili|prc|sinophone|xinhua)\b|中国|中华|中国|微信|微博|抖音/i;
const topic =
  /journalis|newspaper|newsroom|\bnews\b|\bmedia\b|press freedom|broadcast|television|social network|censorship|propaganda|public opinion|wechat|weibo|douyin|bilibili|tiktok|xiaohongshu|digital culture|communication studies|mass communication|political communication|international communication|platform governance|public diplomacy|soft power|media literacy|digital nationalism|digital platforms?|public relations|新闻|传播|传媒|媒体|舆论|出版|报业/i;
const bad =
  /therapy|covid|vaccin|disease|infection|nursing|healthcare|clinical|medicine|medical|oncology|surgery|patients?|cellular|diabetes|addiction|depression|wireless|optical|satellite|engineering|physics|telecommunication|geology|bacteri|porous media|culture media|water|human resource management|^correction|^retract|^withdraw|proceedings|conference series/i;
const queries = [];
for (let book of [true, false]) {
  for (let q of [
    ...topics,
    ...(book
      ? [
          "新闻传播",
          "传播学",
          "网络舆情",
          "出版",
          "国际传播",
          "新闻史",
          "传媒",
          "中国新媒体",
          "广播电视",
          "舆论",
          "社交媒体",
          "融媒体",
          "中国新闻",
          "中国电视",
          "中国报业",
        ]
      : []),
  ]) {
    if (
      !history &&
      topics.indexOf(q) >= 0 &&
      topics.indexOf(q) % 5 !== Math.floor(Date.now() / 86400000) % 5
    )
      continue;
    const term = /[\u3400-\u9fff]/.test(q) ? q : "China Chinese " + q;
    queries.push({ book, term });
  }
}
for (let { book, term } of queries) {
  let log = { term, book, count: 0 };
  checks.push(log);
  let url =
    "https://api.crossref.org/works?" +
    new URLSearchParams({
      "query.title": term,
      filter:
        (book
          ? "type:book,type:edited-book,type:monograph"
          : "type:journal-article,until-pub-date:" + day) +
        ",from-pub-date:" +
        (history
          ? "2006-01-01"
          : new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10)),
      rows: history ? 500 : 100,
      select:
        "DOI,title,author,editor,ISBN,ISSN,container-title,published,volume,issue,page,publisher,type",
    });
  try {
    let res = await fetch(url, { signal: AbortSignal.timeout(25000) });
    if (!res.ok) {
      log.failed = res.status;
      if ([400, 401, 403, 429].includes(res.status)) {
        console.log((await res.text()).slice(0, 250));
        break;
      }
      continue;
    }
    for (let x of (await res.json()).message.items) {
      let title = publicationTitle(x.title?.[0]),
        org = x["container-title"]?.[0]?.replaceAll("&amp;", "&"),
        dt = x.published?.["date-parts"]?.[0],
        doi = x.DOI?.toLowerCase();
      if (
        !dt?.[0] ||
        !title ||
        title.length < 6 ||
        title.includes("<") ||
        bad.test(title + " " + (org || ""))
      )
        continue;
      if (book) {
        let b = crossBook({ ...x, title: [title] });
        if (b && b.publisher) {
          books.push({ ...b, seen: day });
          log.count++;
        }
      } else if (
        org &&
        doi &&
        geo.test(title) &&
        topic.test(title) &&
        x.ISSN?.length
      ) {
        let url = "https://doi.org/" + doi;
        records.set(url, retainByline(records.get(url), {
          title,
          url,
          org,
          issn: x.ISSN[0],
          date: dt.map((k) => String(k).padStart(2, "0")).join("-"),
          lang: x.language || "und",
          authors: (x.author || [])
            .slice(0, 12)
            .map((a) => [a.given, a.family].filter(Boolean).join(" ") || a.name)
            .filter(Boolean),
          volume: x.volume,
          issue: x.issue,
          seen: records.get(url)?.seen || day,
        }));
        log.count++;
      }
    }
  } catch (e) {
    log.failed = e.message;
  }
  if (checks.length % 10 === 1) {
    flush();
    console.log(checks.length, records.size, books.length);
  }
  await new Promise((r) => setTimeout(r, 1150));
}
flush();
console.log("done", records.size, books.length);
