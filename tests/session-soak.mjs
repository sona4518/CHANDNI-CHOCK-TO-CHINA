// node tests/session-soak.mjs 120   (minutes). Use a disposable browser context.
import {chromium} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import {once} from "node:events";
const minutes=Number(process.argv[2]||1),port=process.env.SOAK_PORT||"4888",base="http://127.0.0.1:"+port+"/";
assert(minutes>0 && Number.isFinite(minutes));
const server=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:port,RADAR_DB:":memory:"}});
let b;
try{
 await once(server.stdout,"data");
 b=await chromium.launch(process.env.CI?{}:{channel:"msedge"});
 const ctx=await b.newContext({serviceWorkers:"block",viewport:{width:1366,height:768}});
 const p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(15000);
 p.on("pageerror",err=>{errors.push(err.message);console.error(err.message)});
 p.on("crash",()=>errors.push("renderer crash"));
 await p.addInitScript(()=>{localStorage.setItem("cctcFilm","false");localStorage.setItem("trip:guest:rotateStyle","false");
   let prev=performance.now();window.maxGap=0;
   setInterval(()=>{const now=performance.now();if(!document.hidden)window.maxGap=Math.max(window.maxGap,now-prev-200);prev=now},200);
 });
 await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:503,headers:{"access-control-allow-origin":"*","content-type":"application/json"},body:"{}"}));
 await p.goto(base,{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>window.workroom&&Fresh.sources().length);
 await p.addLocatorHandler(p.locator("#lantern[open]"),async()=>{await p.getByLabel("Close for now",{exact:true}).click()});
 const cdp=await ctx.newCDPSession(p);
 const start=Date.now();let cycles=0,peakGap=0;
 const click=async sel=>{await p.locator(sel).first().click();await p.waitForTimeout(550)};
 const measure=async()=>{
   const stats=await p.evaluate(()=>({dom:document.getElementsByTagName("*").length,gap:Math.round(window.maxGap),dialogs:document.querySelectorAll("dialog[open]").length}));
   const heap=Math.round((await cdp.send("Runtime.getHeapUsage")).usedSize/1048576);
   peakGap=Math.max(stats.gap,peakGap);
   console.log(JSON.stringify({seconds:Math.round((Date.now()-start)/1000),cycles,heapMiB:heap,...stats}));
   assert(stats.dom<15000&&stats.dialogs<=1&&heap<600,"unbounded UI or heap");
 };
 while(Date.now()-start<minutes*60000){
   if(await p.locator("#lantern[open]").count())await p.keyboard.press("Escape");
   await click("#awardsOpen");await p.waitForSelector("#cards article");
   await p.mouse.wheel(0,650);await click("#backHome");
   await click("#openWorkspace");await click("#workroom nav button");
   await p.locator("#workroom").getByText("Close ×",{exact:true}).click();await p.waitForTimeout(550);
   // Do not programmatically place a second modal over an active reminder.
   await p.evaluate(()=>{document.querySelector("#lantern[open]")?.close();window.StudyHealth.open()});await p.waitForSelector("#trustCentre article");
   await p.locator("#trustCentre").getByText("Research",{exact:true}).click();
   await click("#trustCentre header button");
   if(++cycles===1||cycles%5===0)await measure();
   assert.deepEqual(errors,[]);
   await p.waitForTimeout(4200);
 }
 await measure();assert.deepEqual(errors,[]);assert(peakGap<3500,"foreground stall");
 console.log("PASS",cycles,"cycles",peakGap,"ms max timer drift");
}finally{await b?.close();server.kill()}
