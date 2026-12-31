// Publication age is independent of the application window, observation date and current user.
const Fresh=(()=>{
  const selected=new Set(), controls=new Set();
  let accepted;
  let version=0, sequence=0, loading=false, state="Checking application windows…", snapshot="", reviewed=[], timer;
  const bands=[["1","Past month"],["3","1–3 months"],["6","3–6 months"],["older","Over 6 months"],["unknown","Undated"]];
  const stamp=()=>version;
  let dayCache;
  function dayForBatch(){if(!dayCache){dayCache=today();queueMicrotask(()=>dayCache=null)}return dayCache}
  const applies=(date,day,recent=false)=>{
    if(!selected.size&&!recent)return true;
    day??=dayForBatch();
    const band=Catalog.age(date,day);
    return selected.size?selected.has(band):!recent||band!=="older";
  };
  const news=x=>applies(x.date||x.posted,(x.country||place)===place?dayForBatch():campusDay(x.country),true);
  function include(x,scope,day,status=Catalog.status(x,day)){
    if(scope==="All"&&(status==="Closed"||["Past cycle","Campus news"].includes(LiveData.review(x)?.status)))return false;
    return applies(x.posted,day,scope==="All"&&status!=="Open");
  }
  function change(){
    version++;
    for(const c of controls)c();
    render();
    dispatchEvent(new Event("publication-filter"));
  }
  function restore(keys){
    if(!Array.isArray(keys))return;
    const valid=bands.map(([k])=>k).filter(k=>keys.includes(k));
    if(valid.length===selected.size && valid.every(k=>selected.has(k)))return;
    selected.clear();
    for(const k of valid)selected.add(k);
    change();
  }
  function reset(){if(selected.size){selected.clear();change()}}
  function mount(target,label="Publication date"){
    const root=el("details","","publication"),summary=el("summary"),box=el("div");
    const id="age"+(++sequence);root.id=id;
    root.append(summary,box);target.append(root);
    const fields=bands.map(([key,text])=>{
      const input=el("input"),wrap=el("label");input.type="checkbox";input.value=key;
      input.onchange=()=>{if(input.checked)selected.add(key);else selected.delete(key);change()};
      wrap.append(input,document.createTextNode(text));box.append(wrap);return input;
    });
    box.append(btn("All dates",()=>{for(const [key] of bands)selected.add(key);change()}),btn("Reset",reset));
    root.append(el("small","Shared across discovery lists. Pick any combination. Reset keeps older news in the archive and includes open calls of any age."));
    function update(){
      if(!root.isConnected){controls.delete(update);return}
      summary.textContent=label+" · "+(selected.size===bands.length?"All dates":selected.size?bands.filter(([k])=>selected.has(k)).map(([,v])=>v).join(", "):"Default");
      fields.forEach(f=>f.checked=selected.has(f.value));
    }
    controls.add(update);update();return root;
  }
  let clockDay, boundary=Infinity;
  function resume(){
    if(clockDay!==today()||Date.now()>=boundary){version++;render()}
    clock()
  }
  function clock(){
    clearTimeout(timer);
    const now=Date.now(),next=Math.min(...guides().flatMap(x=>[Date.parse(x.deadlineAt),Date.parse(x.confirmedAt)+48*3600000,...([x.start,x.date].map((d,i)=>Date.parse(d+"T00:00:00"+(place==="JP"?"+09:00":"+08:00"))+i*86400000))]).filter(v=>v>now));
    clockDay=today();boundary=next;
    timer=setTimeout(()=>{
      if(document.hidden)return;
      if(next<=Date.now()||clockDay!==today()){version++;render()}
      clock();
    },Math.min(60000,next-now+60));
  }
  async function refresh(){
    if(loading)return;
    loading=true;
    try{
      const live=LiveData.published();
      // Paint a validated snapshot immediately. A stalled external source must
      // never delay the local bundle or replace a newer cached observation.
      const install=(raw,mode)=>{
      if(!LiveData.windows(raw)||LiveData.older("windows",raw,accepted))throw Error("Incomplete or older windows");
      const rows=[],ids=new Set();
      if(!Array.isArray(raw)||!raw.length)throw Error();
      // A window check can supply dates alone. Empty strings must not erase the
      // matching notice in search, the briefing, citations or the funding finder.
      const byId=new Map(listings.map(x=>[x.id,x]));
      const sources=raw.map(s=>({...s,calls:s.calls.map(c=>{
        const base=byId.get(c.id);
        if(!base)return {...c,sourceConflict:!!c.conflict};
        return {...c,sourceConflict:!!c.conflict,title:c.title?.trim()||base.title,desc:c.desc?.trim()||base.desc};
      })}));
      for(const s of sources){
        if(!Catalog.valid(s.checked)||!/^https:\/\/[^/]+\.(?:edu|ac)\.cn\//.test(s.url)||!s.calls?.length)throw Error();
        for(const c of s.calls){
          if(!c.id||ids.has(c.id)||!Catalog.valid(c.date))throw Error();
          ids.add(c.id);
          const base=byId.get(c.id);
          if(!c.title?.trim())throw Error();
          rows.push({...base,...c,sourceRecord:true,sourceHash:s.hash,retry:s.retry,changes:s.changes,attachment:s.attachment,reviewedOn:s.reviewedOn,confirmedAt:s.confirmedAt,attemptedAt:s.attemptedAt,issue:s.issue,date:c.date,org:s.org,url:s.url,posted:s.posted,checked:s.checked,reviewed:true,
            changed:s.changed,unavailable:s.unavailable,more:base?.more||"Review the original notice for eligibility, documents and any changes before applying."});
        }
      }
      const conflicts=new Set(Trust.conflicts([...rows,...(window.StudyHealth?.claims()||[])]).map(x=>x.id));
      for(const row of rows)if(conflicts.has(row.id))row.conflict=true;
      for(const s of sources)for(const call of s.calls)if(conflicts.has(call.id))call.conflict=true;
      const warnings=sources.filter(s=>s.changed||s.unavailable).length;
      const message=warnings?warnings+" source checks need review":"";
      state=[mode,message].filter(Boolean).join(" · ");
      const next=JSON.stringify(rows);
      if(!accepted||snapshot!==next)accepted=sources;
      if(snapshot!==next&&mode!=="Saved dates")LiveData.store("windows",raw);
      if(snapshot!==next){
        snapshot=next;reviewed=rows;catalogCache=null;version++;(window.scheduleFeedRender||render)();clock();
      }
      };
      const failed="Live check failed · saved dates";
      if(!accepted)try{install(LiveData.choose("windows",null),"Saved dates")}catch{}
      const request=async(url,ms,remote)=>{
        const response=await fetch(url,{cache:"no-cache",signal:AbortSignal.timeout(ms)});
        if(!response.ok)throw Error("Source unavailable");
        const raw=await response.json();
        if(!remote&&remoteApplied)return;
        const mode=response.headers.get("X-CCTC-Cache")?"Offline · saved application dates":live&&!remote?"Checking for newer dates…":"";
        install(raw,mode);
        if(remote)remoteApplied=true;
      };
      let remoteApplied=false;
      const loads=[];
      if(live)loads.push(request("https://raw.githubusercontent.com/sona4518/CHANDNI-CHOCK-TO-CHINA/main/windows.json",6500,true));
      if(!live||!accepted)loads.push(request("windows.json",10000,false));
      const results=await Promise.allSettled(loads);
      if(!accepted)throw Error("No usable application dates");
      if(live&&!remoteApplied||results.every(x=>x.status==="rejected"))state=failed;
    }catch{state="Application date refresh failed · check the official pages"}
    finally{loading=false;window.hub?.sync();window.brief?.sync()}
  }
  window.addEventListener("watch-ready",()=>{
    const flags=new Set(Trust.conflicts([...reviewed,...window.StudyHealth.claims()]).map(x=>x.id));
    // Reconcile in both directions. Only an explicit editorial conflict snapshot
    // can replace the previous one. Never rewrite source data in place.
    if(!reviewed.some(x=>(x.sourceConflict||flags.has(x.id))!==!!x.conflict))return;
    reviewed=reviewed.map(x=>({...x,conflict:x.sourceConflict||flags.has(x.id)}));
    accepted=accepted.map(s=>({...s,calls:s.calls.map(c=>({...c,conflict:c.sourceConflict||flags.has(c.id)}))}));
    snapshot=JSON.stringify(reviewed);catalogCache=null;version++;render();clock();window.brief?.sync();
  });
  function merge(base){
    const ids=new Set(reviewed.map(x=>x.id));
    return [...base.filter(x=>!ids.has(x.id)).map(x=>!snapshot&&["anso","ucas","grad"].includes(x.id)?{...x,reviewed:true}:x),...reviewed];
  }
  return {stamp,resume,filterStamp:()=>[...selected].sort(),applies,include,news,mount,reset,restore,refresh,merge,sources:()=>accepted||[],state:()=>state};
})();