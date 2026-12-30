// Read-only search fallback for WebKit or browsers unable to reload a worker offline.
// A new edition is staged by a worker. A single IDB transaction publishes the complete edition.
function publicIndex(postMessage,makeIndex){
 const clean=s=>s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
 let edition,building=false,queued;
async function indexStore(kind,edition){
 const open=indexedDB.open("cctc-public-index",1);
 open.onupgradeneeded=()=>open.result.createObjectStore("editions");
 const db=await new Promise((resolve,reject)=>{
   open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error);
 });
 try{
   return await new Promise((resolve,reject)=>{
     const tx=db.transaction("editions",kind==="read"?"readonly":"readwrite");
     const s=tx.objectStore("editions");
     const req=kind==="read"?s.get("public-v1"):kind==="remove"?s.delete("public-v1"):s.put(edition,"public-v1");
     tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error);
   });
 }finally{db.close()}
}
async function handleIndex(request){
 const {offline,term="",group="",id,limit=25}=request;
 if(building){queued=request;return}
 building=true;
 try{
   if(offline==="build"){
     const prior=await indexStore("read");
     if(!makeIndex||prior&&self.navigator.onLine===false)throw Error("Offline");
     const candidate=await makeIndex();
     if(Object.keys(candidate.sources).some(k=>candidate.sources[k]<prior?.sources?.[k]))throw Error("Older source");
     await indexStore("write",candidate);edition=candidate;
   }else if(offline==="remove"){await indexStore("remove");edition=null}
   else if(!edition)edition=await indexStore("read");
   if(!edition)return postMessage({empty:true,id});
   const {rows,built,sources,saved}=edition;
   const words=clean(term).split(" ").filter(Boolean).slice(0,32);
   let total=0;const items=[];
   let i=0;
   for(const r of rows){
     if(!makeIndex&&++i%1000===0)await new Promise(r=>setTimeout(r,0));
     if(group&&group!==r.group||!words.every(w=>r.text.includes(w)))continue;
     total++;
     if(items.length<limit)items.push({group:r.group,title:r.title,org:r.org,url:r.url,date:r.date});
   }
   postMessage({built,sources,saved,size:rows.length,total,items,id});
 }catch(error){
   postMessage({error:error.name==="QuotaExceededError"?"Device storage is full.":offline==="build"?"Index update incomplete. Reconnect and try again. The previous edition is retained.":"Device storage unavailable.",id});
 }finally{building=false;if(queued){const last=queued;queued=null;handleIndex(last)}}
}

 return handleIndex;
}
