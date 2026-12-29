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
test("Open requires a valid source, a reviewed current round and evidence of a start",()=>{
 const d="2026-12-29", x={date:"2027-02-18",start:"2026-12-01",checked:d,reviewed:true,reviewedOn:d,url:"https://apply.study.edu.cn/a"};
 assert.equal(Catalog.status(x,d),"Open");
 for(const patch of [{reviewed:false},{url:"https://other.org/path.edu.cn/"},{url:"https://x.edu.cn@other.edu.cn/"},{changed:true},{unavailable:true},{conflict:true},{start:undefined},{checked:"2026-12-21"},{reviewedOn:"2027-01-01"}])assert.equal(Catalog.status({...x,...patch},d),"Check dates");
 assert.equal(Catalog.status({...x,start:undefined,acceptingFrom:"2026-12-05"},d),"Open");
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
test("Only reviewed previous identifiers and the known dissertation are set aside",async()=>{
 const {default:Live}=await import("../live-data.js");
 assert.equal(Live.paperReview({doi:"10.61173/SEDE0A49"}),"10.61173/88cyg462");
 assert.equal(Live.paperReview({url:"https://doi.org/10.61173/fegwxn13"}),"10.61173/ndezvn53");
 assert.equal(Live.paperReview({doi:"10.5281/zenodo.21503700"}),"dissertation");
 for(const doi of ["10.61173/88cyg462","10.61173/ndezvn53","10.5281/zenodo.21503701","10.61173/sede0a490",""])assert.equal(Live.paperReview({doi}),"");
});
