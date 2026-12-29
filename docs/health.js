// Local performance samples contain categories and timings only.
window.StudyHealth=(()=>{
 const modes=["auto","full","balanced","light"],read=(k,d)=>{try{return localStorage.getItem(k)||d}catch{return d}},
 save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 let mode=read("cctc.performance","auto"),pressure=0,steady=0,last=0;
 if(!modes.includes(mode))mode="auto";
 const recovering=location.hostname==="cctc.invalid"&&new URL(location.href).searchParams.get("recover")==="1";
 if(recovering)mode="light";
 const events=[],known=new Set(["slow frame","long task","script error","network lost","network restored","resume","load","graphics reset","stalled timer","graphics fallback","slow interaction"]);
 const area=()=>document.querySelector("#studio[open]")?"tools":document.querySelector("dialog[open]")?"dialog":document.querySelector("#cards article")?"opportunities":"home";
 function note(kind,ms=0){
   if(!known.has(kind))return;
   const time=Date.now(),previous=events.at(-1);
   if(previous?.kind===kind&&time-previous.time<3000){previous.ms=Math.max(previous.ms,Math.round(ms));previous.count++;return}
   events.push({kind,ms:Math.round(ms),time,area:area(),count:1});
   if(events.length>40)events.shift();
 }
 let lastStall=0,paused=false;
 function adapt(ms){
   if(document.hidden||mode!=="auto"||paused)return;
   if(ms>115){
     // Reduce the render rate promptly. A burst of duplicate measurements
     // from a single frame cannot by itself switch off motion.
     const now=performance.now();
     steady=0;
     pressure=Math.min(8,pressure+1);
     // Throttle sustained low frame rates. Reserve a full pause for
     // separate stalls, including on devices with slow canvas readback.
     if(ms>=1100&&(!lastStall||now-lastStall>1000)){
       paused=!!lastStall&&now-lastStall<12000;
       lastStall=now;
     }
     if(paused)pressure=8;
   }else if(++steady>=90){steady=0;pressure=Math.max(0,pressure-1);lastStall=0}
   budgetChanged();
 }
 const limited=(navigator.deviceMemory||8)<=2||(navigator.hardwareConcurrency||8)<=2;
 let cooldown;
 const light=()=>mode==="light"||mode==="auto"&&paused;
 function budgetChanged(){
   const economy=limited||mode==="balanced"||light()||mode==="auto"&&pressure>=3;
   if(document.documentElement.hasAttribute("data-economy")!==economy)document.documentElement.toggleAttribute("data-economy",economy);
   const reduced=light();
   if(document.documentElement.hasAttribute("data-light")===reduced)return;
   document.documentElement.toggleAttribute("data-light",reduced);
   clearTimeout(cooldown);
   if(reduced&&mode==="auto")cooldown=setTimeout(()=>{
     if(mode==="auto"){paused=false;pressure=3;steady=lastStall=0;budgetChanged()}
   },12000);
   dispatchEvent(new Event("graphics-changed"));
 }
 if(mode==="auto"&&limited)pressure=3;

 budgetChanged();
 let observer, interactions;
 try{
   const type=PerformanceObserver.supportedEntryTypes.includes("long-animation-frame")?"long-animation-frame":"longtask";
   observer=new PerformanceObserver(l=>{if(!document.hidden)for(const e of l.getEntries())if(e.duration>=80){note(type==="longtask"?"long task":"slow frame",e.duration);if(e.duration>=180)adapt(e.duration)}});
   observer.observe({type,buffered:true});
 }catch{}
 // Store one duration per slow interaction, never the DOM target or typed text.
 try{
   if(PerformanceObserver.supportedEntryTypes.includes("event")){
     interactions=new PerformanceObserver(list=>{
       if(document.hidden)return;
       const seen=new Map();
       for(const e of list.getEntries())if(e.interactionId && e.duration>=120)
         seen.set(e.interactionId,Math.max(e.duration,seen.get(e.interactionId)||0));
       for(const duration of seen.values()){note("slow interaction",duration);adapt(duration)}
     });
     interactions.observe({type:"event",durationThreshold:120});
   }
 }catch{}
 window.addEventListener("error",()=>note("script error"));
 window.addEventListener("unhandledrejection",()=>note("script error"));
 window.addEventListener("offline",()=>note("network lost"));
 window.addEventListener("online",()=>note("network restored"));
 document.addEventListener("visibilitychange",()=>{last=0;if(!document.hidden)note("resume")});
 setInterval(()=>{const t=performance.now();if(last&&!document.hidden&&t-last>1750&&t-last<20000){note("stalled timer",t-last-1000);adapt(t-last)}last=t},1000);
 window.addEventListener("load",()=>note("load",performance.now()));
 const fps=()=>mode==="auto"&&limited?12:Trust.budget(mode,pressure);
 let nativeEvents=[];
 async function getDesktop(clear=false){
   if(location.hostname!=="cctc.invalid")return;
   try{
    const r=await fetch("__health.json",{cache:"no-store",method:clear?"POST":"GET",signal:AbortSignal.timeout(1800)});
    if(r.ok){
      const data=await r.json();
      nativeEvents=data.filter(x=>["unresponsive","responsive","renderer exited","graphics process exited","page load failed"].includes(x.kind)&&Number.isFinite(x.time)).slice(-20).map(({kind,time})=>({kind,time}));
    }
   }catch{}
 }
 function report(){
   return JSON.stringify({version:"1.15.8",graphics:mode,decorativeFrameLimit:fps(),reducedMotion:matchMedia("(prefers-reduced-motion: reduce)").matches,events,nativeEvents},null,2);
 }
 const tag=(name,text,cl)=>{const n=document.createElement(name);if(text!=null)n.textContent=text;if(cl)n.className=cl;return n};
 const button=(label,fn)=>{const n=tag("button",label);n.type="button";n.onclick=fn;return n};
 function settings(panel){
   const section=tag("section",null,"healthZone"),sel=tag("select"),label=tag("label","Decorative motion "),desk=tag("details"),preview=tag("pre"),status=tag("small");
   sel.id="graphicsBudget";
   modes.forEach((v,i)=>sel.append(new Option(["Automatic","Full","Balanced","Light · safe mode"][i],v)));
   sel.value=mode;
   const advice=tag("p");advice.setAttribute("role","status");
   function explain(){
     const failures=nativeEvents.filter(e=>e.kind==="renderer exited"||e.kind==="graphics process exited");
     const costly=events.filter(e=>["stalled timer","long task","slow frame","slow interaction"].includes(e.kind));
     const worst=costly.slice().sort((a,b)=>b.ms-a.ms)[0];
     const n=costly.reduce((s,x)=>s+x.count,0);
     advice.textContent=[failures.length?failures.length+" desktop process exits recorded. Check for updates.":"",
       !worst?"No slow samples in this report.":n+" slow samples · longest "+worst.ms+" ms in "+worst.area+".",
       (failures.length||n>=4)&&!light()?"Try Light mode if scrolling stalls.":""].filter(Boolean).join(" ");
   }
   function show(){explain();preview.textContent=report();status.textContent=(light()?"Safe mode · ":"")+"Up to "+fps()+" fps for scenery. Reduced motion always takes priority."}
   sel.onchange=()=>{mode=sel.value;paused=false;steady=lastStall=0;pressure=mode==="auto"&&limited?3:0;save("cctc.performance",mode);budgetChanged();show()};
   label.append(sel);desk.append(tag("summary","Local diagnostics"),tag("p","Slow interaction means at least 120 ms to the next paint on supported browsers. Up to 40 recent window events and 20 desktop events. Review before sharing. No names, searches or notes are collected."),advice,preview,
    button("Refresh report",async()=>{await getDesktop();show()}),button("Export report",()=>{
      const url=URL.createObjectURL(new Blob([preview.textContent],{type:"application/json"})),a=tag("a");
      a.href=url;a.download="CCTC-diagnostics.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)
    }),button("Clear events",async()=>{events.length=0;nativeEvents=[];show();await getDesktop(true);show()}));
   desk.ontoggle=async()=>{if(desk.open){show();await getDesktop();show()}};
   section.append(tag("h3","Performance & sources"),label,status,desk,button("Source health",()=>open("Sources")),button("Deadline conflicts",()=>open("Deadlines")),button("Research integrity",()=>open("Research")));
   panel.append(section);show();
 }
 let snapshot,pending,refreshed=0;
 function load(force=false){
   if(pending)return pending;
   if(!force&&snapshot&&Date.now()-refreshed<900000)return Promise.resolve(snapshot);
   pending=(async()=>{
     const paths=["watch.json"];
     if(LiveData.published())paths.unshift("https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/watch.json");
     for(const path of paths)try{
       const r=await fetch(path,{cache:"no-cache",signal:AbortSignal.timeout(9000)});
       if(!r.ok)continue;
       const data=await r.json();
       if(!Array.isArray(data.sources)||!Array.isArray(data.conflicts)||data.conflicts.some(g=>!g?.id||!Array.isArray(g.items)||g.items.length<2||g.items.some(i=>!i?.url||i.id!==g.id||!i.date))||!data.papers||!Date.parse(data.asOf)||data.asOf<snapshot?.asOf)continue;
       snapshot=data;refreshed=Date.now();window.dispatchEvent(new Event("watch-ready"));return snapshot;
     }catch{}
     throw Error("Snapshot unavailable. Reconnect and try again.");
   })().finally(()=>pending=null);
   return pending;
 }
 function paper(doi){return snapshot?.papers[Trust.key(doi)]}
 const stamp=x=>x?String(x).length===10?x:new Date(x).toLocaleString():"Unknown";
 function next(schedule){
   const d=new Date();
   if(schedule==="hourly"){d.setUTCMinutes(17,0,0);if(+d<=Date.now())d.setUTCHours(d.getUTCHours()+1)}
   else{const [h,m]=schedule.split(":").map(Number);d.setUTCHours(h,m,0,0);if(+d<=Date.now())d.setUTCDate(d.getUTCDate()+1)}
   return d.toLocaleString()
 }
 function open(tab="Sources",focusId=""){
   const d=tag("dialog",null,"healthZone"),nav=tag("div"),content=tag("div"),line=tag("p","Loading source history…"),close=button("Close ×",()=>d.close());
   d.id="trustCentre";d.ariaLabel="Evidence centre";line.role="status";
   const head=tag("header");head.append(close,tag("h2","Evidence centre"));
   d.append(head,nav,line,content);document.body.append(d);
   const update=button("Refresh snapshot",()=>start(true));
   for(const name of ["Sources","Deadlines","Research"])nav.append(button(name,()=>{tab=name;paint()}));
   nav.append(update);
   d.onclose=()=>window.CCTCMotion.remove(d);d.showModal();
   async function start(force){
     update.disabled=true;
     try{await load(force);line.textContent="Snapshot · "+stamp(snapshot.asOf)+" · Times shown on this device."}
     catch(e){line.textContent=e.message+(snapshot?" Showing "+stamp(snapshot.asOf):"")}
     finally{update.disabled=false;if(d.open&&snapshot)paint()}
   }
   function paint(){
     if(!snapshot)return;
     for(const b of nav.children)b.setAttribute("aria-pressed",String(b.textContent===tab));
     content.replaceChildren();
     const row=(title,detail,url)=>{
       const item=tag("article"),a=tag("strong",title);item.append(a,tag("p",detail));
       if(/^https:\/\//.test(url)){const link=tag("a","Original source ↗");link.href=url;link.target="_blank";link.rel="noopener noreferrer";item.append(link)}
       return item
     };
     if(tab==="Deadlines"){
       content.append(tag("h3",snapshot.conflicts.length+" rounds need clarification"),tag("p","Compare the wording for the same intake and round. Confirm with admissions before relying on a disputed date."));
               for(const group of snapshot.conflicts.slice().sort((a,b)=>Number(b.id===focusId)-Number(a.id===focusId))){
         const first=group.items[0];content.append(tag("h4",first.org+" · "+first.title));
         for(const item of group.items){
           const detail=item.date+" · "+(item.deadlineAt?"Your time "+stamp(item.deadlineAt):"Closing hour unknown");
           const box=row(item.wording||"Published deadline",detail,item.url);
           if(item.excerpt){
             const quote=tag("blockquote",item.excerpt);
             quote.lang=/[一-鿿]/.test(item.excerpt)?"zh":"en";
             box.append(quote,tag("small",[item.locator,item.checked&&"Source checked "+item.checked+" UTC"].filter(Boolean).join(" · ")));
           }
           if(/^https:\/\//.test(item.evidence)){
             const link=tag("a","Open guide ↗");
             link.href=item.evidence;link.target="_blank";link.rel="noopener noreferrer";box.append(tag("br"),link)
           }
           content.append(box)
         }
         const advice=group.items.find(x=>x.advice)?.advice;
                   if(advice)content.append(tag("p",advice,"deadlineAdvice"));
          const follow=tag("details"),question=tag("textarea"),hint=tag("small");
          question.readOnly=true;question.rows=6;question.ariaLabel="Question for admissions";
          question.style.width="100%";
          question.value=["Could you confirm the last accepted day, exact time, time zone and applicant route for "+first.org+" ("+first.title+")?",
            ...group.items.map(x=>[x.title,x.wording,x.date,x.url].filter(Boolean).join(" · "))].join("\n");
          hint.role="status";
          follow.append(tag("summary","Ask admissions to clarify"),question,button("Copy question",async()=>{
            try{await navigator.clipboard.writeText(question.value);hint.textContent="Copied. Send it to the issuing office."}
            catch{question.focus();question.select();hint.textContent="Select Copy on your device."}
          }),hint);
          content.append(follow);
       }
       return
     }
     const q=tag("input"),filter=tag("select"),count=tag("p"),list=tag("div"),more=button("Show more",()=>{limit+=20;draw()});
     q.type="search";q.placeholder=tab==="Sources"?"University, journal or source":"Search by DOI";q.ariaLabel=q.placeholder;filter.ariaLabel="Filter record status";
     let records,limit=20;
     const severe=x=>!!x.notes?.some(n=>/retract|withdraw|concern/i.test(n.type));
     const latest=x=>Math.max(0,...(x.notes||[]).map(n=>Date.parse(n.date)||0));
     const corrected=x=>x.notes?.some(n=>/correct|errat|corrigen/i.test(n.type));
     if(tab==="Sources"){
       records=snapshot.sources;
       filter.add(new Option("All sources",""));filter.add(new Option("Needs review","review"));
       for(const key of new Set(records.map(x=>x.group)))filter.add(new Option(key,key));
       content.append(tag("p","Scheduled checks can run late. A failed check leaves availability unknown. Change dates start with the first recorded difference."));
     }else{
       records=Object.entries(snapshot.papers).map(([doi,v])=>({...v,doi,name:snapshot.titles?.[doi]}));
       q.placeholder="Paper with a notice or DOI";q.ariaLabel=q.placeholder;
       const archive=snapshot.archive;
       content.append(tag("h3","Research correction monitor"));
       if(archive?.checked)content.append(tag("p","Retraction Watch · "+archive.rows.toLocaleString()+" records compared with "+archive.compared.toLocaleString()+" catalogue DOIs · "+archive.hits+" matches · "+stamp(archive.checked)));
       if(!archive?.checked||archive.failed)content.append(tag("p","Archive comparison unavailable. Earlier notices stay visible."));
       records.sort((a,b)=>Number(severe(b))-Number(severe(a))||latest(b)-latest(a));
       filter.add(new Option("Updates","notice"));filter.add(new Option("All tracked DOIs",""));filter.add(new Option("Needs review","review"));
       filter.add(new Option("Retractions & concerns","severe"));filter.add(new Option("Corrections","corrected"));
       content.append(tag("p","Crossref update links for public catalogue papers. Missing links do not establish that a paper is safe to cite. Check the publisher."));
     }
     const sources=tab==="Sources";
     if(sources)filter.add(new Option("Recent changes","changed"));
     const day=Date.now(),newChange=x=>x.changed&&day>=Date.parse(x.changed)&&day-Date.parse(x.changed)<7*86400000;
     const missing=x=>x.problem||x.failed||x.recheck||x.archiveReview||!(sources?x.last:x.checked);
     const late=x=>!!x.last&&day-Date.parse(x.last)>(x.schedule==="hourly"?3:48)*3600000;
     if(sources)filter.add(new Option("Overdue","late"));
     const dashboard=tag("div",null,"healthStats");
     for(const [label,value,test] of [
       [sources?"Sources":"Tracked DOIs","",()=>true],
       ["Needs review","review",missing],
       sources?["Changed in 7 days","changed",newChange]:["With notices","notice",x=>x.notes?.length],
       ...(sources?[["Overdue","late",late]]:[])
     ]){
       const n=records.filter(test).length;
       const b=button(label,()=>{q.value="";filter.value=value;limit=20;draw()});b.prepend(tag("strong",String(n)));dashboard.append(b);
     }
     content.append(dashboard,tag("small",sources?"Counts can overlap. Overdue means no fresh success for 3 hours on hourly feeds or 48 hours on daily feeds. Changed includes the first recorded difference in a monitored source.":"Checking metadata and linked notices is only a first step. Read the primary paper and verify the version you intend to cite."));
     function draw(){
       const term=q.value.toLowerCase().trim(),k=filter.value;
       const matches=records.filter(x=>(!term||[x.name,x.url,x.doi].some(a=>a?.toLowerCase().includes(term)))&&(!k||(k==="review"?missing(x):k==="changed"?newChange(x):k==="late"?late(x):k==="notice"?x.notes?.length:k==="severe"?severe(x):k==="corrected"?corrected(x):x.group===k)));
       count.textContent=matches.length+" results";count.role="status";list.replaceChildren();
       for(const x of matches.slice(0,limit)){
         if(x.group)list.append(row(x.group+" · "+x.name,[x.result,"Attempt "+stamp(x.attempt),"Last success "+stamp(x.last),"Change observed "+stamp(x.changed),"Next scheduled "+next(x.schedule)].join("   ·   "),x.url));
         else{
           list.append(row(x.name?x.name+" · "+x.doi:x.doi,(x.failed&&x.registrar==="CNKI"?"CNKI registration only · publisher notices unconfirmed":x.failed||x.recheck||x.archiveReview||!x.checked?"Recheck required":"Metadata checked")+" · "+stamp(x.failed&&x.registrar==="CNKI"?x.registeredAt:x.checked),"https://doi.org/"+x.doi));
           for(const n of x.notes||[])list.append(row(n.type,n.source+(n.also?" + "+n.also:"")+" · "+stamp(n.date)+(n.record?" · Record "+n.record:""),n.doi?"https://doi.org/"+n.doi:""))
         }
       }
       more.hidden=matches.length<=limit;
     }
     q.oninput=filter.onchange=()=>{limit=20;draw()};
     content.append(q,filter,count,list,more);draw();
   }
   start(false)
 }
 return {light,recovering,claims:()=>snapshot?.conflicts.flatMap(x=>x.items)||[],note,settings,fps,adapt,open,load,paper};
})();