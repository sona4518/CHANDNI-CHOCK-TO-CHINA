// Public snapshots only. Source observation, publication and client refresh are distinct.
const LiveData=(()=>{
// An editorial note belongs to one edition. A replacement page must be read again.
  const reviews=[
    ["https://sie-cn.tcu.edu.cn/info/1072/2761.htm","天津城建大学召开来华留学生高等教育质量再认证工作协调会","Tianjin Chengjian University","Accreditation coordination meeting","Campus news","The meeting concerns quality assurance for international education. No student application is requested."],
    ["https://sie-cn.tcu.edu.cn/info/1072/2769.htm","凝心聚力迎认证","Tianjin Chengjian University","Teaching preparation meeting","Campus news","Staff reviewed course preparation for accreditation. The meeting date is unrelated to admissions."],
    ["https://sie-cn.tcu.edu.cn/info/1072/2799.htm","高等学校来华留学生高等教育质量认证","Tianjin Chengjian University","On-site quality review","Campus news","A report on an accreditation visit. The dates describe a campus inspection."],
    ["https://www.ynufe.edu.cn/sooe/info/1211/6471.htm","2025年云南财经大学国际学生招生简章","Yunnan University of Finance and Economics","International admissions guide · 2025","Past cycle","Use this edition for background only. Check the current intake guide before applying."],
    ["https://www.ynufe.edu.cn/sooe/info/1211/6501.htm","2025年云南财经大学云南省政府奖学金","Yunnan University of Finance and Economics","Provincial scholarship · 2025 · Chinese edition","Past cycle","The guide concerns the 2025 intake. A current closing date cannot be inferred."],
    ["https://www.ynufe.edu.cn/sooe/info/1211/6511.htm","2025 Enrollment Guide","Yunnan University of Finance and Economics","Provincial scholarship · 2025 · English edition","Past cycle","This English guide covers the 2025 programme. Check the new call for eligibility."],
    ["https://laihua.jxnu.edu.cn/2023/1102/c5944a253058/page.htm","2024/2025学年江西师范大学","Jiangxi Normal University","Chinese Government Scholarship · 2024/25","Past cycle","The linked instructions belong to the graduate programme for this edition."],
    ["https://laihua.jxnu.edu.cn/2024/1127/c5944a266763/page.htm","2025-2026学年江西师范大学","Jiangxi Normal University","Chinese Government Scholarship · 2025/26","Past cycle","A previous academic year. Do not reuse the dates for another cohort."]
  ].map(([url,match,org,title,status,info])=>({url,match,org,title,status,info:info+" · Reviewed 27 Dec 2026"}));
  const review=x=>reviews.find(r=>r.url===x.url&&x.title?.includes(r.match));
  const day=86400000;
  const when=value=>Number.isFinite(Date.parse(value))?Date.parse(value):0;
  const latest=times=>Math.max(0,...times.map(when));
  const calendar=value=>typeof value==="string"&&/^\d{4}-\d\d-\d\d$/.test(value)&&when(value)>0&&new Date(value).toISOString().slice(0,10)===value;
  function trusted(url){
    try{const u=new URL(url);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&/\.(edu|ac)\.cn$/.test(u.hostname)}
    catch{return false}
  }
  const windowTime=s=>when(s.attemptedAt)||when(s.checked);
  function windows(rows,now=Date.now()){
    if(!Array.isArray(rows)||!rows.length)return false;
    const ids=new Set();
    for(const s of rows){
      if(!s||!trusted(s.url)||!calendar(s.checked)||when(s.checked)>now+day||
        (s.confirmedAt&&(!when(s.confirmedAt)||when(s.confirmedAt)>now+300000))||
        !s.org||!Array.isArray(s.calls)||!s.calls.length||
        (s.attemptedAt&&(!when(s.attemptedAt)||when(s.attemptedAt)>now+300000)))return false;
      for(const c of s.calls){
        if(!c?.id||typeof c.id!=="string"||ids.has(c.id)||!calendar(c.date)||c.start&&(!calendar(c.start)||c.start>c.date))return false;
        ids.add(c.id);
      }
    }
    return ["anso","ucas","grad"].every(id=>ids.has(id));
  }
  function updates(data,now=Date.now()){
    return !!(data&&(!data.attemptedAt||when(data.attemptedAt)>0&&when(data.attemptedAt)<=now+300000)&&Array.isArray(data.items)&&data.items.length&&data.items.every(x=>
      typeof x?.title==="string"&&x.title.trim()&&/^https:\/\/[^/]+\//i.test(x.url))&&
      data.checks&&Object.keys(data.checks).length&&Object.values(data.checks).every(t=>when(t)>0&&when(t)<=now+300000));
  }
  function time(key,body){
    if(key==="windows")return Math.max(0,...body.map(windowTime));
    if(key==="updates")return latest(Object.values(body.checks));
    if(key==="research")return when(body.logs?.[0]?.time);
    if(key==="portals")return latest(body.map(x=>x.date));
    return when(body.updated||body.day);
  }
  function older(key,body,prior){
    if(!prior)return false;
    if(time(key,body)<time(key,prior))return true;
    if(key==="windows"){
      const byURL=new Map(prior.map(x=>[x.url,windowTime(x)]));
      return body.some(s=>byURL.get(s.url)>windowTime(s));
    }
    if(key==="updates")return when(body.attemptedAt)<when(prior.attemptedAt)||Object.entries(prior.checks).some(([org,t])=>when(body.checks[org])<when(t));
    return false;
  }
  function explain(x,today){
    if(x.changed)return "Source changed · review the revised notice";
    if(x.unavailable)return "Recheck failed"+(x.issue?" ("+x.issue+")":"")+" · last known dates";
    if(!calendar(x.checked)||x.checked>today||when(today)-when(x.checked)>7*day)return "Verification overdue";
    return x.deadlineAt?"Closing time specified":"Closing hour not specified";
  }
  function citation(x){
    return [x.org,x.title,x.posted&&"Published "+x.posted,x.start&&"Opens "+x.start,
      x.date&&"Listed deadline "+(x.deadlineAt||x.date+" ("+(x.country==="JP"?"Tokyo":"Beijing")+" date)"),
      x.checked&&"Last successful comparison "+(x.confirmedAt||x.checked),
      x.changed?"Source changed, verify dates":x.unavailable?"Latest check failed, verify dates":"",
      x.url].filter(Boolean).join(" · ");
  }
  // Only small, public snapshots. Local storage can be unavailable in private browsing.
  const valid={updates,windows};
  function saved(key){
    try{
      const body=JSON.parse(localStorage.getItem("cctc:public:v1:"+key));
      if(valid[key](body))return body;
    }catch{}
    return null;
  }
  function choose(key,incoming){
    const prior=saved(key);
    if(incoming===null&&prior)return prior;
    if(!valid[key](incoming)||older(key,incoming,prior))throw Error("Invalid or older "+key+" snapshot");
    return incoming;
  }
  function store(key,body){
    try{
      if(valid[key](body)&&!older(key,body,saved(key)))localStorage.setItem("cctc:public:v1:"+key,JSON.stringify(body));
    }catch{}
  }
  return {reviews,review,windows,updates,time,older,explain,citation,when,choose,store};
})();
if(typeof module!=="undefined")module.exports=LiveData;