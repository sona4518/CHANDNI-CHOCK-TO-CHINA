import fs from "node:fs";
import { createJournalClient, journalQueue, journalBatchURL, partitionJournals } from "./journal-http.mjs";
import {alternate} from "./journal-alternative.mjs";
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
const candidates=retryOnly ? j.filter(t=>failed.has(t.id)) : j;
const started=Date.now();
const budget=retryOnly?360000:55*60000;
// Keep the existing two-year, individual lookup for new journals. Reserve
// most of the time for individual retries when a provider is slow.
const grouped=candidates.filter(t=>previous.has(t.id)&&t.scope==="International");
const done=new Set();
let interrupted=0,alternatives=0;
for(let i=0;i<grouped.length && Date.now()-started<budget/3;i+=6){
  const entries=grouped.slice(i,i+6);
  if(entries.length<2)break;
  try{
    const url=journalBatchURL(entries,from,new Date().toISOString().slice(0,10));
    const response=await get(url);
    const rows=partitionJournals(entries,response?.message);
    const checkedAt=new Date().toISOString();
    for(const row of rows){
      batches.push({...row,checkedAt});
      done.add(row.id);
    }
    interrupted=0;
  }catch(error){
    console.warn("Individual journal check needed",entries.map(x=>x.id),error.message);
    if(++interrupted>=2)break;
  }
}
console.log("Journals checked in complete groups",done.size);
const pending = journalQueue(candidates.filter(t=>!done.has(t.id)),old.journals,Date.now,Math.max(0,budget-(Date.now()-started)));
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
      provider,fallback;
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
      // Limit the extra traffic when an entire provider is down. The retry
      // and main passes both share the existing provider pacing and clock.
      if(error!=="Check ISSN" && alternatives<12 && Date.now()-started<budget-75000){
        alternatives++;
        const attemptedAt=new Date().toISOString();
        fallback={primary:provider,problem:String(error).slice(0,90),attemptedAt,alternative:provider==="Crossref"?"OpenAlex":"Crossref"};
        try{
          const route=await alternate(entry,provider,get,entry.since||from,attemptedAt.slice(0,10));
          fallback.url=route.url;data=route.data;meta=route.meta;provider=route.provider;error="";
        }catch(reason){fallback.issue=String(reason.message).slice(0,90)}
      }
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
      checkedAt: new Date().toISOString(),
      meta: meta && { title: meta.title, issns: meta.ISSN },
      provider,fallback,
    });
    await delay(950);
  }
}
await Promise.all([worker(), worker()]);

// An empty search is distinct from an outage. Cross-check a rotating group
// against another public index, without replacing the primary result.
if(!retryOnly){
  const checked=new Map((old.journals||[]).map(j=>[j.id,j.additionalCheck?.checkedAt||""]));
  const entries=new Map(j.map(item=>[item.id,item]));
  const empty=batches.filter(b=>!b.error&&b.provider==="Crossref"&&!b.data.length&&entries.get(b.id)?.scope==="International");
  const rotate=Math.floor(Date.now()/86400000)*17%Math.max(empty.length,1);
  const group=empty.slice(rotate).concat(empty.slice(0,rotate)).sort((a,b)=>checked.get(a.id)?.localeCompare(checked.get(b.id)||"")||0);
  const deadline=Math.min(started+budget,Date.now()+150000);
  let failed=0;
  for(const item of group.slice(0,24)){
    if(Date.now()+10000>=deadline||failed>=2)break;
    try{
      const check=await alternate(entries.get(item.id),"Crossref",get,from,new Date().toISOString().slice(0,10));
      batches.push({id:item.id,provider:check.provider,checkedAt:new Date().toISOString(),supplement:true,data:check.data});
      failed=0;
    }catch(error){
      if(!/No confirmed alternative record/.test(error.message))failed++;
      console.warn("Supplementary journal check",item.id,error.message);
    }
    await delay(1150);
  }
}
const deferred=pending.remaining();
if(deferred.length && !retryOnly){
  console.warn("::warning::Time reserved for other collections. Journals carried forward:",deferred.length);
  batches.push(...deferred);
}
import { extra } from "./adapters.mjs";
if(!retryOnly)batches.push(...(await extra(get)));
if(retryOnly && !batches.length)throw Error("No journals marked for retry");
fs.writeFileSync("research.tmp", JSON.stringify(batches));
