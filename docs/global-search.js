importScripts("live-data.js");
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
 return {rows,saved:result.saved};
}
let latest,loaded=Date.now();
onmessage=async({data:{terms,id}})=>{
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