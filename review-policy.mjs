import {createHash} from "node:crypto";
export const digest=s=>createHash("sha256").update(s).digest("hex");
export const due=(row,now=Date.now())=>!(Date.parse(row?.retry?.after)>now);
export function failure(previous,message,now=Date.now()){
 const reason=String(message||"Unavailable");
 const count=Math.min(10,(Number(previous?.retry?.count)||0)+1);
 const manual=/policy|redirect|401|403|404|410|412|444|unregistered|oversize/i.test(reason);
 const hours=manual?168:/429|longer pause/.test(reason)?24:Math.min(24,2**(count-1));
 return {count,reason:reason.slice(0,70),manual,after:new Date(now+hours*3600000).toISOString()};
}
// Allow one bounded retry of a new connection failure on another runner.
// Quota limits, bad content and repeated failures keep their normal delay.
const transient=new Set(["ETIMEDOUT","Timed out","ECONNRESET"]);
const retryDelay=120000;
export function applicationFailure(source,reason,now=Date.now()){
 const retry=failure(source,reason,now);
 if(retry.count===1&&transient.has(reason))retry.after=new Date(now+retryDelay).toISOString();
 return retry;
}
export function applicationRetryWait(rows,now=Date.now()){
 let wait=null;
 for(const row of rows){
  if(!row.unavailable||!row.retry||row.retry.manual||row.retry.count!==1||!transient.has(row.retry.reason))continue;
  const remaining=Date.parse(row.retry.after)-now;
  if(Number.isFinite(remaining)&&remaining<=retryDelay)wait=Math.max(wait??0,remaining);
 }
 return wait;
}
export function issueGroups(journal,items,articles){
 const seen=new Set(), groups=new Map();
 const local=new Set(articles.filter(a=>a.journal===journal&&a.doi).map(a=>a.doi.toLowerCase()));
 for(const item of items){
   const doi=String(item.DOI||"").toLowerCase().trim();
   if(!/^10\.\d{4,9}\/\S+$/.test(doi)||seen.has(doi)||!item.ISSN?.includes(journal))continue;
   const year=item.issued?.["date-parts"]?.[0]?.[0];
   if(!Number.isInteger(year)||year<1600||year>9999)continue;
   const volume=String(item.volume||"").trim().slice(0,24),issue=String(item.issue||"").trim().slice(0,24);
   seen.add(doi);
   const k=JSON.stringify([year,volume,issue]);
   if(!groups.has(k))groups.set(k,{year,volume,issue,total:0,linked:0});
   const g=groups.get(k);g.total++;if(local.has(doi))g.linked++;
 }
 return [...groups.values()].sort((a,b)=>b.year-a.year||a.volume.localeCompare(b.volume,"en",{numeric:true})||a.issue.localeCompare(b.issue,"en",{numeric:true}));
}

// Only publish small fingerprints of corresponding lines. A clue never grants eligibility.
const fields=[
 ["Dates",/deadline|apply by|period|date|截止|申请时间|日期|202\d[年./-]/i],
 ["Fees and funding",/fee|tuition|stipend|funding|\bCNY\b|\bRMB\b|学费|元\/|资助|奖学金/i],
 ["Requirements",/eligib|prerequi|language|applicant|requirement|条件|要求|资格|材料|学历|语言|HSK/i],
 ["Intake",/supervisor|vacanc|recruit|enrol|admission|招生|招收|名额|停招|导师|计划/i]
];
export function parts(text){
 const lines=text.normalize("NFKC").split(/[\n。；;]+/).map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean);
 return Object.fromEntries(fields.map(([k,re])=>[k,digest([...new Set(lines.filter(x=>re.test(x)))].sort().join("\n")).slice(0,20)]));
}
export function observe(record,signature,fields,at){
 const prev=record.observed;
 if(prev?.signature&&prev.signature!==signature){
   const labels=Object.keys(fields).filter(k=>prev.fields?.[k]!==fields[k]);
   record.changes=[{at,fields:labels.length?labels:["Page content"],from:prev.signature,to:signature},...(record.changes||[])].slice(0,5);
 }
 record.observed={signature,fields};
}
export function cleanText($){
 const copy=$("body").clone();
 copy.find("script,style,nav,footer,header,aside,noscript").remove();
 copy.find('p,li,tr,h1,h2,h3,h4,br,div').each((_,n)=>$(n).append('\n'));
 return copy.text().replace(/[ \t\r]+/g," ").replace(/\n+/g,"\n").trim();
}
export function measureFaculty(row,text,names,at){
 if(text.length<60||/captcha|请完成验证|access denied|系统维护中/i.test(text.slice(0,200)))throw Error("Check page response");
 const compact=text.replace(/\s/g,"");
 const found=names.filter(n=>compact.includes(n.replace(/\s/g,"")));
 if(!found.length&&!row.last)throw Error("Identity requires review");
 const fields=parts(text);
 fields["Name on page"]=digest([...new Set(found)].sort().join("|")).slice(0,20);
 observe(row,digest(compact).slice(0,24),fields,at);
 row.found=found;
 row.last=at;
 delete row.retry;
}

// The collection has its own time axis: no network request or estimate of publisher totals.
export function journalRevisions(articles){
 const lists=new Map();
 for(const a of articles){
  if(!a.journal||!a.doi)continue;
  if(!lists.has(a.journal))lists.set(a.journal,new Set());
  lists.get(a.journal).add(a.doi.trim().toLowerCase());
 }
 return new Map([...lists].map(([id,items])=>[id,digest([...items].sort().join("\n")).slice(0,24)]));
}
export function collectionGroups(articles){
 const seen=new Set(),byId=new Map();
 for(const a of articles){
  const year=Number(String(a.date||"").slice(0,4));
  const key=String(a.doi||a.id||"").toLowerCase().trim();
  if(!a.journal||!key||seen.has(key)||!Number.isInteger(year)||year<1600||year>9999)continue;
  const volume=String(a.volume||"").trim().slice(0,24),issue=String(a.issue||"").trim().slice(0,24);
  seen.add(key);
  if(!byId.has(a.journal))byId.set(a.journal,new Map());
  const groups=byId.get(a.journal),id=JSON.stringify([year,volume,issue]);
  if(!groups.has(id))groups.set(id,{year,volume,issue,count:0});
  groups.get(id).count++;
 }
 for(const [k,v] of byId)byId.set(k,[...v.values()].sort((a,b)=>b.year-a.year||b.volume.localeCompare(a.volume,"en",{numeric:true})||b.issue.localeCompare(a.issue,"en",{numeric:true})));
 return byId;
}
