(()=>{
  const body=document.body, control=btn("Make Minimalist",toggle);
  const second=btn("Minimalist 2x",toggleSecond);
  control.id="minimalSwitch"; second.id="minimalDouble";
  for(const item of [control,second])item.setAttribute("role","switch");
  second.title="Simplify card captions and repeated shortcuts, and pause decorative motion. Customise in Settings.";
  $("appearance").after(control);
  let compact=false,extra=false,owner,shown=false,browsing=false,lastRows;
  const choices=[
    ["Captions","Keep full card captions and the larger briefing banner"],
    ["Shortcuts","Keep duplicate search, sorting and 30-day shortcuts"],
    ["Scenery","Keep drifting petals and water reflections when motion is allowed"]
  ];
  const keep={};
  function appearance(){
    if(owner!==trip.who()){
      owner=trip.who();compact=trip.pref("minimalMode",false)===true;
      extra=compact&&trip.pref("minimalDouble",false)===true;
      for(const [id] of choices)keep[id]=trip.pref("minimalKeep"+id,false)===true;
      shown=false;
    }
    body.toggleAttribute("data-minimal",compact);
    body.toggleAttribute("data-minimal-double",extra);
    for(const [id] of choices)body.toggleAttribute("data-simplify-"+id.toLowerCase(),extra&&!keep[id]);
    for(const label of document.querySelectorAll('button[data-view=books] small')){
      const n=compact?"02":"08";if(label.textContent!==n)label.textContent=n;
    }
    if(compact&&!second.isConnected)control.after(second);
    if(!compact&&second.isConnected)second.remove();
    control.hidden=compact&&!shown;
    control.disabled=extra;
    control.title=extra?"Turn off Minimalist 2x first":"Make Minimalist";
    control.setAttribute("aria-checked",String(compact));
    second.hidden=!compact||extra&&!shown;
    second.setAttribute("aria-checked",String(extra));
    if(extra&&shown&&second.nextElementSibling!==control)control.before(second);
    if(!extra&&compact&&control.nextElementSibling!==second)control.after(second);
  }
  function remember(field,value){
    try{trip.savePref(field,value);return true}catch{return false}
  }
  function notice(text,stored){
    $("message").textContent=text+(stored?"":" Storage unavailable. This change may last only for this visit.");
  }
  function toggle(){
    if(extra)return;
    const stored=remember("minimalMode",!compact);
    compact=!compact;shown=false;appearance();
    if(compact){
      second.focus({preventScroll:true});
      if(tab==="Explore"&&!browsing){
        requestAnimationFrame(()=>{
          if(!compact||tab!=="Explore"||browsing||document.querySelector("dialog[open]"))return;
          const card=$("vista").getBoundingClientRect();
          if(card.top<0||card.top>innerHeight*.65){
            $("awardsOpen").focus({preventScroll:true});
            window.scrollTo({top:0,behavior:"instant"});
          }
        });
      }
    }
    notice(compact?"Minimal view · Restore the switch in Settings.":"",stored);
  }
  function toggleSecond(){
    if(!compact)return;
    const stored=remember("minimalDouble",!extra);
    extra=!extra;shown=!extra;appearance();
    (extra?$("cycle"):control).focus({preventScroll:true});
    notice(extra?"Minimalist 2x · Restore both switches in Settings.":"Minimal view · Turn off Make Minimalist for all tools.",stored);
  }
  function settings(panel){
    if(!compact)return;
    const box=el("section","","minimalSettings");
    const preferences=el("details"),saveState=el("small");saveState.role="status";
    preferences.append(el("summary","Customise Minimalist 2x"),
      el("p","Choose what stays visible in 2x. All menu tools from the first level stay available. Search and sort are always in Filter opportunities and Deadline first. In Research, use the date filter for 30 days."));
    for(const [id,caption] of choices){
      const option=el("label"),tick=el("input");tick.type="checkbox";tick.checked=keep[id];
      tick.onchange=()=>{
        keep[id]=tick.checked;
        const stored=remember("minimalKeep"+id,tick.checked);
        appearance();
        saveState.textContent=stored?"Saved on this device.":"Storage unavailable. Applies for this visit.";
      };
      option.append(tick,caption);preferences.append(option);
    }
    preferences.append(saveState);
    box.append(el("h3",extra?"Minimalist 2x":"Minimalist mode"),
      el("p",extra?"Your tools, deadlines and alerts stay available. To return to the full menu, restore both switches and turn off Minimalist 2x first.":"Bring the switch back to the menu, then turn it off to restore all tools."),
      btn(extra?"Show both Minimalist controls":"Show Minimalist Control",()=>{
        $("studio").close();if(tab!=="Explore")navigate("Explore");
        shown=true;appearance();
        const target=extra?second:control;
        target.focus({preventScroll:true});target.scrollIntoView({block:"center",behavior:"instant"});
      },"solid"));
    box.append(preferences);panel.append(box);
  }
  const labels={};
  const filters=el("details"), options={}, fields={};
  filters.id="advancedAwards";filters.append(el("summary","Filter opportunities"));
  const grid=el("div");filters.append(grid);
  function field(id,label,values,type){
    const input=el(values?"select":"input");
    if(values)opts(input,["Any",...values]);else input.type=type;
    const wrap=el("label",label);wrap.append(input);grid.append(wrap);fields[id]=input;labels[id]=label;
    input.oninput=()=>{options[id]=values&&!input.selectedIndex?"":input.value;render("filters")};
  }
  field("term","Keyword",null,"search");field("org","Institution",[]);
  field("degree","Degree",Object.keys(Catalog.levels));field("award","Funding",Object.keys(Catalog.awards));
  field("by","Deadline on or before",null,"date");
  function resetFilters(){
    for(const [id,input] of Object.entries(fields)){
      if(input.tagName==="SELECT")input.selectedIndex=0;else input.value="";
      options[id]="";
    }
    $("category").selectedIndex=$("order").selectedIndex=0;
    if(Fresh.filterStamp().length)Fresh.reset();else render();
    filters.querySelector("summary").focus({preventScroll:true});
  }
  grid.append(btn("Reset filters",resetFilters));
  const applied=el("div");
  applied.id="appliedFilters";applied.setAttribute("role","group");applied.ariaLabel="Applied opportunity filters";
  let appliedKey;
  function chips(){
    const key=JSON.stringify([options,$("category").selectedIndex,$("category").value,Fresh.filterStamp()]);
    if(key===appliedKey)return;
    appliedKey=key;
    applied.replaceChildren();
    function chip(label,remove){
      const b=btn(label+" ×",()=>{
        remove();
        (applied.querySelector("button")||filters.querySelector("summary")).focus({preventScroll:true});
      });
      b.ariaLabel="Remove "+label;
      applied.append(b);
    }
    if($("category").selectedIndex>0)chip($("category").value,()=>{$("category").selectedIndex=0;render()});
    for(const [id,input] of Object.entries(fields))if(options[id]){
      chip(labels[id]+" · "+options[id],()=>{
        options[id]="";
        if(input.tagName==="SELECT")input.selectedIndex=0;else input.value="";
        render();
      });
    }
    if(Fresh.filterStamp().length)chip("Dates · "+Fresh.filterStamp().length,Fresh.reset);
    if(applied.children.length>1)applied.append(btn("Clear filters",resetFilters,"link"));
    applied.hidden=!applied.childElementCount;
  }
  const dates=el("div","","ageBar"), count=el("strong");count.id="windowCount";count.setAttribute("role","status");
  $("tabs").after(dates,filters,applied);Fresh.mount(dates);dates.append(count);
  const newsDate=el("div");$("newsLens").before(newsDate);Fresh.mount(newsDate);
  const searchDate=el("div");
  const hint=el("p");hint.id="awardHint";filters.after(hint);
  const back=btn("← Explore",()=>CCTCMotion.page(()=>{navigate("Explore");$("awardsOpen").focus({preventScroll:true});$("awardsOpen").scrollIntoView({block:"nearest",behavior:"instant"})},true));
  back.id="backHome";$("title").parentElement.before(back);
  function leave(){
    applied.hidden=true;appliedKey=null;
    browsing=false;body.removeAttribute("data-browse");
    for(const id in fields){fields[id].value=fields[id].tagName==="SELECT"?"Any":"";options[id]=""}
    filters.open=false;
  }
  function open(scope="Open",term="",restoring=false){
    if(tab==="Explore"&&!browsing)window.routeChange?.("Scholarships");
    leave();browsing=true;body.setAttribute("data-browse","");
    $("q").value="";$("category").selectedIndex=0;$("order").selectedIndex=0;
    filter=scope;options.term=fields.term.value=term;filters.open=!!term;
    render();
    if(restoring)return;
    // Let the new cards lay out before scrolling. A saved search can focus its own control.
    const origin=document.activeElement;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(!browsing || tab!=="Explore" || document.activeElement!==origin || document.querySelector("dialog[open]"))return;
      back.focus({preventScroll:true});back.scrollIntoView({block:"start",behavior:"instant"});
    }));
  }
  $("awardsOpen").onclick=()=>CCTCMotion.page(()=>open());
  function health(){
    const dates=Object.values(feed.checks).map(Date.parse).filter(Number.isFinite);
    const latest=Math.max(...dates);
    const failed=(rawFeed.failed||[]).filter(n=>japanSources.includes(n)===(place==="JP"));
    const info=[updateState,dates.length?"Last source success · "+new Date(latest).toLocaleString():"No successful checks available",
      latest>0&&Date.now()-latest>86400000?"Over 24 hours since the last check":"",
      failed.length?"Failed · "+failed.join(", "):""].filter(Boolean).join(" · ");
    $("syncHealth").textContent=info;
    if(tab==="Updates"){
      let note=$("mast").querySelector(".syncNote");
      if(!note){note=el("p","","syncNote");$("mast").append(note)}
      if(note.textContent!==info)note.textContent=info;
    }
  }
  function sync(){
    appearance();health();dates.hidden=tab==="Explore"&&!browsing;count.hidden=tab!=="Explore";
    if(tab==="Explore"&&browsing){
      if(lastRows!==catalogCache){
        const orgs=[...new Set(guides().map(a=>a.org).filter(Boolean))].sort();
        lastRows=catalogCache;opts(fields.org,["Any",...orgs]);
        if(options.org&&orgs.includes(options.org))fields.org.value=options.org;else options.org="";
      }
      syncFilters();
    }
  }
  function syncFilters(){
      chips();
      const tip=([Fresh.state(),{
        Open:"Reviewed windows with a recent source match. See Check dates for unconfirmed openings and changed notices.",
        All:"Current listings and undated guides. Choose Over 6 months for older notices, or Closed for past deadlines.",
        Upcoming:"Future application rounds. Each opens on its own start date.",
        "Check dates":"The source changed or needs a new check. Confirm the dates before applying.",
        Closed:"Past the listed deadline. Check the official notice for extensions."
      }[filter]||"Publication dates do not establish application deadlines."]).filter(Boolean).join(" · ");
      if(hint.textContent!==tip)hint.textContent=tip;
  }
  const currency=btn("Exchange rate ▾",()=>{
    const expanded=currency.getAttribute("aria-expanded")==="true";
    currency.setAttribute("aria-expanded",String(!expanded));
    body.toggleAttribute("data-rate-expanded",!expanded);
    currency.textContent=expanded?"Exchange rate ▾":"Exchange rate ▴";
    if(!expanded)dispatchEvent(new Event("resize"));
  });
  currency.id="rateToggle";currency.setAttribute("aria-controls","money");currency.setAttribute("aria-expanded","false");
  $("money").before(currency);
  const results=el("dialog");results.id="searchResults";results.setAttribute("aria-label","Search CCTC");
  const title=el("h2"),status=el("p"),groups=el("div");
  status.setAttribute("role","status");results.append(btn("Close ×",()=>results.close()),title,status,searchDate,groups);body.append(results);Fresh.mount(searchDate);addEventListener("publication-filter",()=>{if(results.open)search()});
  const refine=el("form","","refineSearch"),term=el("input");
  term.type="search";term.required=true;term.ariaLabel="Refine your search";
  term.placeholder="Title, subject, university or DOI";
  const submit=el("button","Search","solid");submit.type="submit";
  refine.append(term,submit);title.after(refine);
  refine.onsubmit=e=>{
    e.preventDefault();
    if(!term.value.trim()){term.focus();return}
    $("q").value=term.value.trim();search();
  };
  let worker,serial=0;
  function section(label,rows,make){
    if(!rows.length)return;
    const group=el("details"),more=btn("Show more",page);
    let index=0;
    function page(){
      more.remove();
      for(const r of rows.slice(index,index+8))group.append(make(r));
      index+=8;if(index<rows.length)group.append(more);
    }
    group.append(el("summary",label+" · "+rows.length));page();
    group.open=!groups.children.length;groups.append(group);
  }
  function search(){
    const text=$("q").value.trim(),terms=Catalog.clean(text).split(" ").filter(Boolean);
    if(!terms.length){$("q").focus();return}
    const id=++serial;term.value=text;results.scrollTop=0;

    title.textContent="Results for “"+text+"”";groups.replaceChildren();if(!results.open)results.showModal();
    const match=s=>{const v=Catalog.clean(s);return terms.every(t=>v.includes(t))};
    const external=x=>link(x.title+" · "+(x.org||x.date||"Source"),x.url);
    section("Opportunities",[...guides(),...catalogueFor(place==="CN"?"JP":"CN")].filter(x=>Fresh.applies(x.posted)&&!activities.hidden(x,"Opportunity")&&match([x.title,x.org,x.desc,x.more,x.cat].join(" "))),
      x=>{
        const country=x.country||"CN";
        return btn(x.title+" · "+country+" · "+Catalog.status(x,campusDay(country)),()=>{
          results.close();if(country!==place)trip.switchTo(country);open(Catalog.status(x,campusDay(country)),x.title)
        });
      });
    section("Updates",publicHeadlines().filter(x=>Fresh.applies(x.date)&&!activities.hidden(x,"News")&&match(x.title+" "+x.org)),external);
    section("Research themes",Catalog.topics.filter(match),t=>btn(t,()=>{
      results.close();window.openTheme(Catalog.topics.indexOf(t))
    }));
    section("Faculty",CCTCLens.faculty.filter(x=>match([x.title,x.org,x.info].join(" "))),external);
    section("Tools and themes",[...document.querySelectorAll("#routes button,#dock button,#chooseTools [data-view],#researchLaunch button,#deadlineOpen,#fdLaunch,#learn,#garden")]
      .filter(b=>getComputedStyle(b).display!=="none"&&!b.hidden&&match(b.innerText||b.textContent)),
      b=>btn(b.innerText||b.textContent,()=>{results.close();b.click()}));
    status.textContent="Searching the research and book collections…";
    try{
      worker??=new Worker("global-search.js");
      worker.onerror=()=>{status.textContent="Research search unavailable. Retry when online.";worker?.terminate();worker=null};
      worker.onmessage=({data})=>{
        if(data.id!==serial)return;
        for(const [key,rows] of Object.entries(data.groups))section(key,rows.filter(x=>key==="Journals"||Fresh.applies(x.date)),external);
        status.textContent=[groups.children.length?"Open a group to browse its results.":"No matches. Try fewer words.",data.errors.length?"Unavailable · "+data.errors.join(", "):""].join(" ");
      };
      worker.postMessage({id,terms});
    }catch{status.textContent="Research search unavailable in this browser."}
  }
  $("q").oninput=()=>{if(tab!=="Explore")render()};
  let idleWorker;
  results.addEventListener("close",()=>{
    ++serial;clearTimeout(idleWorker);
    idleWorker=setTimeout(()=>{if(!results.open){worker?.terminate();worker=null}},45000);
  });
  $("q").setAttribute("aria-label","Search");$("goSearch").title="Search across CCTC";
  function restore(s){
    open(s.filter,"",true);
    for(const [id,n] of Object.entries(fields)){
      const v=s.options?.[id];
      if(v){n.value=v;options[id]=n.value}
    }
    filters.open=!!s.expanded;
    $("category").value=s.category;
    $("order").selectedIndex=s.sort;
    render();
    if(!(s.limit>10))return;
    limitCards=Math.min(guides().length+10, Math.max(10,s.limit||10));
    render();
  }
  // Layout preference only. Keep filters, source notes and access to every action.
  const toolbar=el("div","","listTools"), progress=el("span"), meter=el("progress");
  meter.setAttribute("aria-label","Results displayed");
  const compactList=btn("Compact list",()=>setCompact(!body.hasAttribute("data-compact-awards")));
  function setCompact(enabled){
    body.toggleAttribute("data-compact-awards",enabled);
    compactList.setAttribute("aria-pressed",String(enabled));
    try{localStorage.setItem("cctcCompactAwards",String(enabled))}catch{}
  }
  try{setCompact(localStorage.getItem("cctcCompactAwards")==="true")}catch{setCompact(false)}
  const soonButton=btn("Due soon",()=>{
    filter="Open";
    $("order").selectedIndex=1;
    const by=new Date(Date.parse(today())+14*86400000).toISOString().slice(0,10);
    options.by=fields.by.value=options.by && options.by<by?options.by:by;
    render("filters");
    $("tabs").querySelector('[data-scope="Open"]').focus({preventScroll:true});
  });
  toolbar.append(meter,progress,soonButton,compactList);
  $("cards").before(toolbar);
  const runway=el("section","","awardDesk");
  runway.setAttribute("aria-label","Application planner");
  const heading=el("div"), nextDate=el("strong"), note=el("span"), action=el("div");
  heading.append(el("small","APPLICATIONS   /   申请"),nextDate,note);
  const focusSearch=btn("Find in opportunities",()=>{
    filters.open=true;fields.term.focus({preventScroll:true});fields.term.scrollIntoView({block:"center"});
  });
  const chronological=btn("Earliest deadline ↓",()=>{
    $("order").selectedIndex=1;render("filters");
    $("cards").scrollIntoView({block:"start"});
  });
  focusSearch.classList.add("repeatAction");chronological.classList.add("repeatAction");
  action.append(focusSearch,chronological,btn("My deadline alerts",()=>window.workroom.open("Deadline alerts")));
  runway.append(heading,action);$("tabs").before(runway);
  function listSummary(total,shown,soon,entries){
    let first,openCalls=0;
    for(const {x,status} of entries){
      if(status!=="Open"||!x.date)continue;
      openCalls++;
      if(!first||x.date<first.date)first=x;
    }
    const dateText=first?"Next deadline · "+fmt(first.date):filter==="Closed"?"Past deadlines":filter==="Upcoming"?"Future rounds":"Browse opportunities";
    if(nextDate.textContent!==dateText)nextDate.textContent=dateText;
    const text=first?first.org+" · "+openCalls+" open in these results":"Check individual notices for application dates.";
    if(note.textContent!==text)note.textContent=text;
    chronological.hidden=!first;
    chronological.setAttribute("aria-pressed",String($("order").selectedIndex===1));
    meter.hidden=!total;
    meter.max=total||1;meter.value=shown;
    progress.textContent=total?"Showing "+shown+" of "+total:"No matches";
    soonButton.hidden=!soon||!["All","Open"].includes(filter);
    soonButton.textContent=soon+" due within 14 days";
    soonButton.title="Show matching open calls by closing date";
  }
  window.hub={syncFilters,listSummary,restore,open,leave,settings,sync,health,options,search};
  sync();
  if(location.hash==="#Scholarships"){
    const change=window.routeChange;window.routeChange=null;
    try{open()}finally{window.routeChange=change}
  }
})();

// One coordinate system spans all three buttons, including the two negative spaces.
(() => {
 const stage=$("researchLaunch"),cards=[...stage.querySelectorAll("button")];
 const layer=document.createElement("canvas");
 layer.id="riverLight";layer.setAttribute("aria-hidden","true");stage.append(layer);
 const ctx=layer.getContext("2d");
 const hero=document.querySelector("#vista .hero");
 const sky=document.createElement("canvas");
 sky.id="blossomSky";sky.style.cssText="display:block;width:100%;height:100%;pointer-events:none";
 $("petals").append(sky);
 const upper=sky.getContext("2d"),visible=new Set();
 let skyW=0,skyH=0,skyX=0,skyY=0;

 const still=matchMedia("(prefers-reduced-motion: reduce)");
 let labels=[],areas=[],w,h,artWidth,left,on=false,frame=0,t=0,last=0;
 function measure(){
   w=stage.clientWidth;h=stage.clientHeight;
   if(!w||!h){sync();return}
   artWidth=Math.max(w,h*2.9);left=(w-artWidth)*.56;
   const parent=stage.getBoundingClientRect();
   const top=$("petals").getBoundingClientRect();
   skyW=top.width;skyH=top.height;skyX=top.x-parent.x;skyY=top.y-parent.y;
   areas=cards.map(card=>{
      const b=card.getBoundingClientRect(),x=b.left-parent.left,y=b.top-parent.top;
      return [x,y,b.width,b.height];
   });
   // Measure text only at layout changes, never during a frame.
   labels=[];
   const range=document.createRange();
   for(const card of cards){
     for(const n of card.querySelectorAll("small,strong,span")){
       range.selectNodeContents(n);
       for(const rect of range.getClientRects())if(rect.width&&rect.height)
         labels.push([rect.left-parent.left,rect.top-parent.top,rect.right-parent.left,rect.bottom-parent.top]);
     }
   }
   // Batch writes after the last layout read, especially on tablet rotation.
   areas.forEach(([x,y],i)=>{
     cards[i].style.setProperty("--river-size",artWidth+"px "+h+"px");
     cards[i].style.setProperty("--river-origin",(left-x)+"px "+(-y)+"px");
   });
   // Under pressure, keep both halves of the same flight at one scale.
   // A dense display should not turn a minor resize into two full HD uploads.
   const economical=document.documentElement.hasAttribute("data-economy");
   // A large high-DPI canvas readback may compete with input after rotation.
   // Share one pixel budget across both panels, including on the recovery frame.
   const maxPixels=economical?480000:Math.min(1250000,devicePixelRatio>1.8?980000:1250000);
   const scale=Math.min(economical?1:1.35,devicePixelRatio||1,Math.sqrt(maxPixels/Math.max(1,widthArea())));
   function widthArea(){return skyW*skyH+w*h}
   // Changing a canvas dimension clears it, even if the value is unchanged.
   function fit(canvas,c,width,height){
     const px=Math.round(width*scale),py=Math.round(height*scale);
     if(canvas.width!==px)canvas.width=px;
     if(canvas.height!==py)canvas.height=py;
     c?.setTransform(scale,0,0,scale,0,0);
   }
   fit(sky,upper,skyW,skyH);
   fit(layer,ctx,w,h);
   sync();
 }
 // One flight crosses the hero and the three gaps in document coordinates.
 // Profiles run from the narrow attachment up to a round, slightly irregular rim.
 // Each rib is a curve on a curled surface, not a mirrored silhouette.
 const petals=Array.from({length:32},(_,i)=>{
   const phase=(i*.61803399)%1,near=(i*.381966+.27*Math.sin(i))%1;
   const depth=Math.max(.06,near);
   return {
     phase,depth,speed:.025+.012*depth+.003*Math.sin(3*i),
     x:.63+(i*.379)% .36,r:1.68+2.66*depth+(depth>.91?.64:0),spin:.32+(i%7)*.078,
     width:.54+(i%4)*.065,curl:.25+(i%5)*.085,lean:.19*Math.cos(i*4.7),
     dye:[354,358,4,349,6][i%5],pale:[0,6,12,2,16,4][i%6]
   };
 }).sort((a,b)=>a.depth-b.depth);
 const sections=[0,.09,.22,.4,.59,.75,.87,.948,.99,1].map(s=>({
   s,spread:Math.sqrt(s*(1-s))*(1.02+1.63*s),arch:Math.sin(Math.PI*s)
 }));
 const ribs=[-1,-.65,-.29,.04,.42,.77,1];
 // Render curved ribs on a small software surface. Never send thin, nearly
 // edge-on paths or gradient strokes to the full-size composited surface.
 // 32 columns by 16 phases, RGBA storage capped at 2 MiB. Build poses on demand.
 const tile=32, phases=16, atlas=document.createElement("canvas");
 atlas.width=tile*petals.length;atlas.height=tile*phases;
 const ink=atlas.getContext("2d",{willReadFrequently:true});
 const ready=new Uint8Array(phases*petals.length);
 let posesLeft=0,poseUntil=0;
 function pose(p,i,n){
   const slot=i*phases+n;
   if(ready[slot])return true;
   if(posesLeft<=0 || performance.now()>=poseUntil)return false;
   posesLeft--;
   const c=ink,x=16,y=16,roll=0;
   const a=n*2*Math.PI/phases;
   const yaw=a,pitch=.74*Math.cos(a*2+i);
   c.save();
   c.translate(i*tile,n*tile);
   c.beginPath();c.rect(1,1,tile-2,tile-2);c.clip();
   c.lineJoin=c.lineCap="round";
   const ca=Math.cos(roll),sa=Math.sin(roll),cb=Math.cos(yaw),sb=Math.sin(yaw),cd=Math.cos(pitch),sd=Math.sin(pitch);
   const radius=12;
   const curl=p.curl+.065*Math.sin(a*2.3),twist=.21*Math.sin(i+.8*a);
   const lines=ribs.map(u=>sections.map(({s,spread,arch})=>{
     const edge=spread*u;
     const vx=edge*p.width*(1+p.lean*u*.54)+arch*p.lean;
     const vy=1-2*s+.13*edge*(p.lean+twist)+.042*edge*edge*Math.sin(7*s+i);
     const vz=curl*edge*edge-.27*arch+.28*s*s*s+twist*edge*(2*s-1);
     const h=vy*cd-vz*sd,k=vy*sd+vz*cd,l=vx*cb+k*sb,z=k*cb-vx*sb;
     const zoom=radius/(1-z*.085);
     return [x+(ca*l-sa*h)*zoom,y+(sa*l+ca*h)*zoom,z];
   }));
   const back=cb*cd<0,light=39+p.pale+(back?8:2)+Math.abs(cb*cd)*9;
   const color=v=>"hsl("+p.dye+" 77% "+Math.round(v)+"%)";
   function path(line,reverse){
     for(let n=0;n<line.length;n++){
       const v=line[reverse?line.length-1-n:n];
       if(n===0&&!reverse)c.moveTo(v[0],v[1]);else c.lineTo(v[0],v[1]);
     }
   }
   c.beginPath();path(lines[0],false);path(lines[6],true);c.closePath();
   c.fillStyle=color(light-5);c.fill();
   const [base,tip]=[lines[0][0],lines[0][sections.length-1]];
   // Sort strips by depth as the rim turns over. Light comes from the upper right.
   const strips=[0,1,2,3,4,5].sort((u,v)=>lines[u][4][2]-lines[v][4][2]);
   for(const j of strips){
     const left=lines[j],right=lines[j+1];
     const shade=light+9*Math.sin(yaw+curl*ribs[j]*1.9)+3*Math.sin(i+j);
     const wash=c.createLinearGradient(base[0],base[1],tip[0],tip[1]);
     wash.addColorStop(0,"#e29a51");wash.addColorStop(.18,color(shade-17));
     wash.addColorStop(.64,color(shade));wash.addColorStop(1,color(shade+19));
     c.beginPath();path(left,false);path(right,true);c.closePath();
     c.fillStyle=wash;c.fill();
     if(p.r>3.1){
       c.beginPath();path(left,false);c.lineWidth=j===0?.76:.42;
       c.strokeStyle=j===0?"rgba(255,212,174,.55)":"rgba(255,218,182,.31)";c.stroke();
     }
   }
   c.restore();ready[slot]=1;return true;
 }

 function blossom(c,p,i,x,y,life){
   if(!ink||!Number.isFinite(x+y+life))return;
   const a=t*p.spin+5.79*i;
   const radius=p.r*(.92+.19*p.depth)*(w<520?.8:1);
   const side=radius*tile/12;
   let visibility=1;
   if(c===ctx)for(const [x1,y1,x2,y2] of labels){
     const gap=Math.max(x1-x,x-x2,y1-y,y-y2,0);
     if(gap<16)visibility=Math.min(visibility,.08+.92*gap/16);
   }
   const opacity=Math.min(1,life*27,(1-life)*25)*(.61+.39*p.depth)*visibility;
   const phase=(.68*a+.48*Math.sin(a*1.89+i)+Math.PI*2)*phases/(2*Math.PI);
   const n=Math.floor(phase)%phases,next=(n+1)%phases,u=phase%1;
   const currentReady=pose(p,i,n),nextReady=pose(p,i,next);
   // Use an adjacent pose for the whole blend until both are ready.
   // Unseen petals join gradually on first paint instead of stalling input.
   if(!currentReady&&!nextReady)return;
   c.save();
   c.translate(x,y);c.rotate(.85*Math.sin(a*1.23)+i*1.7+.18*a);
   c.globalAlpha=opacity*(nextReady?1-u:1);
   if(currentReady)c.drawImage(atlas,i*tile,n*tile,tile,tile,-side/2,-side/2,side,side);
   c.globalAlpha=opacity*(currentReady?u:1);
   if(nextReady)c.drawImage(atlas,i*tile,next*tile,tile,tile,-side/2,-side/2,side,side);
   c.restore();
 }
 function erase(c){
   c.save();c.resetTransform();c.clearRect(0,0,c.canvas.width,c.canvas.height);c.restore();
 }
 function wind(){
   posesLeft=6;poseUntil=performance.now()+4;
   if(visible.has(hero)&&upper&&skyW&&skyH)erase(upper);
   const top=skyW&&skyH?skyY:0,origin=skyW?skyX:0,width=skyW||w;
   const step=window.StudyHealth?.fps()===12?2:1;
   for(let i=0;i<petals.length;i+=step){const p=petals[i];
     const life=(p.phase+t*p.speed)%1,swirl=Math.sin(t*.44+i*2.8);
     const y=top-9+life*(h-top+18)+Math.sin(t*1.45+p.phase*30)*3.2;
     const start=origin+p.x*width;
     // Set the landing lane in card coordinates even beside the currency panel.
     const end=w*(.12+.61*((i*.61803399)%1));
     const x=start+(end-start)*life+
       Math.min(width*.058,55)*swirl+13*Math.sin(t*.92+i)+life*16*Math.sin(t*.39);
     if(visible.has(hero)&&upper&&y<top+skyH+12&&skyH)blossom(upper,p,i,x-skyX,y-top,life);
     if(visible.has(stage)&&y>-12)blossom(ctx,p,i,x,y,life);
   }
 }
 function glow(x,y,r,alpha){
   const halo=ctx.createRadialGradient(x,y,0,x,y,r);
   halo.addColorStop(0,"rgba(255,181,79,"+alpha+")");halo.addColorStop(1,"rgba(255,150,60,0)");
   ctx.fillStyle=halo;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 const lost=new Set();
 let scrolling=false, resume, resizingFrame=0,previousX=window.scrollX,previousY=window.scrollY;
 function draw(ms){
   frame=requestAnimationFrame(draw);
   const cap=window.StudyHealth?.fps()||24;
   if(ms-last<1000/cap-1)return;
   window.StudyHealth?.adapt(ms-last);
   if(!frame||!on||document.hidden)return;
   t+=Math.min(ms-last,85)*.001;last=ms;

   if(!visible.has(stage)){wind();return}
   erase(ctx);
   ctx.save();ctx.beginPath();
   for(const box of areas)ctx.roundRect(...box,17);
   ctx.clip();
   // Preserve the falling path under pressure. The static artwork already
   // contains the lanterns, so extra glow passes can wait for a quiet frame.
   if(cap<=12||document.documentElement.hasAttribute("data-economy")){
     wind();ctx.restore();return;
   }
   ctx.globalCompositeOperation="lighter";
   glow(left+.637*artWidth,.14*h,h*.255,.135+.04*Math.sin(t*.65));
   glow(left+.76*artWidth,.787*h,h*.087,.26+.075*Math.sin(t*2));
   for(let i=0;i<11;i++)glow(left+artWidth*(.5+i*.024),h*(.44+Math.pow(i-5,2)*.0036),7,.23+.095*Math.cos(t*1.8+i));
   for(let i=0;i<(cap===12?18:cap===18?32:55);i++){
     const x=left+artWidth*(.632+Math.sin(i*16.35)*.04+.009*Math.sin(t*.8+i));
     const y=h*(.707+(i*.0765)%.29);
     ctx.fillStyle="rgba(255,213,126,"+(.19+.16*Math.sin(i+t*1.55))+")";
     ctx.fillRect(x,y,3+(i%8)*1.4,1);
   }
   ctx.globalCompositeOperation="source-over";
   wind();
   ctx.restore();
 }
 function sync(){
   const active=!window.StudyHealth?.light()&&!!w&&!!h&&!lost.size&&ink&&upper&&ctx?.roundRect&&on&&!document.hidden&&!still.matches&&!document.querySelector(".film,dialog[open]")&&
      !document.body.matches("[data-simplify-scenery],[data-motion=false],[data-lite],[data-quiet],[data-deep-reading],[data-theme=Lite],[data-reading=Quiet]");
   if(layer.hidden===!!active)layer.hidden=!active;
   if(sky.hidden===!!active)sky.hidden=!active;
   const visibility=active?"visible":"hidden";
   if(sky.style.visibility!==visibility)sky.style.visibility=visibility;
   if(active&&!frame&&!scrolling){last=performance.now();frame=requestAnimationFrame(draw)}
   else if(!active&&frame){cancelAnimationFrame(frame);frame=0}
 }
   addEventListener("graphics-changed",sync);
  // Hold the last frame during scrolling. No canvas uploads until input settles.
 window.addEventListener("scroll",()=>{
   if(previousX===window.scrollX&&previousY===window.scrollY)return;
   previousX=window.scrollX;previousY=window.scrollY;
   if(!frame&&!scrolling)return;
   scrolling=true;
   if(frame)cancelAnimationFrame(frame);
   frame=0;
   clearTimeout(resume);
   resume=setTimeout(()=>{scrolling=false;sync()},145);
 },{passive:true});
 for(const canvas of [sky,layer,atlas]){
   canvas.addEventListener("contextlost",()=>{
     lost.add(canvas);sync();window.StudyHealth?.note("graphics reset");
   });
   canvas.addEventListener("contextrestored",()=>{
     lost.delete(canvas);
     if(canvas===atlas)ready.fill(0);
     if(!lost.size)queueMeasure();
   });
 }
 // ResizeObserver, screen changes and page wake can all arrive in the same frame.
 function queueMeasure(){
   if(document.hidden||lost.size||resizingFrame)return;
   resizingFrame=requestAnimationFrame(()=>{resizingFrame=0;measure()});
 }
 // Resize once when automatic pressure changes, including while offscreen.
 new MutationObserver(queueMeasure).observe(document.documentElement,{attributes:true,attributeFilter:["data-economy"]});
 const resizing=new ResizeObserver(queueMeasure);
 const observer=new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target);
   on=visible.size>0;sync();
 });
 for(const n of [stage,hero]){observer.observe(n);resizing.observe(n)}
 resizing.observe($("vista"));
 for(const card of cards)resizing.observe(card);
 new MutationObserver(()=>{sync();queueMeasure()}).observe(document.body,{attributes:true,attributeFilter:["data-simplify-scenery","data-simplify-captions"]});
 new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:["data-quiet","data-lite","data-motion","data-reading","data-deep-reading","data-theme","open"]});
 document.addEventListener("visibilitychange",()=>{
   clearTimeout(resume);scrolling=false;
   if(document.hidden){
     cancelAnimationFrame(resizingFrame);resizingFrame=0;sync();
   }else queueMeasure();
 });
 document.addEventListener("film-end",queueMeasure);
 document.fonts?.ready.then(queueMeasure);
 window.addEventListener("resize",queueMeasure,{passive:true});
 window.addEventListener("pageshow",queueMeasure);
 still.addEventListener("change",sync);queueMeasure();
})();
