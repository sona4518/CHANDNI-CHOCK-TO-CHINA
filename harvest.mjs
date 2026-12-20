import { get, doi, unique, write, read, safeMessage } from "./acquire.mjs";
import { coalesce, crossBook } from "./discovery.mjs";
import { load } from "cheerio";
import { setTimeout as wait } from "node:timers/promises";
const history = process.argv.includes("--history"),
  day = new Date().toISOString().slice(0, 10),
  year = +day.slice(0, 4),
  since = new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10),
  file = "supplement.json",
  old = read(file),
  retryOnly = process.argv.includes("--retry-semantic"),
  checks = retryOnly
    ? old.checks.filter((x) => x.source !== "Semantic Scholar" || !x.failed)
    : [],
  pending = new Set(old.pendingSemantic || []),
  records = old.records || [],
  books = old.books || [],
  additional = old.additional || [],
  windows = old.windows || {};
const geo =
    /\b(chin(a|ese)|shanghai|beijing|hong kong|weibo|weixin|wechat|douyin|xiaohongshu|bilibili|xinhua|sinophone|PRC|CCTV)\b|中[国國]|新[华華]社|人民日[报報]|微信|抖音|微博|香港/i,
  media =
    /journalis|news(paper|room|feed)|\b(news|media|press|propaganda|censorship|weibo|wechat|douyin|bilibili|xiaohongshu|weixin|tiktok|television|broadcasting|microblogging|public diplomacy|public opinion|soft power|internet governance|digital platforms?|platform governance|media literacy|mass communication|political communication|international communication|communication studies|social networks?|online discourse)\b|新[闻聞]|[传傳]媒|媒[体體]|[舆輿][论論情]|[传傳]播[学學]|新媒[体體]|微博|微信|抖音|短[视視][频頻]|媒介|[报報][刊紙纸]|广[播播]|[电電][视視]/i,
  exclude =
    /\b(patients?|nursing|clinical|psychotherapy|diabetes|infant|vaccine|surgery|dentistry|addiction|drinking water|oncology|stroke|porous|biological|tumou?r|wireless|optical|culture media|soil|sediment|geology|otitis|mental health|medical|hospital|randomi[zs]ed|medicine|depression|cancer)\b|^correction\b|^retract|^withdraw|^front matter|^table of contents|^book reviews?|治疗|临床|患者|医院|护理|癌症|高血压|糖尿病|药物|医学|疫情防控/i;
const params = (base, values) => base + "?" + new URLSearchParams(values);
const names = (ar) =>
  (ar || [])
    .map((x) => x.name || [x.given, x.family].filter(Boolean).join(" "))
    .filter(Boolean)
    .slice(0, 12);
const english =
  "China journalism|Chinese social media|Chinese news media|China censorship|Weibo|WeChat|China television|Chinese digital platforms|China propaganda|Chinese public opinion|Hong Kong journalism|China international communication|Chinese newspapers|Chinese media studies|Douyin|China political communication|Chinese media industry|Chinese broadcasting|Chinese digital culture|China press freedom".split(
    "|",
  );
const chinese =
  "新闻传播|新闻学|传播学|传媒|新闻史|国际传播|媒体融合|舆论|中国新闻|新聞傳播|中國媒體|新闻报道|广播电视|新媒体|网络舆情|短视频|社交媒体|中国传媒|数字新闻|新闻教育".split(
    "|",
  );
function save() {
  const r = unique(records),
    b = coalesce(books),
    a = unique(additional);
  write(file, {
    day,
    pendingSemantic: [...pending],
    checks,
    windows,
    records: r,
    books: b,
    additional: a,
  });
  console.log(
    checks.length,
    "checks",
    r.length,
    "articles",
    b.length,
    "books",
    a.length,
    "other results",
  );
}
function add(x, check, kind = "article") {
  let t = String(x.title || "")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  if (
    t.length < 6 ||
    t.length > 360 ||
    /[<>]/.test(t) ||
    !media.test(t) ||
    (!geo.test(t) &&
      !(
        /[\u3400-\u9fff]/.test(t) &&
        media.test(t) &&
        chinese.some((k) => t.includes(k))
      )) ||
    exclude.test(t + " " + (x.org || "")) ||
    !/^https:\/\/[^\s]+$/.test(x.url) ||
    !/^(19|20)\d\d(?:-\d\d){0,2}$/.test(x.date || "")
  )
    return;
  if (kind === "article" && (!x.org || !x.authors?.length)) return;
  const row = { ...x, title: t, kind, source: check.source, seen: day };
  if (kind === "book") {
    if (!row.publisher) return;
    books.push(row);
  } else if (kind === "article") records.push(row);
  else additional.push(row);
  check.matched++;
}
let stopped = new Set();
async function run(source, q, url, parse, headers = {}, xml = false) {
  if (stopped.has(source)) return;
  const check = { source, q, attempts: 0, retrieved: 0, matched: 0 };
  checks.push(check);
  try {
    const r = await get(url, {
      headers: {
        "user-agent":
          "CCTCResearch/1.7 (+https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA)",
        ...headers,
      },
      attempts: 2,
      timeout: 26000,
      onAttempt: () => check.attempts++,
    });
    const rows = await parse(xml ? await r.text() : await r.json());
    if (!Array.isArray(rows)) throw Error("Malformed response");
    check.retrieved = rows.length;
    for (const x of rows) if (x) add(x, check, x.kind);
    return true;
  } catch (e) {
    check.failed = safeMessage(e);
    if (/429|403|401|400/.test(check.failed)) stopped.add(source);
  }
}
const doiUrl = (d) => (doi(d) ? "https://doi.org/" + doi(d) : "");
async function semantic(q) {
  const term = '"' + q + '"';
  return run(
    "Semantic Scholar",
    q,
    params("https://api.semanticscholar.org/graph/v1/paper/search/bulk", {
      query: term,
      fields:
        "title,authors,publicationDate,venue,year,externalIds,publicationTypes,isOpenAccess",
    }),
    (d) =>
      d.data.map((x) => ({
        title: x.title,
        org: x.venue,
        authors: names(x.authors),
        date: x.publicationDate || String(x.year),
        url:
          doiUrl(x.externalIds?.DOI) ||
          "https://www.semanticscholar.org/paper/" + x.paperId,
        kind: x.publicationTypes?.includes("JournalArticle")
          ? "article"
          : "Research lead",
        open: x.isOpenAccess,
      })),
    process.env.SEMANTIC_SCHOLAR_API_KEY
      ? { "x-api-key": process.env.SEMANTIC_SCHOLAR_API_KEY }
      : {},
  );
}
async function openServices(q) {
  const term = '"' + q + '"';
  await run(
    "Europe PMC",
    q,
    params("https://www.ebi.ac.uk/europepmc/webservices/rest/search", {
      query: "TITLE:" + term,
      format: "json",
      pageSize: 100,
    }),
    (d) =>
      d.resultList.result.map((x) => ({
        title: x.title,
        org: x.journalTitle,
        date: x.firstPublicationDate || x.pubYear,
        authors: (x.authorString || "").split(", ").filter(Boolean),
        url:
          doiUrl(x.doi) ||
          "https://europepmc.org/article/" + x.source + "/" + x.id,
      })),
  );
  await run(
    "DataCite",
    q,
    params("https://api.datacite.org/dois", {
      query: "titles.title:" + term,
      "page[size]": 100,
    }),
    (d) =>
      d.data.map(({ attributes: x }) => ({
        title: x.titles?.[0]?.title,
        org: x.publisher,
        date: String(x.publicationYear),
        authors: names(x.creators),
        url: doiUrl(x.doi),
        kind: x.types?.resourceTypeGeneral || "Dataset",
        lang: x.language,
      })),
  );
  await run(
    "DOAJ",
    q,
    "https://doaj.org/api/search/articles/" +
      encodeURIComponent("title:" + term) +
      "?pageSize=100",
    (d) =>
      d.results.map(({ bibjson: x }) => ({
        title: x.title,
        org: x.journal?.title,
        authors: names(x.author),
        date: String(x.year),
        url:
          doiUrl(x.identifier?.find((i) => i.type === "doi")?.id) ||
          x.link?.[0]?.url,
      })),
  );
  await run(
    "Open Library",
    q,
    params("https://openlibrary.org/search.json", {
      title: q,
      fields: "key,title,author_name,first_publish_year,publisher,language",
      limit: 75,
    }),
    (d) =>
      d.docs.map((x) => ({
        title: x.title,
        url: "https://openlibrary.org" + x.key,
        authors: x.author_name || [],
        editors: [],
        isbn: [],
        date: String(x.first_publish_year),
        publisher: x.publisher?.[0],
        kind: "book",
        lang:
          x.language?.length === 1
            ? { chi: "zh", zho: "zh", eng: "en" }[x.language[0]] ||
              x.language[0]
            : "und",
        description:
          "Work-level record. Check the edition, publisher and year in the catalogue.",
      })),
  );
  if (!chinese.includes(q)) {
    await run(
      "arXiv",
      q,
      params("https://export.arxiv.org/api/query", {
        search_query: "ti:" + term,
        max_results: 50,
      }),
      (raw) => {
        let $ = load(raw, { xml: true });
        if (!$("feed").length || $("entry title").first().text() === "Error")
          throw Error("Malformed response");
        return $("entry")
          .toArray()
          .map((e) => ({
            title: $(e).find("title").text(),
            date: $(e).find("published").text().slice(0, 10),
            url: $(e)
              .find("id")
              .text()
              .replace(/^http:/, "https:"),
            authors: $(e)
              .find("author name")
              .toArray()
              .map((n) => $(n).text()),
            org: "arXiv",
            kind: "Preprint",
          }));
      },
      {},
      true,
    );
    const ncbi = process.env.NCBI_API_KEY
      ? { api_key: process.env.NCBI_API_KEY }
      : {};
    const api = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/";
    let ids = [];
    await run(
      "PubMed search",
      q,
      params(api + "esearch.fcgi", {
        db: "pubmed",
        retmode: "json",
        term: term + "[Title]",
        retmax: 100,
        ...ncbi,
      }),
      (x) => {
        ids = x.esearchresult.idlist;
        return ids.map(() => null);
      },
    );
    if (ids.length) {
      await wait(500);
      await run(
        "PubMed",
        q,
        params(api + "esummary.fcgi", {
          db: "pubmed",
          retmode: "json",
          id: ids.join(","),
          ...ncbi,
        }),
        (x) =>
          x.result.uids
            .map((id) => x.result[id])
            .map((y) => ({
              title: y.title,
              org: y.fulljournalname,
              date: y.pubdate?.slice(0, 4),
              authors: names(y.authors),
              url:
                doiUrl(y.elocationid?.replace(/^doi: /, "")) ||
                "https://pubmed.ncbi.nlm.nih.gov/" + y.uid + "/",
            })),
      );
    }
  }
  if (process.env.ZENODO_ACCESS_TOKEN)
    await run(
      "Zenodo",
      q,
      params("https://zenodo.org/api/records", {
        q: "metadata.title:" + term,
        size: 50,
      }),
      (d) =>
        d.hits.hits.map(({ metadata: x, links: l }) => ({
          title: x.title,
          authors: names(x.creators),
          org: x.publisher || "Zenodo",
          url: doiUrl(x.doi) || l.self_html,
          date: x.publication_date,
          kind: "Repository",
        })),
      { Authorization: "Bearer " + process.env.ZENODO_ACCESS_TOKEN },
    );
}
async function crossref() {
  const years = history
    ? Array.from({ length: year - 1999 }, (_, i) => year - i)
    : [0];
  let n = 0;
  const tasks = [];
  for (const y of years)
    for (const term of english.concat(chinese)) {
      const book = chinese.includes(term) || english.indexOf(term) % 3 === 0;
      for (const b of book ? [true, false] : [false]) {
        const id = [y, term, b].join("|");
        if (!y && Math.floor(Date.now() / 864e5) % 4 !== n++ % 4) continue;
        if (
          y &&
          windows[id] &&
          Date.parse(day) - Date.parse(windows[id]) < 180 * 864e5
        )
          continue;
        tasks.push({ id, y, term, b });
      }
    }
  tasks.sort((a, b) => Number(b.b) - Number(a.b) || b.y - a.y);
  const partition = tasks.filter((t) => t.b),
    others = tasks.filter((t) => !t.b);
  for (
    let i = 0;
    i <
    Math.min(
      +(process.env.CCTC_CROSSREF_LIMIT || (history ? 240 : 30)),
      tasks.length,
    );
    i++
  ) {
    const task =
      i % 5 === 0
        ? partition.shift() || others.shift()
        : others.shift() || partition.shift();
    if (!task || stopped.has("Crossref")) break;
    const { id, y, term, b } = task;
    const search = {
      filter:
        (b
          ? "type:book,type:edited-book,type:monograph"
          : "type:journal-article") +
        ",from-pub-date:" +
        (y ? y + "-01-01" : since) +
        (!y ? "" : ",until-pub-date:" + y + "-12-31"),
      "query.title": term,
      rows: history ? 300 : 125,
      select:
        "DOI,title,author,editor,ISBN,ISSN,container-title,published,volume,issue,page,publisher,type",
    };
    if (process.env.CROSSREF_MAILTO)
      search.mailto = process.env.CROSSREF_MAILTO;
    const ok = await run(
      "Crossref",
      id,
      params("https://api.crossref.org/works", search),
      (d) =>
        d.message.items.map((x) => {
          if (b) {
            const v = crossBook(x);
            return v && { ...v, kind: "book", format: v.kind };
          }
          return {
            title: x.title?.[0],
            date: x.published?.["date-parts"]?.[0]
              ?.map((k) => String(k).padStart(2, "0"))
              .join("-"),
            url: doiUrl(x.DOI),
            org: x["container-title"]?.[0]?.replaceAll("&amp;", "&"),
            authors: names(x.author),
            issn: x.ISSN?.[0],
            volume: x.volume,
            issue: x.issue,
            lang: x.language,
          };
        }),
    );
    if (ok && y) windows[id] = day;
    if (i % 8 === 0) save();
    await wait(1250);
  }
}
await Promise.all([
  retryOnly ? null : crossref(),
  (async () => {
    const topics = [
      "Weibo",
      "WeChat",
      "Chinese journalism",
      "China propaganda",
      "新闻传播",
      "中国新闻",
      "Chinese media",
      "Douyin",
      "China censorship",
      "Hong Kong journalism",
      "Chinese social media",
      "中国传媒",
      "国际传播",
      "媒體研究",
      "中国电视",
      "中国新闻史",
    ];
    const current = topics.filter(
      (q, i) => history || i % 4 === Math.floor(Date.now() / 864e5) % 4,
    );
    const complete = new Set(
      checks.filter((x) => x.source === "Semantic Scholar").map((x) => x.q),
    );
    // A retry drains the saved queue. Only the scheduled run adds fresh topics.
      for (const q of retryOnly ? [] : current)
      if (!complete.has(q)) pending.add(q);
    for (const q of old.checks
      .filter((x) => x.source === "Semantic Scholar" && x.failed)
      .map((x) => x.q))
      pending.add(q);
    await Promise.all([
      (async () => {
        for (const q of [...pending]) {
          if (stopped.has("Semantic Scholar")) break;
          if (await semantic(q)) pending.delete(q);
          save();
          await wait(4200);
        }
      })(),
      (async () => {
        if (retryOnly) return;
        for (const q of current) {
          await openServices(q);
          save();
          await wait(3400);
        }
      })(),
    ]);
  })(),
]);
save();
if (!checks.some((c) => !c.failed && c.retrieved))
  throw Error("No source returned records");
