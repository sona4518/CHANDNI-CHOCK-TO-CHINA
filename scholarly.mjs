import fs from "node:fs";
const file = "catalogue.json",
  old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {},
  day = new Date().toISOString().slice(0, 10);
const records = new Map((old.records || []).map((x) => [x.url, x])),
  checks = [];
const journal =
  /新闻|传播|报刊|传媒|新媒体|新闻学|电视|出版|社交媒体|舆论|舆情|国际传播|短视频|抖音|微信|微博|融媒体|数字媒体|编辑学|journalis|mass communication|newspapers?|television|propaganda|social media|news media|digital media|broadcast|media studies|public opinion|social networking|media coverage|online news|political communication|public diplomacy|media and communication|media research|weibo|wechat|douyin|tiktok|xiaohongshu|bilibili|internet censorship|press freedom|soft power|chinese media|china.s media|film industry/i;
const geo =
  /china\b|chinese\b|beijing|hong kong|shanghai|weibo|wechat|douyin|xiaohongshu|bilibili|中国|中华|中文|大陆|香港|抖音|微信|微博|新华社|人民日报/i;
const terms = [
  "新闻传播",
  "新闻学",
  "新媒体",
  "国际传播",
  "中国新闻",
  "新闻报道",
  "新闻媒体",
  "媒体融合",
  "融媒体",
  "舆论",
  "短视频",
  "社交媒体",
  "数字出版",
  "电视新闻",
  "传播学",
  "传媒",
  "舆情",
  "新闻史",
  "微信",
  "微博",
  "抖音",
  "网络传播",
  "数字媒体",
  "广播电视",
  "报刊",
  "新闻教育",
  "新闻采编",
  "China journalism",
  "Chinese social media",
  "Chinese news media",
  "WeChat",
  "Weibo",
  "Chinese journalism",
  "China propaganda",
  "China television",
  "China mass communication",
  "Chinese public opinion",
  "China media coverage",
  "China public diplomacy",
  "Chinese political communication",
  "Chinese digital media",
  "China soft power",
  "Hong Kong journalism",
  "China censorship",
  "Chinese newspapers",
  "China international communication",
  "Douyin",
  "Bilibili",
  "Xiaohongshu",
  "Chinese media studies",
];
const full = process.argv.includes("--history");
const tasks = [];
for (const book of [true, false])
  for (let q of terms) {
    let zh = /[\u3400-\u9fff]/.test(q);
    if (!full && terms.indexOf(q) % 4 !== Math.floor(Date.now() / 86400000) % 4)
      continue;
    tasks.push([book, q, zh]);
  }
const token = process.env.OPENALEX_API_KEY?.trim();
if(!token) console.log("::warning::Repository secret OPENALEX_API_KEY was not supplied to this job. Public results only.")
console.log(
  token
    ? "Authenticated mode requested"
    : "No OPENALEX_API_KEY supplied. Public first page only.",
);
let paid = false;
if(full && !token) {
 // Survey historical publication periods independently. No restricted pages.
 for(let y=2006; y<2026; y+=5)
 for(let q of terms)tasks.push([false,q,/[一-鿿]/.test(q),y])
}
function flush() {
  fs.writeFileSync(
    file,
    JSON.stringify({
      day,
      authenticatedRequest: Boolean(token),
      checks,
      records: [...records.values()].sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    }),
  );
}
for (let [book, q, zh, period] of tasks) {
  if (paid || checks.length >= 350) break;
  let cursor = "*";
  for (let p = 0; p < (full && token ? (book ? 3 : 8) : 1) && cursor; p++) {
    let url =
      "https://api.openalex.org/works?" +
      new URLSearchParams({
        filter:
          "type:" +
          (book ? "book" : "article") +
          ",title.search:" +
          q +
          (zh ? ",language:zh" : "") +
          ",from_publication_date:" +
          (full
            ? period ? period+"-01-01,to_publication_date:"+(period+4)+"-12-31" : "2006-01-01"
            : new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10)) +
          ",is_retracted:false",
        sort: "publication_date:desc",
        select:
          "id,display_name,publication_date,doi,language,authorships,primary_location,biblio,type",
        per_page: 100,
        ...(token ? { cursor, api_key: token } : {}),
      });
    let check = { q, book, period, page: p + 1, found: 0 };
    checks.push(check);
    try {
      let res = await fetch(url, { signal: AbortSignal.timeout(24000) });
      if (!res.ok) {
        if ([429, 401, 403].includes(res.status)) paid = true;
        throw Error("HTTP " + res.status);
      }
      let data = await res.json();
      cursor = data.meta.next_cursor;
      for (let x of data.results) {
        let title = x.display_name || "",
          src = x.primary_location?.source,
          org = src?.display_name || "",
          date = x.publication_date,
          link = x.doi || x.id;
        if (
          !date ||
          !/^https:\/\//.test(link) ||
          title.length < 5 ||
          title.length > 320 ||
          !journal.test(title) ||
          (!zh && !geo.test(title)) ||
          /vaccine|depression|patients?|nursing|surgery|clinical|medical|diabetes|addiction|mental health|medicine|clinical|psychosis|retracted|withdrawn|护理|临床|患者|治疗|医院|糖尿病|高血压|健康教育|医学教育|手术|病例/i.test(
            org + " " + title,
          )
        )
          continue;
        if (!book && (!src || src.type !== "journal" || !org)) continue;
        let authors = x.authorships
          .slice(0, 12)
          .map((t) => t.author.display_name)
          .filter(Boolean);
        let people = x.authorships
          .slice(0, 12)
          .filter((t) => t.author.orcid)
          .map((t) => [
            t.author.display_name,
            t.author.orcid,
            t.institutions[0]?.display_name || "",
          ]);
        records.set(link, {
          title,
          url: link,
          org: book ? src?.host_organization_name || org : org,
          issn: src?.issn_l,
          authors,
          people,
          date,
          issue: x.biblio?.issue,
          volume: x.biblio?.volume,
          lang: x.language,
          book,
          seen: records.get(link)?.seen || day,
          source: x.id,
        });
        check.found++;
      }
      if (data.results.length < 100) cursor = null;
    } catch (e) {
      check.failed = /^HTTP \d+$/.test(e.message)
        ? e.message
        : "Request failed";
      cursor = null;
    }
    if (checks.length % 8 === 1) {
      flush();
      console.log(checks.length, records.size, check.failed || "ok");
    }
    await new Promise((r) => setTimeout(r, 310));
  }
}
flush();
console.log("OpenAlex", records.size, checks.length);

if (!checks.some((x) => x.found))
  throw Error("No matching OpenAlex results, inspect status codes");
