import {test} from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import LiveData from "../live-data.js";
import Trust from "../trust.js";
import Catalog from "../catalog.js";
function fixture(){
 const raw=JSON.parse(fs.readFileSync("windows.json","utf8"));
 // Use observed dates relative to this test. Do not mutate repository data.
 for(const s of raw){
   s.attemptedAt=s.confirmedAt=new Date(Date.now()-86400000).toISOString();
   s.checked=s.confirmedAt.slice(0,10);
 }
 const done={},paints=[];
 const context={
   LiveData:{...LiveData,published:()=>true,choose:()=>null,store:()=>{}},
   fetch:url=>new Promise(resolve=>{done[url==="windows.json"?"bundle":"remote"]=data=>resolve(Response.json(data))}),
   AbortSignal,window:{addEventListener(){}},Trust,Catalog,listings:raw.flatMap(s=>s.calls.map(c=>({id:c.id,title:c.title||c.id}))),guides:()=>[],place:"CN",
   today:()=>new Date().toISOString().slice(0,10),render(){paints.push(context.api.sources()[0].calls[0].title)},
   setTimeout(){},clearTimeout(){},
 };
 vm.runInNewContext("let catalogCache;"+fs.readFileSync("fresh.js","utf8")+";globalThis.api=Fresh",context);
 return {raw,done,paints,api:context.api};
}
test("A stalled external check does not hold local dates. Newer data replaces local rows exactly once.",async()=>{
 const {raw,done,api,paints}=fixture();
 const load=api.refresh();
 const changed=structuredClone(raw);changed[0].calls[0].title="New edition";
 done.bundle(raw);await new Promise(r=>setImmediate(r));
 assert.deepEqual(paints,[raw[0].calls[0].title||raw[0].calls[0].id]);
 done.remote(changed);await load;
 assert.equal(api.sources()[0].calls[0].title,"New edition");
 assert.equal(paints.length,2);
});
test("A late bundle cannot replace a network response. Bad snapshots keep prior dates.",async()=>{
 const {raw,done,api,paints}=fixture();
 const load=api.refresh();done.remote(raw);
 await new Promise(r=>setImmediate(r));
 const changed=structuredClone(raw);changed[0].calls[0].title="Outdated copy";
 done.bundle(changed);await load;
 assert.equal(paints.length,1);
 assert.equal(api.sources()[0].calls[0].title,raw[0].calls[0].title||raw[0].calls[0].id);
 const bad=api.refresh();done.remote([]);await bad;
 assert.match(api.state(),/failed/);assert.equal(paints.length,1);
});
