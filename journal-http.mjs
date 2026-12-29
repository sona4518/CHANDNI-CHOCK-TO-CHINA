// Crossref public filters permit one in flight. Keep the slot through body reads.
// https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication/
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

function retryDelay(value, now, attempt) {
  const fallback = 2500 * (2 ** attempt);
  if (!value) return fallback;
  const ms = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now;
  return Number.isFinite(ms) ? Math.max(fallback, ms) : fallback;
}

export function createJournalClient({ request = fetch, sleep = pause, now = Date.now } = {}) {
  let tail = Promise.resolve();
  let next = 0;
  async function query(url, xml) {
    for (let attempt = 0; ; attempt++) {
      const wait = next - now();
      // Defer the remaining queries to a later run for a long server hold.
      if (wait > 90000) throw Error("Source requested a longer pause");
      if (wait > 0) await sleep(wait);
      next = now() + 1100;
      let retry = true;
      try {
        const response = await request(url, {
          signal: AbortSignal.timeout(attempt===2 ? 42000 : 22000),
          headers: { "User-Agent": "CCTC/1.12 (+https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA)" },
        });
        if (response.ok) return await (xml ? response.text() : response.json());
        retry = [408, 429, 500, 502, 503, 504].includes(response.status);
        if (retry) next = Math.max(next, now() + retryDelay(response.headers.get("retry-after"), now(), attempt));
        await response.body?.cancel();
        if (response.status === 404) return null;
        throw Error(String(response.status));
      } catch (err) {
        if (!retry || attempt === 2) throw err;
        next = Math.max(next, now() + 2500 * (2 ** attempt));
      }
    }
  }

  return (url, xml = false) => {
    const result = tail.then(() => query(url, xml));
    tail = result.catch(() => {});
    return result;
  };
}

// Reserve time for the book, notice, archive and publication stages. A deferred
// journal gets the next run's first available slot, even after a long outage.
export const deferredJournal = "Deferred to next collection";
export function journalQueue(entries,prior=[],now=Date.now,budgetMs=55*60000){
  const end=now()+budgetMs;
  const deferred=new Set(prior.filter(x=>x.status?.startsWith("Retry · "+deferredJournal)).map(x=>x.id));
  const pending=[...entries.filter(x=>deferred.has(x.id)),...entries.filter(x=>!deferred.has(x.id))];
  return {
    take:()=>now()<end?pending.shift():undefined,
    remaining:()=>pending.map(x=>({
      id:x.id,data:[],error:deferredJournal,
      provider:x.scope==="Chinese language"?"OpenAlex":"Crossref"
    }))
  };
}

// Use one date-bounded request for up to six previously indexed international
// journals. A partial page or an ambiguous journal goes back to the individual
// queue. Never assign the results of one ISSN to another by title alone.
export function journalBatchURL(entries,from,until){
  if(!entries.length || entries.length>6 || new Set(entries.map(x=>x.id)).size!==entries.length ||
    entries.some(x=>x.scope!=="International" || !/^\d{4}-\d{3}[0-9X]$/.test(x.id)))throw Error("Invalid journal group");
  return "https://api.crossref.org/works?filter="+entries.map(x=>"issn:"+x.id).join(",")+
    ",type:journal-article,until-pub-date:"+until+",from-pub-date:"+from+
    "&sort=published&order=desc&rows=100&query=China";
}

const serialTitle=s=>s.normalize("NFKC").toLowerCase().replace(/&amp;/g,"&").replace(/[^\p{L}\p{N}]/gu,"");
export function partitionJournals(entries,message){
  const items=message?.items;
  if(!Array.isArray(items) || items.length>100 || message["total-results"]!==items.length)
    throw Error("Incomplete journal response");
  const rows=new Map(entries.map(x=>[x.id,{id:x.id,data:[],provider:"Crossref"}]));
  for(const item of items){
    const title=item?.["container-title"]?.[0];
    const matches=entries.filter(x=>Array.isArray(item?.ISSN)&&item.ISSN.includes(x.id));
    if(matches.length!==1||!title||item.type!=="journal-article"||
        serialTitle(matches[0].name)!==serialTitle(title))
      throw Error("Uncertain journal identity");
    const entry=matches[0],row=rows.get(entry.id);
    row.meta={title:entry.name,issns:item.ISSN};
    row.data.push(item);
  }
  return [...rows.values()];
}
