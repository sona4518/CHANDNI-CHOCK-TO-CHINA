import { request } from "./campus-http.mjs";
import { load } from "cheerio";
import editions from "./editions.js";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

export function dateEvidence(text) {
  // A quoted date needs a deadline label and an explicit year. Never infer one from post dates.
  const label = /(?:申请截止(?:日期|时间)?|報名截止|报名截止|截止日期|截止时间|申請截止|申请截至|截止至|延长至|延期至|application deadline|deadline for (?:applications|submission)|apply by|deadline)/ig;
  const number = /(?:20\d{2}[年./-]\s*\d{1,2}[月./-]\s*\d{1,2}日?|\b(?:[A-Za-z]{3,9}\.?\s+\d{1,2}|\d{1,2}\s+[A-Za-z]{3,9}\.?),?\s+20\d\d\b)/i;
  const flat = text.replace(/\s+/g," ");
  const found = new Set();
  for (const m of flat.matchAll(label)) {
    const rest = flat.slice(m.index+m[0].length, m.index+m[0].length+90).split(/[；;。！？]/)[0];
    const hit=number.exec(rest);
    if(!hit || hit.index>42 || /[@]|电话|手机|email|联系人|(?:\d[\s-]*){10}/i.test(rest.slice(0,hit.index)) || /(?:publication|published|posted|公布|发布|入学|开学|结果|获奖|另行通知|withdrawn|not yet|cancelled)/i.test(rest.slice(0,hit.index)))continue;
    if(/(?:\d{1,2}月\d{1,2}日|20\d\d|[A-Za-z]{3,9} \d\d?,? 20\d\d)/.test(rest.slice(hit.index+hit[0].length)))continue;
    const stamp=hit[0].replace(/年|月|\.|\//g,"-").replace(/日/g,"").trim();
    const ymd=/^(20\d\d)-\s*(\d{1,2})-\s*(\d{1,2})$/.exec(stamp);
    if(ymd){
      const [y,m,d]=ymd.slice(1).map(Number);
      const t=new Date(Date.UTC(y,m-1,d));if(t.getUTCMonth()!==m-1||t.getUTCDate()!==d)continue;
    }else{
      const words=hit[0].toLowerCase().replace(/[.,]/g,"").split(/\s+/);
      const year=Number(words[2]),day=Number(words[0])||Number(words[1]);
      const name=Number(words[0])?words[1]:words[0];
      const month=["january","february","march","april","may","june","july","august","september","october","november","december"]
        .findIndex(x=>x===name||x.slice(0,3)===name);
      if(month<0||day<1||new Date(Date.UTC(year,month,day)).getUTCMonth()!==month)continue;
    }
    found.add(m[0]+rest.slice(0,hit.index+hit[0].length));
  }
  return found.size===1?[...found][0]:"";
}
const terms={
  Funding:/学费|奖学金标准|生活费|tuition|stipend|allowance/i,Housing:/住宿费|accommodation|housing/i,Stipend:/生活费|monthly allowance|stipend/i,
  Insurance:/insurance|医疗保险/i,Tuition:/学费|tuition/i,Nationality:/国籍|non.chinese|citizenship|nationality/i,
  Degree:/学士|博士|硕士|degree|doctoral|master.s/i,Documents:/申请材料|成绩单|推荐信|transcript|recommendation letter/i,
  Renewal:/年度评审|annual review|renewal/i,Route:/申请流程|申请方式|application portal|apply online/i,
  Restrictions:/不得|不能同时|not eligible|other scholarships/i,Eligibility:/年龄|申请条件|学历要求|eligible|age of|years old|bachelor.s degree/i,Language:/HSK|TOEFL|IELTS|语言要求/i
};
export function evidence(html) {
  const $=load(html);
  $('script,style,nav,footer,header,noscript,aside,form').remove();
  const block=$(".wp_articlecontent,#vsb_content,.v_news_content,.article-content,.article_content,article,main").first();
  const root=block.length?block:$("body");
  root.find("br,td,th,p,div,li,tr").each((_,e)=>{ $(e).after(" "); });
  const text=root.text().replace(/\s+/g," ").trim();
  if(text.length<100||/access denied|captcha|just a moment|页面不存在|无法访问/i.test($("title").text()))return null;
  const values={};
  for(const [k,re] of Object.entries(terms)){
    const n=text.search(re); if(n<0)continue;
    const s=text.slice(Math.max(n-30,0),n+61).trim();
    if(!/@|电话|手机|联系方式|联系电话|(?:\d[\s-]*){10}|电话|email|contact us|联系人/i.test(s)) values[k]=s;
  }
  const deadline=dateEvidence(text); if(deadline)values.Deadline=deadline;
  return {text,values};
}
const temporary=/timeout|ETIMEDOUT|EAI_AGAIN|ECONNRESET|UND_ERR_SOCKET|HTTP 50[0234]/i;
export async function recheck(data, entries, {fetchPage=request, now=new Date().toISOString().slice(0,10), log=console.log, checkpoint=()=>{}, workers=6, until=Infinity}={}){
  const index=new Map(entries.map(x=>[x.url,x]));
  const groups=new Map();
  for(const c of data.checks){
    if(!temporary.test(c.state)||!index.has(c.url))continue;
    const u=new URL(c.url);
    if(u.protocol!=="https:"||!u.hostname.endsWith(".edu.cn")||u.username||u.password||u.port||/\.(pdf|zip|docx?|xlsx?)$/i.test(u.pathname))continue;
    if(!groups.has(u.hostname))groups.set(u.hostname,[]);
    groups.get(u.hostname).push(c);
  }
  const jobs=[...groups.values()].sort((a,b)=>b.length-a.length);
  const stats={eligible:jobs.flat().length,attempted:0,read:0,added:0,dates:0,review:0,failed:0,deferred:0};
  async function work(){
    while(jobs.length){
      let failed=0;
      for(const check of jobs.shift()){
        if(Date.now()>until||failed>=2){stats.deferred++;continue}
        const u=new URL(check.url), entry=index.get(check.url);
        stats.attempted++;
        let doc;
        try{
          doc=await fetchPage(u,u.hostname);
        }catch(e){check.retry={day:now,state:String(e.cause?.code||e.message).slice(0,72)};failed++;stats.failed++;continue}
        failed=0;
        const parsed=doc.url.href===check.url?evidence(doc.text):null;
        if(!parsed){check.retry={day:now,state:"Review page"};stats.review++;continue}
        const {text,values}=parsed;
        const title=String(entry.title||'').normalize("NFKC").replace(/[^\p{L}\p{N}]/gu,"").toLowerCase();
        const normalized=doc.text.replace(/<[^>]+>/g,"").normalize("NFKC").replace(/[^\p{L}\p{N}]/gu,"").toLowerCase();
        if(title.length<8||!normalized.includes(title)||!Object.keys(values).length){check.retry={day:now,state:"Review title or fields"};stats.review++;continue}
        const before=data.dossiers[check.url],edition=editions.key(entry);
        if(before?.edition&&before.edition!==edition){check.retry={day:now,state:'Review edition'};stats.review++;continue}
        if(!before&&(!values.Degree&&!values.Eligibility&&!values.Documents&&!values.Funding)){check.retry={day:now,state:'Review fields'};stats.review++;continue}
        if(before&&!before.edition){check.retry={day:now,state:"Review edition"};stats.review++;continue}
        check.retry={day:now,state:"Read"};check.state="Read";stats.read++;
        if(!before||(!before.values.Deadline&&values.Deadline)){
          if(!before)stats.added++;
          if(values.Deadline)stats.dates++;
          if(before)(data.history[check.url]??=[]).push(before);
          data.dossiers[check.url]={edition,day:now,values:{...before?.values,...values},links:before?.links||[]};
        }
      }
      if(jobs.length%12===0){log("Pending sites",jobs.length,stats.attempted,stats.read,stats.added);checkpoint(data);}
    }
  }
  await Promise.all(Array.from({length:workers},work));
  return stats;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const read=f=>JSON.parse(fs.readFileSync(f+".json"));
 const store=data=>{fs.writeFileSync("updates16.json.next",JSON.stringify(data));fs.renameSync("updates16.json.next","updates16.json")};
 const data=read("updates16");
 const entries=[...read("discovery").notices,...read("field").notes,...read("portals").flatMap(x=>x.notices)].sort((a,b)=>String(a.posted||a.seen||"").localeCompare(String(b.posted||b.seen||"")));
 const stats=await recheck(data,entries,{checkpoint:store,until:Date.now()+Number(process.env.CCTC_RECHECK_MINUTES||18)*60000});
 store(data);console.log(stats);
}
