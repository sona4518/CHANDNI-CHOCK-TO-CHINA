import assert from "node:assert/strict";
import test from "node:test";
import Trust from "../trust.js";
import Catalog from "../catalog.js";
test("Deadline comparisons stay within a round and compare instants",()=>{
 const a={id:"a",date:"2027-01-01",url:"https://a.edu.cn/"};
 assert.equal(Trust.conflicts([a,{...a,id:"b",date:"2026-12-01"}]).length,0);
 assert.equal(Trust.conflicts([a,{...a,date:"2027-02-01"}]).length,1);
 assert.equal(Trust.conflicts([{...a,wording:"before"},{...a,wording:"inclusive"}]).length,1);
 assert.equal(Trust.conflicts([{...a,deadlineAt:"2027-01-01T00:00:00Z"},{...a,deadlineAt:"2027-01-01T08:00:00+08:00"}]).length,0);
 assert.equal(Catalog.status({...a,conflict:true},"2026-12-31"),"Check dates");
});
test("Crossref incoming notices only, including missing notice DOI",()=>{
 assert.deepEqual(Trust.updates({"update-to":[{type:"retraction"}]}),[]);
 const list=Trust.updates({"updated-by":[{DOI:"10.1234/NEW",type:"correction"},{DOI:"unavailable",source:"retraction-watch",type:"retraction"}]});
 assert.equal(list[0].doi,"10.1234/new");assert.equal(list[1].doi,"");assert.equal(list[1].type,"retraction")
});
test("Graphics budget respects manual limits under pressure",()=>{
 assert.deepEqual([0,3,8].map(n=>Trust.budget("auto",n)),[24,18,12]);
 assert.equal(Trust.budget("full",9),24);assert.equal(Trust.budget("light",0),12)
});