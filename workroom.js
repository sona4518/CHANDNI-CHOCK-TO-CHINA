// Account and destination specific, local-only workspace for public records.
window.workroom=(()=>{
 const scope=()=>JSON.stringify([place,account.uid||account.name||null]);
 const key=()=>"cctc:workspace:1:"+scope();
 const previous=[];
 let owner, data, page="Searches", generation=0, limit=12, busy=false;
 const fresh=()=>({library:[],noticeSeen:[],checks:{},searches:[],queue:[],follow:[],events:[],last:{},range:7,topic:"",seen:0});
 function read(){
   if(owner===key())return;
   owner=key();data=fresh();invalidateInbox();watchAttempt=0;watchStamp="";watchFailed=false;
   try{
    const v=JSON.parse(localStorage.getItem(owner));
    if(v&&["events","queue","searches","follow"].every(k=>Array.isArray(v[k]))&&v.last&&typeof v.last==="object")Object.assign(data,v);
    for(const k of ["library","noticeSeen"])if(!Array.isArray(data[k]))data[k]=[];
    if(!data.checks||typeof data.checks!=='object'||Array.isArray(data.checks))data.checks={};
   }catch{}
 }
 function save(){
   try{localStorage.setItem(owner,JSON.stringify(data));return true}
   catch{status.textContent="Browser storage is full or disabled. Changes are temporary.";return false}
 }
 const room=el("dialog"), head=el("div","","roomHead"), tabs=el("nav"), list=el("div","","roomList"), status=el("p","","roomNote");
 const launch=btn("My workspace",()=>open(),"roomLaunch");
 launch.id="openWorkspace";room.id="workroom";room.ariaLabel="My workspace";tabs.ariaLabel="Workspace sections";status.role="status";
 head.append(el("h2","My workspace"),btn("Close ×",()=>room.close()));
 const back=btn("← Back",()=>{
   const item=previous.pop();if(!item)return;
   page=item.name;limit=item.limit;
   paint().then(()=>{if(page===item.name){room.scrollTop=item.y;tabs.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}});
 });
 back.hidden=true;head.append(back);
 room.append(head,tabs,status,list);document.body.append(room);
 $("studyBar").prepend(launch);
 const urlOk=x=>/^https:\/\//i.test(x||"");
 const date=x=>x?new Date(x).toLocaleString():"Unknown";
 function card(title,subtitle,container=list){
   const node=el("article");node.append(el("h3",title),el("p",subtitle));container.append(node);return node;
 }
 function source(node,x){if(urlOk(x.url))node.append(link(x.org||"Original source",x.url))}
 function rows(items,draw,empty){
   if(!items.length&&empty)list.append(el("p",empty,"roomEmpty"));
   items.slice(0,limit).forEach(draw);
   if(items.length>limit)list.append(btn("Show more · "+(items.length-limit),()=>{limit+=12;paint()}));
 }
 function note(text){status.textContent=text}
 const label=s=>[s.mode==="monitor"?s.label:s.tab==="Updates"?"Updates":"Scholarships",s.filter,s.options?.term||s.f?.q||s.q,s.options?.degree,s.options?.org,s.options?.award,s.options?.by].filter(Boolean).join(" · ");
 function keep(s,message){
   read();
   const state=JSON.parse(JSON.stringify({...s,id:"",inner:0,y:0,offset:0,detail:false,count:15,limit:10}));
   if(!data.searches.some(x=>JSON.stringify(x.state)===JSON.stringify(state))){
     data.searches.unshift({state,time:Date.now()});
     if(!save()){message.textContent="Only saved until this window closes";return}
   }
   message.textContent="Saved in My workspace ✓";
 }
 function saveCurrent(b){
   const saved=study.snapshot();
   if(saved)keep(saved,b);
 }
 const saveCall=btn("Save this search",e=>saveCurrent(e.currentTarget));
 saveCall.id="storeFilters";$("advancedAwards").firstElementChild.nextElementSibling.append(saveCall);
 const updateSave=btn("Save this search",e=>saveCurrent(e.currentTarget));
 $("studyBar").append(updateSave);
 function searches(){
   note("Filters saved in this browser. Results use the latest available index and your current personalisation setting.");
   rows(data.searches,x=>{
     const s=x.state, row=card(label(s),[s.category,s.news?.mode,s.f?.language,s.f?.journal,s.f?.scope,s.f?.date,s.f?.oa?"Open access":"",s.f?.tags?.map(i=>Catalog.topics?.[i]).join(", "),s.dates?.length?"Date bands · "+s.dates.join(", "):"",date(x.time)].filter(Boolean).join(" · "));
     row.append(btn("Run search",()=>{room.close();study.restore(s)},"solid"),btn("Remove",()=>{data.searches=data.searches.filter(t=>t!==x);paint();save()}));
   },"Choose Filter opportunities → Save this search, or save filters in Updates, Research Monitor or Theme Explorer.");
 }
 function watched(x){
   const live=callById.get(x.id)||x;
   return data.follow.includes(x.id)||brief.followsId(x.id)||!!applicationStage(live)||!!activities.stateFor(live,"Opportunity")?.saved;
 }
 // Keep evidence for dated public calls independently of private folder records.
 function sample(x){
   return {id:x.id,title:x.title,url:x.url,org:x.org,end:x.deadlineAt||x.date,start:x.start||x.acceptingFrom||"",status:Catalog.status(x,campusDay(x.country||place)),checked:x.checked||"",warning:!!(x.changed||x.unavailable||x.conflict)};
 }
 const difference=Trust.revision;
 let calls=[],callById=new Map(),priorSources,priorScope;
 function sync(){
   read();updateSave.hidden=tab!=="Updates";
   const sources=Fresh.sources();
   if(sources!==priorSources||priorScope!==owner){
     calls=sources.flatMap(s=>s.calls.map(c=>({...s,...c,sourceRecord:true,sourceHash:s.hash,reviewed:true}))).filter(inPlace);
     callById=new Map(calls.map(c=>[c.id,c]));
     priorSources=sources;priorScope=owner;
   }
   const current=calls;
   let dirty=false;
   for(const x of current){
     const now=sample(x),prev=data.last[x.id];
     if(prev&&Object.keys(now).every(k=>now[k]===prev[k]))continue;
     if(prev?.checked>now.checked)continue;
     const kind=difference(prev,now);
     if(kind)data.events.unshift({kind,prev,now,time:Date.now()});
     // An unavailable source may not replace the last confirmed dates.
     const update=(now.warning||now.status==="Check dates")&&prev&&prev.url===now.url?
       {...prev,status:now.status,warning:true,confirmedStatus:prev.confirmedStatus||prev.status}:now;
     if(!kind&&prev&&Object.keys(update).every(k=>update[k]===prev[k]))continue;
     data.last[x.id]=update;
     dirty=true;
   }
   if(dirty){data.events.length=Math.min(data.events.length,250);save()}
   refreshBadge();
   if(references())checkNotices();
 }
 // Match locally. Never put bookmark notes, private tags or account IDs in a request.
 let inbox,watchStamp="",watchAttempt=0,watchFailed=false;
 function checkWhenVisible(){
   if(document.hidden||!navigator.onLine)return;
   read();if(references())checkNotices();
 }
 window.addEventListener("online",checkWhenVisible);
 document.addEventListener("visibilitychange",checkWhenVisible);
 setInterval(checkWhenVisible,15*60*1000);
 function references(){return data.queue.length+data.library.length}
 function invalidateInbox(){inbox=null}
 function notices(){
   return inbox??=Trust.paperInbox([...data.queue,...data.library],doi=>StudyHealth.paper(doi),data.noticeSeen);
 }
 // A changed date, source or linked correction produces a different key.
 const shelfKey=category=>category==="dates"?"dateComparisons":"reviewedPapers";
 function reviewed(category,token){
   read();const values=data[shelfKey(category)];
   return Array.isArray(values)&&values.includes(token);
 }
 function review(category,token){
   read();const k=shelfKey(category);
   const values=Array.isArray(data[k])?data[k]:[];
   data[k]=values.includes(token)?values.filter(x=>x!==token):[token,...values].slice(0,250);
   return save();
 }
 function library(user,records,index){
   if((user||null)!==(account.uid||null))return;
   read();
   const refs=records.map(({article})=>{
      const a=index.get(article);
      return a?{id:article,doi:a.doi||"",title:a.title}:{id:article};
   });
   let dirty=JSON.stringify(refs)!==JSON.stringify(data.library);
   for(const x of data.queue){
     const a=index.get(x.id);
     if(a?.doi&&x.doi!==a.doi){x.doi=a.doi;dirty=true}
   }
   if(dirty){data.library=refs;save();invalidateInbox()}
   refreshBadge();
   if(references())checkNotices();
 }
 function checkNotices(force=false){
   if(!references()||!force&&Date.now()-watchAttempt<900000)return;
   watchAttempt=Date.now();
   const requester=key();StudyHealth.load(force).then(w=>{
     if(key()!==requester||(!watchFailed&&watchStamp===w.asOf))return;
     watchFailed=false;watchStamp=w.asOf;
     if(room.open&&page==="Paper alerts")paint();
   }).catch (()=>{
     if(key()!==requester)return;watchFailed=true;watchAttempt=Date.now()-840000;
     if(room.open&&page==="Paper alerts")paint();
   });
 }
 function paperAlerts(){
   const state=notices();
   note("Saved library and reading queue on this device. Open Research Monitor to sync your library. Always check the publisher before citing.");
   const panel=el("section","","intakeLane");
   const count=el("h3",state.unread+" unread · "+state.total+(state.total===1?" saved reference":" saved references"));
   const message=watchFailed?"Refresh failed. Any earlier notices remain visible.":watchStamp?"Notice index · "+date(watchStamp):state.total?"Checking the notice index…":"Save a paper or add it to the reading queue to follow its notices.";
   panel.append(count,el("p",message),el("small",state.missing+" without a DOI · "+state.unconfirmed+" awaiting a metadata check. Coverage may be incomplete."));
   if(state.total){
     panel.append(btn("Check for notices",e=>{e.currentTarget.disabled=true;e.currentTarget.textContent="Checking…";checkNotices(true)}));
     if(state.unread)panel.append(btn("Mark all reviewed",()=>review(state.items.map(n=>n.token))));
   }
   list.append(panel);
   function review(tokens){
     data.noticeSeen=[...new Set([...tokens,...data.noticeSeen])].slice(0,1000);
     invalidateInbox();refreshBadge();paint();save();
   }
   rows(state.items,x=>{
     const {n,ref}=x;
     const row=card(ref.title||x.doi,[n.source,n.also,n.date||"Date unavailable",n.record&&"Record "+n.record].filter(Boolean).join(" · "));
     row.classList.add("paperNotice");row.dataset.severity=x.priority?"update":"urgent";
     row.prepend(el("strong",(x.read?"Reviewed":"Unread")+" · "+n.type,"noticeType"));
     row.append(el("small","Metadata checked · "+date(x.checked)));
     if(x.refId)row.append(link("Read notice ↗","https://doi.org/"+x.refId));
     row.append(link("Original paper ↗","https://doi.org/"+x.doi));
     if(!x.read)row.append(btn("Mark reviewed",()=>review([x.token]),"solid"));
   },state.total&&!watchFailed&&watchStamp?"No linked notices in the current index.":"");
 }
 function refreshBadge(){
   const n=data.events.filter(e=>e.time>data.seen&&watched(e.now)).length+notices().unread;
   const caption="My workspace"+(n?" · "+n+" new alerts":"");
   if(launch.textContent!==caption)launch.textContent=caption;
   launch.classList.toggle("hasChange",n>0);
 }
 addEventListener("watch-ready",e=>{
   read();invalidateInbox();refreshBadge();
   if(e.detail?.asOf){watchStamp=e.detail.asOf;watchFailed=false}
   if(room.open&&page==="Paper alerts")paint();
 });
 function routePanel(node,x){
   const campus=place==="JP"?"Asia/Tokyo":"Asia/Shanghai";
   const local=Trust.routeTime(x,campus);
   if(local)node.append(el("p","Campus · "+local.campus+"  /  Your time · "+local.device,"routeClock"));
   else node.append(el("small","Calendar date at the institution. Confirm the closing time."));
   const others=calls.filter(y=>y.id!==x.id&&y.url===x.url&&y.org===x.org);
   if(!others.length)return;
   const details=el("details","","routeTable");
   details.append(el("summary","Compare routes in this notice · "+(others.length+1)));
   details.ontoggle=()=>{
     if(!details.open)return;
     const content=el("div");
     content.append(el("small","Different awards, degrees and rounds can have different dates. Each line is a separate application route."));
     for(const c of [x,...others].sort((a,b)=>a.date.localeCompare(b.date))){
       const line=el("div"),time=Trust.routeTime(c,campus);
       const status=Catalog.status(c,campusDay(place));
       line.append(el("strong",(c.id===x.id?"Selected · ":"")+c.title),el("span",status+" · "+(c.start||c.acceptingFrom||"Unconfirmed start")+" → "+(time?.campus||c.date||"Unconfirmed close")));
       if(time)line.append(el("small","Your time · "+time.device));
       if(status==="Check dates")line.append(el("small",Catalog.proof(c,campusDay(place))||"Ask the institution before using this date."));
       content.append(line);
     }
     details.querySelector("div")?.remove();details.append(content);
   };
   node.append(details);
 }
 function follow(x){
   const label=()=>data.follow.includes(x.id)?"Stop watching":"Watch deadline";
   const b=btn(label(),()=>{
     data.follow=data.follow.includes(x.id)?data.follow.filter(k=>k!==x.id):[...data.follow,x.id];
     const ok=save();sync();
     b.textContent=ok?label():"Storage unavailable";
   });
   return b;
 }
 async function events(history,id){
   const items=history?[...data.events]:data.events.filter(e=>watched(e.now));
   note("Compared on this device after successful index loads. Times show when changes were noticed. Last 250 events retained. No email or push.");
   if(!history){
     const active=calls.filter(watched);
     list.append(el("h3","Watching · "+active.length));
     for(const x of active){
       const row=card(x.title,Catalog.status(x,campusDay(place))+" · "+(x.deadlineAt||x.date));
       routePanel(row,x);
       if(data.follow.includes(x.id))row.append(btn("Stop watching",()=>{data.follow=data.follow.filter(k=>k!==x.id);save();sync();paint()}));
       if(brief.followsId(x.id)||applicationStage(x)||activities.stateFor(x,"Opportunity")?.saved)row.append(el("small","Also followed, saved or tracked. Manage at the original record."));
       source(row,x)
     }
     list.append(el("h3","Changes · "+items.length));
     if(items.some(x=>x.time>data.seen))list.append(btn("Mark alerts seen",()=>{data.seen=Date.now();save();sync();paint()}));
   }
   if(history){
     const index=await study.loadEvidence();
     if(id!==generation)return;
     const past=[...(index?.changes||[]),...(index?.corrections||[])].filter(x=>urlOk(x.url)&&x.title&&x.info&&inPlace(x));
     if(index)items.push(...past.map(item=>({item})));else note("Source history unavailable. Showing local changes only.");
   }
   rows(items,e=>{
     if(e.item){const x=e.item,row=card(x.title,x.info);row.append(el("small","Source comparison · "+(x.date||"Date unknown")));source(row,x);return;}
     const row=card(e.kind+" · "+e.now.title,date(e.time)+" · Source check "+(e.now.checked||"unknown"));
     const summary=x=>[x.status,x.start&&"From "+x.start,"Due "+x.end].filter(Boolean).join(" · ");
     row.append(el("p",summary(e.prev)+" → "+summary(e.now)));
     if(e.prev.title!==e.now.title)row.append(el("p","Earlier title · "+e.prev.title));
     source(row,e.now);
   },history?"Future revisions to reviewed calls will appear here after the first comparison.":"Use Watch deadline in a reviewed opportunity. Saved and tracked calls are also checked when accessible.");
 }
 function evidence(x){
   read();
   const panel=el("details","","roomProof"), raw=CCTCView.raw(x);
   panel.append(el("summary","Source evidence & eligibility"));
   const status=x.reviewed?LiveData.explain(x,today()):"Unconfirmed · check the current intake and closing hour.";
   panel.append(el("p",status),el("p","Published · "+(x.posted||"Unknown")+"   /   Checked · "+(x.checked||raw.last||"Unknown")));
   source(panel,x);
   if(x.reviewed){panel.append(follow(x));if(callById.has(x.id))routePanel(panel,callById.get(x.id))}
   if(x.quote||raw.quote)panel.append(el("blockquote",x.quote||raw.quote));
   panel.append(el("h3","Eligibility check"));
   const profile=trip.matchProfile();
   const text=[x.title,x.desc,x.more,x.eligibility,x.level].filter(Boolean).join(" ");
   const degree=Object.keys(Catalog.levels).filter(k=>Catalog.levels[k].test(text));
   const result=profile?.level&&degree.includes(profile.level)?"Your level is mentioned":"Confirm your degree with admissions";
   panel.append(el("p",result+" · "+(degree.join(", ")||"No explicit level found")),el("p","Programme wording is a clue. Only the institution can determine eligibility."));
   const extra=el("div");panel.append(extra);
   function draw(d={}){
     extra.replaceChildren();
     const summary=el("strong","Self-check · 0 of 5 checked");summary.role="status";extra.append(summary);
     for(const [k,v] of [["Eligibility",x.eligibility||d.Eligibility],["Language",x.language||d.Language],["Nationality",x.nationality||d.Nationality],["Supervisor",x.supervisor||d.Supervisor],["Documents",x.documents||d.Documents]]){
       const line=el("label"), picker=el("select");
       picker.ariaLabel=k+" self-check";opts(picker,["Check evidence","I meet this","Evidence needed","Does not fit","Not required"]);
       picker.onchange=()=>{const all=[...extra.querySelectorAll("select")];summary.textContent="Self-check · "+all.filter(n=>n.selectedIndex>0).length+" of 5 checked · Gaps · "+all.filter(n=>n.selectedIndex===3).length+" · "+all.filter(n=>n.selectedIndex<1||n.selectedIndex===2).length+" to verify"};
       const clean=typeof v==="string"&&!/[\u0000-\u0008\u000e-\u001f�]/.test(v)?v:"";
       line.append(el("strong",k+" · "),document.createTextNode(clean||"Check original"),picker);extra.append(line);
     }
   }
   draw();panel.ontoggle=async()=>{if(panel.open&&x.editionKey){panel.ontoggle=null;const values=study.dossier(x,await study.loadEvidence());if(![...extra.querySelectorAll("select")].some(n=>n.selectedIndex))draw(values)}};
   extra.after(el("small","Your self-check clears when you leave this record."));
   $("body").querySelector("h2")?.nextElementSibling?.after(panel);
 }
 let topic="All topics";
 function queue(){
   note("Public papers saved locally on this device. Assign a topic in the paper reader. Use the arrows to set reading order.");
   const groups=["All topics",...new Set(data.queue.map(x=>x.topic))];
   if(!groups.includes(topic))topic=groups[0];
   const select=el("select");select.ariaLabel="Queue topic";opts(select,groups);select.value=topic;
   select.onchange=()=>{topic=select.value;paint()};list.append(select);
   const picked=data.queue.filter(x=>x.topic===topic||topic===groups[0]);
   rows(picked,(x,i)=>{
     const row=card(x.title,x.topic+" · "+x.date);
     const hits=notices().items.filter(a=>a.doi===Trust.key(x.doi));
     if(hits.length)row.append(btn("Publisher notices · "+hits.length,()=>open("Paper alerts")));
     source(row,x);
     for(const dir of [-1,1]){
       const y=picked[i+dir],b=btn(dir<0?"↑":"↓",()=>{
         const a=data.queue.indexOf(x),z=data.queue.indexOf(y);
         [data.queue[a],data.queue[z]]=[y,x];paint();save()
       });
       b.disabled=!y;b.ariaLabel=dir<0?"Move up":"Move down";row.append(b);
     }
     row.append(btn(x.done?"Read again":"Mark finished",()=>{x.done=!x.done;paint();save()}),btn("Remove",()=>{data.queue=data.queue.filter(t=>t!==x);invalidateInbox();refreshBadge();paint();save()}));
     if(x.done)row.prepend(el("small","Finished ✓"))
   },"Open a paper in Research Monitor and choose Add to queue.");
 }
 function researchButtons(row,s){
   const b=btn("Save this search",()=>keep({...s,dates:Fresh.filterStamp()},b));
   row.append(b);
 }
 function paper(node,x,org){
   read();
   const target=owner;
   const box=el("div"),input=el("input");
   input.maxLength=50;input.placeholder="Queue topic";input.ariaLabel="Queue topic";
   const existing=data.queue.find(y=>y.id===x.id);
   input.value=existing?.topic||"To read";
   const button=btn(existing?"Update queue":"Add to queue",()=>{
     if(target!==key())return;
     const entry={id:x.id,doi:x.doi||"",url:x.url,org,title:x.title,date:x.date,topic:input.value.trim()||"To read"};
     const prior=data.queue.find(y=>y.id===x.id);
     if(prior)Object.assign(prior,entry);else data.queue.push(entry);
     invalidateInbox();refreshBadge();checkNotices();
     button.textContent=save()?"In reading queue ✓":"Storage unavailable";
   });
   input.oninput=()=>button.textContent=data.queue.some(y=>y.id===x.id)?"Update queue":"Add to queue";
   box.append(input,button,btn("View queue",()=>open("Reading queue")));
   node.querySelector("h2").after(box);
 }
 function form(value,placeholder,run){
   const form=el("form"),input=el("input"),button=el("button","Apply","solid");
   input.type="search";input.placeholder=placeholder;input.ariaLabel=placeholder;input.maxLength=90;input.value=value;
   form.append(input,button);form.onsubmit=e=>{e.preventDefault();limit=12;run(input.value.trim())};list.append(form);
 }
 let subject;
 const recent=new Map(),inFlight=new Map();
 function index(file){
   if(inFlight.has(file))return inFlight.get(file);
   const pending=fetchIndex(file,()=>inFlight.get(file)===pending).finally(()=>{if(inFlight.get(file)===pending)inFlight.delete(file)});
   inFlight.set(file,pending);
   return pending;
 }
 async function fetchIndex(file,current){
   const name=file.slice(0,-5),people=name==="faculty-checks",last=recent.get(name);
   if(last&&Date.now()-last.read<300000)return last.data;
   const versions=await LiveData.revisions([people?"directory":"monitor"]);
   const next=await LiveData.publicCopy(name,versions[name],d=>people?
     Array.isArray(d)&&d.length&&d.every(x=>x?.title&&x.org&&Array.isArray(x.links)&&/^https:\/\//.test(x.url)):
     d?.articles?.length&&d.articles.every(x=>x.id&&x.title&&Array.isArray(x.authors)));
   if(!current())return recent.get(name)?.data||next.data;
   if(last&&last.at>next.at)return last.data;
   recent.set(name,{...next,read:Date.now()});
   return next.data;
 }
 const terms=t=>t.toLowerCase().split(/[,，;\s]+/u).filter(Boolean);
 let corroboratedOnly=false;
 let watchedOnly=false,officialOnly=false,intakeFilter="",degreeFilter="",schoolFilter="",allTerms=false;
 const facultyId=x=>"faculty|"+x.url+"|"+x.title+"|"+x.org;
 function availability(entry){
   if(!entry)return "Not checked";
   if(entry.day&&entry.day<=today()||entry.stage==="Needs a fresh check")return "Review due";
   if(["Accepting per reply","No intake per reply"].includes(entry.stage)){
     if(!entry.term||!Catalog.valid(entry.reply)||!Catalog.valid(entry.day)||entry.reply>today())return "Review due";
     return entry.stage;
   }
   return entry.stage;
 }
 function intakeLabel(entry){
   return entry?"Intake · "+availability(entry)+(entry.term?" · "+entry.term:""):"Track intake";
 }
 // One public lookup per directory version and Beijing date. Personal watch
 // and intake filters stay outside this cache and are read on every render.
 let directory;
 function prepareDirectory(faculty,routes,day){
   if(directory?.faculty===faculty&&directory.routes===routes&&directory.day===day)return directory;
   const grouped=new Map(),linked=new Map(),details=new Map();
   for(const r of routes){
     if(!grouped.has(r.person))grouped.set(r.person,[]);
     grouped.get(r.person).push(r);
   }
   let crossChecks=0;
   for(const profile of faculty){
     const items=Trust.currentIntake(profile,grouped.get(profile.title)||[],day);
     if(items.length)linked.set(profile,items);
     const proof=profile.links.find(l=>l.label==="External role evidence");
     if(proof)crossChecks++;
     const text=[profile.title,profile.org,profile.info,...items.map(r=>r.programme+" "+r.en)].join(" ").toLowerCase();
     details.set(profile,{proof,text});
   }
   directory={faculty,routes,day,linked,details,crossChecks};
   return directory;
 }
 async function supervisors(id){
   note("Matches use the terms printed on the profile. A documented role does not confirm current vacancies.");
   subject??=trip.matchProfile()?.subject||"";
   form(subject,"Research keywords, name or school",v=>{subject=v;paint()});
   const toggle=btn("With additional institutional evidence",()=>{
     corroboratedOnly=!corroboratedOnly;limit=12;paint();
   });
   toggle.setAttribute("aria-pressed",String(corroboratedOnly));
   const track=btn("My intake checks",()=>{trackingOnly=!trackingOnly;limit=12;paint()});
   track.setAttribute("aria-pressed",String(trackingOnly));
   const filter=el("select");
   filter.ariaLabel="Department reply status";
   filter.add(new Option("All intake checks",""));
   for(const v of ["Accepting per reply","No intake per reply","Review due","Asked department","To contact","Not checked"])filter.add(new Option(v,v));
   filter.value=intakeFilter;
   filter.onchange=()=>{intakeFilter=filter.value;limit=12;paint()};
   const lane=el("section","","intakeLane");
   lane.append(el("h3","Supervisor availability"),el("p","Your department replies stay on this device. Past supervision and available places are tracked separately."),filter,track,toggle);
   list.append(lane);
   const loading=el("p","Checking profiles…");list.append(loading);
   const faculty=await index("faculty-checks.json");
   if(id!==generation)return;
   loading.remove();
   const info=recent.get("faculty-checks");
   const current=today();
   const routes=window.CCTCIntakes||[];
   const {linked,details,crossChecks}=prepareDirectory(faculty,routes,current);
   const official=btn("Listed in a doctoral intake · "+linked.size,()=>{
     limit=12;officialOnly=!officialOnly;paint();
   });
   official.id="officialIntake";official.setAttribute("aria-pressed",String(officialOnly));
   const watched=btn("Watched profiles",()=>{watchedOnly=!watchedOnly;limit=12;paint()});watched.ariaPressed=String(watchedOnly);
   const total=el("small","");total.id="facultyWatchCount";total.role="status";
   const selected=ReviewWatch.follows();lane.append(watched,total,btn("Changes & retries",()=>StudyHealth.open("Changes")));ReviewWatch.counts();
   lane.append(official,el("small","A programme listing records a planned intake. Check availability, international eligibility and funding separately."));
   const catalogue=el("details","","programmeProof");
   catalogue.append(el("summary","Browse the 2027 CUC doctoral catalogue"));
   const directory=el("div");
   catalogue.ontoggle=()=>{
     if(!catalogue.open||directory.childElementCount)return;
     const search=el("input");search.type="search";search.ariaLabel="Search official programme list";search.placeholder="Name, keyword or programme code";
     const index=el("div"),summary=el("small");summary.role="status";
     const show=()=>{
       const term=search.value.trim().toLowerCase();
       let n=0;
       index.replaceChildren();
       for(const item of window.CCTCProgrammeList||[]){
         const all=(item.en+" "+item.programme).toLowerCase().includes(term);
         const names=item.names.filter(name=>all||name.includes(term));
         if(!names.length)continue;
         n+=names.length;
         const group=el("div","","noticeProof");
         group.append(el("strong",item.en+" · "+item.programme),el("p",names.join(" · ")),link("Official programme ↗",item.source));
         index.append(group);
       }
       summary.textContent=n+" listed names across matching programmes";
     };
     search.oninput=show;
     directory.append(el("p","Communication University of China · PhD 2027 · Checked 31 Dec 2026. A name on this list alone does not establish identity, an available place or an application route for international students."),link("Admissions directory ↗","https://yz.cuc.edu.cn/xsxwbsyjs_15061/list.htm"),search,summary,index);show();
   };
   catalogue.append(directory);lane.append(catalogue);
   note((info.saved?"Saved directory":"Directory")+" · latest profile check "+date(info.at));
   lane.insertBefore(el("p",crossChecks+" of "+faculty.length+" profiles have a role recorded by another institution. "+(faculty.length-crossChecks)+" await a second source."),filter);
   const school=x=>x.org.split(" · ")[0];
    const schoolSelect=el("select"),degreeSelect=el("select");
    const field=(label,control)=>{const wrap=el("label",label);control.ariaLabel=label;wrap.append(control);return wrap};
    const choices=[...new Set(faculty.map(school))].sort((a,b)=>a.localeCompare(b));
    schoolSelect.add(new Option("All institutions",""));
    for(const name of choices)schoolSelect.add(new Option(name,name));
    if(!choices.includes(schoolFilter))schoolFilter="";
    schoolSelect.value=schoolFilter;
    degreeSelect.add(new Option("All recorded roles",""));
    degreeSelect.add(new Option("Doctoral supervision","doctoral"));
    degreeSelect.add(new Option("Master’s supervision","masters"));
    degreeSelect.value=degreeFilter;
    const change=()=>{degreeFilter=degreeSelect.value;schoolFilter=schoolSelect.value;limit=12;paint()};
    schoolSelect.onchange=degreeSelect.onchange=change;
    const match=btn("Match every keyword",()=>{allTerms=!allTerms;limit=12;paint()});
    match.setAttribute("aria-pressed",String(allTerms));
    const reset=btn("Clear filters",()=>{
      subject=degreeFilter=schoolFilter=intakeFilter="";watchedOnly=trackingOnly=corroboratedOnly=allTerms=officialOnly=false;limit=12;paint()
    });
    const grid=el("div","","facultyFilter");
    grid.append(field("Institution",schoolSelect),field("Recorded role",degreeSelect));
    lane.insertBefore(grid,filter);lane.append(match,reset);
    const q=[...new Set(terms(subject))];
   const matches=faculty.filter(x=>{
      if(watchedOnly&&!selected.has(ReviewWatch.identity(x)))return false;
      if(officialOnly&&!linked.has(x))return false;
      if(schoolFilter&&school(x)!==schoolFilter)return false;
      const roles=x.info.split(" · ")[0];
      if(degreeFilter==="doctoral")return /doctoral (?:and master[’']s )?supervisor|PhD supervisor/i.test(roles);
      if(degreeFilter==="masters")return /master[’']?s? supervisor/i.test(roles);
      return true;
    }).map(x=>{
     const {text,proof}=details.get(x);
     return {x,hits:q.filter(t=>text.includes(t)),proof};
   }).filter(y=>(!trackingOnly||data.checks[facultyId(y.x)])&&(!intakeFilter||availability(data.checks[facultyId(y.x)])===intakeFilter)&&(!corroboratedOnly||y.proof)&&(!q.length||(allTerms?y.hits.length===q.length:y.hits.length))).sort((a,b)=>b.hits.length-a.hits.length||Number(!!b.proof)-Number(!!a.proof));
   list.append(el("strong",matches.length+(matches.length===1?" profile":" profiles")));
   rows(matches,({x,hits,proof})=>{
     const summary=x.info.split(" · ").filter(s=>s!=="Confirm current intake."&&s!==proof?.note).join(" · ");
     const row=card(x.title,summary);row.prepend(el("small",school(x),"facultyCampus"));
     const retired=x.links.find(l=>l.label==="Retired staff directory"&&urlOk(l.url));
     if(retired){
       const status=el("div","","noticeProof");
       status.append(el("strong","Historical role · Listed as retired"),link("University retirement register",retired.url));
       row.append(status);
     }
     const listings=linked.get(x)||[];
     for(const item of listings){
       const proofCard=el("div","","noticeProof");
       proofCard.append(el("strong",item.cycle+" PhD · "+item.en),el("span",item.programme),
         el("small",(item.aged?"Recheck required · ":"Listed in catalogue · ")+"Checked "+item.checked+" · Places and eligibility unconfirmed"),
         link("Read the official listing ↗",item.source));
       row.append(proofCard);
     }
     const intake=el("details","","intakeReview");
     const key=facultyId(x),stored=data.checks[key];
     const title=el("summary",intakeLabel(stored));
     intake.append(title,el("small","This is your own follow-up record. Only the department can confirm a vacancy."));
     localReview(intake,"faculty",key.slice(8),["To contact","Asked department","Accepting per reply","No intake per reply","Needs a fresh check"]);
     intake.addEventListener("click",e=>{
       if(e.target.tagName!=="BUTTON")return;
       const current=data.checks[key];
       title.textContent=intakeLabel(current);
     });
     const ask=el("details"),question=el("textarea");
     question.readOnly=true;question.rows=4;question.ariaLabel="Question for the department";
     const questionText=()=>{
       const term=intake.querySelector('[aria-label="Degree and intake"]')?.value.trim();
       question.value=retired?"Could you recommend a current supervisor in the field previously covered by "+x.title+" at "+x.org+(term?" for "+term:"")+"?\n"+retired.url:"Is "+x.title+" supervising new international students "+(term?"for "+term:"in the next intake")+" at "+x.org+"? Could you confirm the programme, any prior approval, funding route and application deadline?\n"+x.url+listings.map(r=>"\n"+r.cycle+" · "+r.programme+" · "+r.source).join("");
     };
     ask.ontoggle=()=>{if(ask.open)questionText()};
     ask.append(el("summary","Ask about places"),question,btn("Copy question",async e=>{
       const b=e.currentTarget;questionText();
       try{await navigator.clipboard.writeText(question.value);b.textContent="Copied"}
       catch{question.focus();question.select();b.textContent="Choose Copy"}
     }));
     ReviewWatch.mount(row,x,listings.map(r=>r.source),()=>{if(watchedOnly&&generation===id)paint()});
     row.append(intake,ask);
     if(proof?.note)row.append(el("small",(ReviewWatch.expired(proof.checked,180)?"Historical role · Recheck source. ":"")+proof.note+(proof.checked?" · Evidence reviewed "+proof.checked:"")));
     if(hits.length)row.append(el("p","Matched · "+hits.join(", ")));
     const records=x.links.filter(l=>l.label==="Doctoral defence record"&&urlOk(l.url));
     if(records.length){
       row.append(el("small","Past doctoral supervision · Confirm current availability with the department."));
       for(const r of records)row.append(link("Graduate school · "+r.note,r.url));
     }
     source(row,x);if(proof&&urlOk(proof.url))row.append(link("Additional role evidence",proof.url));
     else {
       const extra=x.links.find(l=>["Secondary reference","Published author biography"].includes(l.label));
       if(extra&&urlOk(extra.url)){
         row.append(link(extra.label,extra.url),el("small",extra.note||"Historical author biography"));
       }
       row.append(el("small","Independent institutional confirmation pending"));
     }
   },trackingOnly?"Open Track intake on a profile and save progress to see it here.":"Try a shorter term or a Chinese keyword such as 新闻 or 传播.");
 }
 async function digest(id){
   note("Papers added to the available index over the last 24 hours or 7 days. Publication may be earlier. A custom topic overrides profile interests.");
   const next=v=>{data.range=v;paint();save()};
   for(const d of [1,7]){
     const b=btn(d===1?"Daily":"Weekly",()=>next(d));b.setAttribute("aria-pressed",String(data.range===d));list.append(b)
   }
   form(data.topic,"Topic or author · clear to use profile",v=>{data.topic=v;paint();save()});
   const loading=el("p","Reading the research index…");list.append(loading);
   const papers=await index("research.json");
   if(id!==generation)return;
   const q=terms(data.topic), now=Date.now();
   const filtered=papers.articles.filter(x=>{
      if((x.archiveImport||x.source==="OpenAlex archive")||LiveData.paperReview(x))return false;
      const age=now-Date.parse(x.added);
      if(!(age>=0&&age<=data.range*86400000)||activities.hidden(x,"Research"))return false;
      const text=[x.title,x.authors,x.abstract].join(" ").toLowerCase();
      return q.length?q.every(t=>text.includes(t)):study.match(x);
   }).sort((a,b)=>Date.parse(b.added)-Date.parse(a.added));
   loading.textContent=filtered.length+" papers · "+(q.length?data.topic:study.enabled()?"Your profile":"All subjects");
   rows(filtered,x=>{
     const row=card(x.title,"Indexed "+date(x.added)+" · "+x.authors.join(", "));
     source(row,x);
     const add=btn("Add to queue",()=>{
       if(!data.queue.some(y=>y.id===x.id))data.queue.push({id:x.id,doi:x.doi||"",title:x.title,date:x.date,url:x.url,topic:data.topic||"To read"});
       invalidateInbox();refreshBadge();checkNotices();
       add.textContent=save()?"In queue ✓":"Storage unavailable";
     });row.append(add);
   },"No matching additions. Try Weekly or clear the topic.");
 }
 let decisionFilter="Needs attention",trackingOnly=false;
 let decisionVersion="";
 function callVersion(){
   const date=campusDay(place);return date+JSON.stringify(calls.map(x=>[x.id,x.start,x.acceptingFrom,x.date,x.deadlineAt,x.url,x.checked,x.conflict,x.title,Catalog.status(x,date),watched(x)]));
 }
 function decisions(){
   decisionVersion=callVersion();
   const day=campusDay(place),priority={"Check dates":0,"Open":1,"Upcoming":2,"Closed":3};
   const groups=["Needs attention","Following","Open","Upcoming","Check dates","Closed"];
   const items=calls.map(x=>({x,state:Catalog.status(x,day),followed:watched(x)}))
     .filter(r=>Object.hasOwn(priority,r.state))
     .sort((a,b)=>Number(b.followed)-Number(a.followed)||priority[a.state]-priority[b.state]||a.x.date.localeCompare(b.x.date));
   function matches(r,k){
     if(k==="Following")return r.followed;
     if(k==="Needs attention")return r.state==="Check dates"&&r.followed||r.state==="Open"&&(r.followed||Date.parse(r.x.date)-Date.parse(day)<=14*86400000);
     return r.state===k;
   }
   note("Application decisions · "+day+" · "+(place==="JP"?"Tokyo":"Beijing")+" time. Check eligibility and the final hour with the institution.");
   const group=el("div","","decisionOptions");group.role="group";group.ariaLabel="Application priorities";
   for(const k of groups){
     const count=items.filter(r=>matches(r,k)).length;
     const b=btn(k+" · "+count,()=>{decisionFilter=k;limit=12;paint();list.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})});
     b.setAttribute("aria-pressed",String(k===decisionFilter));group.append(b);
   }
   list.append(group,el("p","Needs attention includes openings due within 14 days and followed calls that are open or need a date check."));
   rows(items.filter(r=>matches(r,decisionFilter)),({x,state,followed})=>{
     const reason=Catalog.proof(x,day);
     const action=state==="Closed"?"Archived · Look for a new round":state==="Upcoming"?"Plan ahead · Applications have not started":state==="Open"?"Review the requirements and prepare your documents":"Clarify the date before applying";
     const row=card(x.title,x.org+" · "+action);
     row.append(el("strong",state+(followed?" · Following":"")),
       el("p","Opens "+(x.start||x.acceptingFrom||"unconfirmed")+" · Due "+(x.deadlineAt||x.date||"unconfirmed")),
       el("small",(reason?reason+" · ":"")+"Last match "+(x.checked||"unknown")));
     if(x.conflict)row.append(btn("Compare sources",()=>StudyHealth.open("Deadlines",x.id)));
     if(urlOk(x.url))row.append(link("Official notice",x.url));
     row.append(follow(x));
     const d=el("details");d.append(el("summary","Check this deadline"));
     localReview(d,"deadline",x.id+"|"+x.url+"|"+(x.start||x.acceptingFrom||"")+"|"+(x.deadlineAt||x.date)+"|"+state,["To check","Asked admissions","Reply received","Recheck required"]);
     d.append(el("small","Private progress only. New dates or a changed status need a fresh review."));row.append(d);routePanel(row,x);
   },items.length?"No calls in this view. Choose another group.":"No reviewed rounds loaded for this destination. Check Sources or try again online.");
 }
 function localReview(container,group,id,stages){
   const recordKey=group+"|"+id;
   const now=data.checks[recordKey]||{};
   const stage=el("select"),day=el("input"),label=el("label","Your review "),reminder=el("label","Check again on "),message=el("small");
   stage.ariaLabel=group==="faculty"?"Personal intake status":"Personal deadline review";
   for(const s of stages)stage.add(new Option(s,s));
   if(stages.includes(now.stage))stage.value=now.stage;
   day.type="date";day.value=now.day||"";label.append(stage);reminder.append(day);
   const faculty=group==="faculty",term=el("input"),reply=el("input");
   if(faculty){
     term.maxLength=70;term.placeholder="PhD · Autumn 2027";term.ariaLabel="Degree and intake";term.value=now.term||"";
     reply.type="date";reply.max=today();reply.ariaLabel="Date of department reply";reply.value=now.reply||"";
     const termLabel=el("label","Degree and intake "),replyLabel=el("label","Date of department reply ");
     termLabel.append(term);replyLabel.append(reply);
     label.append(el("small","For a positive or negative reply, enter the intake, reply date and next check. A due reply returns to review."));
     const controls=el("div","","intakeFields");controls.append(termLabel,replyLabel);
     container.append(controls);
     function requireProof(){
       const answered=["Accepting per reply","No intake per reply"].includes(stage.value);
       term.required=reply.required=day.required=answered;
       term.setCustomValidity(answered&&!term.value.trim()?"Enter the degree and intake.":"");
       day.min=answered&&reply.value?reply.value:"";
     }
     term.oninput=stage.onchange=reply.onchange=requireProof;
     requireProof();
   }
   message.role="status";
   function show(){
     const entry=data.checks[recordKey];
     message.textContent=entry?"Saved on this device · "+date(entry.time)+(entry.day&&entry.day<=today()?" · Review due":""):"Only on this device";
   }
   const commit=btn("Save progress",()=>{
     if(faculty){stage.onchange();if(!term.reportValidity()||!reply.reportValidity())return}
     if(!day.reportValidity())return;
     if(owner!==scopeKey||owner!==key())return;
     data.checks[recordKey]={stage:stage.value,day:day.value,time:Date.now(),...(faculty?{term:term.value.trim(),reply:reply.value}:{})};
     if(save())show();else message.textContent="Storage unavailable. Progress lasts only for this visit.";
   });
   const clear=btn("Clear progress",()=>{
     if(owner!==scopeKey||owner!==key())return;
     delete data.checks[recordKey];stage.selectedIndex=0;day.value="";if(faculty){term.value=reply.value="";stage.onchange()}
     if(save())show();else message.textContent="Storage unavailable. Could not clear the saved record.";
   });
   const scopeKey=owner;
   container.append(label,reminder,commit,clear,message);show();
 }
 const pages={"Searches":searches,"Decisions":decisions,"Deadline alerts":()=>events(false),"Paper alerts":paperAlerts,"Reading queue":queue,"My digest":digest,"Supervisors":supervisors,"History":id=>events(true,id)};
 async function paint(){
   back.hidden=!previous.length;
   const id=++generation;list.replaceChildren();
   for(const b of tabs.children)b.setAttribute("aria-pressed",String(b.textContent===page));
   try{await pages[page](id)}catch{if(id===generation)note("The index could not be loaded. Select this tab to retry.")}
 }
 function open(name="Searches",showWatched=false){
   if(!room.open)previous.length=0;else if(owner!==key())return;
   else if(page!==name){previous.push({name:page,y:room.scrollTop,limit});if(previous.length>15)previous.shift()}
   read();if(showWatched&&name==="Supervisors"){subject=degreeFilter=schoolFilter=intakeFilter="";trackingOnly=corroboratedOnly=allTerms=officialOnly=false;watchedOnly=true}
   page=name;limit=12;sync();paint();
   if(!room.open)room.showModal();
   room.scrollTop=0;
 }
 for(const name of Object.keys(pages))tabs.append(btn(name,()=>open(name)));
 addEventListener("radar-sync",async e=>{
   read();checkNotices(!!e.detail?.manual);
   if(!room.open||!["Supervisors","My digest"].includes(page))return;
   const when=generation,people=page==="Supervisors",name=people?"faculty-checks":"research";
   const v=await LiveData.revisions([people?"directory":"monitor"],e.detail?.manual);
   if(!room.open||generation!==when||!v[name]||recent.get(name)?.hash===v[name].hash)return;
   recent.delete(name);inFlight.delete(name+".json");
   if(room.querySelector("input:focus,textarea:focus,select:focus,.intakeReview[open]"))return;
   const y=room.scrollTop;await paint();room.scrollTop=y;
 });
 room.onclose=()=>{if(!room.open){generation++;CCTCMotion.afterClose(room,()=>list.replaceChildren())}};
 addEventListener("cctc-user-changed",()=>{room.close();subject=undefined;watchedOnly=trackingOnly=corroboratedOnly=allTerms=officialOnly=false;schoolFilter=degreeFilter=intakeFilter="";decisionFilter="Needs attention";topic="All topics";owner=null;sync()});
 addEventListener("radar-render",()=>{
   if(busy)return;busy=true;queueMicrotask(()=>{
    busy=false;
    if(owner&&owner!==key()){room.close();subject=undefined;topic="All topics";watchedOnly=trackingOnly=corroboratedOnly=allTerms=officialOnly=false;schoolFilter=degreeFilter=intakeFilter=""}
    sync();saveCall.textContent=updateSave.textContent="Save this search";
    if(room.open&&page==="Decisions"&&decisionVersion!==callVersion()){
      const refresh=()=>{const y=room.scrollTop;paint().then(()=>{if(room.open&&page==="Decisions")room.scrollTop=y})};
      if(!list.querySelector("details[open]"))refresh();
      else if(!status.querySelector("button")){
        status.append(" Sources changed. Save any edits before refreshing. ",btn("Review latest dates",refresh));
      }
    }
   });
 });
 addEventListener("storage",e=>{if(e.key===key()){owner=null;sync();if(room.open)paint()}});
 sync();
 return {open,keep,reviewed,review,library,researchButtons,paper,evidence,difference,sync};
})();
ReviewWatch.launch();
