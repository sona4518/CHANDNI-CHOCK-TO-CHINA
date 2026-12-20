const Catalog=(()=>{
  const clean=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
  function status(x,day){
    if(typeof x.deadlineAt==="string" && /T\d\d:\d\d.*(Z|[+-]\d\d:\d\d)$/i.test(x.deadlineAt)&&Number.isFinite(Date.parse(x.deadlineAt)))
      return Date.parse(x.deadlineAt)<Date.now()?"Closed":"Open";
    const d=x.date;
    if(!/^\d{4}-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)
      return x.notice?"Source notices":"Programme guides";
    return d<day?"Closed":"Open";
  }
  function identity(x){
    const title=clean(x.title).replace(/\b(applications? (are )?(now )?open|apply now|call for applications|for|the|of)\b/g," ").replace(/\s+/g," ").trim();
    const org=clean(x.org);
    const cycle=x.date||x.deadline||x.intake||title.match(/20\d\d/)?.[0]||x.posted;
    // Keep uncertain editions separate. Never merge a correction into a different round.
    if(!org||!cycle||title.length<12)return x.editionKey||JSON.stringify([x.url,title,org,x.date,x.id]);
    return JSON.stringify([x.country||"CN",org,title,cycle,x.intake,x.deadlineAt,x.round,x.level,
      x.date||x.deadline?null:x.posted,x.editionId,x.contentHash,x.campus,x.department,x.degree,x.programme||x.program,
      x.route,x.batch,x.academicIntake,x.admissionRound,x.applicationRound,x.revision,x.version,x.funding,x.eligibility]);
  }
  function unique(rows){
    const result=new Map();
    for(const x of rows){
      const k=identity(x), prev=result.get(k);
      if(!prev)result.set(k,x);
      else if(prev.url!==x.url && !prev.alternates?.includes(x.url))
        result.set(k,{...prev,alternates:[...(prev.alternates||[]),x.url]});
      else if(prev.url===x.url && prev.editionKey!==x.editionKey)result.set(x.editionKey,x);
    }
    return [...result.values()];
  }
  function filter(x,options){
    const text=[x.title,x.desc,x.more,x.org,x.level,x.funding].join(" ");
    return (!options.org||x.org===options.org)&&(!options.degree||levels[options.degree].test(text))&&
      (!options.award||awards[options.award].test(text))&&(!options.by||!!x.date&&x.date<=options.by)&&
      (!options.term||clean(text).includes(clean(options.term)));
  }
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
  return {clean,status,unique,filter,levels,awards,topics};
})();
if(typeof module!=="undefined")module.exports=Catalog;
