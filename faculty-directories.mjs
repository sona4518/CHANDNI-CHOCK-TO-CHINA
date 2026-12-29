// Public journalism school directories. A listed role never implies an open place.
import {load} from "cheerio";
import {request} from "./campus-http.mjs";
import fs from "node:fs";
import {pathToFileURL} from "node:url";

const doctorate = "Doctoral supervisor";
const masters = "Master’s supervisor";
const professional = "Professional master’s supervisor";
const clean = text => text.replace(/[\s\u200b\ufeff]/gu, "");
const dirs = [
  ["nwu", "Northwest University · School of Journalism and Communication", "https://xinwen.nwu.edu.cn/jzyg1/", [
    ["xwx.htm","新闻系"], ["ggx.htm","广告系"], ["cbx.htm","传播系"], ["wlxmtx.htm","网络新媒体系"]
  ]],
  ["cuc", "Communication University of China · School of Journalism", "https://xinwenxueyuan.cuc.edu.cn/", [
    ["7495/list.htm", "博士生导师"], ["7495/list2.htm", "博士生导师"], ["7649/list.htm","硕士生导师"], ["7649/list2.htm","硕士生导师"]
  ]],
  ["xjtu", "Xi’an Jiaotong University · School of Journalism and New Media", "https://xmtxy.xjtu.edu.cn/szdw/dsxx/", [
    ["bssds.htm","博士生导师"], ["sssds.htm","硕士生导师"]
  ]],
  ["cqnu", "Chongqing Normal University · School of Journalism and Media", "https://xcy.cqnu.edu.cn/szdw2/", [
    ["yjsds.htm","研究生导师"], ["yjsds/1.htm","研究生导师"]
  ]],
  ["sxu", "Shanxi University · School of Journalism", "https://xwxy.sxu.edu.cn/jzyg/zzjs/", [["index.htm","山西大学新闻学院"]]]
];
export const schools = dirs.map(([key,org,base,entries])=>({key,org,entries:entries.map(([name,heading],i)=>({source:new URL(name,base).href,heading,i}))}));
export function roles(text){
  const t=clean(text);
  if (/曾任|原任|退休|不再|曾为|原系|前任|不是|并非|非博|非硕|无导师|暂停|已故|离职/.test(t)) return [];
  return [
    /博士(?:研究)?生导师|博导|博、硕士生导师|硕、博士生导师/.test(t)&&doctorate,
    /硕士(?:研究)?生导师|硕导|硕、博士生导师/.test(t.replace(/专硕导师|专业硕士生导师/g, ""))&&masters,
    /专硕导师|专业硕士生导师/.test(t)&&professional,
  ].filter(Boolean);
}
export function directory(html, school, entry){
  const {source,heading}=entry;
  const $=load(html);
  if(!clean($("title").text()).startsWith(heading)) throw Error("Unrecognized school heading");
  const rows=new Map();
  $("a[href]").each((_,a)=>{
    const link=$(a);
    let url;
    try{ url=new URL(link.attr("href"),source) }catch{return}
    if(url.origin!==new URL(source).origin||url.username||url.password||url.search||url.hash)return;
    let title=clean(link.text()),role=[],field="";
    switch(school.key){
      case "nwu":
        if(!/^\/info\/109[0-3]\/\d+\.htm$/.test(url.pathname)||!link.is('.news_title .title a'))return;
        role=roles(link.closest(".news_title").find(".title2").text());
        field=heading;
        break;
      case "cuc":
        if(!link.closest('.news_title').length || !new RegExp("^/\\d{4}/\\d{4}/c"+(heading==="博士生导师"?"7648":"7649")+"a\\d+/page.htm$").test(url.pathname))return;
        title=title.replace(/（[^）]+）/gu,"").replace(/(?:副教授|教授|讲师|副研究员|研究员)$/u,"");
        role=roles(heading);
        break;
      case "xjtu":
        if(!new RegExp("^/info/"+(heading==="博士生导师"?"1223":"1224")+"/\\d+\\.htm$").test(url.pathname))return;
        role=roles(heading);
        break;
      case "cqnu":
        if(!/^\/info\/1141\/\d+\.htm$/.test(url.pathname))return;
        title=clean(link.find("p").text());
        role=roles(link.find("span").text().slice(0,45));
        break;
      case "sxu":
        if(!link.closest(".desc").length || !/^\/jzyg\/zzjs\/\w{32}\.htm$/.test(url.pathname))return;
        role=roles(title.slice(0,48));
        title=clean(link.closest("li").find(".job span").text());
        break;
      default:return;
    }
    if (!/^[\u3400-\u9fff·]{2,8}$/u.test(title)||!role.length)return;
    rows.set(url.href,{org:school.org,title,url:url.href,role,field,source});
  });
  return [...rows.values()];
}

export function corroborate(row,html){
  const $=load(html);
  $('script,style,nav,header,footer,aside').remove();
  const namedHeading=$('title,h1,h2,.arti_title,.article-title,.news_title').toArray()
    .some(el=>clean($(el).text()).split(/[|｜—–_·,，:：()（）-]/).some(name=>name.replace(/(?:副教授|教授|讲师|副研究员|研究员)$/u,'')===row.title));
  const body=clean($('.wp_articlecontent,#vsb_content,.v_news_content,.article-content,.article_content,.arti_content').first().text()).slice(0,280);
  const named=namedHeading || (body.startsWith(row.title)&&
    /^(?:[，,。·：:(（、]|教授|副教授|讲师|博士|硕士|导师|男|女)/.test(body.slice(row.title.length)));
  if(!named)return null;
  const first=body.split(/研究方向|主要研究|科研项目|教育经历|代表著作|代表论文|学术成果|人才培养|主讲课程/)[0].slice(0,130);
  if(/已故|已退休|停止招生|已离职/.test(first))return null;
  return row.role.filter(r=>roles(first).includes(r));
}
export async function collectDirectories(fetchPage,log=console.log){
  const day=new Date().toISOString().slice(0,10);
  const lists=await Promise.all(schools.map(async school=>{
    const pending=new Map(),rows=[];
    for (const entry of school.entries) {
      try{
        const html=await fetchPage(entry.source,school,entry.i);
        const people=directory(html,school,entry);
        if(!people.length)throw Error("No explicit directory roles");
        for(const r of people)pending.set(r.url,r);
      }catch(err){log(school.key,entry.source,err.message)}
    }
    let failures=0;
    for(const row of pending.values()){
      try{
        const html=await fetchPage(row.url,school);
        const confirmed=corroborate(row,html);
        if(!confirmed) continue;
        const info=[row.role.join(" / "), row.field,
          confirmed.length?"Profile also lists "+confirmed.join(" / "):"Role listed in the school directory",
          "Confirm current intake."].filter(Boolean).join(" · ");
        rows.push({title:row.title,url:row.url,org:row.org,date:day,info,links:[{label:"School directory",url:row.source}]});
        failures=0;
      }catch(err){log(school.key,row.url,err.message);if(++failures>=3)break;}
    }
    log(school.key,"listed",pending.size,"profile name matched",rows.length,"role corroborated",rows.filter(x=>x.info.includes("Profile also lists")).length);
    return rows;
  }));
  return lists.flat();
}
function intakeReminderOnce(profile) {
  // Retain the full note on its link. Avoid repeating the caution on the card.
  const reminders = profile.info.match(/Confirm current intake(?: with the department)?\./g);
  if (!reminders || reminders.length < 2) return profile;
  const info = profile.info.replace(/(?: · | )Confirm current intake(?: with the department)?\./g, "");
  const reminder = reminders.find(x=>x.includes("department")) || reminders[0];
  return { ...profile, info: info + " · " + reminder };
}
export function mergeProfiles(existing,additional){
  // This school lists the same name on two degree pages. Group listings for display
  // without inferring identity from a name, or discarding the evidence for either role.
  const rows=new Map();
  for(const r of [...existing,...additional]){
    for(let entry of r.listings || [r]){
      const old=rows.get(entry.url);
      // Preserve independent evidence only for the same person, institution and degree.
      const context=old?.links?.find(l=>l.label==="Secondary reference");
      if(context && old.title===entry.title && old.org===entry.org &&
          old.info.split(" · ")[0]===entry.info.split(" · ")[0] &&
          !entry.links.some(l=>l.label===context.label)){
        entry={...entry,links:[...entry.links,context]};
      }
      // The registrar's defence lists support historical supervision only.
      if(old?.title===entry.title && old.org===entry.org &&
         old.info.split(" · ")[0]===entry.info.split(" · ")[0]){
        const records=old.links.filter(l=>l.label==="Doctoral defence record"&&
          !entry.links.some(x=>x.label===l.label&&x.url===l.url));
        if(records.length)entry={...entry,links:[...entry.links,...records]};
      }
      const priorBio=old?.links?.find(l=>l.label==="Published author biography");
      if(priorBio && old.title===entry.title && old.org===entry.org &&
          old.info.split(" · ")[0]===entry.info.split(" · ")[0] &&
          !entry.links.some(l=>l.label===priorBio.label)){
        entry={...entry,links:[...entry.links,priorBio]};
      }
      const external=old?.links?.find(x=>x.label==="External role evidence");
      if(external && old.title===entry.title && old.org===entry.org &&
          old.info.split(" · ")[0]===entry.info.split(" · ")[0] &&
          !entry.links.some(x=>x.label==="External role evidence")){
        rows.set(entry.url,{...entry,info:entry.info+" · "+(external.note||"Role corroborated by another institution"),
          links:[...entry.links,external]});
      }else rows.set(entry.url,entry);
    }
  }
  const groups=new Map();
  for(const original of rows.values()){
    const r = intakeReminderOnce(original);
    const key=new URL(r.url).hostname==="xmtxy.xjtu.edu.cn" ? r.org+"|"+r.title : r.url;
    if (!groups.has(key))groups.set(key,[]);
    groups.get(key).push(r);
  }
  return [...groups.values()].map(listings=>{
    if(listings.length===1)return listings[0];
    const first=listings[0];
    const roles=[...new Set(listings.map(r=>r.info.split(" · ")[0]))];
    const verifiedRoles=listings.filter(x=>x.links.some(l=>l.label==="External role evidence")).map(x=>x.info.split(" · ")[0]);
    const biography=listings.some(r=>r.links.some(l=>l.label==="Published author biography"));
    const note=verifiedRoles.length?" · "+verifiedRoles.join(" / ")+" role corroborated by another institution":biography?" · Doctoral role in a historical author biography. Verify current status":"";
    return {...first, info:roles.join(" / ")+note+" · Same name on multiple school lists. Check both profiles and confirm current intake.",
      links:listings.flatMap(r=>[
        ...(r===first?[]:[{label:"Other profile",url:r.url}]),
        ...r.links.map(link=>({...link,label:["External role evidence","Published author biography","Secondary reference"].includes(link.label)?link.label:r.info.split(" · ")[0]+" list"}))
      ]),listings};
  });
}
export async function fetchPublicPage(url){
  const u=new URL(url);
  const page=await request(u,u.hostname.split(".").slice(-3).join("."));
  if(page.url.origin!==u.origin)throw Error("Review profile redirect");
  return page.text;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const file="faculty-checks.json";
  const old=JSON.parse(fs.readFileSync(file,"utf8"));
  const fresh=await collectDirectories(fetchPublicPage);
  if(!fresh.length)throw Error("No fresh directory records. Keep the last good file.");
  const merged=mergeProfiles(old,fresh);
  fs.writeFileSync(file,JSON.stringify(merged,null,2)+"\n");
  console.log("Public directory profiles",merged.length);
}
