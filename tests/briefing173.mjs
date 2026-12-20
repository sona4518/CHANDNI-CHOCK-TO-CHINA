import {chromium} from "playwright";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
const s=spawn(process.execPath,["server.mjs"],{env:{...process.env,PORT:"4295",RADAR_DB:":memory:"}});
await new Promise(r=>s.stdout.once("data",r));
const browser=await chromium.launch({channel:"msedge"});
try {
 const p=await browser.newPage({serviceWorkers:"block"});p.setDefaultTimeout(8500);
 p.on("pageerror",e=>console.error(e.message));
 await p.goto("http://127.0.0.1:4295/",{waitUntil:"domcontentloaded"});
 await p.waitForTimeout(1100);
 await p.click("#fdLaunch");
 await p.locator("#fdTabs button").first().waitFor();
 for(const label of ["Daily research briefing"])await p.getByText(label,{exact:true}).click();
 await p.getByText("Sign in to save briefing",{exact:true}).click();
 await p.locator("#auth[open]").waitFor();
 await p.keyboard.press("Escape");
 await p.evaluate(()=>{
  account={uid:"fixture",name:"test"};
  let stored=null;
  window.cctcDB={from(table){return {
   select(){return this},eq(){return this},
   async upsert(row){stored=row;return {error:null}},
   async maybeSingle(){return {data:table==="desk_status"?{push_ready:true,last_run:new Date().toISOString()}:window.mismatch?null:stored}}
  }}};
 });
 await p.click("#fdLaunch");
 await p.locator("#fdTabs button").first().waitFor();
 for(const label of ["Daily research briefing"])await p.getByText(label,{exact:true}).click();
 const details=p.locator('details').filter({has:p.locator('[aria-label="Briefing keyword"]')}).last();
 await details.locator('input[type=checkbox]').last().check();
 for(const term of ["media","journalism"]){
  await p.fill('[aria-label="Briefing keyword"]',term);
  await p.getByRole('button',{name:'Save briefing'}).click();
 }
 assert.match(await details.innerText(),/Saved and checked · 2 keywords · media, journalism/);
 await p.evaluate(()=>window.mismatch=true);
 await p.getByRole('button',{name:'Save briefing'}).click();
 assert.match(await details.innerText(),/Could not confirm/);
 await p.keyboard.press("Escape");
 await p.evaluate(()=>{ account={};location.hash="#field/alerts"; });
 await p.locator("#dailyDesk[open]").waitFor();
 await p.evaluate(()=>{account={uid:"restored",name:"test"};window.dispatchEvent(new Event("cctc-user-changed"))});
 await p.waitForTimeout(400);
 await p.locator("#fieldDesk[open] #dailyDesk[open] button:enabled:not([hidden])").first().waitFor();
 assert.equal(await p.getByText("Save briefing",{exact:true}).isEnabled(),true);
 assert.doesNotMatch(await details.innerText(),/journalism ×/);
 await p.setViewportSize({width:390,height:844});
 assert(await p.locator("#fieldDesk").evaluate(d=>d.scrollWidth<=d.clientWidth+1));
 console.log("Guest sign-in, readback, mismatch, account switch and mobile width pass");
}finally{await browser.close();s.kill()}

