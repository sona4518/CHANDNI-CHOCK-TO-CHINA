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
 p.on("console",m=>{if(m.text().startsWith("Stall "))console.warn(m.text())});
 p.on("pageerror",err=>{errors.push(err.message);console.error(err.message)});
 p.on("crash",()=>errors.push("renderer crash"));
 let documents=0; p.on("request",r=>{if(r.isNavigationRequest()&&r.frame()===p.mainFrame())documents++});
 await p.addInitScript(()=>{localStorage.setItem("cctcFilm","false");localStorage.setItem("trip:guest:rotateStyle","false");
   let prev=performance.now(),longest=0,lastAction="startup";window.maxGap=0;
   document.addEventListener("click",event=>{
     const element=event.target.closest("button,a,summary");
     lastAction=(document.querySelector("dialog[open]")?.id||"main")+" / "+(element?.id||element?.tagName||"other");
   },true);
   if(PerformanceObserver.supportedEntryTypes.includes("longtask"))new PerformanceObserver(list=>{
     for(const entry of list.getEntries())longest=Math.max(longest,Math.round(entry.duration));
     window.maxTask=longest;
   }).observe({type:"longtask",buffered:true});
   setInterval(()=>{const now=performance.now();if(!document.hidden){
     const gap=Math.round(now-prev-200);
     if(gap>500)console.warn("Stall "+JSON.stringify({gap,lastAction,elapsed:Math.round(now),longest}));
     window.maxGap=Math.max(window.maxGap,gap);
   }prev=now},200);
 });
 await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:503,headers:{"access-control-allow-origin":"*","content-type":"application/json"},body:"{}"}));
 await p.goto(base,{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>window.workroom&&Fresh.sources().length);
 await p.addLocatorHandler(p.locator("#lantern[open]"),async()=>{await p.getByLabel("Close for now",{exact:true}).click()});
 const cdp=await ctx.newCDPSession(p);
 const start=Date.now(),samples=[];let cycles=0,peakGap=0,hostGap=0,prev=performance.now();
 const host=setInterval(()=>{
   const now=performance.now(),ms=Math.round(now-prev-200);
   if(ms>=3500)console.error("Host timer interruption",ms,"ms at",new Date().toISOString());
   hostGap=Math.max(hostGap,ms);prev=now;
 },200);
 host.unref();
 const click=async sel=>{await p.locator(sel).first().click();await p.waitForTimeout(550)};
 const closeDesk=async()=>{
   const desk=p.locator("#trustCentre[open]");
   assert.equal(await desk.count(),1,"ambiguous report");
   await desk.locator("header button").click();
   await desk.waitFor({state:"detached",timeout:2500});
 };
 const measure=async()=>{
   const stats=await p.evaluate(()=>({dom:document.getElementsByTagName("*").length,maxTask:window.maxTask,gap:Math.round(window.maxGap),dialogs:document.querySelectorAll("dialog[open]").length}));
   const heap=Math.round((await cdp.send("Runtime.getHeapUsage")).usedSize/1048576);
   peakGap=Math.max(stats.gap,peakGap);
   console.log(JSON.stringify({seconds:Math.round((Date.now()-start)/1000),cycles,hostGap,heapMiB:heap,...stats}));
   assert.equal(documents,1,"unexpected document restart");
   samples.push({heap,dom:stats.dom});
   if(samples.length>=12){
     const floor=(slice,key)=>Math.min(...slice.map(s=>s[key]));
     const early=samples.slice(0,6),now=samples.slice(-6);
     assert(floor(now,"dom")-floor(early,"dom")<1500,"sustained DOM growth");
     assert(floor(now,"heap")-floor(early,"heap")<90,"sustained heap growth");
   }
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
   await closeDesk();
   if(++cycles===1||cycles%5===0)await measure();
   if(cycles%5===0){
     await p.locator("#openWorkspace").click();
     await p.locator("#workroom nav").getByText("Supervisors",{exact:true}).click();
     await p.locator("#officialIntake").waitFor();
     await p.locator("#workroom").getByText("Close ×",{exact:true}).click();
     await p.locator("#workroom[open]").waitFor({state:"detached",timeout:2500});
     await p.evaluate(()=>window.StudyHealth.open("Coverage"));await p.waitForSelector("#trustCentre[open] .evidenceGrid article");
     await closeDesk();
   }
   assert.deepEqual(errors,[]);
   await p.waitForTimeout(4200);
 }
 await measure();assert.deepEqual(errors,[]);assert(hostGap<3500,"interrupted host clock, repeat on an awake host");assert(peakGap<3500,"foreground stall");
 console.log("PASS",cycles,"cycles",peakGap,"ms max timer drift");
}finally{await b?.close();server.kill()}
