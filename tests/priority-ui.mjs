import {chromium,webkit} from "playwright";
import {once} from "node:events";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
fs.mkdirSync("qa/priority",{recursive:true});
const base="http://127.0.0.1:4932/";
const server=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:"4932",RADAR_DB:":memory:"}});
await once(server.stdout,"data");
try{
 for(const engine of [chromium,webkit]){
   const b=await engine.launch(engine===chromium&&!process.env.CI?{channel:"msedge"}:{});
   try{
    const p=await b.newPage({serviceWorkers:"block",viewport:engine===chromium?{width:1366,height:860}:{width:390,height:810},reducedMotion:"reduce"});
    p.setDefaultTimeout(18000);
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    await p.addInitScript(()=>{localStorage.setItem("cctcFilm","false");localStorage.setItem("trip:guest:rotateStyle","false")});
    await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.fulfill({status:503,headers:{"access-control-allow-origin":"*","content-type":"application/json"},body:"{}"}));
    await p.goto(base,{waitUntil:"domcontentloaded"});
    const ready=()=>p.waitForFunction(()=>window.studioUI&&window.workroom&&window.StudyHealth&&Fresh.sources().length);
    await ready();
    const room=p.locator("#workroom"),dlg=p.locator("#trustCentre");
    const capture=async(locator,name)=>{
      assert(await locator.evaluate(x=>x.scrollWidth<=x.clientWidth+1),name+" overflow");
      await p.screenshot({path:"qa/priority/"+engine.name()+"-"+name+".png"});
    };
    await p.evaluate(()=>studioUI.open("Settings"));
    await p.locator("#safeSession").click();
    assert(await p.evaluate(()=>StudyHealth.light()&&StudyHealth.recovering));
    await p.reload({waitUntil:"domcontentloaded"});await ready();
    assert(await p.evaluate(()=>StudyHealth.light()&&StudyHealth.recovering));
    await p.evaluate(()=>studioUI.open("Settings"));
    await p.locator("#safeSession").click();
    assert(!await p.evaluate(()=>StudyHealth.recovering));
    await p.evaluate(()=>{StudyHealth.note("slow interaction",319);StudyHealth.note("not-a-private-name",234)});
    await p.locator(".healthZone summary").click();
    await p.locator(".pulseTable strong").first().waitFor();
    const diag=await p.locator(".healthZone pre").innerText();assert(!diag.includes("not-a-private-name"));assert(JSON.parse(diag).areas.length>0);
    await p.keyboard.press("Escape");
    await p.evaluate(()=>StudyHealth.open("Freshness"));
    await dlg.locator(".qualityCounts").first().waitFor();
    await capture(dlg,"freshness");
    await dlg.getByText("Show sources needing attention",{exact:true}).click();
    assert.equal(await dlg.locator("select").inputValue(),"drill");
    await dlg.getByRole("button",{name:"Deadlines",exact:true}).click();
    const title=dlg.locator(".conflictRound").first().locator("h4");
    const key=await title.textContent();
    await dlg.getByText("Mark comparison reviewed",{exact:true}).first().click();
    await dlg.getByLabel("Deadline review filter").selectOption("seen");
    assert.equal(await dlg.locator(".conflictRound:visible").count(),1);
    assert.equal(await title.textContent(),key);
    await capture(dlg,"dates");
    await dlg.getByRole("button",{name:"Research",exact:true}).click();
    await dlg.getByText("Review new notices",{exact:true}).click();
    const before=await dlg.locator("article").count();assert(before>=1);
    await dlg.getByText("Mark notices reviewed",{exact:true}).first().click();
    assert.equal(await dlg.locator("article").count(),before-1);
    await dlg.getByRole("button",{name:"Close ×"}).click();
    await p.evaluate(()=>workroom.open("Supervisors"));
    await room.locator("#officialIntake").click();
    await room.getByText(/Read the official listing/).first().waitFor();
    await room.getByText("Browse the 2027 CUC doctoral catalogue",{exact:true}).click();
    await room.getByLabel("Search official programme list").fill("0503Z1");
    assert.equal(await room.locator(".programmeProof .noticeProof").count(),1);
    await capture(room,"intake");
    await room.locator(".roomHead button").first().click();
    await p.reload({waitUntil:"domcontentloaded"});await ready();
    await p.evaluate(()=>StudyHealth.open("Deadlines"));
    await dlg.getByLabel("Deadline review filter").selectOption("seen");
    assert.equal(await dlg.locator(".conflictRound:visible").count(),1);
    await dlg.getByRole("button",{name:"Research",exact:true}).click();
    assert.equal(await dlg.getByText("Reviewed · undo",{exact:true}).count(),1);
    assert.deepEqual(errors,[]);
    console.log(engine.name(),"passed");
   } finally{await b.close()}
 }
}finally{server.kill()}
