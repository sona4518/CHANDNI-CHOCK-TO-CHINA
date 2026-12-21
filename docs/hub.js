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
  const filters=el("details"), options={}, fields={};
  filters.id="advancedAwards";filters.append(el("summary","Filter opportunities"));
  const grid=el("div");filters.append(grid);
  function field(id,label,values,type){
    const input=el(values?"select":"input");
    if(values)opts(input,["Any",...values]);else input.type=type;
    const wrap=el("label",label);wrap.append(input);grid.append(wrap);fields[id]=input;
    input.oninput=()=>{options[id]=values&&!input.selectedIndex?"":input.value;render()};
  }
  field("term","Keyword",null,"search");field("org","Institution",[]);
  field("degree","Degree",Object.keys(Catalog.levels));field("award","Funding",Object.keys(Catalog.awards));
  field("by","Deadline on or before",null,"date");
  grid.append(btn("Reset filters",()=>open("Open")));
  $("tabs").after(filters);
  const hint=el("p");hint.id="awardHint";filters.after(hint);
  const back=btn("← Explore",()=>{navigate("Explore");$("awardsOpen").focus()});
  back.id="backHome";$("title").parentElement.before(back);
  function leave(){
    browsing=false;body.removeAttribute("data-browse");
    for(const id in fields){fields[id].value=fields[id].tagName==="SELECT"?"Any":"";options[id]=""}
    filters.open=false;
  }
  function open(scope="Open",term=""){
    leave();browsing=true;body.setAttribute("data-browse","");
    $("q").value="";$("category").selectedIndex=0;$("order").selectedIndex=0;
    filter=scope;options.term=fields.term.value=term;filters.open=!!term;
    render();back.focus({preventScroll:true});back.scrollIntoView({block:"start"});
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
    $("mast").querySelector(".syncNote")?.remove();
    if(tab==="Updates")$("mast").append(el("p",info,"syncNote"));
  }
  function sync(){
    appearance();health();
    if(tab==="Explore"&&browsing){
      if(lastRows!==catalogCache){
        const orgs=[...new Set(guides().map(a=>a.org).filter(Boolean))].sort();
        lastRows=catalogCache;opts(fields.org,["Any",...orgs]);
        if(options.org&&orgs.includes(options.org))fields.org.value=options.org;else options.org="";
      }
      hint.textContent=filter==="Open"?"Open through the listed date, local campus time. Check the exact hour and any extensions. Undated calls are under Programme guides and Source notices.":filter==="Closed"?"Past the listed deadline. Check the original for extensions.":"Check the official deadline. A publication date is not an application deadline.";
    }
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
  status.setAttribute("role","status");results.append(btn("Close ×",()=>results.close()),title,status,groups);body.append(results);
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
    const id=++serial;

    title.textContent="Results for “"+text+"”";groups.replaceChildren();results.showModal();
    const match=s=>{const v=Catalog.clean(s);return terms.every(t=>v.includes(t))};
    const external=x=>link(x.title+" · "+(x.org||x.date||"Source"),x.url);
    section("Opportunities",[...guides(),...catalogueFor(place==="CN"?"JP":"CN")].filter(x=>!activities.hidden(x,"Opportunity")&&match([x.title,x.org,x.desc,x.more,x.cat].join(" "))),
      x=>{
        const country=x.country||"CN";
        return btn(x.title+" · "+country+" · "+Catalog.status(x,campusDay(country)),()=>{
          results.close();if(country!==place)trip.switchTo(country);open("All",x.title)
        });
      });
    section("Updates",publicHeadlines().filter(x=>!activities.hidden(x,"News")&&match(x.title+" "+x.org)),external);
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
        for(const [key,rows] of Object.entries(data.groups))section(key,rows,external);
        status.textContent=[groups.children.length?"Open a group to browse its results.":"No matches. Try fewer words.",data.errors.length?"Unavailable · "+data.errors.join(", "):""].join(" ");
      };
      worker.postMessage({id,terms});
    }catch{status.textContent="Research search unavailable in this browser."}
  }
  $("q").oninput=()=>{if(tab!=="Explore")render()};
  results.addEventListener("close",()=>{++serial});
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
    limitCards=Math.min(guides().length+10, Math.max(10,s.limit||10));
    render();
  }
  window.hub={restore,open,leave,settings,sync,health,options,search};
  sync();
})();

// One coordinate system spans all three buttons, including the two negative spaces.
(() => {
 const stage=$("researchLaunch"),cards=[...stage.querySelectorAll("button")];
 const layer=document.createElement("canvas");
 layer.id="riverLight";layer.setAttribute("aria-hidden","true");stage.append(layer);
 const ctx=layer.getContext("2d");
 const still=matchMedia("(prefers-reduced-motion: reduce)");
 let areas=[],w,h,artWidth,left,on=false,frame=0,t=0,last=0;
 function measure(){
   w=stage.clientWidth;h=stage.clientHeight;
   if(!w||!h){sync();return}
   artWidth=Math.max(w,h*2.9);left=(w-artWidth)*.56;
   const parent=stage.getBoundingClientRect();
   areas=cards.map(card=>{
      const b=card.getBoundingClientRect(),x=b.left-parent.left,y=b.top-parent.top;
      card.style.setProperty("--river-size",artWidth+"px "+h+"px");
      card.style.setProperty("--river-origin",(left-x)+"px "+(-y)+"px");
      return [x,y,b.width,b.height];
   });
   const scale=Math.min(1.6,devicePixelRatio||1);
   layer.width=Math.round(w*scale);layer.height=Math.round(h*scale);
   ctx?.setTransform(scale,0,0,scale,0,0);
   sync();
 }
 const petals=Array.from({length:19},(_,i)=>({phase:(i*.618)%1,speed:.033+(i%5)*.006,x:.2+(i*.377)% .86,r:2+i%4*.68,spin:.76+(i%6)*.17}));
 function glow(x,y,r,alpha){
   const halo=ctx.createRadialGradient(x,y,0,x,y,r);
   halo.addColorStop(0,"rgba(255,181,79,"+alpha+")");halo.addColorStop(1,"rgba(255,150,60,0)");
   ctx.fillStyle=halo;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 function draw(ms){
   frame=requestAnimationFrame(draw);
   if(ms-last<42)return;
   t+=Math.min(ms-last,85)*.001;last=ms;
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
   for(const [i,p] of petals.entries()){
     const fall=(p.phase+t*p.speed)%1;
     const y=fall*(h+30)-15;
     const x=(p.x-.14*fall)*w+Math.sin(t*.67+i)*15+Math.sin(fall*7+i)*12;
     ctx.save();ctx.translate(x,y);ctx.rotate(t*p.spin+i);
     ctx.scale(.25+.75*Math.abs(Math.sin(i+t*p.spin*.74)),1);
     ctx.fillStyle=i%3?"#ffd0ad":"#dd6046";ctx.globalAlpha=.68;
     ctx.beginPath();ctx.moveTo(0,-p.r*1.6);ctx.bezierCurveTo(-p.r*1.4,0,-p.r*.7,p.r*1.25,0,p.r);
     ctx.bezierCurveTo(p.r,p.r*1.1,p.r*.8,-p.r,0,-p.r*1.6);ctx.fill();
     ctx.restore();
   }
   ctx.restore();
 }
 function sync(){
   const active=ctx?.roundRect&&w&&h&&on&&!document.hidden&&!still.matches&&!document.querySelector(".film,dialog[open]")&&
      !document.body.matches("[data-motion=false],[data-lite],[data-quiet],[data-reading=Quiet]");
   layer.hidden=!active;
   if(active&&!frame){last=performance.now();frame=requestAnimationFrame(draw)}
   else if(!active&&frame){cancelAnimationFrame(frame);frame=0}
 }
 new ResizeObserver(measure).observe(stage);
 new IntersectionObserver(([entry])=>{on=entry.isIntersecting;sync()}).observe(stage);
 new MutationObserver(sync).observe(document.body,{subtree:true,attributes:true,attributeFilter:["data-quiet","data-lite","data-motion","data-reading","open"]});
 document.addEventListener("visibilitychange",sync);document.addEventListener("film-end",sync);
 still.addEventListener("change",sync);measure();
})();
