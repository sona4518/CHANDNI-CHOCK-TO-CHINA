// A local reading desk. No searches or following preferences leave this browser.
window.brief=(()=>{
  const desk=el("dialog"), hero=el("header"), lead=el("div"), title=el("h2","Daily briefing"),
    tabs=el("div","","dispatchTabs"), panel=el("div","","dispatchPanel"), list=el("div","","dispatchList"),
    search=el("input"), stats=el("div","","dispatchStats"), note=el("p","","dispatchNote"),
    msg=el("div","","dispatchStatus"), tools=el("div","","dispatchTools"), count=el("strong"), watchForm=el("form"),
    launch=btn("",()=>show("Latest")), heading=el("span"), tagline=el("small"), detailLink=btn("Daily briefing ↗",()=>show("Sources"),"dispatchLink");
  launch.id="dispatch";desk.id="dailyBulletinDesk";title.id="dailyTitle";
  desk.setAttribute("aria-labelledby",title.id);msg.setAttribute("role","status");
  heading.append(el("strong","Daily briefing"),tagline);
  launch.append(heading,el("span","Read briefing  →"));
  $("researchLaunch").after(launch);$("syncHealth").after(detailLink);
  hero.append(lead,btn("Close ×",()=>desk.close()));
  lead.append(el("small","CCTC    /    每日简报"),title,stats);
  search.type="search";search.placeholder="Search title, institution or topic";search.maxLength=80;
  search.setAttribute("aria-label","Search this briefing");
  const follow=el("button","Follow topic");follow.type="submit";
  watchForm.append(search,follow);
  panel.append(tabs,watchForm,note,tools,msg,list);
  desk.append(hero,panel);document.body.append(desk);
  let mode="Latest",frame,owner,prefs,papers=[],researchAt=0,researchState="",busy=false,limit=12,rows=[],lastPull=0;
  const norm=s=>String(s||"").normalize("NFKC").toLowerCase().trim();
  const clockFormat=new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit"});
  const fmt=ms=>ms?clockFormat.format(new Date(ms)):"No successful check";
  function restore(){
    const key="cctc:brief:1:"+place+":"+(account.uid||"guest");
    if(owner===key)return;
    owner=key;
    search.value="";limit=12;msg.textContent="";
    prefs={topics:[],ids:[],seen:0};
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(data&&[data.topics,data.ids].every(a=>Array.isArray(a)&&a.every(t=>typeof t==="string"))&&Number.isFinite(data.seen))prefs=data;
    }catch{}
  }
  function save(){
    try{localStorage.setItem(owner,JSON.stringify(prefs));return true}
    catch{msg.textContent="Browser storage is unavailable. Changes last only while this window is open.";return false}
  }
  const follows=r=>prefs.ids.includes(r.id)||prefs.topics.some(t=>r.text.includes(norm(t)));
  const badge=r=>r.status==="Open"?"open":r.status==="Check dates"||r.warning?"warn":"plain";
  const actions=el("div","","dispatchActions");
  function watchButton(x){
    const label=()=>prefs.ids.includes(x.id)?"Unfollow":"Follow call";
    const b=btn(label(),()=>{
      restore();
      if(prefs.ids.includes(x.id))prefs.ids=prefs.ids.filter(id=>id!==x.id);
      else prefs.ids.push(x.id);
      save();b.textContent=label();sync();
    });
    return b;
  }
  function copy(text){
    return btn("Copy citation",async e=>{
      const b=e.currentTarget;
      try{await navigator.clipboard.writeText(text);b.textContent="Copied ✓"}
      catch{const input=el("textarea");input.readOnly=true;input.value=text;input.setAttribute("aria-label","Select and copy citation");b.after(input);input.select()}
    });
  }
  function detail(body,x){
    const context=LiveData.review(x);
    if(context){
      const evidence=el("div","","dispatchEvidence");
      evidence.append(el("strong",context.status),el("p",context.info));
      if(context.proof)evidence.append(link("University guide ↗",context.proof));
      if(context.alternate)evidence.append(link("Compare general guide ↗",context.alternate));
      body.append(evidence);return;
    }
    if(!x.reviewed)return;
    restore();
    const box=el("section","","dispatchEvidence");
    box.append(el("strong","Evidence for these dates"),el("p",evidence(x)),watchButton(x),copy(LiveData.citation(x)));
    body.append(box);
  }
  function evidence(x){
    return [!x.reviewed&&x.calls?(x.changed?"Review required":x.unavailable?"Connection failed":""):LiveData.explain(x,today()),x.reviewedOn&&"Editorial review "+x.reviewedOn,
      x.checked&&"Last match "+(x.confirmedAt?fmt(Date.parse(x.confirmedAt)):x.checked),
      x.attemptedAt!==x.confirmedAt&&x.attemptedAt&&"Last attempt "+fmt(Date.parse(x.attemptedAt))].filter(Boolean).join(" · ");
  }
  function calls(full=true){
    const day=today();
    const result=Fresh.sources().flatMap(s=>s.calls.map(c=>({...s,...c,reviewed:true}))).filter(inPlace)
      .map(x=>{
        const status=Catalog.status(x,day),days=(Date.parse(x.date)-Date.parse(day))/86400000;
        if(!full)return {status,days};
        return {...x,status,days,warning:!!(x.changed||x.unavailable||status==="Check dates"),
          label:status==="Upcoming"?"Opens "+x.start:"Due "+x.date,
          info:evidence(x),citation:LiveData.citation(x),text:norm([x.org,x.title,x.desc,x.cat].join(" "))};
      });
    return full?result.sort((a,b)=>a.date.localeCompare(b.date)):result;
  }
  function headlines(){
    return feed.items.filter(x=>Catalog.valid(x.date)&&x.date<=today()&&Catalog.age(x.date,today())!=="older"&&!activities.hidden(x,"News"))
      .map(x=>({...x,status:"News",label:x.date,time:LiveData.when(x.discovered),text:norm(x.org+" "+x.title),
        info:"Published "+x.date+(x.discovered?" · First indexed "+fmt(LiveData.when(x.discovered)):""),citation:[x.org,x.title,x.date,x.url].join(" · ")}));
  }
  function sources(){
    const names=new Set([...Object.keys(feed.checks),...(rawFeed.failed||[]).filter(n=>japanSources.includes(n)===(place==="JP"))]);
    return [...names].map(title=>{
      const ms=LiveData.when(feed.checks[title]),failed=rawFeed.failed?.includes(title),warning=failed||Date.now()-ms>86400000;
      return {title,text:norm(title),status:failed?"Retry failed":warning?"Overdue":"Retrieved",warning,
        info:"Last success · "+fmt(ms)+(rawFeed.attemptedAt?" · Attempt "+fmt(Date.parse(rawFeed.attemptedAt)):"")};
    }).concat(place==="CN"?Fresh.sources().map(x=>({title:x.org+" · "+x.calls[0].title,url:x.url,
      status:x.changed?"Page changed":x.unavailable?"Retry failed":Date.parse(today())-Date.parse(x.checked)>604800000?"Overdue":"Matched",
      text:norm(x.org+" "+x.calls.map(c=>c.title).join(" ")),info:evidence(x),warning:x.changed||x.unavailable||Date.parse(today())-Date.parse(x.checked)>604800000})):[])
      .concat(place==="CN"?LiveData.reviews.map(r=>({...r,text:norm([r.title,r.org,r.match,r.info].join(" ")),citation:[r.org,r.title,r.info,r.url].join(" · ")})):[])
      .sort((a,b)=>Number(!!b.warning)-Number(!!a.warning));
  }
  async function research(){
    if(busy||Date.now()-lastPull<300000)return;
    busy=true;researchState="Checking research…";sync();
    try{
      const mirrors=["research.json"];
      if(LiveData.published())mirrors.unshift("https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/research.json");
      for(const path of mirrors){
        try{
          const r=await fetch(path,{cache:"no-cache",signal:AbortSignal.timeout(10000)});
          if(!r.ok)continue;
          const data=await r.json(),time=LiveData.time("research",data);
          if(!time||time<researchAt||time>Date.now()+300000||!data.articles?.length||!data.journals?.length)continue;
          const journals=new Map(data.journals.map(j=>[j.id,j.name]));
          const next=data.articles.filter(x=>!LiveData.paperReview(x)).map(x=>{
            if(!x.title||!x.id||!Array.isArray(x.authors))throw Error();
            const org=journals.get(x.journal)||x.journal,url=x.doi?"https://doi.org/"+x.doi:x.url,
              citation=[x.authors.join(", "),x.title,org,x.date,url].filter(Boolean).join(" · ");
            return {title:x.title,org,url,citation,time:LiveData.when((x.archiveImport||x.source==="OpenAlex archive")?x.date:x.added),date:x.date,status:x.source==="OpenAlex archive"?"Archive":"Paper",label:x.date,
              info:[x.authors.slice(0,3).join(", "),x.doi].filter(Boolean).join(" · "),text:norm(citation+" "+(x.tags||[]).join(" "))};
          });
          papers=next.sort((a,b)=>b.time-a.time);researchAt=time;lastPull=Date.now();
          researchState=(r.headers.get("X-CCTC-Cache")||path!==mirrors[0]?"Saved research · ":"Research sync · ")+fmt(time);return;
        }catch{}
      }
      researchState="Could not refresh research"+(researchAt?" · saved "+fmt(researchAt):"");
    }finally{busy=false;sync()}
  }
  const sections=["Latest","Open","Upcoming","Research","Following","Sources"];
  for(const name of sections)tabs.append(btn(name,()=>show(name)));
  function show(name){
    mode=name;limit=12;restore();search.value="";msg.textContent="";
    if(!desk.open){desk.showModal();desk.scrollTop=0}
    if(mode==="Research"||mode==="Following")research();
    draw();
  }
  function draw(){
    launch.hidden=tab!=="Explore"||document.body.hasAttribute("data-browse");
    if(launch.hidden&&!desk.open)return;
    restore();
    const all=calls(desk.open&&["Open","Upcoming","Following"].includes(mode)),active=all.filter(c=>c.status==="Open"),soon=active.filter(c=>c.days<=14),
      stamp=LiveData.time("updates",feed),issues=[updateState,Fresh.state(),loadNotices.failed?.length&&"Stored or unavailable · "+loadNotices.failed.join(", "),
        stamp&&Date.now()-stamp>86400000&&"Bulletins overdue",!navigator.onLine&&"Offline"].filter(Boolean);
    if(rawFeed.failed?.some(n=>japanSources.includes(n)===(place==="JP")))issues.push("Some bulletin checks failed");
    const summary=[all.length&&active.length+" open",all.length&&soon.length+" due within 14 days",issues.length?"Check source status":"Last bulletin check · "+fmt(stamp)].filter(Boolean);
    tagline.textContent=summary.join("   /   ");
    if(!desk.open)return;
    stats.textContent=(place==="JP"?"Japan":"China")+"    /    "+summary.join("    /    ");
    [...tabs.children].forEach(b=>b.setAttribute("aria-pressed",b.textContent===mode));
    const news=mode==="Latest"||mode==="Following"?headlines():[], term=norm(search.value);
    const texts={
      Latest:"University headlines from the last six months, newest publication first. See Updates for undated notices and the archive.",
      Open:"Reviewed calls in deadline order. Dates follow the campus clock. Confirm the closing hour and your eligibility on the official page.",
      Upcoming:"Future application rounds with a listed start date. A revised page goes to Sources for review.",
      Research:"By date added to the index. Publication dates appear on the right. Indexing does not establish research quality.",
      Following:"Follow a call or enter a keyword above. Topics match headlines, calls and papers on this device. Mark viewed sets a checkpoint for new headlines and papers.",
      Sources:"Matched means the tracked text or image links were unchanged. It does not certify eligibility. A failed connection does not mean an application has closed. Times use your device zone."
    };
    note.textContent=[texts[mode],...issues,["Research","Following"].includes(mode)&&researchState].filter(Boolean).join("  ·  ");
    const selected=mode==="Latest"?news.sort((a,b)=>b.date.localeCompare(a.date)):
      mode==="Open"?active:mode==="Upcoming"?all.filter(x=>x.status==="Upcoming"):
      mode==="Research"?papers:mode==="Following"?[...all,...news,...papers].filter(follows):sources();
    rows=selected.filter(x=>x.text.includes(term));
    const fresh=rows.filter(r=>r.time>prefs.seen).length;
    count.textContent=rows.length+" "+(rows.length===1?"entry":"entries")+(mode==="Following"&&prefs.seen?" · "+fresh+" new":"");
    follow.hidden=mode==="Sources";follow.disabled=!term;
    actions.replaceChildren();
    if(mode==="Following"){
      for(const t of prefs.topics)actions.append(btn(t+" ×",()=>{prefs.topics=prefs.topics.filter(x=>x!==t);save();draw()}));
      if(!term&&rows.length&&papers.length)actions.append(btn("Mark viewed",()=>{prefs.seen=Date.now();save();draw()}));
    }
    paint();
  }
  function paint(){
    const index=[...list.querySelectorAll("button,a")].indexOf(document.activeElement);
    list.replaceChildren();
    for(const x of rows.slice(0,limit)){
      const article=el("article"),meta=el("div","","dispatchMeta"),links=el("div","","dispatchActions");
      article.dataset.kind=badge(x);
      meta.append(el("b",mode==="Following"&&prefs.seen&&x.time>prefs.seen?"New · "+x.status:x.status),el("small",x.org||""),el("strong",x.label||""));
      article.append(meta,el("h3",x.title),el("p",x.info));
      if(/^https:\/\//i.test(x.url))links.append(link(x.status==="Paper"?"Publication":"Source",x.url));
      if(x.citation)links.append(copy(x.citation));
      if(x.reviewed)links.append(watchButton(x));
      if(links.childElementCount)article.append(links);
      list.append(article);
    }
    if(!rows.length)list.append(el("p",mode==="Following"?"No matches yet. Follow a topic or a call to start your list.":"No matching records in the current snapshot."));
    if(limit<rows.length)list.append(btn("More results ↓",()=>{limit+=12;paint()}));
    if(index>=0)(list.querySelectorAll("button,a")[index]||search).focus({preventScroll:true});
  }
  function sync(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
  search.oninput=()=>{limit=12;sync()};
  watchForm.onsubmit=e=>{
    e.preventDefault();const t=search.value.trim();
    if(!t||mode==="Sources")return;
    if(!prefs.topics.some(x=>norm(x)===norm(t)))prefs.topics.push(t);
    show("Following");if(save())msg.textContent="Following “"+t+"” on this device.";
  };
  tools.append(count,btn("Refresh ↻",()=>{refreshAll(true);msg.textContent="Requested the latest published snapshots."}),btn("Export notes",()=>{
    const lines=rows.map(r=>r.citation||[r.title,r.status,r.info,r.url].filter(Boolean).join(" · "));
    const a=el("a");a.download="CCTC-"+mode+"-"+today()+".txt";
    a.href=URL.createObjectURL(new Blob([["CCTC · "+mode+" · "+new Date().toISOString(),note.textContent,...lines].join("\n\n")],{type:"text/plain;charset=utf-8"}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }));
  tools.after(actions);
  for(const name of ["radar-render","catalog-ready","cctc-user-changed","offline","storage"])addEventListener(name,()=>{if(name==="storage")owner=null;sync()});
  addEventListener("radar-sync",()=>{if(desk.open&&["Research","Following"].includes(mode)){lastPull=0;research()}sync()});
  sync();
  return {sync,detail,followsId:id=>{restore();return prefs.ids.includes(id)}};
})();