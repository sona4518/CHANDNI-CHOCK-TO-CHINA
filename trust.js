// Only compare editor-matched calls. Shared university names and URLs do not imply a shared round.
const Trust=(()=>{
 const key=doi=>String(doi||"").replace(/^https?:\/\/doi.org\//i,"").trim().toLowerCase();
 // Keep other registries in the archive comparison. Revisit the routing after a month.
 function crossrefQueue(ids,papers,now){
   const end=Date.parse(now);
   return ids.filter(doi=>{
     const entry=papers[doi];
     const age=end-Date.parse(entry?.registeredAt);
     return !["CNKI","DataCite"].includes(entry?.registrar)||!(age>=0&&age<30*864e5);
   });
 }
 function conflicts(evidence){
   const groups=new Map();
   for(const x of evidence){
     if(!x.id||!x.date||!x.url)continue;
     const items=groups.get(x.id)||[];items.push(x);groups.set(x.id,items);
   }
   return [...groups].filter(([,v])=>new Set(v.map(x=>x.date)).size>1||
     new Set(v.map(x=>x.wording).filter(Boolean)).size>1||
     new Set(v.filter(x=>x.deadlineAt).map(x=>Date.parse(x.deadlineAt))).size>1)
    .map(([id,items])=>({id,items}));
 }
 function updates(work){
   if(!Array.isArray(work["updated-by"]))return [];
   return work["updated-by"].map(n=>{
     const doi=key(n.DOI||n.doi), time=n.updated?.timestamp;
     return {type:String(n.type||"update").slice(0,48),doi:/^10\.\d{4,9}\/\S+$/.test(doi)?doi:"",
       source:n.source==="retraction-watch"?"Retraction Watch":"Crossref",
       date:Number.isFinite(time)&&time>0&&time<8640000000000000?new Date(time).toISOString().slice(0,10):""};
   });
 }
 function budget(level,slow){
   if(level==="light"||level==="auto"&&slow>=6)return 12;
   return level==="balanced"||level==="auto"&&slow>=3?18:24;
 }
 // Single short spikes should not switch modes or continuously repaint the page.
 function protection(){
   let strikes=0,quiet=0,reason="";
   return ({heap=0,lag=0,reads=0,visible=true}={})=>{
     if(!visible){strikes=quiet=0;return reason}
     const fault=heap>=0.8?"memory":lag>=350?"busy thread":reads>=2?"slow local reads":"";
     if(fault){
       quiet=0;
       if(++strikes>=2||heap>=0.93||lag>=1500)reason=fault;
     }else{
       strikes=0;
       if(++quiet>=10&&heap<0.72)reason="";
     }
     return reason;
   };
 }
 function quality(row,now=Date.now()){
   const last=Date.parse(row.last), latest=String(row.result||"");
   if(/partial|review issn/i.test(latest))return "partial";
   if(row.problem||row.failed||row.recheck)return "failed";
   if(!Number.isFinite(last)||last>now+300000)return "unknown";
   return now-last>(row.schedule==="hourly"?3:48)*3600000?"overdue":"current";
 }
 // A notice is about a particular publication. A second feed reporting it
 // should not alert twice. A new correction on that paper must still surface.
 function paperInbox(refs,lookup,seen=[]){
   const unique=new Map(),items=[],read=new Set(seen);
   let missing=0,unconfirmed=0;
   for(const ref of refs){
     const doi=key(ref.doi),valid=/^10\.\d{4,9}\/\S+$/.test(doi);
     const id=valid?doi:"id:"+ref.id;
     if(unique.has(id))continue;
     unique.set(id,ref);
     if(!valid){missing++;continue}
     const record=lookup(doi);
     if(!record?.checked||record.failed||record.recheck)unconfirmed++;
     const ids=new Set();
     for(const n of Array.isArray(record?.notes)?record.notes:[]){
       if(!n||typeof n.type!=="string")continue;
       const target=key(n.doi),refId=/^10\.\d{4,9}\/\S+$/.test(target)?target:"";
       const type=n.type.trim().toLowerCase();
       const token=JSON.stringify([doi,type,refId||n.record||"",n.date||""]);
       if(ids.has(token))continue;
       ids.add(token);
       items.push({ref,doi,token,refId,n,read:read.has(token),checked:record.checked,
         priority:/retract|withdraw|concern|removal/.test(type)?0:1});
     }
   }
   items.sort((a,b)=>Number(a.read)-Number(b.read)||a.priority-b.priority||String(b.n.date||"").localeCompare(a.n.date||""));
   return {items,total:unique.size,missing,unconfirmed,unread:items.filter(x=>!x.read).length};
 }
 // Leave calendar dates in campus time. Only convert an explicit instant.
 function routeTime(x,campus,device,locale){
   const stamp=x.deadlineAt;
   if(!stamp||!/(?:Z|[+-]\d\d:\d\d)$/i.test(stamp)||!Number.isFinite(Date.parse(stamp)))return null;
   const time=new Date(stamp);
   const format=zone=>time.toLocaleString(locale,{timeZone:zone,year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",timeZoneName:"short"});
   try{return {campus:format(campus),device:format(device)}}catch{return null}
 }
 function revision(a,b){
   if(!a||a.url!==b.url)return "";
   if(b.warning||b.status==="Check dates")return !a.warning&&a.status!=="Check dates"?"Recheck source":"";
   if((a.confirmedStatus||a.status)==="Closed"&&b.status==="Open"&&a.end!==b.end)return "Reopened";
   if(b.end!==a.end){
     const sameDay=a.end&&b.end&&a.end.slice(0,10)===b.end.slice(0,10);
     if(sameDay&&(!a.end.includes("T")||!b.end.includes("T")))return "Closing time revised";
     const change=Date.parse(b.end)-Date.parse(a.end);
     if(!Number.isFinite(change))return "Date revised";
     if(change)return change>0?"Extended":"Earlier deadline";
   }
   if(a.start!==b.start)return "Opening date revised";
   if(a.title!==b.title)return "Title revised";
   if(a.status!==b.status)return b.status;
   return a.warning?"Source restored":"";
 }

 // Browser, desktop and offline views use the same, bounded thresholds.
 function screens(events){
   const rows=new Map();
   for(const e of events){
     if(!["slow interaction","long task","slow frame","stalled timer"].includes(e.kind))continue;
     const x=rows.get(e.area)||{area:e.area,total:0,worst:0,interactions:0,peakInput:0};
     x.total+=e.count;
     x.worst=Math.max(x.worst,e.ms);
     if(e.kind==="slow interaction"){x.interactions+=e.count;x.peakInput=Math.max(x.peakInput,e.ms)}
     rows.set(e.area,x);
   }
   return [...rows.values()].sort((a,b)=>b.worst-a.worst);
 }
 // Keep a period of reduced rendering after a burst. A long task, a long
 // animation frame and input timing can all describe the very same pause.
 function loadGauge(){
   let last=-Infinity,until=0,samples=[];
   return (now,ms=0)=>{
     if(now===null){last=-Infinity;until=0;samples=[];return false}
     if(ms>=220&&now-last>=650){
       last=now;
       samples=samples.filter(t=>now-t<8000);samples.push(now);
       if(samples.length>=3)until=now+9500;
     }
     return now<until;
   };
 }
 function conflictKey(group){
   return JSON.stringify([group.id, group.items.map(x=>JSON.stringify([x.url,x.evidence,x.date,x.deadlineAt,x.wording,x.excerpt,x.advice])).sort()]);
 }
 function differenceKind(group){
   const distinct=k=>new Set(group.items.map(x=>x[k]||"")).size>1;
   if(distinct("date"))return "Different dates";
   if(distinct("deadlineAt"))return "Closing time needs confirmation";
   return "Same date, different wording";
 }
 function currentIntake(profile,rows,today){
   return rows.filter(r=>r.person===profile.title&&r.profile===profile.url&&r.org===profile.org&&
     r.cycle&&r.programme&&r.checked&&r.checked<=today&&r.source?.startsWith("https://yz.cuc.edu.cn/"))
     .map(r=>({...r,aged:r.cycle<today.slice(0,4)||Date.parse(today)-Date.parse(r.checked)>30*86400000}));
 }
 function rating(sources,now=Date.now()){
   const groups=new Map(),bands={current:0,partial:0,failed:0,overdue:0,unknown:0};
   for(const row of sources){
     const k=quality(row,now);bands[k]++;
     let g=groups.get(row.group);
     if(!g){g={name:row.group,rows:[],last:"",counts:{current:0,partial:0,failed:0,overdue:0,unknown:0}};groups.set(row.group,g)}
     g.rows.push(row);g.counts[k]++;
     const t=Date.parse(row.last);
     if(t<=now+300000&&(!g.last||Date.parse(g.last)<t))g.last=row.last;
   }
   return {bands,groups:[...groups.values()]};
 }
 return {crossrefQueue,screens,loadGauge,conflictKey,differenceKind,currentIntake,rating,paperInbox,routeTime,revision,conflicts,key,updates,budget,quality,protection};
})();
if(typeof module!=="undefined")module.exports=Trust;