import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

// Public bibliographic rows only. Never read accounts or personal activity.
const sources={catalogue:["records"],research:["articles"],shelf:["records","books"],field:["books","papers"],supplement:["records","books","additional"],discovery:["books","toc"]};
const norm=s=>String(s||"").normalize("NFKC").toLowerCase().replace(/&amp;/g,"&").replace(/[^\p{L}\p{N}]/gu,"");
function isbnOK(value){
 const s=String(value).toUpperCase().replace(/[-\s]/g,"");
 if(/^\d{9}[\dX]$/.test(s))return [...s].reduce((n,c,i)=>n+(c==="X"?10:Number(c))*(10-i),0)%11===0;
 return /^97[89]\d{10}$/.test(s)&&[...s].reduce((n,c,i)=>n+Number(c)*(i%2?3:1),0)%10===0;
}
const doi=s=>String(s||"").trim().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i,"").toLowerCase();
export function audit(docs){
 const groups=new Map(),counts={};let total=0;
 for(const [source,keys] of Object.entries(sources)){
  for(const key of keys){
   const items=docs[source]?.[key];
   if(!items?.length)continue;
   counts[source+"."+key]=items.length;
   for(const [idx,r] of items.entries()){
    const flags=[];total++;
    let link;
    try{link=new URL(r.url)}catch{}
    if(!link||link.protocol!=="https:"||link.username||link.password)flags.push("Review source URL");
    const urlDOI=/^(dx\.)?doi\.org$/i.test(link?.hostname||"")?doi(r.url):"";
    const id=doi(r.doi)||urlDOI;
    if(id&&!/^10\.\d{4,9}\/\S+$/.test(id))flags.push("Review DOI format");
    if(urlDOI&&urlDOI!==id)flags.push("DOI and link disagree");
    if(!norm(r.title))flags.push("Missing title");
    const isbn=[r.isbn||[]].flat().filter(Boolean);
    if(isbn.some(x=>!isbnOK(x)))flags.push("Review ISBN checksum");
    const identifier=id?"doi:"+id:link?.href||source+"."+key+"#"+idx;
    const group=groups.get(identifier)||[];
    group.push({collection:source+"."+key,row:idx+1,title:r.title,url:r.url,doi:id,isbn:isbn.join(" | "),flags});
    groups.set(identifier,group);
   }
  }
 }
 let conflicts=0,overlap=0;const review=[];
 for(const group of groups.values()){
  if(group.length>1)overlap++;
  const titles=new Set(group.map(r=>norm(r.title)).filter(Boolean));
  if(titles.size>1)conflicts++;
  for(const r of group){
   if(titles.size>1)r.flags.push("Compare title variants");
   if(r.flags.length)review.push({...r,flags:r.flags.join(" | ")});
  }
 }
 return {summary:{rows:total,groups:groups.size,overlappingGroups:overlap,titleGroupsToReview:conflicts,flaggedRows:review.length,counts},review};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const dest=process.argv[2]||"qa/editorial";
 mkdirSync(dest,{recursive:true});
 const docs=Object.fromEntries(Object.keys(sources).map(name=>[name,JSON.parse(readFileSync(name+".json","utf8"))]));
 const result=audit(docs);
 const fields=["flags","collection","row","title","doi","isbn","url"];
 const escape=s=>'"'+String(s??"").replace(/^\s*[=+@-]/,v=>"'"+v).replaceAll('"','""')+'"';
 writeFileSync(join(dest,"bibliographic-review.csv"),"\ufeff"+[fields.join(","),...result.review.map(r=>fields.map(f=>escape(r[f])).join(","))].join("\r\n"));
 writeFileSync(join(dest,"bibliographic-summary.json"),JSON.stringify(result.summary,null,2)+"\n");
 console.log(result.summary);
}