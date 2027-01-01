import {chromium,webkit} from 'playwright';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4876/';
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:"4876",RADAR_DB:":memory:"}});
await once(server.stdout,"data");
try{
 for(const engine of [chromium,webkit]){
  const b=await engine.launch(engine===chromium&&!process.env.CI?{channel:"msedge"}:{});
  try{
   const p=await b.newPage({serviceWorkers:"block",viewport:engine===chromium?{width:1366,height:940}:{width:390,height:844},reducedMotion:"no-preference"});
   const errors=[];p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(30000);
   await p.addInitScript(()=>{localStorage.setItem("cctcFilm","false");localStorage.setItem("trip:guest:rotateStyle","false")});
   await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:503,headers:{"access-control-allow-origin":"*","content-type":"application/json"},body:"{}"}));
   await p.goto(base,{waitUntil:"domcontentloaded"});
   await p.waitForFunction(()=>window.workroom&&Fresh.sources().length);
   let release;
   const unblock=new Promise(r=>release=r);
   await p.route("**/issue-index.json*",async r=>{await unblock;await r.continue()});
   await p.evaluate(()=>StudyHealth.open("Coverage"));
   const d=p.locator("#trustCentre[open]"),button=d.locator("header button");
   await button.waitFor();
   assert.equal(await d.locator(".evidenceGrid article").count(),0);
   const initial=await button.boundingBox();
   const point=[initial.x+initial.width/2,initial.y+initial.height/2];
   await p.mouse.move(...point);await p.mouse.down();
   release();await d.locator(".evidenceGrid article").first().waitFor();
   const final=await button.boundingBox();
   await p.mouse.up();await p.waitForTimeout(80);
   assert(Math.abs(initial.y-final.y)<1&&Math.abs(initial.x-final.x)<1,"report load moved the target");
   assert.equal(await d.count(),0,"lost a click while receiving data");
   const counts=await p.evaluate(()=>{
     const count=()=>[document.querySelectorAll("#trustCentre").length,document.querySelectorAll("#trustCentre[open]").length];
     StudyHealth.open("Research");
     const once=count();
     StudyHealth.open("Coverage");
     const twice=count();
     return {once,twice};
   });
   assert.deepEqual(counts,{once:[1,1],twice:[1,1]});
   await d.locator(".evidenceGrid article").first().waitFor();
   await d.getByLabel("Issue coverage").selectOption("matched");
   await p.evaluate(()=>StudyHealth.open("Coverage"));
   assert.equal(await d.getByLabel("Issue coverage").inputValue(),"matched");
   await p.keyboard.press("Escape");
   await p.locator("#trustCentre").waitFor({state:"detached"});
   for(let i=0;i<8;i++){
     await p.evaluate(()=>StudyHealth.open("Coverage"));
     await button.click();
     await d.waitFor({state:"detached",timeout:2500});
   }
   await p.locator("#trustCentre").waitFor({state:"detached"});
   assert.deepEqual(errors,[]);
   console.log(engine.name(),"delayed response, rapid reopen, repeated target, escape and close passed");
  }finally{await b.close()}
 }
}finally{server.kill()}