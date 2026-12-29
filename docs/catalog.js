const Catalog=(()=>{
  const clean=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
  function valid(day){
    return typeof day==="string" && /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10)===day;
  }
  const cutoffs=new Map();
  function age(date,day){
    if(!valid(date)||date>day)return "unknown";
    if(!cutoffs.has(day)){
      const [y,m,d]=day.split("-").map(Number);
      cutoffs.set(day,[1,3,6].map(n=>{
        const end=new Date(Date.UTC(y,m-n,0));
        end.setUTCDate(Math.min(d,end.getUTCDate()));
        return end.toISOString().slice(0,10);
      }));
    }
    const [one,three,six]=cutoffs.get(day);
    return date>=one?"1":date>=three?"3":date>=six?"6":"older";
  }
  // Only an institutional window can assert a public listing is accepting applications.
  // Plain calendar values remain usable by the date calculator and importer.
  function proof(x,day,now=Date.now()){
    if(x.conflict)return "Contradictory dates for this round";
    if(x.changed)return "Notice changed since review";
    try{
      const source=new URL(x.url);
      if(!x.reviewed||source.protocol!=="https:"||source.username||source.password||source.port||!/^([a-z0-9-]+\.)+(edu|ac)\.cn$/i.test(source.hostname))return "Current round not verified";
    }catch{return "Current round not verified"}
    if(x.unavailable||x.issue)return "Latest source check failed";
    if(x.sourceRecord){
      const confirmed=Date.parse(x.confirmedAt),attempt=Date.parse(x.attemptedAt);
      if(!Number.isFinite(confirmed)||!Number.isFinite(attempt)||attempt>confirmed||
        !/^[0-9a-f]{64}$/.test(x.sourceHash||""))return "Latest check is incomplete";
      if(confirmed>now+300000||now-confirmed>=48*3600000)return "Recheck required after 48 hours";
      if(new Date(confirmed+8*3600000).toISOString().slice(0,10)!==x.checked)return "Source dates need review";
    }
    if(!valid(x.checked)||!valid(x.reviewedOn)||x.checked>day||x.reviewedOn>day||
      Date.parse(day)-Date.parse(x.checked)>7*86400000)return "Source needs a fresh check";
    if(!valid(x.start)&&!x.acceptingFrom)return "Opening date unconfirmed";
    if(!x.start&&(!valid(x.acceptingFrom)||x.acceptingFrom>day||x.acceptingFrom>x.date))return "Check the opening notice";
    return "";
  }
  function status(x,day,now=Date.now()){
    if(x.conflict||x.changed||x.reviewed&&x.unavailable&&x.date>=day&&(!valid(x.checked)||Date.parse(day)-Date.parse(x.checked)>=2*86400000))return "Check dates";
    if(x.start&&(!valid(x.start)||x.start>x.date))return "Check dates";
    if(x.start&&x.start>day)return "Upcoming";
    if(x.deadlineAt&&(!valid(x.deadlineAt.slice?.(0,10))||!Number.isFinite(Date.parse(x.deadlineAt))||!/T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)$/i.test(x.deadlineAt)))return "Check dates";
    if(x.reviewed&&x.date>=day&&(!valid(x.checked)||x.checked>day||Date.parse(day)-Date.parse(x.checked)>7*86400000))return "Check dates";
    if(typeof x.deadlineAt==="string" && /T\d\d:\d\d.*(Z|[+-]\d\d:\d\d)$/i.test(x.deadlineAt)&&Number.isFinite(Date.parse(x.deadlineAt)))
      return Date.parse(x.deadlineAt)<=now?"Closed":x.url&&proof(x,day,now)?"Check dates":"Open";
    const d=x.date;
    if(!/^\d{4}-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)
      return x.notice?"Source notices":"Programme guides";
    return d<day?"Closed":x.url&&proof(x,day,now)?"Check dates":"Open";
  }
  function identity(x){
    const title=clean(x.title).replace(/\b(applications? (are )?(now )?open|apply now|call for applications|for|the|of)\b/g," ").replace(/\s+/g," ").trim();
    const org=clean(x.org);
    const cycle=x.date||x.deadline||x.intake||title.match(/20\d\d/)?.[0];
    if(!org||!title)return x.editionKey||JSON.stringify([x.url,title,org,x.date,x.id]);
    // For undated notices require an exact title or a common URL. Keep different intakes, terms and corrections.
    const source=!cycle&&(!x.notice||title.length<8)?x.url:"";
    return JSON.stringify([x.country||"CN",org,cycle?title:clean(x.title),cycle,source,x.intake,x.deadlineAt,x.round,x.level,
      x.editionId,x.contentHash,x.campus,x.department,x.degree,x.programme||x.program,x.cycle,x.year,
      x.route,x.batch,x.academicIntake,x.admissionRound,x.applicationRound,x.revision,x.version,x.funding,x.eligibility,
      x.applicationDeadline,x.updated_at,x.revised,x.status,x.stipend,x.language,x.sourceQuote,x.content,x.body]);
  }
  function unique(rows,priority=()=>0){
    const buckets=new Map(),groups=[];
    for(const x of rows){
      const k=identity(x);
      if(!buckets.has(k))buckets.set(k,[]);
      const bucket=buckets.get(k);
      // Some collectors add extracted evidence to an otherwise identical listing.
      // Missing evidence can enrich an entry, conflicting evidence defines another edition.
      const group=bucket.find(g=>g.every(y=>
        (!x.posted||!y.posted||x.posted===y.posted)&&
        (!x.candidate||!y.candidate||x.candidate===y.candidate)&&
        (x.quote===y.quote||((!x.quote||!y.quote)&&!!(x.candidate||y.candidate)))&&
        (x.url!==y.url||x.notice||x.id===y.id||x.desc===y.desc)));
      if(group)group.push(x);
      else {const newGroup=[x];bucket.push(newGroup);groups.push(newGroup)}
    }
    return groups.map(group=>{
      if(group.length===1)return group[0];
      const score=x=>100*priority(x)+Number(!!x.posted)+2*Number(!!x.signals?.length)+4*Number(!!x.quote);
      const best=group.reduce((a,b)=>score(b)>score(a)?b:a);
      const alternates=[...new Set(group.map(x=>x.url).filter(url=>url&&url!==best.url))];
      return {...best,alternates};
    });
  }
  // Build the normalised keyword once per query. Skip text work for structured filters.
  const searchIndex=new WeakMap();
  function searchText(x){
    const prev=searchIndex.get(x);
    if(prev && prev.title===x.title && prev.desc===x.desc && prev.more===x.more &&
      prev.org===x.org && prev.level===x.level && prev.funding===x.funding)return prev;
    const {title,desc,more,org,level,funding}=x;
    const entry={title,desc,more,org,level,funding,text:[title,desc,more,org,level,funding].join(" ")};
    searchIndex.set(x,entry);
    return entry;
  }
  function predicate(options={}){
    const {org,by,degree,award,term}=options;
    const word=term?clean(term):"";
    return x=>{
      if((org&&x.org!==org)||(by&&(!x.date||x.date>by)))return false;
      if(!word&&!degree&&!award)return true;
      const row=searchText(x),text=row.text;
      return (!degree||levels[degree].test(text))&&(!award||awards[award].test(text))&&
        (!word||(row.normalised??=clean(text)).includes(word));
    };
  }
  const filter=(x,options)=>predicate(options)(x);
  const levels={Undergraduate:/本科|学士|undergrad|bachelor/i,Master:/硕士|master/i,PhD:/博士|ph\.?d|doctoral/i,Research:/研究|research|visiting/i};
  const awards={"Full funding":/full(y)? (fund|scholarship)|full ride|全额/i,"Tuition support":/tuition|fee waiver|学费/i,"Living allowance":/allowance|stipend|生活费/i};
  const topics=[
  "Media theory & philosophy",
  "Journalism & editorial practice",
  "Social media & online culture",
  "Political communication & propaganda",
  "Policy, law & governance",
  "International communication & soft power",
  "AI, algorithms & emerging tech",
  "Audiences & media effects",
  "Visual media & cultural studies",
  "Strategic communication & advertising",
  "Health, science & environment",
  "Crisis, risk & disaster",
  "Media economy & industry",
  "Citizen & investigative journalism",
  "Press & communication history",
  "Region, identity & gender",
  "Misinformation & verification",
  "Interdisciplinary & comparative studies",
];
  return {clean,age,valid,proof,status,unique,filter,predicate,levels,awards,topics};
})();
if(typeof module!=="undefined")module.exports=Catalog;
