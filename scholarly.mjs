import { write, read, get, unique, safeMessage, budget } from "./acquire.mjs";
import fs from "node:fs";
const file = "catalogue.json",
  old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {},
  day = new Date().toISOString().slice(0, 10);
const records = new Map((old.records || []).map((x) => [x.url, x])),
  checks = [];
const journal =
  /新聞|傳播|媒體|輿論|新闻|传播|报刊|传媒|新媒体|新闻学|电视|出版|社交媒体|舆论|舆情|国际传播|短视频|抖音|微信|微博|融媒体|数字媒体|编辑学|journalis|mass communication|newspapers?|television|propaganda|social media|news media|digital media|broadcast|media studies|public opinion|social networking|media coverage|online news|political communication|public diplomacy|media and communication|media research|weibo|wechat|douyin|tiktok|xiaohongshu|bilibili|internet censorship|press freedom|soft power|chinese media|china.s media|film industry/i;
const geo =
  /china\b|chinese\b|beijing|hong kong|shanghai|weibo|wechat|douyin|xiaohongshu|bilibili|中國|臺灣|中国|中华|中文|大陆|香港|抖音|微信|微博|新华社|人民日报/i;
const terms = [
  "Chinese social media",
  "新聞傳播",
  "新聞學",
  "媒體研究",
  "社群媒體",
  "輿論",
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
const full = process.argv.includes("--history"),
  token = process.env.OPENALEX_API_KEY?.trim(),
  stateFile = "openalex-progress.json",
  state = read(stateFile, { streams: {} }),
  headers = token ? { Authorization: "Bearer " + token } : {},
  cap = Math.min(
    550,
    Math.max(1, Number(process.env.CCTC_PAGES || (full ? 210 : 32))),
  );
const from = Number(process.env.CCTC_FROM_YEAR || 2006),
  year = Number(day.slice(0, 4)),
  through = Number(process.env.CCTC_TO_YEAR || year);
if (
  !(
    Number.isInteger(from) &&
    from >= 1600 &&
    Number.isInteger(through) &&
    through <= year + 1 &&
    through >= from
  )
)
  throw Error("Invalid collection window");
const filters = [];
for (const [env, field, pattern] of [
  ["CCTC_AUTHOR", "author.id", /^A\d+$/],
  ["CCTC_INSTITUTION", "institutions.id", /^I\d+$/],
]) {
  const value = process.env[env];
  if (!value) continue;
  if (!pattern.test(value)) throw Error("Expected OpenAlex ID");
  filters.push(field + ":" + value);
}
let balance = 0,
  status = "public",
  stopped = false;
async function funds() {
  const r = await get("https://api.openalex.org/rate-limit", { headers });
  const v = await r.json();
  balance = budget(v.rate_limit);
  if (!balance) throw Error("Free allowance reserved");
  status = "verified";
}
if (token)
  try {
    await funds();
  } catch (e) {
    throw Error("OpenAlex access check failed. " + safeMessage(e));
  }
let tasks = [];
if (process.env.CCTC_BOOKS_ONLY === "1") {
  const bookQueries = [
    "新闻", "新聞", "传播学", "傳播學", "廣播", "广播", "媒介", "报刊", "報紙", "報業", "传媒产业", "传媒经济", "新闻采访", "新闻评论", "新闻写作", "新闻编辑", "新闻理论", "新闻伦理", "新闻教育", "新闻摄影", "新闻报道", "电视新闻", "广播新闻", "新闻事业", "新闻传播史", "新闻改革", "中国新闻年鉴", "媒体融合", "网络舆情", "网络舆论", "政治传播", "大众传播", "跨文化传播", "文化传播", "网络传播", "新媒体传播", "国际新闻", "对外传播", "国家形象传播", "影视传播", "数字出版", "出版史", "电视艺术", "电视节目", "短视频", "舆论引导", "广告传播", "传播理论", "传播研究", "中国报刊", "中国广播", "中国电影史", "中国纪录片", "人民日报", "新华社", "新闻自由", "报纸", "新闻记者", "新闻业务", "记者研究", "媒介素养", "融媒体", "互联网传播", "中国传媒大学", "香港新闻", "台湾新闻", "中国新闻史","中国传媒","中国广播电视","中国舆论","中国网络传播","中国国际传播","中国报业","中国出版史","中国新媒体","中国传播学","中国新闻传播","中国影视","中国社交媒体","微博","微信","抖音","China press history","Chinese journalism history","Chinese television","Chinese political communication","Chinese public opinion","Chinese digital culture","China platform governance","China global media","China media policy","Chinese social media","China propaganda","Chinese internet censorship","China broadcasting","China soft power","China public diplomacy"];
  for(const term of bookQueries) if(!terms.includes(term))terms.push(term);
}
const since = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10);
for (let i = 0; i < terms.length; i++)
  for (let book of [false, true]) {
    if (process.env.CCTC_BOOKS_ONLY === "1" && !book) continue;
    let q = terms[i],
      zh = /[一-鿿]/.test(q);
    if (!full && (i + Math.floor(Date.now() / 86400000)) % 4 !== 0) continue;
    const base = [
      "type:" + (book ? "book" : "article"),
      "title.search:" + q,
      ...(zh ? ["language:zh"] : []),
      ...filters,
      "is_retracted:false",
    ];
    let span = full ? (token ? through - from + 1 : 5) : through - from + 1;
    for (let y = from; y <= through; y += span) {
      const filter = [
        ...base,
        "from_publication_date:" + (full ? y + "-01-01" : since),
        ...(full
          ? [
              "to_publication_date:" +
                Math.min(through, y + span - 1) +
                "-12-31",
            ]
          : []),
      ].join(",");
      const progress =
        full && token ? (state.streams[filter] ||= { page: 0 }) : { page: 0 };
      if (
        progress.done &&
        Date.parse(day) - Date.parse(progress.done) < 30 * 864e5
      )
        continue;
      if (progress.done)
        Object.assign(progress, { page: 0, done: null, cursor: null });
      tasks.push({ q, book, zh, filter, progress });
    }
  }
tasks.sort((a, b) =>
  (a.progress.run || "").localeCompare(b.progress.run || ""),
);
function flush() {
  const rows = unique(
    [...records.values()].sort((a, b) => b.date.localeCompare(a.date)),
  );
  write(file, {
    day,
    authenticatedRequest: status === "verified",
    mode: full ? "history" : "recent",
    checks,
    records: rows,
  });
  if (full && token) write(stateFile, state);
}
let start = records.size;
while (!stopped && tasks.length && checks.length < cap) {
  let job = tasks.shift(),
    { book, q, zh, filter, progress } = job;
  for (
    let batch = 0;
    batch < (full && token ? 4 : 1) && checks.length < cap;
    batch++
  ) {
    const check = {
      q,
      book,
      page: progress.page + 1,
      found: 0,
      attempts: 0,
      period: filter.match(/from_publication_date:(\d+)/)[1],
    };
    checks.push(check);
    try {
      if (token && checks.length % 10 === 0) await funds();
      if (token && balance < 0.012) throw Error("Free allowance reserved");
      const url =
        "https://api.openalex.org/works?" +
        new URLSearchParams({
          filter,
          sort: "publication_date:desc",
          per_page: 100,
          select:
            "id,display_name,publication_date,doi,language,authorships,primary_location,biblio,type",
          ...(token ? { cursor: progress.cursor || "*" } : {}),
        });
      const res = await get(url, {
        headers,
        onAttempt: () => {
          if (token && check.attempts) balance -= 0.01;
          if (token && balance < 0.012) throw Error("Free allowance reserved");
          check.attempts++;
        },
      });
      const data = await res.json();
      if (!Array.isArray(data.results) || !data.meta)
        throw Error("Malformed response");
      check.retrieved = data.results.length;
      check.available = data.meta.count;
      balance -= Math.max(0.001, Number(data.meta.cost_usd) || 0.001);
      const before = records.size;
      for (let x of data.results) {
        let title = x.display_name || "",
          src = x.primary_location?.source,
          org = src?.display_name || "",
          date = x.publication_date,
          link = x.doi?.toLowerCase() || x.id;
        if (
          !/^\d{4}-\d\d-\d\d$/.test(date) ||
          !/^https:\/\//.test(link) ||
          title.length < 5 ||
          title.length > 320 ||
          !(journal.test(title) || (book && /媒介|報業|报纸|報紙|广播|廣播|媒体融合|电视节目|人民日報|人民日报|新华社|中国电影史|中国纪录片/.test(title))) ||
          (!zh && !geo.test(title)) ||
          /vaccine|depression|patients?|nursing|surgery|clinical|medical|diabetes|addiction|mental health|medicine|clinical|psychosis|retracted|withdrawn|护理|临床|患者|治疗|医院|糖尿病|高血压|健康教育|医学教育|手术|病例/i.test(
            org + " " + title,
          )
        )
          continue;
        if (!book && (!src || src.type !== "journal" || !org)) continue;
        let authors = (x.authorships || [])
          .slice(0, 12)
          .map((t) => t.author?.display_name)
          .filter(Boolean);
        let people = (x.authorships || [])
          .slice(0, 12)
          .filter((t) => t.author?.orcid)
          .map((t) => [
            t.author?.display_name,
            t.author?.orcid,
            t.institutions?.[0]?.display_name || "",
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

      check.new = records.size - before;
      check.duplicates = check.found - check.new;
      check.excluded = check.retrieved - check.found;
      const cursor = data.meta.next_cursor;
      if (
        cursor &&
        (typeof cursor !== "string" ||
          cursor.length > 8192 ||
          cursor === progress.cursor ||
          (token && cursor.includes(token)))
      )
        throw Error("Missing cursor");
      Object.assign(progress, {
        page: check.page,
        run: new Date().toISOString(),
        cursor: cursor || null,
      });
      if (!cursor || !data.results.length) {
        progress.done = day;
        break;
      }
      if (batch === 3) tasks.push(job);
    } catch (e) {
      check.failed = safeMessage(e);
      stopped = /429|401|403|allowance/.test(check.failed);
      if (check.failed === "HTTP 400" && progress.cursor)
        Object.assign(progress, { cursor: null, page: 0 });
      break;
    } finally {
      if (checks.length % 8 === 0) {
        flush();
        console.log(checks.length, records.size, check.failed || "OK");
      }
      await new Promise((r) => setTimeout(r, 550));
    }
  }
}
if (checks.length) flush();
console.log({
  status,
  pages: checks.length,
  next: checks.filter((x) => x.page > 1 && !x.failed).length,
  growth: records.size - start,
  errors: checks.filter((x) => x.failed).length,
});
if (checks.length && !checks.some((x) => Number.isInteger(x.retrieved)))
  throw Error("No successful responses, previous records retained");
