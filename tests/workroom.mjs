import {chromium,webkit} from "playwright";
import {spawn} from "node:child_process";
import {once} from "node:events";
import assert from "node:assert/strict";
const base=process.env.CCTC_TEST_SITE||"http://127.0.0.1:4936/";
const server=process.env.CCTC_TEST_SITE?null:spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:4936,RADAR_DB:":memory:"}});
try{
 if(server)await once(server.stdout,"data");
 for(const engine of [chromium,webkit]){
 const desktop=engine===chromium;
 const browser=await engine.launch(desktop?{channel:"msedge"}:{});
 try{
 const p=await browser.newPage({viewport:desktop?{width:1360,height:900}:{width:390,height:860},serviceWorkers:"block",reducedMotion:"reduce"});
 const errors=[];p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 await p.route("**/*",r=>r.request().url().startsWith(base)?r.continue():r.abort());
 await p.addInitScript(()=>localStorage.setItem('cctcFilm','false'));
 p.setDefaultTimeout(server?16000:45000);
 const wait=()=>p.waitForFunction(()=>window.workroom&&Fresh.sources().length&&feed.items.length&&loadNotices.rows?.length&&!updating);
 const click=s=>p.locator(s).first().click();
 const tab=t=>click('#workroom nav button:has-text("'+t+'")');
 const close=()=>click('#workroom .roomHead button');
 const shot=async n=>{if(server)await p.screenshot({path:"qa/room-"+engine.name()+n+".png"})};
 await p.goto(base,{waitUntil:'domcontentloaded'});await wait();
 await click("#awardsOpen");await click('#tabs [data-scope="All"]');
 await click('#advancedAwards summary');await p.fill('#advancedAwards input[type=search]','ANSO');await click('#storeFilters');
 await click('#cards article [data-reader]');await click('.roomProof summary');await p.locator('.roomProof').scrollIntoViewIfNeeded();await shot('Proof');await p.locator('.roomProof select').first().selectOption({index:3});assert((await p.innerText('.roomProof')).includes('Gaps · 1'));
 await click('.roomProof button');await click('#detail .close');
 await click("#backHome");await click("#openWorkspace");await tab("Deadline alerts");
 assert((await p.innerText('#workroom')).includes('ANSO'));
 await tab("History");await p.waitForSelector("#workroom article");await tab("Supervisors");await p.waitForSelector('#workroom article');await shot("Supervisors");
 const proofFilter=p.getByRole("button",{name:"With additional institutional evidence"});
 await proofFilter.click();await p.waitForSelector("#workroom article");
 assert.equal(await proofFilter.getAttribute("aria-pressed"),"true");
 assert.equal(await p.locator('#workroom article').count(),await p.locator('#workroom article a').filter({hasText:'Additional role evidence'}).count());
 await proofFilter.click();
 assert(await p.evaluate(()=>{const n=document.getElementById("workroom");return n.scrollWidth<=n.clientWidth+1}));
 await tab("My digest");await p.waitForSelector('#workroom .roomList p:has-text("papers")');
 await tab("Searches");await click('#workroom button:has-text("Run search")');
 assert.equal(await p.inputValue('#advancedAwards input[type=search]'),'ANSO');
 console.log(engine.name(),'saved filters, eligibility, supervisor and alert checks passed');
 await click("#backHome");await click('#researchLaunch [data-rs="monitor"]');
 const desk=p.locator('dialog[aria-label="CCTC research desk"]');
 await desk.getByText("Save this search",{exact:true}).first().click();
 await desk.locator('#results [data-do^="read:"]').first().click();
 await desk.locator('[aria-label="Queue topic"]').fill('Test topic');
 await desk.getByText('Add to queue',{exact:true}).click();
 await desk.getByText('View queue',{exact:true}).click();
 assert((await p.innerText('#workroom')).includes('Test topic'));
 await close();await desk.locator('[data-do="back"]').first().click();await desk.locator('[data-do="exit"]').first().click();
 await p.reload({waitUntil:'domcontentloaded'});await wait();await click("#openWorkspace");
 await tab("Reading queue");await click('#workroom button:has-text("Mark finished")');await p.waitForSelector('#workroom :text("Finished ✓")');
 await tab("Searches");assert.equal(await p.locator('#workroom article').count(),2);
 await click('#workroom button:has-text("Run search")');await desk.locator('#results article').first().waitFor();
 await desk.locator('[data-do="exit"]').first().click();
 const changes=await p.evaluate(()=>{
 const a={url:"https://example.org",status:"Open",end:"2027-05-10"};
 return [{end:"2027-05-11"},{end:"2027-04-30"},{end:"2027-05-16",warning:true},{url:"https://other.org"}].map(b=>workroom.difference(a,{...a,...b})).concat(workroom.difference({...a,status:"Closed"},{...a,end:"2027-12-11"}))});
 assert.deepEqual(changes,["Extended","Earlier deadline","Recheck source","","Reopened"]);
 assert.deepEqual(errors,[]);console.log(engine.name(),'queue, reload, monitor restore and deadline comparisons passed');
 }finally{await browser.close()}
 }
}finally{server?.kill()}