import fs from "node:fs";
import { createJournalClient, journalQueue } from "./journal-http.mjs";
const crossref = createJournalClient();

const j = JSON.parse(fs.readFileSync("journals.json"));
const delay = (n) => new Promise((r) => setTimeout(r, n));
const batches = [];
const old=fs.existsSync("research.json")?JSON.parse(fs.readFileSync("research.json")):{articles:[]};
const previous = new Set(old.articles.map(a=>a.journal));
async function get(url, xml = false) {
  if (String(url).startsWith("https://api.crossref.org/")) return crossref(url, xml);
  for (let n = 0; n < 3; n++) {
    try {
      const r = await fetch(url, {
        signal: AbortSignal.timeout(15000),
        headers: { "User-Agent": "CCTC/1.2 (research monitor)" },
      });
      if (r.status === 404) return null;
      if (!r.ok) throw Error(String(r.status));
      return xml ? await r.text() : await r.json();
    } catch (e) {
      if (n === 2) throw e;
      await delay(1200 * 2 ** n);
    }
  }
}
const from = new Date(
  Date.now() - (fs.existsSync("research.json") ? 45 : 730) * 86400000,
)
  .toISOString()
  .slice(0, 10);
const retryOnly=process.argv.includes("--targeted");
const failed=new Set((old.journals||[]).filter(t=>t.status?.startsWith("Retry · ")).map(t=>t.id));
const pending = journalQueue(retryOnly ? j.filter(t=>failed.has(t.id)) : j,old.journals,Date.now,retryOnly ? 360000 : undefined);
async function worker() {
  for (let entry; (entry=pending.take());) {
    const { id, scope } = entry;
    if (!previous.has(id))
      entry.since = new Date(Date.now() - 730 * 86400000)
        .toISOString()
        .slice(0, 10);
    let data = [],
      error = "",
      meta,
      provider;
    try {
      if (scope === "Chinese language") {
        provider = "OpenAlex";
        const doc = await get(
          "https://api.openalex.org/works?filter=primary_location.source.issn:" +
            id +
            "&sort=publication_date:desc&per_page=50",
        );
        if (!Array.isArray(doc?.results)) throw Error("No metadata");
        data = doc.results;
      } else {
        provider = "Crossref";
        const url = "https://api.crossref.org/journals/" + id;
        meta = (await get(url))?.message;
        if (!meta?.title) throw Error("Check ISSN");
        data = (
          await get(
            url +
              "/works?filter=type:journal-article,until-pub-date:" +
              new Date().toISOString().slice(0, 10) +
              ",from-pub-date:" +
              (entry.since || from) +
              "&sort=published&order=desc&rows=100" +
              (scope === "International" ? "&query=China" : ""),
          )
        )?.message?.items;
        if (!Array.isArray(data)) throw Error("No metadata");
      }
    } catch (e) {
      error = e.message;
      data = [];
    }
    console.log(
      id,
      meta?.title || data[0]?.primary_location?.source?.display_name,
      data.length,
      error,
    );
    batches.push({
      id,
      data,
      error,
      meta: meta && { title: meta.title, issns: meta.ISSN },
      provider,
    });
    await delay(950);
  }
}
await Promise.all([worker(), worker()]);

const deferred=pending.remaining();
if(deferred.length && !retryOnly){
  console.warn("::warning::Time reserved for other collections. Journals carried forward:",deferred.length);
  batches.push(...deferred);
}
import { extra } from "./adapters.mjs";
if(!retryOnly)batches.push(...(await extra(get)));
if(retryOnly && !batches.length)throw Error("No journals marked for retry");
fs.writeFileSync("research.tmp", JSON.stringify(batches));
