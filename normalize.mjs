import { audit } from "./editorial-check.mjs";
import { archiveMatches } from "./monitor-archive.mjs";
import { deferredJournal } from "./journal-http.mjs";
import { reviewedTitle } from "./journal-titles.mjs";
import { refine } from "./model.mjs";
import fs from "node:fs";
import { load } from "cheerio";
import { z } from "zod";
import { classify, doi, duplicate, norm } from "./scholar.ts";
import { createHash } from "node:crypto";
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
import { reviewedArticle, onlineDate, correctPublisherDate } from "./publication-review.mjs";
const archiveOnly=process.argv.includes("--archive-only");
const journals = read("journals.json"),
  batches = archiveOnly ? [] : read("research.tmp");
const old = fs.existsSync("research.json")
  ? read("research.json")
  : { articles: [], logs: [] };
const previousSources=new Map((old.journals||[]).map(j=>[j.id,j]));
for(const j of journals){
 const prior=previousSources.get(j.id);
 if(prior?.successAt)j.successAt=prior.successAt;
 if(prior?.attemptedAt)j.attemptedAt=prior.attemptedAt;
}
const targeted = process.argv.includes("--targeted");
const attempted = new Set(batches.map(b=>b.id));
if(targeted || archiveOnly){
  if(!old.journals?.length || (!archiveOnly && !batches.length) || batches.some(b=>!journals.some(j=>j.id===b.id)))
    throw Error("Targeted check requires an existing catalogue and known journals");
  const registry=new Map(old.journals.map(j=>[j.id,j]));
  for(const j of journals){
    const prior=registry.get(j.id);
    if(!prior || prior.name!==j.name)throw Error("Catalogue changed during retry");
    if(!attempted.has(j.id))Object.assign(j,prior);
  }
  if(registry.size!==journals.length)throw Error("Journal list changed during retry");
}
const time = new Date().toISOString();
const schema = z.object({
  title: z.string().trim().min(4).max(1000),
  authors: z.array(z.string().max(300)).max(150),
  abstract: z.string().max(30000),
  date: z.iso.date(),
  url: z.url().regex(/^https:\/\//),
  journal: z.string(),
  doi: z.string(),
  source: z.string(),
  pdf: z.string(),
  volume: z.string(),
  pages: z.string(),
  issue: z.string(),
  lang: z.string(),
  oa: z.boolean(),
  external: z.string(),
});
const safe = (u) => {
  try {
    const url = new URL(u);
    return /^https?:$/.test(url.protocol)
      ? url.href.replace(/^http:/, "https:")
      : "";
  } catch {
    return "";
  }
};
const text = (s) => (typeof s === "string" ? load(s).text().trim() : "");
const articles = [],
  seen = new Map();
function add(a) {
  if(!reviewedArticle(a.doi))return;
  a = correctPublisherDate(a);
  a.title = a.title.replace(/\s+/gu, " ").trim();
  if (/^(acknowledg(e)?ments?\b|reviewers\b)|\bISBN\b/i.test(a.title)) return;
  // The broad-journal check runs on incoming metadata below. Previously
  // collected archive entries can have a verified topic but no abstract.
  const keys = duplicate(a);
  const other = keys.map((k) => seen.get(k)).find(Boolean);
  if (other) {
    if (!other.abstract) other.abstract = a.abstract;
    return;
  }
  for (const key of keys) seen.set(key, a);
  articles.push(a);
}
const previous = new Map(
  old.articles.flatMap((a) => duplicate(a).map((k) => [k, a])),
);
// A historical supplement may span several windows per ISSN. Report those
// windows separately and preserve the primary collector's last observation.
const supplements=new Map();
for(const b of batches){
 if(!b.supplement||b.provider!=="OpenAlex")continue;
 const prev=supplements.get(b.id);
 supplements.set(b.id,{provider:b.provider,checkedAt:[prev?.checkedAt,b.checkedAt].filter(Boolean).sort().at(-1),records:(prev?.records||0)+b.data.length});
}
const primary=new Set(batches.filter(b=>!b.supplement).map(b=>b.id));
// Require explicit title evidence for the extra signals in multidisciplinary
// journals. A passing reference in an abstract is insufficient. International
// records also have to meet the independent geographic check below.
const mediaTitle = /\b(?:tiktok|twitter|xiaohongshu|rednote|bilibili|youtube|podcasts?|podcasting|live[ -]?stream(?:s|ing|ers?)?|bloggers?|zines?|cultural videos?|short[ -]form videos?|digital storytelling|data protection regimes?|online surveillance|algorithmic genres?|national image|communicative functions?|cross[ -]cultural dissemination|digital radio|op[ -]?eds?)\b|\b(?:gender[ ‑–-]based violence|disinformation|misinformation) online\b|小红书|小紅書|哔哩哔哩|短视频|短視頻|网络直播|網絡直播|播客/iu;
function ingest(b) {
  const j = journals.find((x) => x.id === b.id);
  if (!j) return;
  if(b.supplement && b.provider==="Publisher"){
    // A manually checked citation does not count as a successful collector run.
    if(targeted&&!primary.has(j.id))Object.assign(j,previousSources.get(j.id));
  }else if(b.supplement && b.provider==="OpenAlex"){
    if(targeted&&!primary.has(j.id))Object.assign(j,previousSources.get(j.id));
    j.additionalCheck=supplements.get(j.id);
  }else if (b.provider === "Crossref" || b.provider === "OpenAlex") {
    const prior=previousSources.get(j.id);
    if(b.error!==deferredJournal)j.attemptedAt=b.checkedAt||time;
    if(prior?.additionalCheck&&!supplements.has(j.id))j.additionalCheck=prior.additionalCheck;
    if(b.fallback)j.fallback=b.fallback;
    else if(b.error===deferredJournal&&prior?.fallback)j.fallback=prior.fallback;
    j.issns = b.meta?.issns || prior?.issns || [j.id];
    j.status = b.error
      ? "Retry · " + b.error
      : b.data.length
        ? b.provider + " · " + b.data.length + " records checked"
        : "No records returned";
    const verified = reviewedTitle(j,b.meta);
    if (verified) j.titleCheck=verified;
    else if(!b.meta?.title && prior?.titleCheck && prior.name===j.name)j.titleCheck=prior.titleCheck;
    else delete j.titleCheck;
    if (b.meta?.title && norm(j.name) !== norm(b.meta.title) && !verified) {
      j.status = "Review ISSN · " + b.meta.title;
      return;
    }
    if(!b.error)j.successAt=j.attemptedAt;
  } else if (b.provider !== "OpenAlex archive") j.status += " · " + b.provider + (b.error ? " unavailable" : "");
  for (const x of b.data) {
    try {
      let raw;
      if (b.provider === "Crossref") {
        if (
          x.type !== "journal-article" ||
          x.subtype === "book-review" ||
          x["update-to"]?.length
        )
          continue;
        const parts = (x["published-online"] || x.published)[
          "date-parts"
        ][0];
        const id = doi(x.DOI);
        if (!/^10\.\d{4,9}\/\S+/.test(id)) continue;
        raw = {
          title: id==="10.1179/tcr.2008.15.1.65" ? text(x.title[0]).replace("FilmHistoriography","Film Historiography") : text(x.title[0]),
          authors: (x.author || []).map(
            (a) => a.name || [a.given, a.family].filter(Boolean).join(" "),
          ),
          date: onlineDate(id, parts),
          abstract: text(x.abstract),
          doi: id,
          url: "https://doi.org/" + id,
          lang: x.language || "",
          oa:
            x.license?.some((l) => /creativecommons.org/.test(l.URL)) || false,
          volume: x.volume,
          issue: x.issue,
          pages: x.page,
        };
      } else if (b.provider === "OpenAlex") {
        if (x.is_retracted || !x.primary_location?.source?.issn?.includes(j.id))
          continue;
        const primary = x.primary_location.source.display_name;
        const expected = j.name.split(" · ")[0];
        if (
          primary &&
          !reviewedTitle(j, {title:primary,issns:x.primary_location.source.issn}) &&
          ![
            norm(expected),
            norm(j.name),
            ...(j.id === "1001-4314" ? ["bianjixuebao"] : []),
          ].includes(norm(primary))
        ) {
          j.successAt=previousSources.get(j.id)?.successAt;
          j.status = "Review ISSN · " + primary;
          continue;
        }
        const reviewed=reviewedTitle(j,{title:primary,issns:x.primary_location.source.issn});
        if(reviewed)j.titleCheck=reviewed;
        const words = [];
        for (const [w, positions] of Object.entries(
          x.abstract_inverted_index || {},
        ))
          for (const n of positions) if (n < 5000) words[n] = w;
        raw = {
          title: x.title,
          authors: x.authorships.map(
            (a) => a.raw_author_name || a.author.display_name,
          ),
          date: x.publication_date,
          abstract: words.join(" "),
          url: safe(x.doi || x.primary_location.landing_page_url || x.id),
          external: x.id,
          doi: doi(x.doi || ""),
          lang: x.language,
          oa: !!x.open_access?.is_oa,
          pdf: safe(x.best_oa_location?.pdf_url),
          volume: x.biblio?.volume,
          issue: x.biblio?.issue,
          pages: [x.biblio?.first_page, x.biblio?.last_page]
            .filter(Boolean)
            .join("-"),
        };
      } else raw = x;
      const parsed = schema.parse({
        ...raw,
        external: raw.external || "",
        journal: j.id,
        source: b.provider,
        pdf: safe(raw.pdf),
        doi: doi(raw.doi || ""),
        volume: raw.volume || "",
        issue: raw.issue || "",
        pages: raw.pages || "",
        lang:
          /[\u3400-\u9fff]/.test(raw.title) && j.scope === "Chinese language"
            ? "zh"
            : raw.lang || "und",
      });
      if (
        parsed.date > time.slice(0, 10) ||
        /^(book review|review of |corrigendum|editorial board|retraction|erratum|front matter|back matter|issue information|contents\b|obituary)/i.test(
          parsed.title,
        )
      )
        continue;
      const cls = classify(parsed.title, parsed.abstract);
      if (j.scope === "International" && !cls.relevance) continue;
      if (
        j.broad &&
        !mediaTitle.test(parsed.title) &&
        !/\b(?:multi|mass)?media\b|social network|journalis|communication|news|film|cinema|television|propaganda|weibo|wechat|douyin|broadcast|newspaper|censorship|internet|digital platform|short videos?|political information|strategic narratives?|otome games?|political discourse|wall writing|discourse analysis|digital framing|media coverage/i.test(
          parsed.title + " " + parsed.abstract,
        )
      )
        continue;
      const id = createHash("sha256")
        .update(
          parsed.doi || parsed.external || norm(parsed.title) + parsed.date,
        )
        .digest("hex")
        .slice(0, 32);
      const a = { ...parsed, id, ...cls, added: time };
      const orig = duplicate(a)
        .map((k) => previous.get(k))
        .find(Boolean);
      if (orig) {
        a.added = orig.added;
        a.id = orig.id;
        if(orig.archiveImport)a.archiveImport=true;
        if(orig.indexNote)a.indexNote=orig.indexNote;
      }
      add(a);
    } catch {
      j.rejected = (j.rejected || 0) + 1;
    }
  }
}
for (const batch of batches) ingest(batch);
for (const a of old.articles)
  if (journals.some((j) => j.id === a.journal)) add(a);
// Existing records take priority. Do not fabricate an online check for archival imports.
if (!targeted && fs.existsSync("catalogue.json")) {
  const catalogue=read("catalogue.json");
  const docs={catalogue,research:{articles}};
  for(const key of ["shelf","field","supplement","discovery"])
    if(fs.existsSync(key+".json"))docs[key]=read(key+".json");
  const held=new Set(audit(docs).review.map(r=>r.doi).filter(Boolean));
  const candidates=archiveMatches(journals,catalogue.records,time.slice(0,10));
  const count=articles.length;
  for (const batch of candidates) if(!held.has(batch.data[0].doi) && !seen.has(batch.data[0].doi)) ingest(batch);
  console.log("Additional archive articles:", articles.length-count);
}
if (!articles.length) throw Error("No valid records");
for (const a of articles) {
  delete a.inferred;
  Object.assign(a, classify(a.title, a.abstract || a.indexNote || ""));
}
refine(articles);
articles.sort(
  (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id),
);
const report = {
  time,
  added: articles.filter((a) => targeted ? a.added===time : a.added.slice(0, 10) === time.slice(0, 10))
    .length,
  checked: new Set(batches.filter(b=>b.error!==deferredJournal).map(b=>b.id)).size,
  deferred: batches.filter(b=>b.error===deferredJournal).length,
  ...(supplements.size?{supplemental:supplements.size}:{}),
  empty: journals.filter(j=>primary.has(j.id)?j.status?.startsWith("No records returned"):supplements.get(j.id)?.records===0).length,
  errors: journals.filter(
    (j) => primary.has(j.id) && !j.status?.startsWith("Retry · "+deferredJournal) &&
      (!j.status || /Retry|Review|unavailable|failed/i.test(j.status)),
  ).length,
};
if(!archiveOnly)console.log(
  report,
  articles.length,
  journals.filter((j) => j.status?.startsWith("Review")).map((j) => j.status),
);
fs.writeFileSync(
  "research.json",
  JSON.stringify({
    articles,
    journals,
    ...(old.archive ? { archive: old.archive } : {}),
    logs: archiveOnly ? old.logs : [
      report,
      ...old.logs.filter((x) => targeted || x.time.slice(0, 10) !== time.slice(0, 10)),
    ].slice(0, 60),
  }),
);
