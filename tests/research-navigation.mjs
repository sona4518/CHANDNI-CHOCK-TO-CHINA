import {chromium,webkit} from 'playwright';
import fs from "node:fs";
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const base='http://127.0.0.1:4884/';
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:"4884",RADAR_DB:":memory:"}});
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
   // Hold the directory while filters change. Old renders must yield to the last input.
   let resume,requests=0;
   const gate=new Promise(resolve=>{resume=resolve});
   await p.route("**/faculty-checks.json*",async r=>{
     requests++;
     await gate;
     await r.continue();
   });
   await p.evaluate(()=>workroom.open("Supervisors"));
   const room=p.locator("#workroom");
   const query=room.getByPlaceholder("Research keywords, name or school");
   await query.waitFor();
   await p.waitForFunction(()=>document.querySelector("#workroom")?.open);
   try{
     await query.fill("赵瑜佩");await query.press("Enter");
     await query.fill("邵鹏");await query.press("Enter");
   }finally{resume()}
   const results=room.locator(".roomList article");
   await results.filter({hasText:"邵鹏"}).first().waitFor();
   assert.equal(await results.count(),1);
   assert.equal(requests,1);
   for(const term of ["邵鹏","赵瑜佩","何威","冉华","石义彬"]){
     await query.fill(term);await query.press("Enter");
     const row=results.filter({hasText:term}).first();
     await row.waitFor();
     const entry=JSON.parse(fs.readFileSync("faculty-checks.json","utf8")).find(x=>x.title===term);
     const proof=row.locator("a").filter({hasText:/Additional role evidence/});
     const href=entry.links.find(x=>x.label==="External role evidence").url;
     assert(!(await row.locator("a").allTextContents()).some(x=>x.includes("↗ ↗")));
     assert.equal(await proof.count(),1,term);
     assert.equal(await proof.getAttribute("href"),href);
     assert(await proof.isVisible());
     if(["冉华","石义彬"].includes(term)){
       assert(await row.getByText(/Historical role · Listed as retired/).count());
       assert.equal(await row.getByText(/University retirement register/).getAttribute("href"),"https://journal.whu.edu.cn/intro/retired");
     }
   }
   assert.equal(requests,1);
   await room.getByRole("button",{name:"Clear filters"}).click();
   await room.locator("#officialIntake").click();
   await results.first().waitFor();
   assert(await results.first().locator(".noticeProof").count());
   await room.getByText("Close ×",{exact:true}).click();
   await p.locator('#researchLaunch [data-rs="monitor"]').first().click();
   const paper=p.locator('#results [data-do^="read:"]').first();
   await paper.waitFor();
   for(let i=0;i<3;i++){
     await paper.click();
     const reader=p.locator('#reader[open]');
     await reader.waitFor();
     assert(await reader.locator('[data-do^="read:"]').count()<=5);
     await reader.locator('[data-do="back"]').click();
     await reader.waitFor({state:'detached'});
   }
   await p.locator('[data-do="exit"]').first().click();
   await p.waitForFunction(()=>!document.querySelector("dialog[open]"));
   assert.deepEqual(errors,[]);
   console.log(engine.name(),"PASS delayed directory, five evidence links, retirement notices and paper navigation");
  }finally{await b.close()}
 }
}finally{server.kill()}
