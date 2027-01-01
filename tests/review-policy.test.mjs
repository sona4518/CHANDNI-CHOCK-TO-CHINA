import test from 'node:test';
import assert from 'node:assert/strict';
import {due, failure, parts, observe, measureFaculty, issueGroups} from '../review-policy.mjs';
import Watch from '../review-watch.js';
const at="2026-12-31T04:00:00Z", t=Date.parse(at), hour=3600000;
test("Transient rechecks spread out, permissions and rate limits are respected",()=>{
 let source={};for(const hours of [1,2,4,8,16,24,24]){
  source.retry=failure(source,"Timeout",t);
  assert(!due(source,t+hours*hour-1));assert(due(source,t+hours*hour));
 }
 assert.equal(failure({},"HTTP 429",t).after,new Date(t+24*hour).toISOString());
 assert(!due({retry:failure({},"Site policy",t)},t+48*hour));
});
test("Changes are classified without publishing quoted page text or reversing editorial review",()=>{
 const row={changed:true,hash:"approved"};
 observe(row,"a",parts("Tuition fee 88 yuan\nDeadline July\nLanguage requirements HSK 5"),at);
 assert.equal(row.changes,undefined);
 observe(row,"b",parts("Tuition fee 89 yuan\nDeadline August\nLanguage requirements HSK 5"),at);
 assert.deepEqual(row.changes[0].fields,["Dates","Fees and funding"]);
 observe(row,"b",{},at);assert.equal(row.changes.length,1);
 for(let n=0;n<9;n++)observe(row,String(n),parts("学费 "+n+" 元\n录取条件："+n),at);
 assert.equal(row.changes.length,5);assert.equal(row.hash,"approved");assert(row.changed);
 assert(!JSON.stringify(row).includes("Tuition fee"));
});
test("The same DOI is counted once. A different ISSN, year or absent issue stays separate",()=>{
 const article={DOI:"10.1234/First",ISSN:["1234-5678"],volume:"4",issue:"2",issued:{"date-parts":[[2026]]}};
 const groups=issueGroups("1234-5678",[article,{...article,DOI:"10.1234/first"},{...article,DOI:"10.1234/b",ISSN:["4321-0000"]},{...article,DOI:"10.1234/C",issue:null}],
  [{journal:"1234-5678",doi:"10.1234/first"},{journal:"4321-0000",doi:"10.1234/c"}]);
 assert.equal(groups.length,2);assert.equal(groups.find(g=>g.issue==="2").linked,1);assert.equal(groups.find(g=>!g.issue).linked,0);
 assert.equal(groups.reduce((n,g)=>n+g.total,0),2);
});
test("A failed or stale observation cannot silently confirm intake. A later edit surfaces separately",()=>{
 const x={url:"https://example.edu.cn/prof",title:"师一"},row={url:x.url,programme:true};
 const report={index:new Map([[x.url,row]])},name="Official information ".repeat(5);
 assert.throws(()=>measureFaculty(row,name,[x.title],at));assert(!row.last);
 measureFaculty(row,name+x.title,[x.title],at);
 const before=Watch.person(x,[],report,t);
 assert.match(before.message,/Name found/);
 assert(!Watch.expired(at,3,t+71*hour));assert(Watch.expired(at,3,t+72*hour));
 assert(Watch.expired("invalid",3,t));assert(Watch.expired(at,3,t-301000));
 assert.notEqual(Watch.person(x,[],report,t+73*hour).token,before.token);
 measureFaculty(row,name+"Intake revised",[x.title],at);
 const after=Watch.person(x,[],report,t);
 assert.notEqual(after.token,before.token);assert.match(after.message,/another check/);
 assert(!after.message.includes("Accepting"));
});
test("Reject duplicates, unsafe URLs, impossible counts and future snapshots",()=>{
 const a={id:"1234-5678",name:"Journal",groups:[{year:2026,linked:2,total:1}]};
 assert(!Watch.valid("issue-index",{asOf:at,rows:[a]},t));
 a.groups[0].total=2;assert(Watch.valid("issue-index",{asOf:at,rows:[a]},t));
 assert(!Watch.valid("issue-index",{asOf:at,rows:[a,a]},t));
 assert(!Watch.valid("issue-index",{asOf:at,rows:[a]},t-301000));
 assert(!Watch.valid("intake-watch",{asOf:at,rows:[{url:"javascript:alert(1)",names:["X"]}]},t));
});
import {collectionGroups} from "../review-policy.mjs";
test("Local history keeps older volumes and never invents a denominator",()=>{
 const row={journal:"1234-5678",doi:"10.1234/paper",date:"2022-04-03",volume:"31",issue:"7"};
 const local=collectionGroups([row,{...row,doi:row.doi.toUpperCase()},{...row,doi:"",id:"manual",issue:null},{...row,doi:"err",date:"unknown"}]);
 assert.deepEqual(local.get(row.journal),[{year:2022,volume:"31",issue:"7",count:1},{year:2022,volume:"31",issue:"",count:1}]);
 const entry={id:row.journal,name:"Test",local:[{year:2022,count:-1}]};
 assert(!Watch.valid("issue-index",{asOf:at,rows:[entry]},t));
});

import {journalRevisions} from "../review-policy.mjs";
test("DOI set changes invalidate only the affected journal's published comparison",()=>{
 const x={journal:"a",doi:"10.1234/ONE"},y={journal:"b",doi:"10.1234/two"};
 const original=journalRevisions([x,y]);
 assert.deepEqual(original,journalRevisions([y,x,{...x,doi:x.doi.toLowerCase()}]));
 const more=journalRevisions([x,y,{journal:"a",doi:"10.1234/three"}]);
 assert.notEqual(original.get("a"),more.get("a"));assert.equal(original.get("b"),more.get("b"));
});

import {applicationFailure,applicationRetryWait} from "../review-policy.mjs";
test("A new application timeout gets one fresh-runner retry after a quiet period",()=>{
 const row={unavailable:"2027-01-01",retry:applicationFailure({},"ETIMEDOUT",t)};
 assert.equal(applicationRetryWait([row],t),120000);
 assert.equal(applicationRetryWait([row],t+119000),1000);
 assert.equal(applicationRetryWait([row],t+121000),0);
 assert(!due(row,t+119999));assert(due(row,t+120000));
 const later={...row,retry:applicationFailure({},"Timed out",t+60000)};
 assert.equal(applicationRetryWait([row,later],t+60000),120000);
 assert.equal(applicationRetryWait([{...row,unavailable:null}],t),null);
 const repeated={...row,retry:applicationFailure(row,"ECONNRESET",t+120000)};
 assert.equal(applicationRetryWait([repeated],t+120000),null);
 assert(!due(repeated,t+120000+hour));assert(due(repeated,t+120000+2*hour));
 for(const reason of ["HTTP 403","HTTP 429","Empty response","Site policy","Review redirect","Invalid attachment","HTTP 503"]){
  const item={unavailable:"2027-01-01",retry:applicationFailure({},reason,t)};
  assert.equal(applicationRetryWait([item],t),null);assert(!due(item,t+120000));
 }
});
