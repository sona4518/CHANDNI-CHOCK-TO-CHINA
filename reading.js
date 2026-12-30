// Public catalogue workspaces only. Private notes, imports and credentials stay out of these snapshots.
window.study = (() => {
 const aliases={
 Scholarships:/scholarship|fellowship|stipend|funding|奖学金|奖助|奨学金|资助/i,
 Admissions:/admission|application|intake|入学|招生|留学生/i,
 Research:/research|journal|doctoral|研究|论文|博士/i,
 Journalism:/journalism|newsroom|reporting|新闻|新聞/i,
 Media:/media|媒体|传媒|媒介/i,
 Communication:/communication|传播|傳播/i,
 "AI & technology":/\bAI\b|artificial intelligence|technology|digital|算法|人工智能|技术/i,
 "Public policy":/policy|governance|politic|政策|政治/i,
 "Arts & culture":/\barts?\b|culture|cultural|design|film|艺术|文化/i,
 Business:/business|econom|finance|management|经济|商业|金融/i,
 Health:/health|medicin|public health|医|健康/i,
 Environment:/climate|environment|ecology|气候|环境/i,
 "Film & documentary":/cinema|film|documentar|电影|影视|纪录片/i,
 "Digital platforms":/platform|social media|short video|digital media|social network|平台|社交媒体|短视频/i,
 "Public relations":/public relations|strategic communication|crisis communication|公共关系|危机传播/i,
 "Advertising & brands":/advertis|marketing|brand(?:ing)?\b|广告|营销|品牌/i,
 "International communication":/global communication|international communication|cross.cultural|transnational media|国际传播|跨文化/i,
 "China studies":/sinolog|chinese studies|china studies|contemporary china|中国研究|汉学/i,
 "Supervisors & labs":/supervisor|faculty|research group|research lab|laborator|导师|课题组|实验室/i,
 "Papers & publishing":/call for papers|journal|publication|publishing|peer.review|期刊|征稿|出版|论文/i,
 "Exchange & summer schools":/exchange|summer school|winter school|visiting student|交换生|夏令营|暑期学校|冬令营/i,
 "Internships & careers":/internship|career|recruitment|job opening|实习|职业|招聘/i,
 "Mandarin & HSK":/mandarin|chinese language|\bHSK[K]?\s*\d*|汉语|中文教育/i,
 "Language study":/language|mandarin|HSK|汉语|语言/i,
 Conferences:/conference|call for papers|symposium|会议|征稿/i,
 Books:/\bbooks?\b|monograph|图书|出版/i
 };
 const interestGroups=[
   ["Study & careers",["Scholarships","Admissions","Research","Journalism","Exchange & summer schools","Internships & careers"]],
   ["Media & communication",["Media","Communication","Film & documentary","Digital platforms","Public relations","Advertising & brands","International communication","AI & technology"]],
   ["Academic resources",["Supervisors & labs","Papers & publishing","Conferences","Books"]],
   ["Language & society",["Mandarin & HSK","Language study","China studies","Arts & culture","Public policy","Business","Health","Environment"]]
 ];
 const interests=interestGroups.flatMap(([,items])=>items);
 let owner,profile,tests=[],terms=[],revision=0;
 const key=()=>account.uid||account.name||"guest";
 function profileChanged(){
   owner=key(); revision++;
   profile=account.uid && window.trip ? trip.pref("discoveryProfile",null):null;
   tests=interests.filter(x=>profile?.interests?.includes(x)).map(i=>aliases[i]);
   terms=(window.trip?.matchProfile()?.subject||"").toLowerCase().split(/[,，;]/).map(t=>t.trim()).filter(Boolean);
 }
 function stamp(){if(owner!==key())profileChanged();return revision}
 function enabled(){stamp();return !!(profile?.personal&&tests.length)}
 function match(x){
   if(!enabled())return true;
   const text=[x.title,x.org,x.desc,x.more,x.cat,x.type,x.info,x.abstract,x.keywords,x.subject,x.book?"book":""].join(" ").toLowerCase();
   return tests.some(r=>r.test(text)) || terms.some(t=>text.includes(t));
 }
 function toggle(){
   const next={...profile,personal:!enabled()};
   try{trip.savePref("discoveryProfile",next)}catch{return alert("Allow storage to change this setting.")}
   profileChanged();render();dispatchEvent(new Event("study-filter"));
 }
 const quiet=()=>!!document.querySelector('#detail[open],#fieldDesk[open],dialog[aria-label="CCTC research desk"][open],#comparison[open],dialog.comparison[open],dialog[open]:has(.decision)');
 function focus(){
   const on=quiet();
   document.body.toggleAttribute("data-deep-reading",on);
   const video=$("painting");
   if(video?.tagName==="VIDEO"){
     if(on&&!video.paused){video.dataset.studyPaused="1";video.pause()}
     else if(!on&&video.dataset.studyPaused){delete video.dataset.studyPaused;video.play().catch(()=>{})}
   }
 }
 new MutationObserver(focus).observe(document.body,{subtree:true,attributes:true,attributeFilter:["open"]});
 function status(x,isNews=false){
   const context=LiveData.review(x);
   if(context)return context.status+" · "+context.info;
   if(x.reviewed&&!isNews){
     const s=Catalog.status(x,campusDay(x.country||place));
     return [s==="Check dates"?"Needs review":s==="Closed"?"Past deadline":s==="Upcoming"?"Future round":"", LiveData.explain(x,campusDay(x.country||place)),
       x.posted?"Published "+x.posted:"",x.checked?"Last match "+x.checked:""].filter(Boolean).join(" · ");
   }
   const raw=CCTCView.raw(x), hint=CCTCView.signal(raw);
   const past=!isNews&&Catalog.status(x,campusDay(x.country||place))==="Closed";
   const org=raw.org||x.org;
   const sourceCheck=isNews&&feed.checks[org];
   const date=raw.checked||raw.last||sourceCheck;
   const checked=date&&Number.isFinite(Date.parse(date))?String(date).slice(0,10):"";
   const changed=/correction|revised|amended|更正|修订/i.test(raw.title||"");
   return [hint||(changed?"Revision mentioned":past?"Past deadline":isNews?"News · check the original":Catalog.status(x,today())==="Open"?"Listed deadline · confirm time":"Deadline unconfirmed"),
     checked?(sourceCheck&&!raw.checked&&!raw.last?"Source checked ":"Observed ")+checked:"Check date unavailable",
     sourceCheck&&rawFeed.failed?.includes(org)?"Latest check failed":""].filter(Boolean).join(" · ");
 }
 function trust(card,x,before,isNews=false){
   const strip=el("small",status(x,isNews),"sourceLine");
   const day=campusDay(x.country||place);
   const state=isNews?"":Catalog.status(x,day);
   const check=x.checked||(isNews?feed.checks[x.org]:x.last);
   const age=check?Math.round((Date.parse(day)-Date.parse(String(check).slice(0,10)))/86400000):NaN;
   const failure=x.unavailable||x.changed||x.conflict||(isNews&&rawFeed.failed?.includes(x.org));
   const verified=Number.isFinite(age)&&age>=0;
   strip.dataset.fresh=failure||state==="Check dates"?"review":!verified||age>7?"old":"recent";
   const badge=failure?"Needs review":!verified?"Check unknown":age===0?"Checked today":age===1?"Checked yesterday":"Checked "+age+" days ago";
   strip.prepend(el("b",badge));
   const moment=t=>Number.isFinite(Date.parse(t))?new Date(t).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"}):"Unknown";
   if(x.sourceRecord&&!isNews){
     const label=state==="Open"?"Verified window":"Last source match";
     strip.append(el("span",label+" · "+moment(x.confirmedAt)+" · local time","proofClock"));
   }
   if(!isNews&&["Open","Check dates","Upcoming"].includes(state)){
     const why=btn(state==="Open"?"Why open?":state==="Upcoming"?"View dates":"Check evidence",()=>{
       const day=campusDay(x.country||place),state=Catalog.status(x,day);
       const d=el("dialog","","healthZone"),head=el("header");
       d.ariaLabel="Application evidence";
       head.append(btn("Close ×",()=>d.close()),el("h2",state==="Open"?"Application window":state));
       const zone=x.country==="JP"?"Tokyo":"Beijing";
       const reasons=Catalog.proof(x,day);
       d.append(head,el("h3",x.title),el("p",x.org),
         el("p",reasons||"The reviewed notice covers this round. Availability and remaining places can change."),
         el("p","Opens · "+(x.start||x.acceptingFrom||"Not confirmed")+"   /   Deadline · "+(x.deadlineAt||x.date||"Not confirmed")+" · "+zone),
         el("p","Editorial review · "+(x.reviewedOn||"Not recorded")+"   /   Last source match · "+(x.checked||"Unknown")),
         el("p",x.deadlineAt?"The exact time takes priority.":"Closing hour not specified. Check the notice before submitting."));
       if(x.sourceRecord){
         const trail=el("section","","proofTimeline");
         trail.append(el("h4","Source checks · your local time"),
           el("p","Most recent attempt · "+moment(x.attemptedAt)),
           el("p","Last content match · "+moment(x.confirmedAt)),
           el("p",x.unavailable||x.issue?"Could not reach the source on the latest check.":x.changed?"Source text or attachment changed. Review the new notice.":x.conflict?"Two sources disagree. Ask the issuing office.":"The source is checked against the reviewed notice. A match older than 48 hours goes back to Check dates."));
         if(state==="Open")trail.append(el("small","The published application window is current. Confirm vacancies and your eligibility with the institution."));
         d.append(trail);
       }
       if(/^https?:\/\//i.test(x.url||""))d.append(link("Official notice",x.url));
       if(x.attachment&&/^https:\/\//i.test(x.attachment))d.append(link("Application guide",x.attachment));
       if(x.conflict)d.append(btn("Compare notices",()=>StudyHealth.open("Deadlines",x.id)));
       d.onclose=()=>CCTCMotion.remove(d);document.body.append(d);d.showModal();
     },"whyDate");
     strip.append(why);
   }
   if(!isNews&&Catalog.status(x,today())==="Closed")strip.dataset.past="yes";
   card.insertBefore(strip,before);
 }
 let evidence,referenceAt=0;
 const feeds={};
 async function current(name,group){
   const last=feeds[name];
   if(last&&Date.now()-last.read<240000)return last.data;
   const versions=await LiveData.revisions([group]);
   if(last?.hash && versions[name]?.hash===last.hash){last.read=Date.now();return last.data}
   try{
     const next=await LiveData.publicCopy(name,versions[name],d=>name==="research"?d?.articles?.length&&d.journals?.length:Array.isArray(d?.corrections)&&d.dossiers);
     if(last&&(last.at>next.at||next.saved&&last.at===next.at))return last.data;
     feeds[name]={...next,read:Date.now()};
     return next.data;
   }catch{return last?.data||null}
 }
 function loadEvidence(){
   if(!evidence||Date.now()-referenceAt>=240000){
     referenceAt=Date.now();
     evidence=current("updates16","campus").then(value=>{if(!value)evidence=null;return value});
   }
   return evidence;
 }
 function dossier(x,data){
   const d=data?.dossiers?.[x.url];
   if(!x.editionKey)return {};
   return (d?.edition===x.editionKey?d:data?.history?.[x.url]?.findLast?.(v=>v.edition===x.editionKey))?.values||{};
 }
 function compare(programs){
   const box=el("section","","decision");const items=programs.filter(Boolean);
   const draw=data=>{
     const table=el("table"),head=el("tr"),body=el("tbody"),scroller=el("div","","tableScroll");
     scroller.tabIndex=0;scroller.setAttribute("aria-label","Scholarship comparison");
     head.append(el("th","Compare"));for(const x of items)head.append(el("th",x.title));
     const thead=el("thead");thead.append(head);table.append(thead,body);
     const fields=[
       ["Deadline",x=>x.date?fmt(x.date)+" · "+(x.country==="JP"?"Tokyo":"Beijing"):"Confirm date"],
       ["Source status",x=>status(x)],
       ["Funding", (x,d)=>x.funding||d.Funding||x.desc],
       ["Tuition", (x,d)=>x.tuition||d.Tuition, /tuition|学费/i],
       ["Stipend",(x,d)=>x.stipend||d.Stipend,/stipend|allowance|生活费/i],
       ["Housing",(x,d)=>x.accommodation||d.Accommodation,/housing|accommodation|住宿/i],
       ["Eligibility",(x,d)=>x.eligibility||d.Eligibility||x.more],
       ["Degree",(x,d)=>x.degree||x.level||d.Degree,/master|bachelor|doctoral|phd|本科|硕士|博士/i],
       ["Language",(x,d)=>x.language||d.Language,/language|ielts|toefl|hsk|语言/i],
       ["Supervisor",(x,d)=>x.supervisor||d.Supervisor,/supervisor|导师/i],
       ["Documents",(x,d)=>x.documents||d.Documents,/documents|references|transcript|referee|材料/i],
       ["My stage",x=>applicationStage(x)||"Not tracked"],
       ["Original",x=>x.url]];
     for(const [title,get,pattern] of fields){
       const tr=el("tr"),label=el("th",title);label.scope="row";tr.append(label);
       for(const x of items){
         const value=get(x,dossier(x,data))|| (pattern&&[x.desc,x.more,x.quote].find(t=>t&&pattern.test(t)));
         const td=el("td");
         if(title==="Original"&&/^https:\/\//i.test(x.url))td.append(link(x.org||"Check source",x.url));
         else td.textContent=value?String(value):"Check source";
         tr.append(td);
       }
       body.append(tr);
     }
     scroller.append(table);
     const diff=btn("Only differences",()=>{
       const on=diff.getAttribute("aria-pressed")!=="true";diff.setAttribute("aria-pressed",String(on));
       for(const row of body.rows)row.hidden=on&&new Set([...row.cells].slice(1).map(c=>c.querySelector("a")?.href||c.textContent)).size===1;
     });
     diff.hidden=items.length<2;
     box.replaceChildren(el("h3","Decision table"),el("p","Source excerpts may be incomplete. Check the original before applying."),diff,scroller);
   };
   draw();loadEvidence().then(data=>{if(data && box.isConnected && !box.querySelector('[aria-pressed="true"]'))draw(data)});
   return box;
 }

 const panel=el("div","","studyBar"), resume=btn("Continue",restore),choice=btn("",toggle),digest=el("details");
 panel.id="studyBar"; panel.append(choice,resume,digest);$("message").after(panel);
 const title=el("summary","Since your last visit"),list=el("div");
 digest.append(title,list);digest.hidden=resume.hidden=choice.hidden=true;
 const hash=CCTCEditions.short;
 const local=(type)=>"study:1:"+key()+":"+place+":"+type;
 function read(type){try{return JSON.parse(localStorage.getItem(local(type)))}catch{return null}}
 function put(type,item){try{localStorage.setItem(local(type),JSON.stringify(item));return true}catch{return false}}
 let lastKey="",previous={},baseline={},lastFeed,lastRows,readingId="",lastAlerts;
 let additions=[],research=[],notices=[],timer,task;
 function changes(){
   list.replaceChildren();
   let rows=[...additions,...research,...notices].filter(r=>r.always||match(r.x));
   digest.hidden=!rows.length;
   title.textContent="Since your last visit · "+rows.length;
   if(!rows.length)return;
   const counts=new Map();
   for(const r of rows)counts.set(r.label,(counts.get(r.label)||0)+1);
   list.append(el("p",[...counts].map(([label,n])=>n+" "+label).join("   ·   ")),el("small","Changes in the indexes loaded on this device. Publication dates may be earlier."));
   const find=el("input");find.type="search";find.ariaLabel="Search changes";find.placeholder="Search changes";
   const group=el("select");group.ariaLabel="Filter changes";opts(group,["All changes",...counts.keys()]);
   const output=el("div");list.append(find,group,output);let filtered=rows,start=0;
   find.oninput=group.onchange=()=>{filtered=rows.filter(r=>(!group.selectedIndex||r.label===group.value)&&[r.x.title,r.x.org].join(" ").toLowerCase().includes(find.value.trim().toLowerCase()));start=0;output.replaceChildren(el("small",filtered.length+" matching changes"));page()};
   const more=btn("More changes",page);
   function page(){
     more.remove();
     for(const {label,x} of filtered.slice(start,start+8)){
       const line=el("p");line.append(el("small",label+" · "),link(x.title,x.url));output.append(line);
     }
     start+=8;if(start<filtered.length)output.append(more);
   }
   page();
 }
 function diff(name,records){
   const snapshot={},rows=[],prior=previous[name]||baseline[name];
   for(const x of records){
     if(!x.url?.startsWith("https://")||!x.title)continue;
     const id=hash(x.id||[x.url,x.title,x.org].join("|"));
     const signature=hash([x.date,x.deadlineAt,x.title,x.desc,x.more,x.quote,x.info,x.status,x.deadline,x.updated_at].join("|"));
     if(prior && prior[id]!==signature && !(name==="papers" && !prior[id] && (x.archiveImport||x.source==="OpenAlex archive"))){
       const label=name==="papers"?"Research paper":name==="alerts"?"Publication alert":CCTCView.signal(x)||
         (name==="news"?"News":applicationStage(x)?"Tracked opportunity":prior[id]?"Updated opportunity":"Opportunity");
       rows.push({label,x,always:name==="alerts"||name==="awards"&&!!applicationStage(x)});
     }
     snapshot[id]=signature;
   }
   if(records.length){
     baseline[name]??=snapshot;
     put(name,{...previous[name],...snapshot});
   }
   return rows;
 }
 async function supplements(k){
   const [data,papers]=await Promise.all([loadEvidence(),current("research","monitor")]);
   if(k!==local("visit"))return;
   notices=diff("alerts",data?.corrections||[]);
   research=diff("papers",(papers?.articles||[]).filter(x=>!LiveData.paperReview(x)));
   changes();
 }
 addEventListener("radar-sync",()=>{
   clearTimeout(task);
   task=setTimeout(()=>supplements(local("visit")),1500);
 });
 function refresh(){
   if(!window.trip||!window.hub)return;
   const k=local("visit");
   if(k!==lastKey){
     lastKey=k;previous={};baseline={};lastFeed=lastRows=null;readingId="";
     additions=[];notices=[];research=[];
     for(const name of ["awards","news","alerts","papers"])previous[name]=read(name);
     clearTimeout(task);task=setTimeout(()=>supplements(k),3500);
   }
   const home=tab==="Explore"&&!document.body.hasAttribute("data-browse");
   stamp();
   choice.hidden=!tests.length||tab==="My applications";
   choice.textContent=enabled()?"For you · Show everything":"All results · Personalise";
   choice.setAttribute("aria-pressed",String(enabled()));
   const saved=read("resume");
   resume.hidden=!home||!saved?.label;
   if(!resume.hidden)resume.textContent="Continue · "+saved.label;
   digest.style.display=home?"":"none";
   if(lastRows!==catalogCache||lastFeed!==feed||lastAlerts!==revision){
     lastRows=catalogCache;lastFeed=feed;lastAlerts=revision;
     clearTimeout(timer);timer=setTimeout(()=>{
       if(k!==local("visit"))return;
       const awards=guides().filter(x=>!activities.hidden(x,"Opportunity"));
       const ids=new Set(awards.map(x=>x.url+"\n"+x.title));
       additions=[...diff("awards",awards),...diff("news",feed.items.filter(x=>!ids.has(x.url+"\n"+x.title)&&!activities.hidden(x,"News")))];
       changes();
     },400);
   }
 }
 function save(s){
   put("resume",s);
   try{sessionStorage.setItem(local("live"),JSON.stringify({s,time:Date.now()}))}catch{}
 }
 function stage(){
   clearTimeout(delayed);
   try{for(const k of Object.keys(sessionStorage))if(/^study:1:.*:(?:live|search)$/.test(k))sessionStorage.removeItem(k)}catch{}
 }
 async function recover(){
   if(!StudyHealth.recovering)return;
   await window.cctcSessionReady;
   history.replaceState(null,"",location.pathname+location.hash);
   let row;
   try{row=JSON.parse(sessionStorage.getItem(local("live")))}catch{}
   const state=row?.s;
   if(!document.querySelector("dialog[open]")&&state?.label&&Date.now()-row.time<86400000&&
     (state.mode==="monitor"||state.mode==="desk"||["Explore","Updates"].includes(state.tab))){
     try{await restore(state)}catch{}
   }
   $("message").textContent="Window recovered in Light mode. Check your last edits. Change motion in Settings.";
 }
 addEventListener("DOMContentLoaded",recover,{once:true});
 addEventListener("radar-out",stage);
 document.addEventListener("click",e=>{
   if(!e.target.closest?.("#backHome,[data-tab],#awardsOpen"))return;
   try{sessionStorage.removeItem(local("live"));sessionStorage.removeItem(local("search"))}catch{}
 },true);
 function capture(){const s=snapshot();if(s)save(s)}
 function snapshot(){
   if(document.querySelector("dialog[open]")&&!$("detail").open)return;
   const browsing=tab==="Explore"&&document.body.hasAttribute("data-browse");
   if(!browsing&&tab!=="Updates")return;
   const cards=[...document.querySelectorAll("#cards article[data-record],#extended article[data-record]")];
   const first=cards.find(n=>n.getBoundingClientRect().bottom>96);
   const id=readingId||first?.dataset.record;
   return {tab,label:browsing?"Scholarships · "+filter:"Updates",filter,options:{...hub.options},q:$("q").value,
     expanded:$("advancedAwards").open,category:$("category").value,sort:$("order").selectedIndex,limit:limitCards,
     dates:Fresh.filterStamp(),news:tab==="Updates"?window.dispatchState?.get():undefined,
     id,offset:first?.getBoundingClientRect().top,y:scrollY,detail:!!readingId,inner:$("detail").scrollTop};
 }
 function detail(x,news=false){
   if(tab==="My applications")return;
   readingId=news?hash(CCTCEditions.key(x)):x.id;
   $("detail").scrollTop=0;capture();
 }
 $("detail").addEventListener("close",()=>{readingId=""});
 let delayed,resuming=false;
 function queue(){
   if(resuming)return;
   const k=local("visit");clearTimeout(delayed);
   delayed=setTimeout(()=>{if(k===local("visit"))capture()},200);
 }
 // Do not postpone a pending save on repeated stationary scroll events.
 let lastY=scrollY;
 addEventListener("scroll",()=>{
   const y=scrollY;
   if(y===lastY)return;
   lastY=y;
   if(tab==="Updates"||document.body.hasAttribute("data-browse"))queue();
 },{passive:true});
 $("detail").addEventListener("scroll",queue);
 addEventListener("pagehide",capture);
 document.addEventListener("input",e=>{
   if(e.target.id==="q"&&tab==="Explore"){
     if(!document.body.hasAttribute("data-browse")){try{sessionStorage.removeItem(local("live"))}catch{}}
     else queue();
     try{sessionStorage.setItem(local("search"),e.target.value.slice(0,400))}catch{}
   }else if(e.target.closest("#advancedAwards,#newsLens,.layout"))queue();
 });
 addEventListener("radar-render",()=>{if(tab==="Updates"||document.body.hasAttribute("data-browse"))queue()});
 addEventListener("DOMContentLoaded",async()=>{
   if(!StudyHealth.recovering)return;
   await window.cctcSessionReady;
   try{if(!$("q").value&&tab==="Explore")$("q").value=sessionStorage.getItem(local("search"))||""}catch{}
 });
 document.addEventListener("visibilitychange",()=>{if(document.hidden)capture()});
 async function restore(input){
   const s=input?.tab||input?.mode?input:read("resume"); if(!s)return;
   if(s.mode==="desk")return window.resumeDesk?.(s);
   if(s.mode==="monitor"){Fresh.restore(s.dates);return window.resumeMonitor?.(s)}
   if(!["Explore","Updates"].includes(s.tab))return;
   resuming=true;
   try{
   navigate(s.tab);
   Fresh.restore(s.dates);
   if(s.tab==="Explore")hub.restore(s);
   else {$("q").value=s.q||"";window.dispatchState?.restore(s.news);render()}
   const k=local("visit");
   for(let i=0;i<25;i++){
     if(k!==local("visit")||tab!==s.tab||tab==="Explore"&&!document.body.hasAttribute("data-browse"))return;
     const node=[...document.querySelectorAll("#cards article[data-record],#extended article[data-record]")].find(n=>n.dataset.record===s.id);
     if(node||!s.id){
       scrollTo({top:node?scrollY+node.getBoundingClientRect().top-(s.detail?100:s.offset||100):s.y,behavior:"instant"});
       if(s.detail&&node){
         node.querySelector("[data-reader]")?.click();
         $("detail").scrollTop=s.inner||0;
       }
       return;
     }
     await new Promise(resolve=>setTimeout(resolve,120));
   }
   $("message").textContent="Your filters are back. This record is unavailable in the current results.";
   }finally{resuming=false}
 }
 addEventListener("radar-render",()=>queueMicrotask(refresh));
 addEventListener("DOMContentLoaded",()=>{profileChanged();render()});
 // Keep an explicit place in the current filtered list, including expanded pages.
 const dialog=$("detail"), nav=el("nav","","readerTrail");
 nav.ariaLabel="Read filtered results";
 const position=el("span"), prev=btn("← Previous",()=>step(-1)), next=btn("Next →",()=>step(1));
 const back=btn("Back to results",()=>dialog.close());
 position.setAttribute("role","status");nav.append(prev,position,next,back);
 nav.hidden=true;
 $("body").before(nav);
 const entries=()=>[...document.querySelectorAll("#cards article[data-record] [data-reader], #extended:not([hidden]) article[data-record] [data-reader]")];
 let record, moved=false;
 function index(list){return list.findIndex(b=>b.closest("article").dataset.record===record)}
 function more(){
   const b=tab==="Updates"?document.querySelector("#cards .moreHeadlines"):$("goMore");
   return b?.isConnected&&!b.hidden&&b.getClientRects().length?b:null;
 }
 function browse(origin){
   const card=origin?.closest("article[data-record]");
   if(!card){nav.hidden=true;return}
   if(!dialog.open)moved=false;
   record=card.dataset.record;
   const list=entries(),i=index(list);
   nav.hidden=i<0;
   prev.disabled=i<=0;
   next.disabled=i===list.length-1&&!more();
   position.textContent=(i+1)+" / "+list.length+(more()?"+":"");
   dialog.scrollTop=0;
 }
 function step(direction){
   let list=entries(),i=index(list);
   if(i<0){position.textContent="List changed";return}
   if(direction===1 && i===list.length-1 && more()){
     more().click();list=entries();i=index(list);
   }
   const target=i>=0&&list[i+direction];
   if(!target)return;
   moved=true;
   target.click();
   const button=direction>0?next:prev;
   (button.disabled?back:button).focus({preventScroll:true});
 }
 dialog.addEventListener("keydown",e=>{
   if(nav.hidden||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.isComposing||
     e.target.closest("input,textarea,select,summary,[contenteditable=true],[role=slider]"))return;
   if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
     e.preventDefault();if(!e.repeat)step(e.key==="ArrowLeft"?-1:1);
   }
 });
 dialog.addEventListener("close",()=>{
   if(dialog.open)return;
   nav.hidden=true;
   if(moved){
     const list=entries(),button=list[index(list)];
     if(button?.getClientRects().length){
       button.focus({preventScroll:true});
       button.closest("article").scrollIntoView({block:"center",behavior:"instant"});
     }
   }
   record=null;moved=false;
 });
 return {snapshot,restore,loadEvidence,dossier,browse,interestGroups,interests,profileChanged,stamp,enabled,match,toggle,trust,compare,save,quiet,detail,refresh};
})();