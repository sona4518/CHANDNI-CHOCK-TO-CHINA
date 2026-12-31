// Public reports are loaded on demand. Individual follows stay in this browser.
const ReviewWatch=(()=>{
 const HOUR=3600000,DAY=24*HOUR,CAMPUS="intake-watch",JOURNALS="issue-index";
 const stamp=v=>Number.isFinite(Date.parse(v))?new Date(v).toLocaleString():"No successful check";
 const text=(type,value,style)=>{const n=document.createElement(type);if(value!=null)n.textContent=value;if(style)n.className=style;return n};
 const button=(label,fn)=>{const n=text("button",label);n.type="button";n.onclick=fn;return n};
 function link(label,url){
   const a=text("a",label);
   try{const u=new URL(url);if(u.protocol==="https:"&&!u.username&&!u.password){a.href=u.href;a.target="_blank";a.rel="noopener noreferrer"}}catch{}
   return a;
 }
 function expired(at,days,now=Date.now()){
   const t=Date.parse(at);return !Number.isFinite(t)||t>now+300000||now-t>=days*DAY;
 }
 function valid(key,data,now=Date.now()){
   if(!data?.rows?.length||!Array.isArray(data.rows)||!Number.isFinite(Date.parse(data.asOf))||Date.parse(data.asOf)>now+300000)return false;
   const ids=new Set();
   return data.rows.every(r=>{
    const id=key===CAMPUS?r?.url:r?.id;
    if(!id||ids.has(id)||r.last&&(!Date.parse(r.last)||Date.parse(r.last)>now+300000))return false;
    ids.add(id);
    if(r.retry&&(!Number.isInteger(r.retry.count)||r.retry.count<1||typeof r.retry.reason!=="string"||!Number.isFinite(Date.parse(r.retry.after))))return false;
    if(r.local&&(!Array.isArray(r.local)||r.local.some(g=>!Number.isInteger(g?.year)||!Number.isInteger(g?.count)||g.count<1)))return false;
    return key===CAMPUS?/^https:\/\/[\w.-]+\.(edu|ac)\.cn\//i.test(id)&&Array.isArray(r.names)&&r.names.every(n=>typeof n==="string")&&(!r.found||Array.isArray(r.found))&&(!r.changes||Array.isArray(r.changes)&&r.changes.every(c=>Array.isArray(c?.fields))):
     /^\d{4}-\d{3}[\dX]$/.test(id)&&typeof r.name==="string"&&(!r.groups||Array.isArray(r.groups)&&r.groups.every(g=>Number.isInteger(g?.year)&&Number.isInteger(g?.total)&&Number.isInteger(g?.linked)&&g.linked>=0&&g.linked<=g.total));
   });
 }
 const cache=new Map(),busy=new Map();
 async function report(key,force=false){
   if(!force&&Date.now()-(cache.get(key)?.at||0)<15*60000)return cache.get(key);
   if(busy.has(key))return busy.get(key);
   const req=(async()=>{
    const paths=[key+".json"];
    if(LiveData.published())paths.push("https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/"+key+".json");
    let ok=false;
    await Promise.allSettled(paths.map(async path=>{
      const r=await fetch(path,{cache:"no-cache",signal:AbortSignal.timeout(7500)});
      if(!r.ok)return;
      const data=await r.json(),prev=cache.get(key);
      if(!valid(key,data)||prev&&Date.parse(prev.asOf)>Date.parse(data.asOf))return;
      ok=true;
      const index=new Map(data.rows.map(r=>[key===CAMPUS?r.url:r.id,r]));
      cache.set(key,{...data,index,at:Date.now(),saved:!!r.headers.get("X-CCTC-Cache")});
    }));
    const loaded=cache.get(key);
    if(!loaded)throw Error("Report unavailable");
    if(!ok)loaded.saved=true;
    return loaded;
   })().finally(()=>busy.delete(key));
   busy.set(key,req);return req;
 }
 const owner=()=>"cctc:faculty-watch:"+JSON.stringify([place,account.uid||account.name||null]);
 function follows(){
   try{const list=JSON.parse(localStorage.getItem(owner())||"[]");return new Map(list.filter(x=>Array.isArray(x)&&typeof x[0]==="string"&&typeof x[1]==="string"))}catch{return new Map()}
 }
 function save(map){
   try{localStorage.setItem(owner(),JSON.stringify([...map]));return true}catch{return false}
 }
 const identity=x=>JSON.stringify([x.org,x.title,x.url]);
 const keyOf=url=>url.split("#")[0];
 function person(x,routeUrls,sheet,now=Date.now()){
   const refs=[...new Set([x.url,...routeUrls].map(keyOf))];
   const records=refs.map(k=>sheet?.index.get(k));
   const flags=[],tokens=[];
   for(const row of records){
     let state="";
     if(!row?.last)state="No confirmed page check";
     else if(row.retry||expired(row.last,row.programme?3:10,now))state="Page check overdue or failed";
     else if(!row.found?.includes(x.title))state="Name needs another check";
     else if(row.changes?.length)state="Source revised";
     if(state)flags.push(state);
     tokens.push([row?.url,row?.observed?.signature,state,row?.changes?.[0]?.at]);
   }
   return {token:JSON.stringify(tokens),message:[...new Set(flags)].join(" · ")||"Name found on monitored pages",records};
 }
 function entry(x){return (window.CCTCIntakes||[]).filter(t=>t.person===x.title&&t.org===x.org&&t.profile===x.url).map(t=>t.source)}
 function pending(map,sheet){
   const changes=[];
   for(const [k,token] of map)try{
     const [org,title,url]=JSON.parse(k),x={org,title,url};
     if(typeof title!=="string"||typeof url!=="string")continue;
     if(person(x,entry(x),sheet).token!==token)changes.push(k);
   }catch{}
   return changes;
 }
 function counts(sheet=cache.get(CAMPUS)){
   const n=document.getElementById("facultyWatchCount"),map=follows();
   if(n)n.textContent=map.size+" watched"+(sheet?" · "+pending(map,sheet).length+" changed or due":"");
   const label=document.getElementById("facultyWatchAlert");
   if(label){const total=sheet?pending(map,sheet).length:0;label.hidden=!total;label.textContent="Supervisor checks · "+total}
 }
 function mount(card,x,urls,onStop,scope=owner()){
   const box=text("div",null,"proofWatch"),info=text("small","Checking the official page…"),actions=text("div");
   box.append(info,actions);card.append(box);
   const key=identity(x);
   function refresh(){
     if(!box.isConnected||owner()!==scope)return;
     const map=follows(),sheet=cache.get(CAMPUS),v=person(x,urls,sheet);
     const following=map.has(key),changed=following&&map.get(key)!==v.token;
     const notice=changed?"Review update · ":"";
     info.textContent=notice+(sheet?v.message:"No snapshot available")+" · Places unconfirmed";
     const toggle=button(following?"Stop watching":"Watch availability",()=>{
       if(owner()!==scope)return;
       const fresh=follows();
       if(following)fresh.delete(key);else fresh.set(key,v.token);
       if(!save(fresh)){info.textContent="Device storage unavailable. Watch list unchanged.";return}
       refresh();counts(sheet);if(following)onStop?.();
     });
     toggle.ariaPressed=String(following);actions.replaceChildren(toggle);
     if(changed&&sheet)actions.append(button("Mark update seen",()=>{
       if(owner()!==scope)return;const fresh=follows();fresh.set(key,v.token);
       if(save(fresh)){refresh();counts(sheet)}else info.textContent="Could not save this review.";
     }));
     if(sheet){
       const details=text("details");details.append(text("summary","Checks & changes"));
       for(const r of v.records)if(r){
         details.append(link(r.programme?"Programme ↗":"Profile ↗",r.url),text("p","Last success · "+stamp(r.last)));
         if(r.retry)details.append(text("p",r.retry.reason+" · Eligible to retry "+stamp(r.retry.after)));
         for(const c of r.changes||[])details.append(text("p",stamp(c.at)+" · "+c.fields.join(", ")+" · Recheck original"));
       }
       details.append(text("small","Page changes can be unrelated to vacancies. Only the department confirms a place."));
       actions.append(details);
     }
   }
   report(CAMPUS).catch(()=>null).then(sheet=>{refresh();if(owner()===scope&&box.isConnected)scheduleCounts(sheet)});
 }
 let countsQueued=false;
 function scheduleCounts(sheet){if(!countsQueued){countsQueued=true;queueMicrotask(()=>{countsQueued=false;counts(sheet)})}}
 function observe(){
   const label=document.getElementById("facultyWatchAlert");
   if(label)label.hidden=true;
   if(document.hidden||!follows().size)return;
   const scope=owner();
   report(CAMPUS).then(r=>{if(scope===owner())counts(r)}).catch(()=>{});
 }
 function launch(){
   const n=button("",()=>window.workroom.open("Supervisors",true));n.id="facultyWatchAlert";n.hidden=true;
   document.getElementById("studyBar")?.append(n);
   addEventListener("cctc-user-changed",observe);document.addEventListener("visibilitychange",observe);
   addEventListener("radar-sync",observe);setInterval(observe,15*60000);observe();
 }

 function render(target,tab,snapshot){
   let closed=false,timer,limit=15;
   const issues=tab==="Coverage",sheet=text("section",null,"evidenceGrid"),bar=text("div",null,"evidenceFilters");
   const q=text("input"),filter=text("select"),year=text("select"),status=text("p"),list=text("div"),count=text("strong");
   const retry=button("Check latest report",()=>run(true)),more=button("Show 15 more",()=>{limit+=15;draw()});
   q.type="search";q.placeholder=issues?"Journal name or ISSN":"University, supervisor or field";q.ariaLabel=q.placeholder;
   filter.ariaLabel=issues?"Issue coverage":"Review status";year.ariaLabel="Publication year";year.hidden=!issues;
   for(const [label,value] of (issues?[["All journals",""],["Matched issues","matched"],["Issues without a match","gap"],["Local collection","local"],["Partial comparison","partial"],["Check needed","retry"]]:[["All monitored pages",""],["Official changes","change"],["Failed checks","retry"],["Recheck due","due"],["Funding & admissions","fund"],["Supervisor pages","faculty"]]))filter.add(new Option(label,value));
   year.add(new Option("All years",""));status.role="status";count.ariaLive="polite";
   sheet.append(text("h3",issues?"Research coverage by issue":"Official changes & retry queue"),
     text("p",issues?"Compare local DOIs with up to 400 records per journal from Crossref. Amber marks an issue with no matching DOI. Choose Local collection to include earlier years.":"Changes are clues for review. Fees, deadlines and availability require the original notice. Failed checks keep the previous evidence. Times show when a source is eligible to retry."),
     bar,status,count,list,more);
   bar.append(q,filter,year,retry);target.append(sheet);more.hidden=true;
   let rows=[];
   function item(r){
     const a=text("article"),title=issues?r.name:r.org;
     a.append(text("strong",title));
     if(issues){
       const gs=groups(r);
       const local=filter.value==="local",shown=gs.filter(g=>filter.value==="gap"?!g.linked&&g.issue:filter.value==="matched"?g.linked&&g.issue:true);
       a.append(text("p",r.id+" · "+(r.last?stamp(r.last):"Comparison pending")));
       if(!local&&r.last&&r.revision!==r.localRevision)a.append(text("small","Local records changed after this comparison. New match counts pending.","reviewFlag"));
       if(!local&&r.last&&expired(r.last,14))a.append(text("small","Comparison overdue. Review the journal directly.","reviewFlag"));
       if(r.last||local){
        const sample=r.returned<r.total?"Partial sample":"Registry results";
        a.append(text("small",local?"Papers in the local collection · publisher totals unknown":sample+" · "+r.returned+" of "+r.total+" fetched · "+r.from+" to "+r.until));
        const block=text("div",null,"issueCells");
        let next=0;const batch=()=>{
        for(const g of shown.slice(next,next+15)){
          const cell=text("span",g.year+" · "+(g.volume?"Vol. "+g.volume+" · ":"")+(g.issue?"No. "+g.issue:"Issue unspecified")+" · "+(local?g.count+(g.count===1?" paper":" papers"):g.linked+"/"+g.total));
          cell.dataset.gap=local?"local":!g.issue?"unknown":!g.linked?"empty":g.linked<g.total?"partial":"linked";
          block.append(cell);
        }
        next+=15;moreIssues.hidden=next>=shown.length;};
        const moreIssues=button("More issues",batch);batch();
        if(!block.children.length)block.append(text("small","No comparable issue metadata in this sample."));
        a.append(block,moreIssues);
       }
       if(r.url)a.append(link("Crossref query ↗",r.url));
       a.append(link("Journal details ↗",r.home));
     }else{
       a.append(text("small",r.category+" · "+(r.review?"Needs review":r.retry?"Check failed":r.stale?"Recheck due":"Last successful check within interval")),
        text("p","Last success · "+stamp(r.last)));
       if(r.attempt&&r.attempt!==r.last)a.append(text("small","Attempt · "+stamp(r.attempt)));
       for(const c of r.changes||[])a.append(text("p",stamp(c.at)+" · "+c.fields.join(", ")+" · compare original"));
       a.append(link("Official page ↗",r.url));
     }
     if(r.retry)a.append(text("p",r.retry.reason+" · Attempt "+r.retry.count+" · "+(r.retry.manual?"Source needs review · ":"")+"Retry after "+stamp(r.retry.after),"reviewFlag"));
     return a;
   }
   function groups(r){return ((filter.value==="local"?r.local:r.groups)||[]).filter(g=>!year.value||String(g.year)===year.value)}
   function draw(){
     if(closed)return;
     const query=q.value.trim().toLowerCase(),f=filter.value;
     const matches=rows.filter(r=>{
       if(query&&!(issues?r.id+" "+r.name:r.org+" "+r.category+" "+r.changes?.map(c=>c.fields.join(" ")).join(" ")).toLowerCase().includes(query))return false;
       if(issues&&year.value&&!groups(r).length)return false;
       switch(f){
        case "retry":return !!r.retry||issues&&(r.revision!==r.localRevision||expired(r.last,14));
        case "change":return !!(r.review||r.changes?.length);
        case "due":return !!(r.stale||r.review||r.retry);
        case "faculty":case "fund":return r.type===f;
        case "local":return groups(r).length>0;
        case "matched":return groups(r).some(g=>g.linked&&g.issue);
        case "gap":return groups(r).some(g=>!g.linked&&g.issue);
        case "partial":return r.returned<r.total;
        default:return true;
       }
     });
     count.textContent=matches.length+(issues?" journals":" pages")+" · showing "+Math.min(limit,matches.length);
     list.replaceChildren(...matches.slice(0,limit).map(item));more.hidden=matches.length<=limit;
   }
   async function run(force){
     status.textContent="Checking the latest report…";retry.disabled=true;
     try{
       const [snap,feed]=await Promise.all([report(issues?JOURNALS:CAMPUS,force).catch(()=>null),issues?null:StudyHealth.load(force).catch(()=>snapshot)]);
       if(closed)return;
       const asof=snap?(snap.saved?"Saved report · ":"Report · ")+stamp(snap.asOf):"Report unavailable";
       if(issues){
         if(!snap)throw Error();
         const rank=r=>r.groups?.some(g=>g.linked&&g.issue)?0:r.groups?.length?1:r.last?2:3;
         rows=snap.rows.slice().sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name));
         const sel=year.value;year.options.length=1;
         for(const value of [...new Set(rows.flatMap(r=>[...(r.groups||[]),...(r.local||[])].map(g=>g.year)))].sort((a,b)=>b-a))year.add(new Option(value,value));
         year.value=sel;if(year.selectedIndex<0)year.selectedIndex=0;
         status.textContent=asof+" · "+rows.filter(r=>r.last).length+" of "+rows.length+" with comparisons · "+(filter.value==="local"?"Local records":"Matched / sampled DOIs");
       }else{
         const a=(feed?.sources||[]).filter(r=>r.group==="Funding").map(r=>({...r,org:r.name,type:"fund",category:"Funding",stale:expired(r.last,2)}));
         const b=(snap?.rows||[]).map(r=>({...r,org:r.names.join(" · ")+" — "+new URL(r.url).hostname,type:"faculty",category:r.programme?"Programme":"Profile",stale:expired(r.last,r.programme?3:10)}));
         rows=a.concat(b);
         if(!rows.length)throw Error();
         const rank=r=>r.review?0:r.retry?1:r.changes?.length?2:r.stale?3:4;
         rows.sort((a,b)=>rank(a)-rank(b));
         status.textContent="Faculty · "+asof+" · Funding · "+stamp(feed?.asOf)+" · "+rows.filter(r=>r.retry).length+" in retry queue. Scheduling follows source limits.";
       }
       draw();
     }catch{status.textContent="Could not load the full report. Check your connection and retry."}
     finally{retry.disabled=false}
   }
   function reset(){limit=15;if(issues)status.textContent=status.textContent.replace(/(Matched \/ sampled DOIs|Local records)$/,filter.value==="local"?"Local records":"Matched / sampled DOIs");draw()}
   filter.onchange=year.onchange=reset;q.oninput=()=>{clearTimeout(timer);timer=setTimeout(reset,140)};
   run(false);
   return ()=>{closed=true;clearTimeout(timer)};
 }
 function watched(x){return follows().has(identity(x))}
 return {mount,render,observe,launch,expired,person,valid,identity,watched,follows,counts,report,pending};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=ReviewWatch;
