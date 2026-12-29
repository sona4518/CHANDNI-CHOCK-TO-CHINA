import {chromium,webkit} from "playwright";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import fs from "node:fs";
const port=4871,base="http://127.0.0.1:"+port+"/";
const server=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:String(port),RADAR_DB:":memory:"}});
await once(server.stdout,"data");
try {
 for(const engine of [chromium,webkit]){
 const name=engine.name(),browser=await engine.launch(name==="chromium"&&!process.env.CI?{channel:"msedge"}:{});
 const p=await browser.newPage({viewport:{width:1280,height:830},serviceWorkers:"block",reducedMotion:"no-preference"});
 const errors=[];
 p.on("pageerror",e=>{errors.push(String(e));console.log(e.message.slice(0,120))});
 try{
 p.setDefaultTimeout(10000);
 await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:503,headers:{"access-control-allow-origin":"*","access-control-allow-methods":"GET, OPTIONS","access-control-allow-headers":"apikey"}}));
 await p.addInitScript(()=>localStorage.setItem("cctcFilm","false"));
 await p.goto(base,{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>window.hub&&Fresh.sources().length);
 await p.evaluate(()=>{const s=document.createElement("select");StudyHealth.settings(s);s.querySelector("select").value="full";s.querySelector("select").onchange()});
 const tap=async s=>p.locator(s).first().click();
 await p.evaluate(()=>document.addEventListener("click",e=>window.activatedAt=[e.clientX,e.clientY],{capture:true,once:true}));
 await tap("#getApp");
 const dialog=p.locator('.installer');
 await dialog.waitFor();
 await dialog.evaluate(async d=>{await new Promise(r=>requestAnimationFrame(r));await Promise.allSettled(d.getAnimations().map(a=>a.finished))});
 assert.equal(await dialog.locator(".pdfLibrary article").count(),5);
 assert.equal(await dialog.evaluate(d=>d.hasAttribute("data-bloom")),true);
 const delta=await dialog.evaluate(d=>{
   const [x,y]=window.activatedAt,r=d.getBoundingClientRect();
   return Math.hypot(r.left+parseFloat(d.style.getPropertyValue('--from-x'))-x,
     r.top+parseFloat(d.style.getPropertyValue('--from-y'))-y);
 });
 assert(delta<4,"Opening origin drifted by "+delta);
 const links=await dialog.locator(".pdfActions").evaluateAll(rows=>rows.map(r=>[r.children[0].href,r.children[1].href,r.children[1].download]));
 for(const [url,download,file]of links){
   assert.equal(url,download);assert(file&&url.endsWith("/"+file));
   const res=await fetch(url,{headers:{Range:"bytes=0-4"}});
   assert.equal(res.status,206);assert.equal(await res.text(),"%PDF-");
   assert.match(res.headers.get("Content-Type"),/application\/pdf/);
 }
 await tap(".pdfJump");await p.waitForTimeout(720);
 for(const width of [1280,390,320]){
   await p.setViewportSize({width,height:835});
   await dialog.locator(".pdfLibrary").evaluate(r=>r.scrollIntoView({behavior:"instant",block:"start"}));
   await p.waitForTimeout(220);assert(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
   if(width!==320)await p.screenshot({path:'qa/guides154-'+name+width+'.png'});
 }
 await p.setViewportSize({width:1280,height:830});
 const dl=p.waitForEvent("download");await tap(".pdfLibrary article:last-child a[download]");
 const item=await dl;assert.equal(item.suggestedFilename(),"CCTC-Verification-1-15-3.pdf");
 assert.equal(await item.failure(),null);
 assert(fs.readFileSync(await item.path()).equals(fs.readFileSync("docs/"+item.suggestedFilename())));
 await p.keyboard.press("Escape");
 await dialog.waitFor({state:"hidden",timeout:2400});
 assert.equal(await dialog.isVisible(),false);
 console.log(name,"5 PDFs, both links, actual download and responsive sizes passed");
 await tap("#awardsOpen");await p.locator("#cards article").first().waitFor();await p.waitForTimeout(460);
 await tap("#cards .whyDate");
 await p.locator('dialog[aria-label="Application evidence"]').waitFor();
 await p.keyboard.press("Escape");await p.waitForTimeout(260);
 await tap('#backHome');await p.waitForTimeout(430);
 await tap('button[data-rs=monitor]');
 const q=p.getByPlaceholder(/Title, author, journal/);await q.fill("10.1177/0163443712452700");await p.waitForTimeout(500);
 await tap('#results article h3 button');
 await p.locator("#reader #note").fill("Draft only");
 await p.waitForTimeout(540);
 await p.reload({waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>window.study&&window.hub);
 await p.evaluate(()=>window.study.restore());
 await p.locator("#reader #note").waitFor();
 assert.equal(await p.locator("#reader #note").inputValue(),"Draft only");
 await tap("#reader #draftAlert button");assert.equal(await p.locator("#reader #note").inputValue(),"");
 await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});
 await p.waitForTimeout(330);
 await p.emulateMedia({reducedMotion:"reduce"});
 await tap("#getApp");assert.equal(await p.evaluate(()=>window.CCTCMotion.enabled()),false);
 assert.deepEqual(errors,[]);
 console.log(name,"window evidence, reader resume, draft recovery and reduced motion passed");
 }catch(e){await p.screenshot({path:'qa/failed154-'+name+'.png'}).catch(()=>{});throw e}
 finally{await browser.close()}
 }
}finally{server.kill()}