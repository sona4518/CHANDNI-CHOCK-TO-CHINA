import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import Trust from "../trust.js";
import {alternate} from "../journal-alternative.mjs";
const journal={id:"0123-456X",name:"Communication"};
const from="2026-11-01",to="2026-12-30";
const article={type:"article",publication_date:from,primary_location:{source:{display_name:journal.name,issn:[journal.id]}}};
const alex=items=>alternate(journal,"Crossref",async()=>({results:items}),from,to);
test("An institutional reference stays distinct from the profile and cannot imply vacancies",()=>{
 const profile=JSON.parse(fs.readFileSync("faculty-checks.json"));
 const host=url=>new URL(url).hostname.split(".").slice(-3).join(".");
 const proven=profile.filter(x=>x.links.some(l=>l.label==="External role evidence"));
 assert(proven.length>=157);
 assert.equal(new Set(proven.map(x=>x.url)).size,proven.length);
 for(const x of proven){
   const proof=x.links.find(l=>l.label==="External role evidence");
   assert.notEqual(host(proof.url),host(x.url));
   if(proof.checked==="2026-12-30")assert.match(x.info,/Confirm current intake/);
 }
});
test("Secondary results require identity, date and type, and exclude retractions",async()=>{
 assert.deepEqual((await alex([article])).data,[article]);
 for(const patch of [{publication_date:"2026-10-31"},{publication_date:"2026-11-31"},{publication_date:"2027-01-01"},{is_retracted:true},{is_paratext:true},{type:"book"},{primary_location:{source:{display_name:"Other",issn:[journal.id]}}},{primary_location:{source:{display_name:journal.name,issn:["1111-1111"]}}}]){
   await assert.rejects(()=>alex([{...article,...patch}]));
 }
 await assert.rejects(()=>alex([]));
});
test("Crossref alternate checks the container as well as the ISSN",async()=>{
 const data={type:"journal-article",ISSN:[journal.id],"container-title":[journal.name],published:{"date-parts":[[2026,12,2]]}};
 const messages=async url=>({message:url.includes("works")?{items:[data]}:{title:journal.name,ISSN:[journal.id]}});
 const get=()=>alternate(journal,"OpenAlex",messages,from,to);
 assert.equal((await get()).data.length,1);
 data.ISSN=["0000-1111"];await assert.rejects(get);
});
test("Automatic protection holds across pressure and clears only after consecutive quiet samples",()=>{
 for(const [sample,kind] of [[{heap:.81},"memory"],[{lag:420},"busy thread"],[{reads:2},"slow local reads"]]){
   const check=Trust.protection();
   assert.equal(check(sample),"");assert.equal(check(sample),kind);
   for(let i=0;i<9;i++)assert.equal(check({}),kind);
   assert.equal(check({heap:.75}),kind);
   assert.equal(check({}),"");
 }
 const check=Trust.protection();
 assert.equal(check({lag:800,visible:false}),"");assert.equal(check({lag:600}),"");
 assert.equal(check({heap:.94}),"memory");
 assert.equal(Trust.protection()({lag:1500}),"busy thread");
});
test("Calendar checks do not label empty journals as failed or disputed dates as current",()=>{
 const now=Date.parse("2026-12-30T03:01Z");
 for(const [entry,type] of [[{result:"Partial",problem:true},"partial"],[{problem:true},"failed"],[{},"unknown"],[{last:"junk"},"unknown"],[{schedule:"hourly",last:"2026-12-30"},"overdue"],[{result:"No records returned",last:"2026-12-30"},"current"]])assert.equal(Trust.quality(entry,now),type);
});
