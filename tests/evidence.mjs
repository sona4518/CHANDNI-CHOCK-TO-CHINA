import {chromium,webkit} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import {once} from "node:events";
import fs from "node:fs";
fs.mkdirSync("qa/water",{recursive:true});
const base="http://127.0.0.1:4893/";
const server=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:"4893",RADAR_DB:":memory:"}});
await once(server.stdout,"data");
try{
for(const engine of [chromium,webkit]){
 const edge=engine===chromium;
 const b=await engine.launch(edge&&!process.env.CI?{channel:"msedge"}:{});
 try{
 const ctx=await b.newContext({serviceWorkers:edge?"allow":"block",viewport:edge?{width:1440,height:900}:{width:390,height:836}});
 const p=await ctx.newPage();p.setDefaultTimeout(24000);
 p.on("console",m=>{if(m.type()==="error"&&m.text().includes("uncaught"))console.error(m.text())});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.addInitScript(()=>{localStorage.setItem("cctcFilm","false"); localStorage.setItem("trip:guest:rotateStyle","false")});
 await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:503,headers:{"access-control-allow-origin":"*","content-type":"application/json"},body:"{}"}));
 await p.goto(base,{waitUntil:"domcontentloaded"});
 const click=t=>p.locator(t).first().click();
 const snap=async name=>{await p.waitForTimeout(410);await p.screenshot({path:"qa/water/"+engine.name()+"-"+name+".png",animations:"disabled"})};
 await p.waitForFunction(()=>window.workroom&&Fresh.sources().length);

 await p.evaluate(()=>window.StudyHealth.open("Freshness"));
 const dlg=p.locator("#trustCentre");
 await dlg.locator(".qualityCounts").first().waitFor();
 const sum=await dlg.locator(".qualityCounts strong").evaluateAll(els=>els.reduce((n,el)=>n+Number(el.textContent),0));
 assert.equal(sum,JSON.parse(fs.readFileSync("watch.json")).sources.length);
 await snap("quality");
 const countButton=dlg.locator(".qualityCounts button:enabled").first();
 const count=await countButton.locator("strong").textContent();
 await countButton.click();assert.equal(await dlg.locator("p[role=status]").last().textContent(),count+" results");
 const tab=name=>dlg.getByRole("button",{name,exact:true}).click();
 await tab("Deadlines");
 assert.equal(await dlg.locator(".datePair article").count(),8);await snap("compare");
 await tab("Offline");await tab("Save index");
 const q=dlg.locator("input");
 await q.waitFor({timeout:45000}).catch(async e=>{console.log(await dlg.textContent());throw e});
 await q.fill("China");await dlg.locator("article").first().waitFor();await snap("index");
 // Delay a required source so cancellation is exercised before any write.
 let unblock;
 const hold=new Promise(resolve=>{unblock=resolve});
 const delay=async r=>{await hold;await r.continue().catch(()=>{})};
 await p.route("**/research.json",delay);
 try{
   await tab("Update index");await tab("Cancel indexing");
   await dlg.getByRole("button",{name:"Update index",exact:true,disabled:false}).waitFor();
   await dlg.locator("article").first().waitFor();
 }finally{unblock();await p.unroute("**/research.json",delay)}
 const close=()=>dlg.getByRole("button",{name:"Close ×"}).click();
 await close();await p.waitForTimeout(700);
 await ctx.setOffline(true);
 await p.evaluate(()=>window.StudyHealth.open("Offline"));
 await q.waitFor();
 for(const g of ["Funding","Articles","Books"]){
   await dlg.locator("select").selectOption(g);
   await q.fill(g==="Funding"?"scholarship":"China");await p.waitForFunction(group=>document.querySelector("#trustCentre article p")?.textContent.startsWith(group),g);
   assert((await dlg.locator("article p").first().textContent()).startsWith(g));
 }
 await tab("Update index");
 await dlg.getByText(/previous edition is retained/).waitFor({timeout:30000});
 await close();await p.waitForTimeout(660);
 await p.evaluate(()=>window.StudyHealth.open("Offline"));await q.waitFor();
 await tab("Remove index");await dlg.getByText("No offline index saved.").waitFor();
 await ctx.setOffline(false);
 assert.deepEqual(errors,[]);console.log(engine.name(),sum,"counts, comparison, offline reopen, interrupted refresh and removal passed");
 }finally{await b.close()}
}
}finally{server.kill()}
