import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {applyWatch,loadWatch,mergeNotices} from "./notice-index.mjs";
import Trust from './trust.js';
const read=name=>JSON.parse(fs.readFileSync(name+'.json','utf8'));
const previous=fs.existsSync("watch.json")?read("watch"):{};
const now=new Date().toISOString(),sources=[],research=read('research'),windows=read('windows');
const known=new Map((previous.sources||[]).map(s=>[s.id,s]));
function record(group,id,name,url,attempt,last,result,material,problem=false,schedule="05:35"){
 id=group+"|"+id;
 const old=known.get(id);
 const fingerprint=material!=null?createHash("sha256").update(JSON.stringify(material)).digest('hex').slice(0,24):null;
 const changed=last&&old?.hash&&fingerprint&&fingerprint!==old.hash?last:old?.changed;
 sources.push({group,id,name,url,attempt,last:last||old?.last||"",result,problem,hash:fingerprint||old?.hash,changed,schedule});
}
for(const p of read('portals')){
 const valid=p.read>0&&['Matched','No match'].includes(p.state);
 const last=valid?p.date:p.history?.filter(x=>['Matched','No match'].includes(x.state)).at(-1)?.date;
 record("Campus",p.ror,p.org,p.url,p.date,last,p.state,valid?p.notices.map(x=>x.url).sort():null,!valid)
}
const updates=read("updates");
for(const name of new Set([...Object.keys(updates.checks),...updates.failed])){
 const failed=updates.failed.includes(name);
 const entries=updates.items.filter(x=>x.org===name);
 record("News",name,name,entries[0]?.url||"",updates.attemptedAt,updates.checks[name],failed?"Retrieval failed":entries.length+" notices",failed?null:entries.map(x=>[x.url,x.title,x.date]).sort(),failed,"hourly");
}
for(const x of windows){record('Funding',x.url,x.org,x.url,x.attemptedAt,x.confirmedAt||x.checked,x.issue||(x.changed?'Source changed':x.unavailable?'Unavailable':'Checked'),x.changed||x.unavailable?null:x.hash,!!(x.changed||x.unavailable),"hourly");
 const target=sources.at(-1);target.retry=x.retry;target.changes=x.changes;target.review=x.changed===true;
}
for(const [name,items] of [['Discovery',read('discovery').checks],['Field',read('field').checks]]){
 for(const x of items){
   const error=x.error||x.issue||x.state&&!['Matched','No match','OK'].includes(x.state);
   record(name,(x.group||x.kind)+x.url,x.name||x.kind||x.url,x.url,x.attempted||x.date,x.last,
     String(x.error||x.state||x.issue||((x.count??x.found??0)+" results")).slice(0,96),null,!!error,"01:20");
 }
}
const byJournal=new Map();
for(const a of research.articles){const rows=byJournal.get(a.journal)||[];rows.push(a.id);byJournal.set(a.journal,rows)}
for(const j of research.journals){
 const issue=!!j.fallback||!j.status||/Retry|Review|unavailable|failed/i.test(j.status);
 const stamp=j.attemptedAt;
 record("Journal",j.id,j.name,j.home||"https://portal.issn.org/resource/ISSN/"+j.id,stamp,
   j.successAt||(!issue?stamp:null),j.fallback?.url?"Partial · "+j.fallback.primary+" failed · "+j.status:j.status||"Unknown",issue?null:(byJournal.get(j.id)||[]).sort(),issue,"01:20");
}
const claims=read('deadline-claims');
const conflicts=Trust.conflicts([...claims,...windows.flatMap(s=>s.calls.map(c=>({...c,url:s.url,org:s.org})))]);
const papers=previous.papers||{};
const ids=[...new Set(research.articles.map(a=>Trust.key(a.doi)).filter(d=>/^10\.\d{4,9}\/\S+$/.test(d)))];
const queue=Trust.crossrefQueue(ids,papers,now);
queue.sort((a,b)=>Number(!!papers[a]?.checked)-Number(!!papers[b]?.checked)||(papers[a]?.attempt||'').localeCompare(papers[b]?.attempt||''));
let failures=0,checked=0,misses=0;
const sourceOnly=process.argv.includes("--sources-only");
const max=sourceOnly?0:Number(process.argv[2]??queue.length);
for(let i=0;i<Math.min(max,queue.length);i+=16){
 const batch=queue.slice(i,Math.min(i+16,max));
 const url=new URL("https://api.crossref.org/works");
 url.searchParams.set("filter",batch.map(doi=>"doi:"+doi).join(","));
 url.searchParams.set("rows","16");
 let results=new Map(),throttled=false,received=false;
 try{
   const response=await fetch(url,{signal:AbortSignal.timeout(16000),headers:{"User-Agent":"CCTC-Metadata/1.15 (https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA)"}});
   throttled=response.status===429;
   if(!response.ok)throw Error(response.status);
   const data=await response.json();
   for(const item of data.message.items)results.set(Trust.key(item.DOI),item);
   received=true;
 }catch(e){console.warn("Crossref batch",i,e.message)}
 for(const doi of batch){
   const item=results.get(doi),prior=papers[doi]||{};
   if(item){checked++;const notes=Trust.updates(item);
     const retained=mergeNotices(prior.notes||[],notes,now);
     papers[doi]={...prior,attempt:now,checked:now,failed:false,notes:retained,recheck:retained.some(n=>n.source==="Crossref"&&!notes.some(t=>t.type===n.type&&t.doi===n.doi))};
   }else{failures++;papers[doi]={...prior,attempt:now,failed:true}}
 }
 misses=received?0:misses+1;
 if(throttled||misses>=5)break;
 await new Promise(r=>setTimeout(r,1200));
}
let archive=previous.archive;
if(!sourceOnly)try{
 const report=await loadWatch(new Set(ids));
 archive=applyWatch(papers,ids,report,now);
 console.log("Retraction Watch",archive);
}catch(e){
 archive={...archive,attempt:now,failed:true};
 console.warn("::warning::Archive comparison failed. Earlier evidence kept.",e.message);
}
const titles=Object.fromEntries(research.articles.filter(a=>a.doi&&papers[Trust.key(a.doi)]?.notes?.length).map(a=>[Trust.key(a.doi),a.title]));
const snapshot={asOf:now,sources,conflicts,papers,archive,titles};
if(ids.length&&max>0&&misses&&!checked)console.warn("::warning::Crossref unavailable. Keeping earlier confirmations.");
fs.writeFileSync("watch.json",JSON.stringify(snapshot));
console.log({sources:sources.length,conflicts:conflicts.length,checked,failures,otherRegistries:ids.length-queue.length,notices:Object.values(papers).filter(x=>x.notes?.length).length});