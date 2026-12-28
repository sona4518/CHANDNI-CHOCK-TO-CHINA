import {test} from 'node:test';
import assert from 'node:assert/strict';
import editions from '../editions.js';
import {reviewedTitle} from '../journal-titles.mjs';
const spring={url:"https://newgjjl.jlufe.edu.cn/info/1032/3304.htm",org:"吉林财经大学",type:"Admissions",title:"2027年国际学生招生简章",posted:"2026-11-23"};
const doctoral={url:"https://scs.dlufl.edu.cn/info/1032/1683.htm",org:"大连外国语学院",type:"Funding",title:"大连外国语大学2026年度辽宁省政府奖学金（"};
test("Admission images resolve only the reviewed call and preserve later evidence",()=>{
 for(const [notice,cutoff] of [[spring,/before 15 May 2027/],[doctoral,/Closed · 15 June 2026/]]){
   const input={edition:editions.key(notice),values:{Degree:"Existing details"},links:[]};
   const result=editions.checkedGuide(notice,input);
   assert.match(result.values.Deadline,cutoff);
   assert.equal(result.values.Degree,"Existing details");
   assert.equal(result.links.length,1);
   assert.equal(new URL(result.links[0].url).origin,new URL(notice.url).origin);
   assert.equal(input.values.Deadline,undefined);
   for(const delta of [{title:"New edition"},{posted:"2027-11-24"},{candidate:"2027-12-10"},{quote:"Changed cutoff"}])
     assert.equal(editions.checkedGuide({...notice,...delta},input),input);
   const correction={...input,values:{Deadline:"Extended"}};
   assert.equal(editions.checkedGuide(notice,correction),correction);
 }
});
test("Modern Communication is matched by exact catalogue title and serial number",()=>{
 const j={name:"现代传播 · Modern Communication",id:"1007-8770"},meta={title:"现代传播：中国传媒大学学报",issns:[j.id]};
 assert.ok(reviewedTitle(j,meta));
 assert.equal(reviewedTitle(j,{...meta,issns:["1234-8888"]}),null);
 assert.equal(reviewedTitle(j,{...meta,title:"现代传播：Other"}),null);
});