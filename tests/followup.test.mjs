import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { reviewedTitle } from "../journal-titles.mjs";
import { admissionSource, admissionCalls } from "../admission-sources.mjs";
import { roles, corroborate, mergeProfiles } from "../faculty-directories.mjs";
import { dateEvidence, recheck } from "../funding-recheck.mjs";
import { reviewBook, isbn13 } from "../review-books.mjs";

test("An alternate journal title is scoped to a single matching ISSN and name", () => {
 const row={id:"2373-9037",name:"Media Industries Journal"};
 const data={title:"Media Industries",issns:[row.id]};
 assert(reviewedTitle(row,data)?.source.includes(row.id));
 assert.equal(reviewedTitle({...row,name:"Media"},data),null);
 assert.equal(reviewedTitle(row,{...data,issns:["0000-0000"]}),null);
 assert.equal(reviewedTitle(row,{...data,title:"Media Industry"}),null);
});

test("Index changes do not rewrite deep links or admit award results",()=>{
 const src=admissionSource("https://admissions.szu.edu.cn/");
 assert.equal(src.url,"https://lxs.szu.edu.cn/");
 assert.equal(admissionSource("https://admissions.szu.edu.cn/2020/"),null);
 const entry={title:"2027 Admission Guide",url:src.url+"notice"};
 const other={...entry,title:"2026 Admission Guide"};
 const rows=[entry,entry,other,{...entry,title:"Scholarship preliminary results"},{...entry,url:"https://example.org/"}];
 assert.deepEqual(admissionCalls(rows,src).map(r=>r.title),[entry.title,other.title]);
 assert.equal(admissionCalls(rows,null),rows);
});

test("Directory and profile roles differ from a guarantee of admission",()=>{
 assert.deepEqual(roles("专业硕士生导师"),["Professional master’s supervisor"]);
 assert.deepEqual(roles("已退休 博士生导师"),[]);
 const row={title:"王文",role:["Doctoral supervisor"]};
 assert.equal(corroborate(row,"<title>王文杰</title>"),null);
 assert.deepEqual(corroborate(row,"<title>王文 教授</title><article id='vsb_content'>王文，博士生导师。</article>"),row.role);
 assert.equal(corroborate(row,"<title>王文</title><article id='vsb_content'>王文，已退休。</article>"),null);
 const first={...row,url:"https://xmtxy.xjtu.edu.cn/a",org:"A",info:"D",links:[]};
 const second={...first,url:"https://xmtxy.xjtu.edu.cn/b",info:"M"};
 const third={...first,url:"https://school.example/c",org:"B"};
 const combined=mergeProfiles([first],[second,third]);
 assert.equal(combined.length,2);
 assert.deepEqual(combined[0].listings,[first,second]);
 assert.deepEqual(mergeProfiles(combined,[first,second]),combined);
});

test("Funding dates need a real date, clear words and a single deadline",()=>{
 assert.equal(dateEvidence("申请截止日期：2028年2月29日。"),"申请截止日期：2028年2月29日");
 assert.equal(dateEvidence("Application deadline: June 30, 2027"),"Application deadline: June 30, 2027");
 for(const str of ["发布时间 2027年5月2日","截止时间另行通知。","申请截止日期为2027年2月29日","Deadline: February 30, 2028","Application deadline: January 15, 2027; Deadline: March 5, 2027"])assert.equal(dateEvidence(str),"");
});
test("Only transient failures are retried. Repeated failures defer one host and preserve prior evidence",async()=>{
 const org="School",title="International postgraduate award";
 const entries=["a","a","a","b","b","b"].map((h,i)=>({url:"https://"+h+".edu.cn/"+i,org,title}));
 const data={checks:entries.map(({url},i)=>({url,state:i===5?"HTTP 403":"ETIMEDOUT"})),dossiers:{previous:{values:{}}},history:{}};
 const counts=await recheck(data,entries,{log:()=>{},fetchPage:async url=>{
   if(url.hostname==="a.edu.cn")throw Error("ETIMEDOUT");
   const content=url.pathname==="/3"?title:"Totally different article";
   return {url,text:"<main>"+content+" Application deadline: June 30, 2027. Master's degree. "+"Application documents required. ".repeat(5)+"</main>"};
 }});
 assert.equal(counts.failed,2);assert.equal(counts.deferred,1);
 assert.equal(counts.read,1);assert.equal(counts.added,1);assert.equal(counts.review,1);
 assert.equal(counts.read+counts.review+counts.failed,counts.attempted);
 assert.deepEqual(data.dossiers.previous,{values:{}});
 assert.equal(data.checks[5].state,"HTTP 403");
});
test("ISBN evidence requires a book, title, publisher, DOI and the same valid ISBN",()=>{
 const row={PossibleISBN13:"9780306406157",Title:"Media",Source:"https://doi.org/10.1/sample"};
 const item={ISBN:[row.PossibleISBN13],title:["Media"],DOI:"10.1/sample",publisher:"Press",type:"book"};
 assert.equal(isbn13("9780306406158"),"");
 assert.equal(reviewBook(row,item).Decision,"DOI, title and ISBN agree");
 assert.equal(reviewBook(row,{...item,title:["Other"]}).Decision,"Compare edition and title");
 assert.equal(reviewBook(row,{...item,type:"journal-article"}).Decision,"Check publication type");
});
test("Concurrent reads preserve full contents and exact video seek boundaries",{timeout:25000},async t=>{
 const server=spawn(process.execPath,["server.mjs"],{windowsHide:true,env:{...process.env,RADAR_DB:":memory:",PORT:"4878"}});
 t.after(()=>server.kill());
 await once(server.stdout,"data");
 const base="http://127.0.0.1:4878/";
 const media=await readFile("lake-web.mp4");
 const jobs=["catalogue.json","index.html","research.json","hub.js"].map(async file=>{
   const result=await fetch(base+file);
   assert.equal(result.status,200);
   assert(Buffer.from(await result.arrayBuffer()).equals(await readFile(file)));
 });
 for(const [range,start,end] of [["2-37",2,37],["-31",media.length-31,media.length-1],["99999999999-"],["2-0"]]){
   const r=await fetch(base+"lake-web.mp4",{headers:{Range:"bytes="+range}});
   if(start===undefined){assert.equal(r.status,416);assert.equal(r.headers.get("content-range"),"bytes */"+media.length);continue;}
   assert.equal(r.status,206);
   assert.equal(r.headers.get("content-range"),"bytes "+start+"-"+end+"/"+media.length);
   assert(Buffer.from(await r.arrayBuffer()).equals(media.subarray(start,end+1)));
 }
 await Promise.all(jobs);
});
