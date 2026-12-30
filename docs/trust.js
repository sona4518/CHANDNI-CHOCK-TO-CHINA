// Only compare editor-matched calls. Shared university names and URLs do not imply a shared round.
const Trust=(()=>{
 const key=doi=>String(doi||"").replace(/^https?:\/\/doi.org\//i,"").trim().toLowerCase();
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
 return {conflicts,key,updates,budget,quality,protection};
})();
if(typeof module!=="undefined")module.exports=Trust;