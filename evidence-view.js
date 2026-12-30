// A public source can carry several announcements. No age or relevance decision here.
window.CCTCView=(()=>{
 const E=window.CCTCEditions, groups=new Map();
 // The source URL is part of every edition key. Only the editions for
 // a link being opened need an ordered comparison, never the full feed.
 function index(...sources){
   groups.clear();
   for(const source of sources)for(const row of source||[]){
     if(!row?.url)continue;
     if(!groups.has(row.url))groups.set(row.url,{rows:[]});
     groups.get(row.url).rows.push(row);
   }
 }
 function list(x){
   const group=groups.get(x.url);
   if(!group)return [];
   return group.ordered??=E.ordered(E.merge(group.rows));
 }
 const raw=x=>list(x).find(a=>E.key(a)===x.editionKey)||x;
 const text=v=>typeof v==="object"?JSON.stringify(v):String(v??"");
 function signal(x){
   const msg=[x.title,x.quote,x.status,x.deadlineQuote].filter(Boolean).join(" ");
   if(/re-?open(ed|ing)?\b|重新开放|重新开通|恢复报名/i.test(msg))return "Reopening mentioned";
   if(/延期|延长|延至|deadline.{0,25}extend|extension of.{0,15}deadline/i.test(msg))return "Extension mentioned";
   return "";
 }
 function summary(card,x,before){
   const info=[signal(x),x.intake,x.round,x.deadline&&"Deadline "+x.deadline,
     list(x).length>1&&list(x).length+" records at this link"].filter(Boolean);
   if(info.length)card.insertBefore(el("small",info.join(" · "),"sourceHint"),before);
 }
 function append(parent,item){
   const x=raw(item),rows=list(x);
   const box=el("section","","sourceProof");
   const check=x.checked||x.last;
   box.append(el("small","SOURCE NOTES   /   "+(check?"Last observed "+String(check).slice(0,10):"Check date unavailable")),
     el("h3",signal(x)||"Check the original"),
     el("p",x.org+" · "+(x.posted||x.date||"Date not supplied")));
   const title=el("p",x.original||x.title);title.lang=/[\u3400-\u9fff]/.test(title.textContent)?"zh":"en";box.append(title);
   if(x.translation||x.translatedTitle)box.append(el("p",x.translation||x.translatedTitle));
   else if(title.lang==="zh")box.append(el("small","Original Chinese · No supplied translation. Check any browser translation against the source."));
   if(x.deadlineQuote||x.quote)box.append(el("blockquote",x.deadlineQuote||x.quote));
   const details=["programme","degree","department","intake","round","deadline","candidate"].filter(k=>x[k])
     .map(k=>(k==="candidate"?"Date to confirm":k[0].toUpperCase()+k.slice(1))+" · "+text(x[k]));
   if(details.length)box.append(el("p",details.join("  /  ")));
   box.append(el("small","An observation is not an eligibility check. Verify the route, time zone and any correction on the official page."));
   const similar=rows.filter(r=>E.key(r)!==E.key(x));
   if(similar.length){
     const panel=el("details");
     panel.append(el("summary","What changed? Compare "+similar.length+" other record"+(similar.length===1?"":"s")),
       el("p","The same address may cover unrelated rounds. Each comparison shows another record → this record. A difference alone does not prove an extension."));
     for(const other of similar){
       const d=el("details");
       d.append(el("summary",(other.posted||other.date||other.seen||"Undated")+" · "+other.title));
       for(const change of E.details(other,x)){
         const line=el("p");
         line.append(el("span","Other · "+(text(change.before)||"Not recorded"),"priorValue"),el("span","Here · "+(text(change.after)||"Not recorded"),"currentValue"));
         d.append(el("b",change.label),line);
       }
       panel.append(d);
     }
     box.append(panel);
   }
   const words=String(window.trip?.matchProfile?.()?.subject||"").toLowerCase().split(/[\s,，]+/).filter(Boolean);
   const relevant=words.filter(w=>[x.title,x.desc,x.quote,x.more,x.org].join(" ").toLowerCase().includes(w));
   box.append(el("b","Why am I seeing this?"),el("p",relevant.length?"Your profile terms in this notice · "+relevant.join(", "):"Shown from "+(x.org||"the source catalogue")+". No personal eligibility decision."));
   if(x.org&&window.trip){
     const action=btn("",()=>{
       const names=watches(),on=names.includes(x.org);
       try{trip.savePref("watchSchools",on?names.filter(o=>o!==x.org):[...names,x.org]);paint();refresh()}
       catch{action.textContent="Storage unavailable"}
     });
     const paint=()=>action.textContent=(watches().includes(x.org)?"Unfollow ":"Follow ")+x.org;
     paint();box.append(action);
   }
   const report=el("details"),note=el("textarea"),status=el("p");
   status.role="status";note.placeholder="What needs correcting? Include the official evidence.";note.maxLength=480;note.ariaLabel="Suggested correction";
   const send=btn("Send correction",async()=>{
     if(!account.name||!window.radarStore)return status.textContent="Sign in to send a report.";
     if(!note.value.trim())return status.textContent="Describe the correction first.";
     send.disabled=true;
     try{
       await window.radarStore.sendFeedback(["Notice "+E.short(E.key(x)),x.title.slice(0,120),x.url,note.value.trim()].join("\n"));
       status.textContent="Sent for review. The original stays visible.";note.value="";
     }catch{status.textContent="Could not send. Keep your note and retry.";send.disabled=false}
   });
   report.append(el("summary","Report incorrect information"),el("p","Your message, source URL and title go to the editors. Leave out private details."),note,send,status);
   box.append(report);parent.append(box);
 }
 const watches=()=>{const v=window.trip?.pref("watchSchools",[]);return Array.isArray(v)?v:[]};
 function refresh(){
   const box=document.getElementById("sourceWatches");
   if(!box||!window.trip)return;
   const names=watches();
   box.hidden=!names.length;box.replaceChildren();
   if(!names.length)return;
   const found=[],following=new Set(names);
   for(const group of groups.values()){
     if(!group.rows.some(x=>following.has(x.org)))continue;
     for(const row of list(group.rows[0]))if(following.has(row.org)&&inPlace(row))found.push(row);
   }
   box.append(el("summary","Following · "+names.length+" institutions · "+found.length+" source records"),
     el("p","On this browser · newest publications first. Following does not change the main feed or send alerts."));
   for(const name of names)box.append(btn("Unfollow "+name,()=>{trip.savePref("watchSchools",watches().filter(n=>n!==name));refresh()}));
   for(const r of E.ordered(found)){
     const line=el("p");line.append(el("small",(r.posted||r.date||"Verify date")+" · "+r.org+" "),link(r.title,r.url));box.append(line);
   }
 }
 let timer;
 function resume(){
   const button=document.getElementById("resumeSpot");
   if(!button||!window.trip||window.study)return;
   const key="resume:"+trip.who()+":"+place+":"+tab;
   if(button.dataset.page===key)return;
   button.dataset.page=key;
   try{
     const saved=JSON.parse(sessionStorage.getItem(key));
     button.hidden=!saved||saved.y<innerHeight;
     button.onclick=()=>{
       if(saved.limit>limitCards){limitCards=saved.limit;render()}
       scrollTo({top:saved.y,behavior:"instant"});button.hidden=true;
     };
   }catch{button.hidden=true}
 }
 addEventListener("scroll",()=>{
   clearTimeout(timer);
   const key=document.getElementById("resumeSpot")?.dataset.page;
   if(!key||scrollY<innerHeight)return;
   timer=setTimeout(()=>{try{if(key===document.getElementById("resumeSpot")?.dataset.page&&scrollY>=innerHeight)
     sessionStorage.setItem(key,JSON.stringify({y:scrollY,limit:limitCards}))}catch{}},250)
 },{passive:true});
 addEventListener("radar-render",()=>{refresh();resume()});
 return {index,append,summary,signal,raw};
})();