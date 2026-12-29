import {chromium,webkit} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import {once} from "node:events";
import fs from "node:fs";
fs.mkdirSync("qa/water",{recursive:true});
const base="http://127.0.0.1:4892/";
const server=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:"4892",RADAR_DB:":memory:"}});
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
 const room=p.locator("#workroom");
 const tab=t=>room.locator("nav").getByText(t,{exact:true}).click();
 await click("#openWorkspace");await tab("Decisions");
 await room.locator(".decisionOptions").getByText(/^Check dates/).click();
 const first=room.locator('article').first();
 await first.locator("summary").click();
 await first.locator("select").selectOption("Asked admissions");
 await first.getByText("Save progress").click();
 await first.getByText(/Saved on this device/).waitFor();
 await snap("decisions");
 await tab("Supervisors");
 const person=room.locator(".intakeReview").first();await person.locator("summary").click();
 await person.locator("select").selectOption("Asked department");
 await person.getByText("Save progress").click();
 await room.getByText("My intake checks",{exact:true}).click();
 await room.getByText("1 profile",{exact:true}).waitFor();
 assert.equal(await room.locator("article").count(),1);
 await snap("intake");
 assert(await room.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await room.getByText("← Back",{exact:true}).click();
 await first.locator("summary").click();
 assert.equal(await first.locator("select").inputValue(),"Asked admissions");
 await room.getByText("Close ×",{exact:true}).click();
 await p.evaluate(()=>window.StudyHealth.open());
 const trust=p.locator("#trustCentre");
 await trust.locator(".healthStats button").nth(2).click();
 assert.equal(await trust.locator("select").inputValue(),"changed");
 await snap("health");
 await trust.getByRole("button",{name:"Research",exact:true}).click();
 await trust.locator(".healthStats button").first().click();
 assert.equal(await trust.locator("select").inputValue(),"");
 await trust.getByRole("button",{name:"Close ×"}).click();
 await click("#getApp");
 await click(".installer .versionDesk summary");await p.locator(".installer .syncTest").getByText(/1\.15\./).first().waitFor();
 await p.keyboard.press("Escape");await click('button[data-rs=themes]');
 await p.getByPlaceholder(/Title, author, journal/).waitFor();
 await snap("themes");
 await p.locator('[data-do=exit]').click();
 if(edge){
   await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   await click("#getApp");await click(".pdfJump");const item=p.locator(".offlineBook").first();
   await item.locator("summary").click();await item.getByText("Save offline").click();
   await item.locator("a").waitFor();
   const url=await item.locator("a").getAttribute("href");
   await ctx.setOffline(true);
   const check=await p.evaluate(async url=>{
     const r=await fetch(url,{headers:{Range:"bytes=0-4"}});
     return [r.status,await r.text(),(await fetch(url)).status];
   },url);
   assert.deepEqual(check,[206,"%PDF-",200]);
   const parts=await p.evaluate(async()=>{
     const r=await fetch("voice-female-thanks.mp3",{headers:{Range:"bytes=0-1445"}});
     return [r.status,r.headers.get("Content-Type"),r.headers.get("Content-Range"),(await r.arrayBuffer()).byteLength];
   });
   assert.equal(parts[0],206);assert.equal(parts[1],"audio/mpeg");assert.match(parts[2],/^bytes 0-1445\/\d+$/);assert.equal(parts[3],1446);
   await item.getByText("Remove copy").click();await item.locator('a').waitFor({state:"hidden"});
   assert.equal(await p.evaluate(async url=>(await fetch(url)).status,url),404);
 }
 assert.deepEqual(errors,[]);console.log(engine.name(),"decisions, back, intake, evidence, diagnostics, themes",edge?"offline PDF and byte range OK":"OK");
 }finally{await b.close()}
}
}finally{server.kill()}
