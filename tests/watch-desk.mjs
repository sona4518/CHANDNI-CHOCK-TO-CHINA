import {chromium,webkit} from 'playwright';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4936/';
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:"4936",RADAR_DB:":memory:"}});
await once(server.stdout,"data");
fs.mkdirSync("qa/priority",{recursive:true});
try{
 for(const engine of [chromium,webkit]){
  const b=await engine.launch(engine===chromium&&!process.env.CI?{channel:"msedge"}:{});
  try{
   const p=await b.newPage({serviceWorkers:"block",viewport:engine===chromium?{width:1366,height:940}:{width:390,height:844},reducedMotion:"reduce"});
   const errors=[];p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(30000);
   await p.addInitScript(()=>{localStorage.setItem("cctcFilm","false");localStorage.setItem("trip:guest:rotateStyle","false")});
   await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:503,headers:{"access-control-allow-origin":"*","content-type":"application/json"},body:"{}"}));
   await p.goto(base,{waitUntil:"domcontentloaded"});
   await p.waitForFunction(()=>window.workroom&&Fresh.sources().length);
   const snap=async(name,root)=>{
     assert(await root.evaluate(n=>n.scrollWidth<=n.clientWidth+2),name+" horizontal overflow");
     await p.screenshot({path:"qa/priority/"+engine.name()+"-"+name+".png"});
   };
   await p.evaluate(()=>StudyHealth.open("Coverage"));
   const d=p.locator("#trustCentre"),room=p.locator("#workroom");
   await d.locator(".issueCells span").first().waitFor({state:"attached"});
   await d.locator(".evidenceGrid input").fill("journal");
   await p.waitForTimeout(300);
   await d.locator("article").first().waitFor();
   await snap("coverage",d);
   await d.locator(".evidenceGrid input").fill("");
   await d.getByLabel("Issue coverage").selectOption("matched");
   await d.locator('.issueCells span').first().waitFor();
   assert.equal(await d.locator('[data-gap="empty"]').count(),0);
   await d.getByLabel("Issue coverage").selectOption("local");
   await d.locator('[data-gap="local"]').first().waitFor();
   await snap("local",d);
   await d.getByRole("button",{name:"Changes",exact:true}).click();
   await d.getByLabel("Review status").selectOption("fund");
   await d.locator("article").first().waitFor();
   await snap("changes",d);
   await d.getByRole("button",{name:"Close ×"}).click();
   await p.evaluate(()=>workroom.open("Supervisors"));
   await room.locator("#officialIntake").click();
   await room.getByText("Watch availability",{exact:true}).first().click();
   await room.getByText("Watched profiles",{exact:true}).click();
   await room.getByText("Stop watching",{exact:true}).waitFor();
   await snap("watch",room);
   const saved=await p.evaluate(()=>[...ReviewWatch.follows().keys()]);
   assert.equal(saved.length,1);
   await p.reload({waitUntil:"domcontentloaded"});
   await p.waitForFunction(()=>window.workroom&&Fresh.sources().length);
   await p.evaluate(()=>workroom.open("Supervisors"));
   await room.getByText("Watched profiles",{exact:true}).click();
   await room.getByText("Stop watching",{exact:true}).click();
   assert.equal(await p.evaluate(()=>ReviewWatch.follows().size),0);
   await room.getByText("Stop watching",{exact:true}).waitFor({state:"detached"});
   assert.deepEqual(errors,[]);
   console.log(engine.name(),"coverage, changes, supervisor watch and removal passed");
  }finally{await b.close()}
 }
}finally{server.kill()}