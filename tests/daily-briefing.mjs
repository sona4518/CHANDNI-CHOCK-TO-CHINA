import {chromium,webkit} from "playwright";
import {spawn} from 'node:child_process';import fs from "node:fs";fs.mkdirSync("qa",{recursive:true});import {once} from 'node:events';import assert from 'node:assert/strict';
const live=process.argv[2],server=!live&&spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:4698,RADAR_DB:":memory:"}});
try{
if(server)await once(server.stdout,'data');
for (const engine of [chromium,webkit]){
const b=await engine.launch(engine===chromium?{channel:"msedge"}:{});
try{
const p=await b.newPage({viewport:{width:engine===chromium?1440:390,height:920},serviceWorkers:'block'});
p.setDefaultTimeout(25000);
const errors=[];p.on("pageerror",e=>{errors.push(e.message);console.log(e.message.slice(0,130))});
await p.addInitScript(()=>localStorage.setItem("cctcFilm","false"));
await p.goto(live||'http://127.0.0.1:4698/',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>typeof Fresh!=="undefined"&&Fresh.sources().length&&feed.items.length);
const dialog=p.locator('#dailyBulletinDesk'), go=name=>dialog.getByRole('button',{name,exact:true}).first().click();
const snap=async tag=>p.screenshot({path:'qa/brief'+engine.name()+(live?'Live':'')+tag+'.png'});
await p.waitForTimeout(700);await p.locator('#dispatch').scrollIntoViewIfNeeded();await snap('Landing');
await p.locator('#dispatch').click();
await dialog.locator('article').first().waitFor();
await go('Open');await p.waitForTimeout(450);await snap('Open');
console.log(engine.name(),await dialog.locator('.dispatchTools').innerText(),await p.evaluate(()=>[document.body.scrollWidth,innerWidth,dailyBulletinDesk.scrollWidth,dailyBulletinDesk.clientWidth]));
assert(await dialog.locator("article").count()>0);
assert(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+2));
await go('Follow call');await go('Following');await dialog.getByText('Unfollow',{exact:true}).first().waitFor();
await go("Research");await dialog.locator("article").first().waitFor();await dialog.getByRole('searchbox').fill('media');await go('Follow topic');
await dialog.getByText('media ×',{exact:true}).waitFor();
await go('Sources');await snap("Sources");
await go('Latest');await go('Export notes');await go("Close ×");
if(!live){
await p.route('**/windows.json',route=>route.fulfill({json:[]}));await p.route('**/updates.json',route=>route.fulfill({json:{checks:{},items:[]}}));
await p.evaluate(()=>refreshAll(true));await p.waitForFunction(()=>Fresh.state().includes("failed")&&updateState.includes("failed"));
assert(await p.evaluate(()=>Fresh.sources().length>0&&feed.items.length>0));
await p.reload({waitUntil:"domcontentloaded"});await p.waitForFunction(()=>Fresh.sources().length>0&&Fresh.state().includes("failed")&&updateState.includes("failed")&&feed.items.length>0);
await p.unroute("**/windows.json");await p.unroute("**/updates.json");
await p.reload({waitUntil:"domcontentloaded"});await p.locator('#dispatch').click();await go('Following');await dialog.getByText('media ×',{exact:true}).waitFor();
await go('Close ×');
}
await p.locator('#awardsOpen').click();
await p.locator("#cards [data-window=Open] button").filter({hasText:'Details'}).first().click();await p.locator(".dispatchEvidence").first().waitFor();
assert.deepEqual(errors,[]);console.log(engine.name(),"passed");
}finally{await b.close()}
}
}finally{if(server)server.kill()}
