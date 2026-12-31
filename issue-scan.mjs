// Bounded, serial requests. A sample of a journal is not a completeness claim.
import fs from 'node:fs';
import {createJournalClient} from './journal-http.mjs';
import {due,failure,issueGroups,collectionGroups,journalRevisions} from './review-policy.mjs';
import LiveData from "./live-data.js";
const file="issue-index.json", now=Date.now(),client=createJournalClient();
const {journals,articles}=JSON.parse(fs.readFileSync("research.json"));
const visible=articles.filter(a=>!LiveData.paperReview(a)),collection=collectionGroups(visible),revision=journalRevisions(visible);
const previous=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)): {rows:[]};
const prior=new Map(previous.rows.map(r=>[r.id,r]));
const year=new Date(now).getUTCFullYear(),from=(year-1)+"-01-01",until=new Date(now).toISOString().slice(0,10);
const rows=journals.map(j=>({...prior.get(j.id),id:j.id,localRevision:revision.get(j.id)||'empty',local:collection.get(j.id)||[],name:j.name,home:j.home||"https://portal.issn.org/resource/ISSN/"+j.id}));
const candidates=rows.filter(r=>due(r,now)&&(!r.last||r.revision!==r.localRevision||Date.parse(r.last)<now-7*864e5||r.retry))
.sort((a,b)=>(a.attempt||'').localeCompare(b.attempt||''));
const cap=Number(process.argv[2]||16);
let i=0,errors=0,misses=0;
function write(){
 fs.writeFileSync(file+".next",JSON.stringify({asOf:new Date().toISOString(),rows}));
 fs.renameSync(file+".next",file);
}
for(const r of candidates.slice(0,cap)){
 if(Date.now()-now>30*60000||misses>=4)break;
 if(!/^\d{4}-\d{3}[0-9X]$/.test(r.id))continue;
 const url="https://api.crossref.org/journals/"+r.id+"/works?filter=type:journal-article,from-pub-date:"+from+",until-pub-date:"+until+"&select=DOI,ISSN,volume,issue,issued&sort=published&order=desc&rows=400";
 r.attempt=new Date().toISOString();
 try{
  const msg=(await client(url))?.message;
  if(!msg)throw Error("Unregistered or unavailable ISSN");
  if(!Array.isArray(msg.items)||!Number.isInteger(msg['total-results'])||(!msg.items.length&&msg['total-results']))throw Error("Invalid result");
  const groups=issueGroups(r.id,msg.items,visible);
  if(msg.items.length&&!groups.length)throw Error("No matching identifiers");
  Object.assign(r,{url,revision:r.localRevision,last:r.attempt,from,until,groups,returned:msg.items.length,total:msg['total-results']});
  delete r.retry;misses=0;
 }catch(e){
  errors++;r.retry=failure(r,e.name==="TimeoutError"?"Timeout":e.message);
  console.log(r.id,r.retry.reason);
  if(/429|longer pause|403/.test(e.message))break;
  if(!r.retry.manual)misses++;
 }
 if(++i%10===0){write();console.log(i,"processed",errors,"need another check")}
}
if(i||!previous.rows.length||errors||cap===0||rows.some(r=>prior.get(r.id)?.localRevision!==r.localRevision||JSON.stringify(prior.get(r.id)?.local)!==JSON.stringify(r.local)))write();
console.log("Journals",rows.length,"with comparisons",rows.filter(x=>x.last).length,"groups",rows.reduce((s,r)=>s+(r.groups?.length||0),0));
