importScripts("live-data.js","offline-index.js");
// Index public records only, off the UI thread. Retry failed collections on the next query.
const files={research:{articles:"Articles",journals:"Journals"},field:{books:"Books",papers:"Articles",notes:"Notices"},discovery:{books:"Books",toc:"Journal issues",notices:"Notices"},catalogue:{records:"Articles"},supplement:{records:"Articles",books:"Books",additional:"Other research"},shelf:{books:"Books",records:"Articles"},updates16:{dossiers:"Dossiers",circulars:"Circulars"}};
const cache=new Map();
const clean=s=>s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
async function load(name,versions){
 const result=await LiveData.publicCopy(name,(await versions)[name],d=>Object.keys(files[name]).every(k=>
    k==="dossiers"?d?.dossiers&&typeof d.dossiers==="object":Array.isArray(d?.[k])));
 const data=result.data,rows=[];
 if(name==="updates16")data.dossiers=Object.entries(data.dossiers||{}).map(([url,d])=>({
    url,title:"Application dossier · "+new URL(url).hostname,info:Object.values(d.values||{}).join(" "),date:d.posted
 }));
 for(const [key,group] of Object.entries(files[name]))for(const x of data[key]||[]){
   if(group==="Articles"&&LiveData.paperReview(x))continue;
   const title=x.title||x.name,url=x.url||x.home||(x.doi&&"https://doi.org/"+x.doi);
   if(!title||!/^https?:\/\//i.test(url))continue;
   const org=x.org||x.publisher||x.scope||x.journal;
   const text=clean([title,org,x.authors,x.editors,x.issns,x.isbn,x.doi,x.date,x.abstract,x.info,x.description,x.subject,x.translatedTitle,x.keywords].join(" "));
   rows.push({text,group,title,url,org,date:x.posted||x.date});
 }
 return {rows,saved:result.saved,observed:result.at};
}
let latest,loaded=Date.now();
onmessage=async({data})=>{
 if(data.offline)return handleIndex(data);
 const {terms,id}=data;
 latest=id;
 if(Date.now()-loaded>900000){cache.clear();loaded=Date.now()}
 const errors=[],groups={},seen=new Set();
 const versions=LiveData.revisions();
 for(const name of Object.keys(files)){
   if(!cache.has(name))cache.set(name,load(name,versions));
   try{
     const {rows,saved}=await cache.get(name);
     if(saved){cache.delete(name);errors.push(name+" (saved)")}
     if(latest!==id)return;
     for(const x of rows){
       if(!terms.every(t=>x.text.includes(t)))continue;
       const k=x.group+x.url+x.title;
       if(seen.has(k))continue;
       seen.add(k);
       (groups[x.group]??=[]).push({title:x.title,url:x.url,org:x.org,date:x.date});
     }
   }catch{cache.delete(name);errors.push(name)}
 }
 postMessage({id,groups,errors});
};
// An opt-in, text-only index. The worker holds no user library or search history.
// Replace the last good edition only after all collections have been validated.
const handleIndex=publicIndex(data=>postMessage(data),makeIndex);
async function makeIndex(){
 const versions=LiveData.revisions(),seen=new Set(),rows=[],sources={},saved=[];
 const keep=(group,title,url,org,date,detail)=>{
   if(!title||!url||!(url.startsWith("https://")||url.startsWith("http://")))return;
   const key=group+"|"+url+"|"+clean(title);
   if(seen.has(key))return;
   seen.add(key);rows.push({group,title,url,org,date,text:clean([title,org,date,detail].join(" "))});
 };
 // Overlap two reads at a time. Merge in the original order so a race
 // between sources cannot change the winning title, date or evidence.
 const names=["research","field","discovery","catalogue","supplement","shelf"];
 for(let i=0;i<names.length;i+=2){
   const batch=names.slice(i,i+2);
   postMessage({progress:"Indexing "+batch.join(" and ")+"…"});
   const parts=await Promise.allSettled(batch.map(name=>load(name,versions)));
   for(let j=0;j<batch.length;j++){
   if(parts[j].status==="rejected")throw parts[j].reason;
   const name=batch[j],part=parts[j].value;
   if(!part.rows.length)throw Error("Empty source");
   sources[name]=part.observed;
   if(part.saved)saved.push(name);
   for(const r of part.rows)if(["Books","Articles"].includes(r.group))
     keep(r.group,r.title,r.url,r.org,r.date,r.text.slice(0,700));
   }
 }
 postMessage({progress:"Checking funding and saving the index…"});
 const res=await fetch("windows.json",{cache:"no-cache",signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error("No admission records");
 const calls=await res.json();
 if(!LiveData.windows(calls))throw Error("Unrecognised application data");
 sources.windows=LiveData.time("windows",calls);
 for(const s of calls)for(const c of s.calls)keep("Funding",c.title,s.url,s.org,c.date,c.desc);
 for(const group of ["Articles","Books","Funding"])if(!rows.some(x=>x.group===group))throw Error("Missing group");
 return {rows,sources,saved,built:Date.now()};
}
