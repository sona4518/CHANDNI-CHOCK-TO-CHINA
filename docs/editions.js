// Same edition rules for collectors, Explore, research and local history.
// A URL groups related notices. It never identifies an edition by itself.
(function(root){
  const dimensions={
    title:"Title", org:"Institution", country:"Country", department:"Department",
    university:"University", campus:"Campus", programme:"Programme", program:"Program", degree:"Degree",
    posted:"Published", date:"Date", deadline:"Deadline", deadlineAt:"Deadline time", due:"Due date",
    intake:"Intake", round:"Round", route:"Route", cycle:"Cycle", year:"Year", batch:"Batch",
    sourceQuote:"Source quote", sourceText:"Source text", quote:"Source text", original:"Original", document:"Document", documentUrl:"Document URL",
    revision:"Revision", version:"Version", revised:"Revised", updated_at:"Updated", updated:"Update",
    type:"Type", content:"Content", body:"Body", desc:"Summary", summary:"Summary",
    description:"Description", more:"Details", funding:"Funding", stipend:"Stipend",
    eligibility:"Eligibility", application:"Application", status:"Source status", language:"Language",
    translation:"Translation", translatedTitle:"English title", signals:"Evidence", candidate:"Possible date",
    editionId:"Source edition", originalDocument:"Document", contentHash:"Content change",
    applicationDeadline:"Application deadline", applicationRound:"Application round",
    academicIntake:"Academic intake", admissionRound:"Admission round", deadlineQuote:"Deadline evidence"
  };
  const clean=v=>v==null?"":Array.isArray(v)?v.map(clean):
    typeof v==="object"?Object.fromEntries(Object.keys(v).sort().map(k=>[k,clean(v[k])])):
    String(v).normalize("NFC").replace(/\s+/g," ").trim();
  function facts(row){
    const out={};
    for(const k of Object.keys(dimensions)){
      const val=clean(row[k]);
      if(val!==""&&(!Array.isArray(val)||val.length))out[k]=val;
    }
    return out;
  }
  function key(x){return JSON.stringify([x.url,facts(x)])}
  function collect(byEdition,...groups){
    for(const rows of groups)for(const x of rows||[]){
      if(!x?.url)continue;
      const k=key(x), old=byEdition.get(k);
      if(!old){byEdition.set(k,{...x}); continue;}
      const next={...old,...x};
      for(const name of ["seen","last","checked","discovered"]){
        const a=[old[name],x[name]].filter(Boolean).sort();
        if(a.length)next[name]=name==="seen"||name==="discovered"?a[0]:a.at(-1);
      }
      byEdition.set(k,next);
    }
    return byEdition;
  }
  function merge(...groups){
    return [...collect(new Map(),...groups).values()];
  }
  // Compact UI and application IDs only. Equality and local hides use the full edition key.
  function short(k){
    let a=2166136261,b=5381;
    for(let i=0;i<k.length;i++){const c=k.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c;}
    return (a>>>0).toString(36)+"-"+(b>>>0).toString(36)
  }
  function details(a,b){
    const f=facts(a),g=facts(b);
    return Object.keys(dimensions).filter(k=>JSON.stringify(f[k])!==JSON.stringify(g[k]))
      .map(k=>({field:k,label:dimensions[k],before:f[k]??"",after:g[k]??""}));
  }
  function opportunity(x){
    const identity=key(x);
    return {...x,id:"notice-"+short(identity),editionKey:identity,notice:true,country:x.country||"CN",date:/^\d{4}-\d\d-\d\d$/.test(x.deadline)?x.deadline:"",
      cat:x.type==="Funding"?"Scholarship":"University admission",
      desc:(x.posted?"Published "+x.posted+" · ":"")+((Array.isArray(x.signals)?x.signals.join(" · "):x.signals)||x.desc||"Check the intake year and eligibility on the original page."),
      more:x.more||"This notice may be archived. Confirm deadlines and funding directly with the institution."};
  }
  function ordered(rows){return [...rows].sort((a,b)=>String(b.posted||b.date||b.seen||"").localeCompare(String(a.posted||a.date||a.seen||"")))}
  // Image-based admissions guides. Apply only to the exact edition reviewed.
  const checks=new Map([
    [key({url:"https://scs.dlufl.edu.cn/info/1032/1683.htm",org:"大连外国语学院",type:"Funding",title:"大连外国语大学2026年度辽宁省政府奖学金（"}),
      ["Closed · 15 June 2026 · Liaoning doctoral scholarship. This date applies only to the 2026 round.",
       "/__local/E/0D/46/0CF1031F0C084BE4A4464080697_ED3F169F_ACE1C.jpg"]],
    [key({url:"https://scs.dlufl.edu.cn/gjzs/lnszfjxj.htm",org:"大连外国语学院",type:"Funding",title:"LIAONING PROVINCIAL GOVERNMENT SCHOLARSHIP辽宁省政府奖学金"}),
      ["The 2026 doctoral guide closed on 15 June 2026. This page can change. Verify the year on the linked guide before applying.",
       "/__local/E/0D/46/0CF1031F0C084BE4A4464080697_ED3F169F_ACE1C.jpg"]],
    [key({url:"https://newgjjl.jlufe.edu.cn/info/1032/3304.htm",org:"吉林财经大学",type:"Admissions",title:"2027年国际学生招生简章",posted:"2026-11-23"}),
      ["Submit before 15 May 2027 for September admission. The guide does not specify an opening date. Confirm availability with the university.",
       "/__local/F/78/0C/680BD5170EC1476BA38E86DCFB1_88639104_F5806.png"]]
  ]);
  function checkedGuide(row,evidence) {
    const id=key(row),review=checks.get(id);
    if(!review || row.quote || row.candidate || evidence?.values?.Deadline ||
        (evidence?.edition && evidence.edition!==id))return evidence;
    return {...evidence,edition:id,day:evidence?.day||"2026-12-28",
      reviewedDate:review[0],values:{...evidence?.values,Deadline:review[0]},
      links:[...(evidence?.links||[]),{label:"Official deadline image · reviewed 28 Dec 2026",url:new URL(review[1],row.url).href}]};
  }
  const api={facts,key,collect,merge,short,details,opportunity,ordered,checkedGuide};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  else root.CCTCEditions=api;
})(globalThis);
