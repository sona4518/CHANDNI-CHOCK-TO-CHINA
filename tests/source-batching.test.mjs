import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import E from "../editions.js";

test("Editions split across batches retain first and last check times and separate deadlines",()=>{
 const rows=Array.from({length:81},(_,i)=>({url:"https://school.example/notice", title:"Call "+i,org:"School",seen:"2026-05-15"}));
 rows.push({...rows[0],seen:"2026-04-30",last:"2026-12-26"}, {...rows[0],deadline:"2027-01-05"},null,{});
 const index=new Map();
 for(let i=0;i<rows.length;i+=32)E.collect(index,rows.slice(i,i+32));
 assert.deepEqual([...index.values()],E.merge(rows));
 assert.equal(index.size,82);
 assert.equal(index.get(E.key(rows[0])).seen,"2026-04-30");
 assert.equal(index.get(E.key(rows[0])).last,"2026-12-26");
});

test("Evidence compares only the requested URL and retains accurate followed school counts after refresh",()=>{
 let merges=0;
 const rendered=[],events={},box={append(){},replaceChildren(){rendered.length=0}};
 const app={CCTCEditions:{...E,merge(...groups){merges++;return E.merge(...groups)}},
  document:{getElementById:id=>id==="sourceWatches"?box:null},trip:{pref:()=>["School"]},
  el:(tag,str)=>{if(tag==="summary")rendered.push(str);return {append(){}}},btn:()=>{},link:()=>{},inPlace:()=>true,
  addEventListener:(type,run)=>events[type]=run};
 app.window=app;
 vm.runInNewContext(fs.readFileSync("evidence-view.js","utf8"),app);
 const one={url:"https://school.example/news",title:"Intake",org:"School",seen:"2026-12-01"};
 const two={...one,deadline:"2027-02-12"}, hidden={...one,org:"Other",url:"https://other.example"};
 const item=E.opportunity(one);
 app.CCTCView.index([one,two,hidden],[{...one,last:"2026-12-17"}]);
 assert.equal(merges,0);
 assert.equal(app.CCTCView.raw(item).last,"2026-12-17");
 events["radar-render"]();
 assert.match(rendered[0],/2 source records/);
 assert.equal(merges,1);
 app.CCTCView.index(undefined,[{...one,last:"2026-12-20"}]);
 events["radar-render"]();
 assert.match(rendered[0],/1 source records/);
 assert.equal(app.CCTCView.raw(item).last,"2026-12-20");
 assert.equal(merges,2);
});
