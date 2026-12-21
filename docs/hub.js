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
  window.hub={open,leave,settings,sync,health,options,search};
  sync();
})();
// The upper seam stays anchored to the brass rod. The lower edge and two
// highlights follow the same travelling wave, with a different phase per flag.
(() => {
  const cards = Array.from(document.querySelectorAll('#researchLaunch > button'));
  const flags = cards.map((card,i)=>{
    const id = 'banner'+i;
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('viewBox','0 0 300 422');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('class','pennant');
    const stops = colors=>colors.map(([pos,color])=>'<stop offset="'+pos+'%" stop-color="#'+color+'"/>').join('');
    const blue = stops([[0,'071c29'],[5,'203f4a'],[10,'102c39'],[16,'294855'],[23,'123544'],[38,'1b3946'],[46,'132b37'],[63,'2a4650'],[76,'132d3a'],[84,'1b3949'],[91,'2a4751'],[96,'102b3b'],[100,'28454e']]);
    const gold = stops([[0,'995733'],[17,'ffd9ac'],[38,'b17848'],[61,'ffe4b2'],[82,'ac7241'],[100,'eac193']]);
    svg.innerHTML = `<defs>
      <linearGradient id="${id}b">${blue}</linearGradient>
      <linearGradient id="${id}g" x2="55%" y2="95%">${gold}</linearGradient>
      <linearGradient id="${id}s" x2="0%" y2="100%"><stop stop-color="#020e24" stop-opacity=".68"/><stop offset=".08" stop-color="#b5d6ff" stop-opacity=".12"/><stop offset=".4" stop-color="#071d40" stop-opacity=".06"/><stop offset=".86" stop-color="#041631" stop-opacity=".55"/><stop offset="1" stop-color="#001737" stop-opacity=".12"/></linearGradient>
      <pattern id="${id}w" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0L3 3" stroke="#fff" stroke-opacity=".075" stroke-width=".8"/></pattern>
      <linearGradient id="${id}fog" x2="0%" y2="100%"><stop stop-color="#172f3d"/><stop offset=".58" stop-color="#132a38" stop-opacity=".68"/><stop offset="1" stop-color="#0a1b24" stop-opacity=".25"/></linearGradient>
      <clipPath id="${id}c"><path class="edge"/></clipPath>
    </defs>
    <g fill="url(#${id}g)">
      <rect x="6" y="10" width="288" height="6" rx="2"/>
      <circle cx="7" cy="13" r="6"/><circle cx="293" cy="13" r="6"/>
      <path d="M147 12V5l3 -5 3 5v7Z"/>
    </g>
    <g clip-path="url(#${id}c)">
      <rect width="300" height="422" fill="url(#${id}b)"/>
      <rect width="300" height="422" fill="url(#${id}s)"/>
      <image class="hills" x="${18-i*264}" y="204" width="792" height="202" preserveAspectRatio="none" href="jade.png"/>
      <rect y="204" width="300" height="205" fill="url(#${id}fog)"/>
      <rect width="300" height="422" fill="url(#${id}w)"/>
      <path d="M10 24H290M10 27H290" stroke="#d2b476" opacity=".25" stroke-dasharray="2 1"/>
      <g fill="none" stroke="url(#${id}g)"><path class="hem" stroke-width="2.5"/><path class="stitch" stroke-width=".8"/></g>
      <g transform="translate(150 101)" stroke="url(#${id}g)" fill="none">
        <circle r="57" fill="#50322d"/>
        <clipPath id="${id}art"><circle r="57"/></clipPath>
        <g clip-path="url(#${id}art)"><image x="${-57-i*114}" y="-57" width="342" height="114" href="crests.svg"/></g>
        <circle r="57" stroke-width="2.5"/><circle r="61" stroke-width="2" stroke-dasharray="1 2.25"/>
        <circle r="64" stroke-width="1.2"/>
        <path d="M-99 0h28M71 0h28M-90 -4l-7 4 7 4M90 -4l7 4 -7 4"/>
      </g>
      <g transform="translate(150 295)" fill="url(#${id}g)"><path d="M-60 0H-13V1H-60ZM60 0H13V1H60ZM0 -8L6 0 0 8 -6 0Z"/></g>
      <path class="lightFold" stroke="#98c9ff" opacity=".08" stroke-width="12" fill="none"/>
      <path class="darkFold" stroke="#020b20" opacity=".16" stroke-width="15" fill="none"/>
    </g>`;
    card.prepend(svg);
    const [edge, hem, stitch, shine, shade] = ['edge','hem','stitch','lightFold','darkFold'].map(c=>svg.querySelector('.'+c));
    return time=>{
      const t = time * .00055 + i * 2.2;
      const wave = u=>Math.sin(t+u)*5+Math.sin(t*1.67+u*2)*1.6;
      const x = wave(0), l = wave(1.5), r = wave(-1.5);
      for(const [path,inset] of [[edge,0],[hem,11],[stitch,16]]){
        const a=18+inset, b=300-a, y=405-inset*1.37;
        path.setAttribute('d',`M${a} ${inset?24+inset:9} H${b} Q${b} 289 ${b+x} ${y+r} Q${215+x} ${y-24+l} ${150+x} ${y-47-x*.5} Q${87+x} ${y-26+r} ${a+x} ${y+l} Q${a} 286 ${a} ${inset?24+inset:9}Z`);
      }
      shine.setAttribute('d',`M59 7 Q55 260 ${56+l*2} 420`);
      shade.setAttribute('d',`M243 7 Q241 247 ${244+r*2} 420`);
    };
  });
  const stage=$('researchLaunch'), still=matchMedia('(prefers-reduced-motion:reduce)');
  let onScreen=false, frame=0, last=0;
  const image=new Image(), renderers=[];
  image.onload=()=>{
    for (const [i,button] of cards.entries()) {
      try { renderers[i]=window.cctcPennant(button,i,image); }
      catch { /* SVG works without graphics acceleration. */ }
    }
  };
  function draw(now){
    if(now-last>=39){
      for (let i=0;i<cards.length;i++){
        if(renderers[i]){
          try { renderers[i](now); }
          catch { renderers[i]=null; cards[i].removeAttribute("data-satin"); }
        }
        if (!cards[i].hasAttribute("data-satin")) flags[i](now);
      }
      last=now;
    }
    frame=requestAnimationFrame(draw);
  }
  function refresh(){
    const body=document.body;
    for(const hill of stage.querySelectorAll(".hills")){
      const src=body.dataset.place==="JP"?"fuji.png":"jade.png";
      if(hill.getAttribute("href")!==src)hill.setAttribute("href",src);
    }
    const moving=onScreen&&!document.hidden&&!still.matches&&!document.querySelector(".film[open]")&&
      body.matches('[data-minimal]:not([data-lite],[data-quiet],[data-motion=false],[data-reading=Quiet],[data-browse])');
    if(!moving){
      cancelAnimationFrame(frame);frame=0;
      if(still.matches||!body.hasAttribute("data-minimal")||body.matches("[data-lite],[data-quiet],[data-motion=false],[data-reading=Quiet]"))
        cards.forEach(button=>button.removeAttribute("data-satin"));
    } else if(!frame){
      if(!image.src) image.src="crests.svg";
      frame=requestAnimationFrame(draw);
    }
  }
  flags.forEach(update=>update(0));
  new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;refresh()}).observe(stage);
  new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:
    ['data-minimal','data-motion','data-quiet','data-lite','data-reading','data-browse','data-place']});
  document.addEventListener('film-end',refresh);
  still.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
})();
