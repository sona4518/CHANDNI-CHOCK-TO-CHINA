(()=>{
  const body=document.body, control=btn("Make Minimalist",toggle);
  control.id="minimalSwitch"; control.setAttribute("role","switch");
  $("appearance").after(control);
  let compact=false,owner,shown=false,browsing=false,lastRows;
  function appearance(){
    if(owner!==trip.who()){
      owner=trip.who();compact=trip.pref("minimalMode",false);shown=false;
    }
    body.toggleAttribute("data-minimal",compact);
    for(const label of document.querySelectorAll('button[data-view=books] small')){
      const n=compact?"02":"08";if(label.textContent!==n)label.textContent=n;
    }
    control.hidden=compact&&!shown;
    control.setAttribute("aria-checked",String(compact));
  }
  function toggle(){
    let stored=true;
    try{trip.savePref("minimalMode",!compact)}catch{stored=false}
    compact=!compact;shown=false;appearance();
    if(compact){
      $("cycle").focus({preventScroll:true});
      $("message").textContent="Minimal view · Restore the switch in Settings.";
    }else $("message").textContent="";
    if(!stored)$("message").textContent+=" Storage unavailable. This change lasts for this visit.";
  }
  function settings(panel){
    if(!compact)return;
    panel.append(el("h3","Minimalist mode"),el("p","Bring the switch back to the menu, then turn it off to restore all tools."),
      btn("Show Minimalist Control",()=>{
        $("studio").close();if(tab!=="Explore")navigate("Explore");
        shown=true;appearance();control.focus();control.scrollIntoView({block:"center"});
      },"solid"));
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
  const back=btn("← Explore",()=>{navigate("Explore");$("awardsOpen").focus()});
  back.id="backHome";$("title").parentElement.before(back);
  function leave(){
    applied.hidden=true;appliedKey=null;
    browsing=false;body.removeAttribute("data-browse");
    for(const id in fields){fields[id].value=fields[id].tagName==="SELECT"?"Any":"";options[id]=""}
    filters.open=false;
  }
  function open(scope="Open",term=""){
    if(tab==="Explore"&&!browsing)window.routeChange?.("Scholarships");
    leave();browsing=true;body.setAttribute("data-browse","");
    $("q").value="";$("category").selectedIndex=0;$("order").selectedIndex=0;
    filter=scope;options.term=fields.term.value=term;filters.open=!!term;
    render();
    // Let the new cards lay out before scrolling. A saved search can focus its own control.
    const origin=document.activeElement;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(!browsing || tab!=="Explore" || document.activeElement!==origin || document.querySelector("dialog[open]"))return;
      back.focus({preventScroll:true});back.scrollIntoView({block:"start"});
    }));
  }
  $("awardsOpen").onclick=()=>open();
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
        Open:"Within the published application window. Check the closing hour and remaining places at the university.",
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
    open(s.filter);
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
   const scale=Math.min(1.5,devicePixelRatio||1,Math.sqrt(1900000/Math.max(1,widthArea())));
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
 function blossom(c,p,i,x,y,life){
   const a=t*p.spin+5.79*i,roll=.85*Math.sin(a*1.23)+i*1.7+.18*a;
   const yaw=.68*a+.48*Math.sin(a*1.89+i),pitch=.96*Math.cos(.81*a)+.19*Math.sin(a*2.3+i);
   const ca=Math.cos(roll),sa=Math.sin(roll),cb=Math.cos(yaw),sb=Math.sin(yaw),cd=Math.cos(pitch),sd=Math.sin(pitch);
   const depth=.72*p.depth+.28*(.5+.5*Math.cos(.59*a));
   const radius=p.r*(.92+.19*depth)*(w<520?.8:1);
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
   const alpha=Math.min(1,life*27,(1-life)*25)*(.61+.39*depth);
   const back=cb*cd<0,light=39+p.pale+(back?8:2)+Math.abs(cb*cd)*9;
   const color=v=>"hsl("+p.dye+" 77% "+Math.round(v)+"%)";
   function path(line,reverse){
     for(let n=0;n<line.length;n++){
       const v=line[reverse?line.length-1-n:n];
       if(n===0&&!reverse)c.moveTo(v[0],v[1]);else c.lineTo(v[0],v[1]);
     }
   }
   c.save();
   let visibility=1;
   if(c===ctx)for(const [x1,y1,x2,y2] of labels){
     const gap=Math.max(x1-x,x-x2,y1-y,y-y2,0);
     if(gap<16)visibility=Math.min(visibility,.08+.92*gap/16);
   }
   c.globalAlpha=alpha*visibility;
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
     if(radius>3.1){
       c.beginPath();path(left,false);c.lineWidth=j===0?.32:.17;
       c.strokeStyle=j===0?"rgba(255,212,174,.55)":"rgba(255,218,182,.31)";c.stroke();
     }
   }
   c.restore();
 }
 function wind(){
   if(visible.has(hero)&&upper&&skyW&&skyH)upper.clearRect(0,0,skyW,skyH);
   const top=skyW&&skyH?skyY:0,origin=skyW?skyX:0,width=skyW||w;
   for(const [i,p] of petals.entries()){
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
 let scrolling=false, resume;
 function draw(ms){
   frame=requestAnimationFrame(draw);
   if(ms-last<1000/24-1)return;
   t+=Math.min(ms-last,85)*.001;last=ms;

   if(!visible.has(stage)){wind();return}
   ctx.clearRect(0,0,w,h);
   ctx.save();ctx.beginPath();
   for(const box of areas)ctx.roundRect(...box,17);
   ctx.clip();
   ctx.globalCompositeOperation="lighter";
   glow(left+.637*artWidth,.14*h,h*.255,.135+.04*Math.sin(t*.65));
   glow(left+.76*artWidth,.787*h,h*.087,.26+.075*Math.sin(t*2));
   for(let i=0;i<11;i++)glow(left+artWidth*(.5+i*.024),h*(.44+Math.pow(i-5,2)*.0036),7,.23+.095*Math.cos(t*1.8+i));
   for(let i=0;i<55;i++){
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
   const active=ctx?.roundRect&&w&&h&&on&&!document.hidden&&!still.matches&&!document.querySelector(".film,dialog[open]")&&
      !document.body.matches("[data-motion=false],[data-lite],[data-quiet],[data-deep-reading],[data-theme=Lite],[data-reading=Quiet]");
   layer.hidden=sky.hidden=!active;sky.style.visibility=active?"visible":"hidden";
   if(active&&!frame&&!scrolling){last=performance.now();frame=requestAnimationFrame(draw)}
   else if(!active&&frame){cancelAnimationFrame(frame);frame=0}
 }
 // Hold the last frame during scrolling. No canvas uploads until input settles.
 window.addEventListener("scroll",()=>{
   if(!frame&&!scrolling)return;
   scrolling=true;
   if(frame)cancelAnimationFrame(frame);
   frame=0;
   clearTimeout(resume);
   resume=setTimeout(()=>{scrolling=false;sync()},145);
 },{passive:true});
 const resizing=new ResizeObserver(measure);
 const observer=new IntersectionObserver(entries=>{
   for(const e of entries)if(e.isIntersecting)visible.add(e.target);else visible.delete(e.target);
   on=visible.size>0;sync();
 });
 for(const n of [stage,hero]){observer.observe(n);resizing.observe(n)}
 resizing.observe($("vista"));
 for(const card of cards)resizing.observe(card);
 new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:["data-quiet","data-lite","data-motion","data-reading","data-deep-reading","data-theme","open"]});
 document.addEventListener("visibilitychange",sync);document.addEventListener("film-end",sync);
 document.fonts?.ready.then(measure);
 window.addEventListener("resize",measure,{passive:true});
 still.addEventListener("change",sync);measure();
})();
