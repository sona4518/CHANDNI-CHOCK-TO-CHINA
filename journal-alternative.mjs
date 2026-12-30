// Only for a failed metadata request, not a zero-result search or an identity mismatch.
import {reviewedTitle} from "./journal-titles.mjs";
const norm=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
const day=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
function identity(j,title,issns){
 if(!title||!Array.isArray(issns)||!issns.includes(j.id))return false;
 return [j.name,j.name.split(" · ")[0]].some(n=>norm(n)===norm(title))||!!reviewedTitle(j,{title,issns});
}
export async function alternate(j,primary,get,from,until){
 const id=j.id;
 if(!/^\d{4}-\d{3}[\dX]$/.test(id)||!day(from)||!day(until)||from>until)throw Error("Invalid journal window");
 if(primary==="Crossref"){
   const url="https://api.openalex.org/works?filter=primary_location.source.issn:"+id+
    ",type:article,from_publication_date:"+from+",to_publication_date:"+until+"&per_page=100&sort=publication_date:desc";
   const response=await get(url);
   if(!Array.isArray(response?.results))throw Error("Missing alternative response");
   const data=response.results.filter(r=>{
     const s=r.primary_location?.source;
     return r.type==="article"&&!r.is_retracted&&!r.is_paratext&&day(r.publication_date)&&r.publication_date>=from&&
       r.publication_date<=until&&identity(j,s?.display_name,s?.issn);
   });
   if(!data.length)throw Error("No confirmed alternative record");
   return {provider:"OpenAlex",url,data};
 }
 if(primary!=="OpenAlex")throw Error("Unknown primary");
 const base="https://api.crossref.org/journals/"+id;
 const meta=(await get(base))?.message;
 if(!identity(j,meta?.title,meta?.ISSN))throw Error("Review alternative ISSN");
 const url=base+"/works?filter=type:journal-article,from-pub-date:"+from+",until-pub-date:"+until+"&sort=published&order=desc&rows=100";
 const data=(await get(url))?.message?.items?.filter(r=>{
   const p=(r["published-online"]||r.published)?.["date-parts"]?.[0];
   const date=p?.map(n=>String(n).padStart(2,"0")).join("-");
   return r.type==="journal-article"&&!r["update-to"]?.length&&day(date)&&date>=from&&date<=until&&identity(j,r["container-title"]?.[0],r.ISSN);
 });
 if(!data?.length)throw Error("No confirmed alternative record");
 return {provider:"Crossref",url,data,meta};
}
